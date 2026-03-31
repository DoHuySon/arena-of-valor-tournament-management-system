import { BracketTree, BracketTreeNode, BracketPhase, Team } from '../types';
import { SchedulePhase } from '../types/schedule.types';

// các hàm helper cho tree

// clone toàn bộ tree
export function cloneTree(tree: BracketTree): BracketTree {
    const cloneNode = (node: BracketTreeNode | undefined): BracketTreeNode | undefined => {
        if (!node) return undefined;
        return {
            ...node,
            teamA: node.teamA ? { ...node.teamA } : null,
            teamB: node.teamB ? { ...node.teamB } : null,
            leftChild: cloneNode(node.leftChild),
            rightChild: cloneNode(node.rightChild),
        };
    };

    return {
        ...tree,
        root: cloneNode(tree.root)!,
    };
}

// tìm node theo matchId
export function findMatchById(
    root: BracketTreeNode | undefined,
    matchId: number
): BracketTreeNode | null {
    if (!root) return null;
    if (root.id === matchId) return root;
    return findMatchById(root.leftChild, matchId) || findMatchById(root.rightChild, matchId);
}

// Kiểm tra slot (teamKey) có tương ứng với bye child không
export function isSlotForByeChild(match: BracketTreeNode, teamKey: 'A' | 'B'): boolean {
    if (teamKey === 'A') {
        return !!match.leftChild?.isBye;
    } else {
        return !!match.rightChild?.isBye;
    }
}

// đổi 2 teams trong tree
export function swapTeamsInTree(
    tree: BracketTree,
    from: { matchId: number; teamKey: 'A' | 'B' },
    to: { matchId: number; teamKey: 'A' | 'B' }
): BracketTree {
    const clonedTree = cloneTree(tree);

    const fromNode = findMatchById(clonedTree.root, from.matchId);
    const toNode = findMatchById(clonedTree.root, to.matchId);

    if (!fromNode || !toNode) return clonedTree;

    // Cho phép swap vào match có state = 'pending' hoặc state = 'waiting' với slot tương ứng với bye child
    if (toNode.state !== 'pending' && !(toNode.state === 'waiting' && isSlotForByeChild(toNode, to.teamKey))) {
        return clonedTree;
    }

    // Get teams
    const fromTeam = from.teamKey === 'A' ? fromNode.teamA : fromNode.teamB;
    const toTeam = to.teamKey === 'A' ? toNode.teamA : toNode.teamB;

    // Swap
    if (from.teamKey === 'A') {
        fromNode.teamA = toTeam;
    } else {
        fromNode.teamB = toTeam;
    }

    if (to.teamKey === 'A') {
        toNode.teamA = fromTeam;
    } else {
        toNode.teamB = fromTeam;
    }

    return clonedTree;
}

// xóa team khỏi match
export function removeTeamFromMatch(
    tree: BracketTree,
    matchId: number,
    teamKey: 'A' | 'B'
): { tree: BracketTree; removedTeam: Team | null } {
    const clonedTree = cloneTree(tree);
    const node = findMatchById(clonedTree.root, matchId);

    if (!node) return { tree: clonedTree, removedTeam: null };

    // Cho phép xóa team từ match có state = 'pending' hoặc state = 'waiting' với slot tương ứng với bye child
    if (node.state !== 'pending' && !(node.state === 'waiting' && isSlotForByeChild(node, teamKey))) {
        return { tree: clonedTree, removedTeam: null };
    }

    const removedTeam = teamKey === 'A' ? node.teamA : node.teamB;

    if (teamKey === 'A') {
        node.teamA = null;
    } else {
        node.teamB = null;
    }

    return { tree: clonedTree, removedTeam };
}

// thêm team vào match
export function addTeamToMatch(
    tree: BracketTree,
    team: Team,
    matchId: number,
    teamKey: 'A' | 'B'
): BracketTree {
    const clonedTree = cloneTree(tree);
    const node = findMatchById(clonedTree.root, matchId);

    if (!node) return clonedTree;

    // Cho phép thêm team vào match có state = 'pending' hoặc state = 'waiting' với slot tương ứng với bye child
    if (node.state !== 'pending' && !(node.state === 'waiting' && isSlotForByeChild(node, teamKey))) {
        return clonedTree;
    }

    if (teamKey === 'A') {
        node.teamA = { ...team };
    } else {
        node.teamB = { ...team };
    }

    return clonedTree;
}

//đổi tree thành danh sách matches
/**
 * Generate temporary IDs cho preview tree (khi id là null)
 * Sử dụng negative numbers để tránh conflict với IDs thật từ DB
 */
export function assignTemporaryIds(tree: BracketTree): BracketTree {
    let tempIdCounter = -1; // Bắt đầu từ -1 để tránh conflict với IDs thật

    function assignIds(node: BracketTreeNode | null | undefined): BracketTreeNode | null | undefined {
        if (!node) return null;

        const newNode = { ...node };

        // Nếu id là null hoặc undefined, assign temporary ID
        if (newNode.id === null || newNode.id === undefined) {
            newNode.id = tempIdCounter--;
        }

        // Recursively assign IDs cho children
        if (newNode.leftChild) {
            newNode.leftChild = assignIds(newNode.leftChild) as BracketTreeNode;
        }
        if (newNode.rightChild) {
            newNode.rightChild = assignIds(newNode.rightChild) as BracketTreeNode;
        }

        return newNode;
    }

    return {
        ...tree,
        root: assignIds(tree.root) as BracketTreeNode,
    };
}

export function flattenTreeToMatches(tree: BracketTree): any[] {
    const matches: any[] = [];

    const traverse = (node: BracketTreeNode | undefined) => {
        if (!node) return;

        matches.push({
            id: node.id,
            round: node.roundNumber,
            teamA: node.teamA,
            teamB: node.teamB,
            state: node.state,
            finishType: node.finishType,
            error: node.error,
            warning: node.warning,
            winnerId: node.winnerId,
            isBye: node.isBye,
            childMatchIds: [node.leftChild?.id, node.rightChild?.id].filter(Boolean),
        });

        traverse(node.leftChild);
        traverse(node.rightChild);
    };

    traverse(tree.root);
    return matches;
}

// ===== HELPER FUNCTIONS FOR MATCH OPERATIONS =====

/**
 * Kiểm tra match có phải là leaf match (không có children) không
 */
export function isLeafMatch(node: BracketTreeNode): boolean {
    return !node.leftChild && !node.rightChild;
}

/**
 * Lấy parent match của một match trong tree
 */
export function getParentMatch(
    tree: BracketTree,
    matchId: number
): BracketTreeNode | null {
    const findParent = (
        node: BracketTreeNode | undefined,
        targetId: number,
        parent: BracketTreeNode | null = null
    ): BracketTreeNode | null => {
        if (!node) return null;

        if (node.id === targetId) {
            return parent;
        }

        const foundInLeft = findParent(node.leftChild, targetId, node);
        if (foundInLeft) return foundInLeft;

        const foundInRight = findParent(node.rightChild, targetId, node);
        if (foundInRight) return foundInRight;

        return null;
    };

    return findParent(tree.root, matchId);
}

/**
 * Kiểm tra có thể chỉnh sửa schedule không
 * Chỉ cho phép khi match state = 'pending' hoặc 'waiting'
 */
export function canEditSchedule(
    match: BracketTreeNode,
    _tournamentStatus: string | null,
    options?: {
        phase?: BracketPhase;
        schedulePhase?: SchedulePhase;
    }
): boolean {
    // Chỉ cho phép chỉnh schedule khi match chưa bắt đầu
    if (match.state !== 'pending' && match.state !== 'waiting') return false;

    // Chỉ chỉnh khi đang ở phase Editing Schedule (sau khi khóa bracket)
    if (options?.phase && options.phase !== 'EDITING_SCHEDULE') return false;

    // Chỉ chỉnh khi version lịch đang ở trạng thái editing (chưa publish)
    if (options?.schedulePhase && options.schedulePhase !== 'editing') return false;

    return true;
}

/**
 * Kiểm tra có thể chỉnh sửa winner không
 * Logic: Match leaf đã finished, match cha vẫn pending/waiting
 */
export function canEditWinner(
    match: BracketTreeNode,
    tree: BracketTree,
    tournamentStatus: string | null
): boolean {
    // Chỉ áp dụng khi tournament đang diễn ra
    if (tournamentStatus !== 'ONGOING') return false;

    // Chỉ cho phép với match leaf
    if (!isLeafMatch(match)) return false;

    // Match phải đã finished
    if (match.state !== 'finished') return false;

    // Kiểm tra match cha
    const parent = getParentMatch(tree, match.id);
    if (!parent) return false;

    // Match cha phải vẫn pending hoặc waiting
    return parent.state === 'pending' || parent.state === 'waiting';
}

/**
 * Kiểm tra có thể chỉnh sửa score không
 * Chỉ cho phép khi match state = 'running'
 */
export function canEditScore(
    match: BracketTreeNode,
    tournamentStatus: string | null
): boolean {
    // Chỉ cho phép khi tournament đang diễn ra
    if (tournamentStatus !== 'ONGOING') return false;

    // Chỉ cho phép khi match đang running
    return match.state === 'running';
}
