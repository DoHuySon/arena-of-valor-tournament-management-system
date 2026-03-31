import type { Node } from 'reactflow';
import type { PublicBracketTree, PublicBracketTreeNode, ViewMode, BranchDirection } from '../types/publicBracket.types';

export type RoundSeparatorLine = {
    x: number;
    roundNumber: number;
    label: string;
};

// Round colors
export const ROUND_COLORS = [
    '#f59e0b', // amber - round 1 (chung kết)
    '#10b981', // green - round 2
    '#3b82f6', // blue - round 3
    '#ef4444', // red - round 4
    '#8b5cf6', // purple - round 5
    '#ec4899', // pink - round 6
    '#06b6d4', // cyan - round 7
    '#84cc16', // lime - round 8
];

export const getRoundColor = (roundNumber: number): string => {
    const index = roundNumber - 1;
    return ROUND_COLORS[index % ROUND_COLORS.length];
};

// Round labels mapping
const roundLabelByTeams: Record<number, string> = {
    64: 'Vòng 64 đội',
    32: 'Vòng 32 đội',
    16: 'Vòng 16 đội',
    8: 'Tứ kết',
    4: 'Bán kết',
    2: 'Chung kết',
};

export const getRoundLabel = (roundNumber: number, totalRounds: number): string => {
    if (!totalRounds || !roundNumber) {
        return `Vòng ${roundNumber}`;
    }

    const exponent = roundNumber;
    const teams = Math.pow(2, exponent);

    if (roundLabelByTeams[teams]) {
        return roundLabelByTeams[teams];
    }

    if (teams > 4) {
        return `Vòng ${teams} đội`;
    }

    return `Vòng ${roundNumber}`;
};

// Build branch map for split view
export const buildBranchMap = (tree: PublicBracketTree | undefined): Map<number, BranchDirection> => {
    const map = new Map<number, BranchDirection>();
    if (!tree?.root) return map;

    const traverse = (node: PublicBracketTreeNode | undefined, branch: BranchDirection) => {
        if (!node || node.isBye) return;
        map.set(node.id, branch);
        const nextLeftBranch: BranchDirection = branch === 'root' ? 'left' : branch;
        const nextRightBranch: BranchDirection = branch === 'root' ? 'right' : branch;
        traverse(node.leftChild, nextLeftBranch);
        traverse(node.rightChild, nextRightBranch);
    };

    traverse(tree.root, 'root');
    return map;
};

// Create round label nodes
export const createRoundLabelNodes = (
    matchNodes: Node[],
    tree: PublicBracketTree | undefined,
    viewMode: ViewMode,
    onHover?: (roundNumber: number | null) => void
): Node[] => {
    if (!tree?.root) return [];
    const totalRounds = tree.totalRounds || tree.root.roundNumber || 0;
    if (!totalRounds || !matchNodes.length) return [];

    const minY = Math.min(...matchNodes.map((node) => node.position?.y ?? 0));
    const labelY = minY - 100;

    if (viewMode === 'split') {
        const labels: Node[] = [];
        const SPLIT_DISTANCE_STEP = 340;
        for (let roundNumber = 1; roundNumber <= totalRounds; roundNumber++) {
            const label = getRoundLabel(roundNumber, totalRounds);
            const color = getRoundColor(roundNumber);
            if (roundNumber === 1) {
                labels.push({
                    id: `round-label-split-${roundNumber}-center`,
                    type: 'roundLabel',
                    position: { x: 0, y: labelY },
                    data: { label, roundNumber, color, onHover },
                    draggable: false,
                    selectable: false,
                });
            } else {
                const distance = (roundNumber - 1) * SPLIT_DISTANCE_STEP;
                labels.push(
                    {
                        id: `round-label-split-${roundNumber}-left`,
                        type: 'roundLabel',
                        position: { x: -distance, y: labelY },
                        data: { label, roundNumber, color, onHover },
                        draggable: false,
                        selectable: false,
                    },
                    {
                        id: `round-label-split-${roundNumber}-right`,
                        type: 'roundLabel',
                        position: { x: distance, y: labelY },
                        data: { label, roundNumber, color, onHover },
                        draggable: false,
                        selectable: false,
                    }
                );
            }
        }
        return labels;
    } else {
        // Horizontal mode
        const roundPositions = new Map<number, number[]>();
        matchNodes.forEach((node) => {
            const roundNumber = node.data?.match?.roundNumber;
            if (roundNumber) {
                const x = node.position?.x ?? 0;
                if (!roundPositions.has(roundNumber)) {
                    roundPositions.set(roundNumber, []);
                }
                roundPositions.get(roundNumber)!.push(x);
            }
        });

        const roundAvgPositions = Array.from(roundPositions.entries()).map(([roundNumber, xs]) => [
            roundNumber,
            xs.reduce((sum, x) => sum + x, 0) / xs.length,
        ] as [number, number]);

        return roundAvgPositions.map(([roundNumber, x]) => ({
            id: `round-label-horizontal-${roundNumber}`,
            type: 'roundLabel',
            position: { x, y: labelY },
            data: {
                label: getRoundLabel(roundNumber, totalRounds),
                roundNumber,
                color: getRoundColor(roundNumber),
                onHover,
            },
            draggable: false,
            selectable: false,
        }));
    }
};

// Helper: Center branch nodes around target Y
const centerBranchNodes = (
    nodes: Node[],
    branchMap: Map<number, BranchDirection>,
    branch: BranchDirection,
    targetY: number
) => {
    const branchNodes = nodes.filter((node) => branchMap.get(Number(node.id)) === branch);
    if (!branchNodes.length) {
        return;
    }
    const ys = branchNodes.map((node) => node.position?.y ?? 0);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const center = (minY + maxY) / 2;
    const delta = targetY - center;
    branchNodes.forEach((node) => {
        node.position = {
            ...node.position,
            y: (node.position?.y ?? 0) + delta,
        };
    });
};

// Helper: Align child node with root Y
const alignChildWithRoot = (nodes: Node[], childId: number | undefined, baseY: number) => {
    if (!childId) return;
    const childNode = nodes.find((node) => node.id === String(childId));
    if (!childNode) return;
    childNode.position = {
        ...childNode.position,
        y: baseY,
    };
};

// Transform nodes for split view
export const transformNodesForSplitView = (
    nodes: Node[],
    branchMap: Map<number, BranchDirection>,
    tree: PublicBracketTree | undefined
): Node[] => {
    if (!tree) return nodes;

    const SPLIT_DISTANCE_STEP = 340;
    const matchNodes = nodes.filter((node) => node.id !== 'pool');

    if (!matchNodes.length) {
        return nodes;
    }

    // Get unique x positions (columns) and sort from right to left (highest to lowest)
    const columns = Array.from(new Set(matchNodes.map((node) => node.position?.x ?? 0))).sort((a, b) => b - a);

    // Create depth map: root is depth 0, each column to the left increases depth by 1
    const depthByColumn = new Map<number, number>();
    columns.forEach((x, index) => {
        depthByColumn.set(x, index);
    });

    // First pass: Transform X positions
    const adjustedNodes = nodes.map((node) => {
        if (node.id === 'pool') return node;

        const nodeX = node.position?.x ?? 0;
        const depth = depthByColumn.get(nodeX) ?? 0;
        const branch = branchMap.get(Number(node.id)) || 'root';

        let direction = 0;
        if (branch === 'left') direction = -1;
        if (branch === 'right') direction = 1;

        return {
            ...node,
            position: {
                x: direction * depth * SPLIT_DISTANCE_STEP,
                y: node.position?.y ?? 0,
            },
        };
    });

    // Second pass: Adjust Y positions for symmetry
    if (tree?.root?.id) {
        const rootId = String(tree.root.id);
        const rootNode = adjustedNodes.find((node) => node.id === rootId);
        const baseY = rootNode?.position?.y ?? 0;

        if (rootNode) {
            rootNode.position = {
                ...rootNode.position,
                y: baseY,
            };
        }

        // Center left and right branches around root Y
        centerBranchNodes(adjustedNodes, branchMap, 'left', baseY);
        centerBranchNodes(adjustedNodes, branchMap, 'right', baseY);

        // Align direct children of root with root Y
        const rootMatch = tree.root as any;
        alignChildWithRoot(adjustedNodes, rootMatch.leftChild?.id, baseY);
        alignChildWithRoot(adjustedNodes, rootMatch.rightChild?.id, baseY);
    }

    return adjustedNodes;
};

// Calculate round separator line positions
// Find the rightmost match in current round and leftmost match in next round,
// then calculate midpoint between right edge of rightmost and left edge of leftmost
export const calculateRoundSeparatorLines = (
    matchNodes: Node[],
    viewMode: ViewMode,
    tree?: PublicBracketTree,
    branchMap?: Map<number, BranchDirection>
): Array<RoundSeparatorLine> => {
    if (!matchNodes.length) return [];

    // Match node width (from PublicMatchNode: min-w-[260px] w-[260px])
    const MATCH_NODE_WIDTH = 260;

    // Group nodes by round
    const nodesByRound = new Map<number, Node[]>();
    matchNodes.forEach((node) => {
        const roundNumber = node.data?.match?.roundNumber;
        if (roundNumber) {
            if (!nodesByRound.has(roundNumber)) {
                nodesByRound.set(roundNumber, []);
            }
            nodesByRound.get(roundNumber)!.push(node);
        }
    });

    // Sort rounds
    const sortedRounds = Array.from(nodesByRound.keys()).sort((a, b) => a - b);
    if (sortedRounds.length < 2) return [];

    const lines: Array<RoundSeparatorLine> = [];

    if (viewMode === 'split') {
        // In split view, calculate separators for left and right branches separately
        // Also need separator at center (x = 0) between root round and other rounds

        for (let i = 0; i < sortedRounds.length - 1; i++) {
            const currentRound = sortedRounds[i];
            const nextRound = sortedRounds[i + 1];

            const currentRoundNodes = nodesByRound.get(currentRound) || [];
            const nextRoundNodes = nodesByRound.get(nextRound) || [];

            if (currentRoundNodes.length === 0 || nextRoundNodes.length === 0) continue;

            const totalRounds = tree?.totalRounds || tree?.root?.roundNumber || 0;
            const label = getRoundLabel(currentRound, totalRounds);

            // Separate nodes by branch
            const currentLeftNodes = currentRoundNodes.filter(n => {
                const branch = branchMap?.get(Number(n.id));
                return branch === 'left';
            });
            const currentRightNodes = currentRoundNodes.filter(n => {
                const branch = branchMap?.get(Number(n.id));
                return branch === 'right';
            });
            const currentRootNodes = currentRoundNodes.filter(n => {
                const branch = branchMap?.get(Number(n.id));
                return branch === 'root';
            });

            const nextLeftNodes = nextRoundNodes.filter(n => {
                const branch = branchMap?.get(Number(n.id));
                return branch === 'left';
            });
            const nextRightNodes = nextRoundNodes.filter(n => {
                const branch = branchMap?.get(Number(n.id));
                return branch === 'right';
            });
            // const nextRootNodes = nextRoundNodes.filter(n => {
            //     const branch = branchMap?.get(Number(n.id));
            //     return branch === 'root';
            // });

            // Calculate separator for left branch
            if (currentLeftNodes.length > 0 && nextLeftNodes.length > 0) {
                const currentLeftXs = currentLeftNodes.map(n => n.position?.x ?? 0);
                const nextLeftXs = nextLeftNodes.map(n => n.position?.x ?? 0);

                const rightmostLeftX = Math.max(...currentLeftXs);
                const leftmostNextLeftX = Math.min(...nextLeftXs);

                const rightEdgeX = rightmostLeftX + MATCH_NODE_WIDTH;
                const separatorX = (rightEdgeX + leftmostNextLeftX) / 2;

                lines.push({ x: separatorX, roundNumber: currentRound, label });
            }

            // Calculate separator for right branch
            if (currentRightNodes.length > 0 && nextRightNodes.length > 0) {
                const currentRightXs = currentRightNodes.map(n => n.position?.x ?? 0);
                const nextRightXs = nextRightNodes.map(n => n.position?.x ?? 0);

                const rightmostRightX = Math.max(...currentRightXs);
                const leftmostNextRightX = Math.min(...nextRightXs);

                const rightEdgeX = rightmostRightX + MATCH_NODE_WIDTH;
                const separatorX = (rightEdgeX + leftmostNextRightX) / 2;

                lines.push({ x: separatorX, roundNumber: currentRound, label });
            }

            // Calculate separator at center (x = 0) if transitioning from root round
            if (currentRootNodes.length > 0 && (nextLeftNodes.length > 0 || nextRightNodes.length > 0)) {
                // Separator at center
                lines.push({ x: 0, roundNumber: currentRound, label });
            }
        }
    } else {
        // Horizontal mode: original logic
        for (let i = 0; i < sortedRounds.length - 1; i++) {
            const currentRound = sortedRounds[i];
            const nextRound = sortedRounds[i + 1];

            const currentRoundNodes = nodesByRound.get(currentRound) || [];
            const nextRoundNodes = nodesByRound.get(nextRound) || [];

            if (currentRoundNodes.length === 0 || nextRoundNodes.length === 0) continue;

            // Find rightmost match in current round (highest X position)
            // In ReactFlow, position.x is typically the left edge of the node
            const currentXs = currentRoundNodes.map(n => n.position?.x ?? 0);
            const rightmostX = Math.max(...currentXs);
            const rightmostNode = currentRoundNodes.find(n => (n.position?.x ?? 0) === rightmostX);
            const rightmostLeftEdge = rightmostNode?.position?.x ?? rightmostX;

            // Right edge of rightmost match = left edge + width
            const rightEdgeX = rightmostLeftEdge + MATCH_NODE_WIDTH;

            // Find leftmost match in next round (lowest X position)
            const nextXs = nextRoundNodes.map(n => n.position?.x ?? 0);
            const leftmostX = Math.min(...nextXs);
            const leftmostNode = nextRoundNodes.find(n => (n.position?.x ?? 0) === leftmostX);
            const leftmostLeftEdge = leftmostNode?.position?.x ?? leftmostX;

            // Left edge of leftmost match = position.x (already the left edge)
            const leftEdgeX = leftmostLeftEdge;

            // Separator position is at the midpoint between right edge and left edge
            const separatorX = (rightEdgeX + leftEdgeX) / 2;

            // Get round label
            const totalRounds = tree?.totalRounds || tree?.root?.roundNumber || 0;
            const label = getRoundLabel(currentRound, totalRounds);

            lines.push({ x: separatorX, roundNumber: currentRound, label });
        }
    }

    return lines;
};
