import { useCallback } from 'react';
import { useBracket } from '../contexts/BracketContext';
import { useHistory } from '../contexts/HistoryContext';
import { useUI } from '../contexts/UIContext';
import { HistoryAction, BracketSnapshot } from '../types';
import {
    swapTeamsInTree,
    removeTeamFromMatch,
    addTeamToMatch,
    cloneTree,
} from '../services';

type SwapFrom =
    | { type: 'match'; matchId: number; teamKey: 'A' | 'B' }
    | { type: 'pool'; teamId: number };

type SwapTo = { matchId: number; teamKey: 'A' | 'B' };

export const useBracketOperations = () => {
    const {
        tree,
        poolTeams,
        setTree,
        setPoolTeams,
        phase,
        findMatchById,
        isTournamentOngoing,
        markBracketDirty,
        schedules,
    } = useBracket();
    const { push: pushHistory } = useHistory();
    const { addHighlight } = useUI();

    // kiểm tra quyền edit teams, ko thể kéo thả khi tournament đang ongoing
    const canEditTeams = phase === 'EDITING_BRACKET' && !isTournamentOngoing();

    // hàm tạo action history
    const createHistoryAction = useCallback(
        (type: 'team-swap' | 'team-add' | 'team-remove', description: string): HistoryAction => {
            return {
                id: `${type}-${Date.now()}`,
                type,
                timestamp: Date.now(),
                description,
            };
        },
        []
    );

    // hàm tạo snapshot
    const serializeSchedules = useCallback(() => {
        return Array.from(schedules.values()).map((entry) => ({ ...entry }));
    }, [schedules]);

    const createSnapshot = useCallback((): BracketSnapshot | null => {
        if (!tree) return null;
        return {
            tree: cloneTree(tree),
            poolTeams: [...poolTeams],
            schedules: serializeSchedules(),
        };
    }, [tree, poolTeams, serializeSchedules]);

    // hàm hoán đổi giữa 2 team
    const swapTeams = useCallback(
        (from: SwapFrom, to: SwapTo) => {
            if (!tree || !canEditTeams) return;

            const snapshotBefore = createSnapshot();
            if (!snapshotBefore) return;

            let newTree = tree;
            let newPoolTeams = [...poolTeams];
            let description = '';
            let highlightColor: 'blue' | 'green' = 'blue';
            let actionType: HistoryAction['type'] = 'team-swap';

            // case 1: hoán đổi giữa 2 match
            if (from.type === 'match') {
                newTree = swapTeamsInTree(tree, from, to);
                description = `Swapped teams between Match ${from.matchId} and Match ${to.matchId}`;
                highlightColor = 'blue';
                actionType = 'team-swap';

                // highlight cả 2 vị trí
                addHighlight(from.matchId, from.teamKey, highlightColor);
                addHighlight(to.matchId, to.teamKey, highlightColor);
            }

            // case 2: hoán đổi từ pool sang match
            else if (from.type === 'pool') {
                const poolTeam = poolTeams.find((t) => t.id === from.teamId);
                if (!poolTeam) return;

                // lấy team hiện tại ở vị trí đích
                const targetMatch = findMatchById(to.matchId);
                const existingTeam = to.teamKey === 'A' ? targetMatch?.teamA : targetMatch?.teamB;

                // thêm team từ pool vào match
                newTree = addTeamToMatch(tree, poolTeam, to.matchId, to.teamKey);

                // xóa team từ pool
                newPoolTeams = poolTeams.filter((t) => t.id !== from.teamId);

                // nếu có team cũ thì trả về pool
                if (existingTeam) {
                    newPoolTeams.push(existingTeam);
                    description = `Swapped ${poolTeam.name} from Pool with ${existingTeam.name} in Match ${to.matchId}`;
                    actionType = 'team-swap';
                } else {
                    description = `Added ${poolTeam.name} from Pool to Match ${to.matchId}`;
                    actionType = 'team-add';
                }

                highlightColor = 'green';
                addHighlight(to.matchId, to.teamKey, highlightColor);
            }

            // cập nhật dom state
            setTree(newTree);
            setPoolTeams(newPoolTeams);
            markBracketDirty();

            const action = createHistoryAction(actionType, description);

            // push history cùng snapshot trước đó để undo được về state ban đầu
            pushHistory(
                action,
                { tree: newTree, poolTeams: newPoolTeams, schedules: serializeSchedules() },
                snapshotBefore
            );
        },
        [
            tree,
            poolTeams,
            canEditTeams,
            setTree,
            setPoolTeams,
            pushHistory,
            addHighlight,
            createSnapshot,
            createHistoryAction,
            findMatchById,
            markBracketDirty,
            serializeSchedules,
        ]
    );

    // hàm xóa team từ match và trả về pool
    const returnTeamToPool = useCallback(
        (matchId: number, teamKey: 'A' | 'B') => {
            if (!tree || !canEditTeams) return;

            const snapshotBefore = createSnapshot();
            if (!snapshotBefore) return;

            const result = removeTeamFromMatch(tree, matchId, teamKey);

            if (!result.removedTeam) {
                console.warn('No team to remove');
                return;
            }

            // cập nhật dom state
            setTree(result.tree);
            const newPoolTeams = [...poolTeams, result.removedTeam];
            setPoolTeams(newPoolTeams);
            markBracketDirty();

            // highlight
            addHighlight(matchId, teamKey, 'yellow');

            // push history
            const action = createHistoryAction(
                'team-remove',
                `Returned ${result.removedTeam.name} from Match ${matchId} to Pool`
            );
            pushHistory(
                action,
                { tree: result.tree, poolTeams: newPoolTeams, schedules: serializeSchedules() },
                snapshotBefore
            );
        },
        [
            tree,
            poolTeams,
            canEditTeams,
            setTree,
            setPoolTeams,
            pushHistory,
            addHighlight,
            createSnapshot,
            createHistoryAction,
            markBracketDirty,
            serializeSchedules,
        ]
    );

    // hàm thêm team từ pool vào match
    const addTeamFromPool = useCallback(
        (teamId: number, matchId: number, teamKey: 'A' | 'B') => {
            if (!tree || !canEditTeams) return;

            const poolTeam = poolTeams.find((t) => t.id === teamId);
            if (!poolTeam) return;

            const snapshotBefore = createSnapshot();
            if (!snapshotBefore) return;

            // thêm team vào match
            const newTree = addTeamToMatch(tree, poolTeam, matchId, teamKey);

            // xóa từ pool
            const newPoolTeams = poolTeams.filter((t) => t.id !== teamId);

            // cập nhật dom state
            setTree(newTree);
            setPoolTeams(newPoolTeams);
            markBracketDirty();

            // highlight
            addHighlight(matchId, teamKey, 'green');

            // tạo action thêm vào history
            const action = createHistoryAction(
                'team-add',
                `Added ${poolTeam.name} from Pool to Match ${matchId}`
            );
            pushHistory(
                action,
                { tree: newTree, poolTeams: newPoolTeams, schedules: serializeSchedules() },
                snapshotBefore
            );
        },
        [
            tree,
            poolTeams,
            canEditTeams,
            setTree,
            setPoolTeams,
            pushHistory,
            addHighlight,
            createSnapshot,
            createHistoryAction,
            markBracketDirty,
            serializeSchedules,
        ]
    );

    return {
        // quyền edit teams, ko thể kéo thả khi tournament đang ongoing
        canEditTeams,

        // các hàm xử lý
        swapTeams,
        returnTeamToPool,
        addTeamFromPool,
    };
};