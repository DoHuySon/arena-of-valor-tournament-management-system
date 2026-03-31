import { useCallback, useMemo } from 'react';
import { useBracket } from '../contexts/BracketContext';
import { useHistory } from '../contexts/HistoryContext';
import { useUI } from '../contexts/UIContext';
import { useSchedule } from '../contexts/ScheduleContext';
import { HistoryAction } from '../types';
import { cloneTree } from '../services';
import { Schedule } from '../types/schedule.types';

const mapToArray = (entries: Map<number, Schedule>) => {
    return Array.from(entries.values()).map((entry) => ({ ...entry }));
};

export const useScheduleOperations = () => {
    const { tree, poolTeams, schedules } = useBracket();
    const { updateScheduleEntry, getScheduleById, schedulePhase, isScheduleDirty } = useSchedule();
    const { push: pushHistory } = useHistory();
    const { addHighlight } = useUI();

    const canEditScheduleFields = useMemo(() => schedulePhase === 'editing', [schedulePhase]);

    const createSnapshot = useCallback(() => {
        if (!tree) return null;
        return {
            tree: cloneTree(tree),
            poolTeams: [...poolTeams],
            schedules: mapToArray(schedules),
        };
    }, [tree, poolTeams, schedules]);

    const updateMatchSchedule = useCallback(
        (matchId: number, payload: Partial<{ date: string; time: string; location: string }>) => {
            if (!tree || !canEditScheduleFields) return;

            const snapshotBefore = createSnapshot();
            if (!snapshotBefore) return;

            const { map } = updateScheduleEntry(matchId, payload);
            addHighlight(matchId, undefined, 'green');

            const action: HistoryAction = {
                id: `schedule-edit-${Date.now()}`,
                type: 'schedule-edit',
                timestamp: Date.now(),
                description: `Cập nhật lịch cho trận ${matchId}`,
                highlightTargets: [
                    {
                        matchId,
                        type: 'schedule',
                    },
                ],
            };

            pushHistory(
                action,
                {
                    tree: snapshotBefore.tree,
                    poolTeams: snapshotBefore.poolTeams,
                    schedules: mapToArray(map),
                },
                snapshotBefore
            );
        },
        [tree, canEditScheduleFields, createSnapshot, updateScheduleEntry, addHighlight, pushHistory]
    );

    return {
        updateMatchSchedule,
        getScheduleById,
        isScheduleDirty,
    };
};


