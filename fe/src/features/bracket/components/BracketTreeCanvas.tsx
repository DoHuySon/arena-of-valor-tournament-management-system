import React, { useMemo, useCallback, useState } from 'react';
import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    Node,
    NodeTypes,
    ConnectionLineType,
    ReactFlowProvider,
    Panel,
} from 'reactflow';
import 'reactflow/dist/style.css';

import { useBracket } from '../contexts/BracketContext';
import { useUI } from '../contexts/UIContext';
import { useHistory } from '../contexts/HistoryContext';
import { useSchedule } from '../contexts/ScheduleContext';
import { layoutBracketTree } from '../utils';
import type { BracketTree } from '../types';
import { MatchNode } from './MatchNode';
import { PoolNode } from './PoolNode';
import { RoundLabelNode } from './RoundLabelNode';
import { HistoryPanel } from './HistoryPanel';

const nodeTypes: NodeTypes = {
    match: MatchNode,
    pool: PoolNode,
    roundLabel: RoundLabelNode,
};

const roundLabelByTeams: Record<number, string> = {
    64: 'Vòng 64 đội',
    32: 'Vòng 32 đội',
    16: 'Vòng 16 đội',
    8: 'Tứ kết',
    4: 'Bán kết',
    2: 'Chung kết',
};

const ROUND_COLORS = [
    '#f59e0b', // amber - round 1 (chung kết)
    '#10b981', // green - round 2
    '#3b82f6', // blue - round 3
    '#ef4444', // red - round 4
    '#8b5cf6', // purple - round 5 (vòng 32 đội)
    '#ec4899', // pink - round 6
    '#06b6d4', // cyan - round 7
    '#84cc16', // lime - round 8
];

const getRoundColor = (roundNumber: number): string => {
    // Round 1 (chung kết) → index 0 (blue)
    // Round 5 (vòng 32 đội) → index 4 (purple)
    const index = roundNumber - 1;
    return ROUND_COLORS[index % ROUND_COLORS.length];
};

type ViewMode = 'horizontal' | 'split';
type BranchDirection = 'left' | 'right' | 'root';

const VIEW_MODE_SEQUENCE: ViewMode[] = ['horizontal', 'split'];
const VIEW_MODE_LABELS: Record<ViewMode, string> = {
    horizontal: 'Chuẩn',
    split: 'Đối xứng',
};

const SPLIT_DISTANCE_STEP = 340;

const getRoundLabel = (roundNumber: number, totalRounds: number): string => {
    if (!totalRounds || !roundNumber) {
        return `Vòng ${roundNumber}`;
    }

    // Round 1 (chung kết) → exponent = 1 → teams = 2
    // Round 5 (vòng 32 đội) → exponent = 5 → teams = 32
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

const buildBranchMap = (tree: BracketTree | undefined): Map<number, BranchDirection> => {
    const map = new Map<number, BranchDirection>();

    if (!tree?.root) {
        return map;
    }

    const traverse = (node: BracketTree['root'] | undefined, branch: BranchDirection) => {
        if (!node || node.isBye) {
            return;
        }

        map.set(node.id, branch);

        const nextLeftBranch: BranchDirection = branch === 'root' ? 'left' : branch;
        const nextRightBranch: BranchDirection = branch === 'root' ? 'right' : branch;

        traverse(node.leftChild, nextLeftBranch);
        traverse(node.rightChild, nextRightBranch);
    };

    traverse(tree.root, 'root');
    return map;
};

const collectMatchNodes = (nodes: Node[]) => nodes.filter((node) => node.id !== 'pool');

const buildDepthMap = (matchNodes: Node[]) => {
    const columns = Array.from(new Set(matchNodes.map((node) => node.position?.x ?? 0))).sort(
        (a, b) => b - a
    );

    const depthByColumn = new Map<number, number>();
    columns.forEach((value, index) => depthByColumn.set(value, index));

    const depthByNodeId = new Map<string, number>();
    matchNodes.forEach((node) => {
        const depth = depthByColumn.get(node.position?.x ?? 0) ?? 0;
        depthByNodeId.set(node.id, depth);
    });

    return depthByNodeId;
};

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

const alignChildWithRoot = (nodes: Node[], childId: number | undefined, baseY: number) => {
    if (!childId) return;
    const childNode = nodes.find((node) => node.id === String(childId));
    if (!childNode) return;
    childNode.position = {
        ...childNode.position,
        y: baseY,
    };
};

const applySplitLayout = (
    nodes: Node[],
    matchNodes: Node[],
    branchMap: Map<number, BranchDirection>,
    depthByNodeId: Map<string, number>,
    tree: BracketTree | undefined
) => {
    if (!matchNodes.length) {
        return nodes;
    }

    const distanceStep = SPLIT_DISTANCE_STEP;
    const adjustedNodes = nodes.map((node) => {
        if (node.id === 'pool') {
            return node;
        }

        const depth = depthByNodeId.get(node.id) ?? 0;
        const branch = branchMap.get(Number(node.id)) || 'root';

        let direction = 0;
        if (branch === 'left') direction = -1;
        if (branch === 'right') direction = 1;

        return {
            ...node,
            position: {
                x: direction * depth * distanceStep,
                y: node.position?.y ?? 0,
            },
        };
    });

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

        centerBranchNodes(adjustedNodes, branchMap, 'left', baseY);
        centerBranchNodes(adjustedNodes, branchMap, 'right', baseY);

        alignChildWithRoot(adjustedNodes, tree.root.leftChild?.id, baseY);
        alignChildWithRoot(adjustedNodes, tree.root.rightChild?.id, baseY);
    }

    return adjustedNodes;
};

const transformNodesForView = (
    nodes: Node[],
    mode: ViewMode,
    branchMap: Map<number, BranchDirection>,
    tree: BracketTree | undefined
): Node[] => {
    if (!nodes.length || mode !== 'split') {
        return nodes;
    }

    const clonedNodes = nodes.map((node) => ({ ...node }));
    const matchNodes = collectMatchNodes(clonedNodes);
    const depthByNodeId = buildDepthMap(matchNodes);

    return applySplitLayout(clonedNodes, matchNodes, branchMap, depthByNodeId, tree);
};

const roundLabelBaseProps = {
    type: 'roundLabel' as const,
    draggable: false,
    selectable: false,
    focusable: false,
    connectable: false,
};

const createSplitRoundLabels = (
    matchNodes: Node[],
    totalRounds: number,
    onHover?: (roundNumber: number | null) => void
) => {
    const minY = Math.min(...matchNodes.map((node) => node.position?.y ?? 0));
    const labelY = minY - 80;
    const distanceStep = SPLIT_DISTANCE_STEP;
    const labels: Node[] = [];

    for (let roundNumber = 1; roundNumber <= totalRounds; roundNumber++) {
        const label = getRoundLabel(roundNumber, totalRounds);
        const color = getRoundColor(roundNumber);

        // Round 1 (chung kết) ở giữa (x = 0)
        if (roundNumber === 1) {
            labels.push({
                id: `round-label-split-${roundNumber}-center`,
                ...roundLabelBaseProps,
                position: { x: 0, y: labelY },
                data: { label, roundNumber, color, onHover },
            });
        } else {
            // Các round khác tỏa dần về 2 phía
            // Round 2 gần nhất, round 5 (totalRounds) xa nhất
            const distance = (roundNumber - 1) * distanceStep;
            labels.push(
                {
                    id: `round-label-split-${roundNumber}-left`,
                    ...roundLabelBaseProps,
                    position: { x: -distance, y: labelY },
                    data: { label, roundNumber, color, onHover },
                },
                {
                    id: `round-label-split-${roundNumber}-right`,
                    ...roundLabelBaseProps,
                    position: { x: distance, y: labelY },
                    data: { label, roundNumber, color, onHover },
                }
            );
        }
    }

    return labels;
};

const createHorizontalRoundLabels = (
    matchNodes: Node[],
    totalRounds: number,
    onHover?: (roundNumber: number | null) => void
) => {
    if (!matchNodes.length) return [];

    const minY = Math.min(...matchNodes.map((node) => node.position?.y ?? 0));
    const labelY = minY - 100;
    const roundPositions = new Map<number, number[]>();

    // Thu thập vị trí x thực tế của các match nodes theo round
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

    // Tính vị trí x trung bình cho mỗi round
    const roundAvgPositions = Array.from(roundPositions.entries()).map(([roundNumber, xs]) => [
        roundNumber,
        xs.reduce((sum, x) => sum + x, 0) / xs.length,
    ] as [number, number]);

    if (!roundAvgPositions.length) return [];

    // Sử dụng vị trí x trung bình thực tế để đảm bảo thẳng hàng với match nodes
    return roundAvgPositions.map(([roundNumber, x]) => ({
        id: `round-label-horizontal-${roundNumber}`,
        ...roundLabelBaseProps,
        position: { x, y: labelY },
        data: {
            label: getRoundLabel(roundNumber, totalRounds),
            roundNumber,
            color: getRoundColor(roundNumber),
            onHover,
        },
    }));
};

const createRoundLabelNodes = (
    nodes: Node[],
    tree: BracketTree | undefined,
    viewMode: ViewMode,
    onHover?: (roundNumber: number | null) => void
): Node[] => {
    if (!tree?.root) {
        return [];
    }

    const totalRounds = tree.totalRounds || tree.root.roundNumber || 0;
    if (!totalRounds) {
        return [];
    }

    const matchNodes = collectMatchNodes(nodes);
    if (!matchNodes.length) {
        return [];
    }

    return viewMode === 'split'
        ? createSplitRoundLabels(matchNodes, totalRounds, onHover)
        : createHorizontalRoundLabels(matchNodes, totalRounds, onHover);
};

export const BracketTreeCanvas: React.FC = () => {
    const { tree, poolTeams, validation, schedules, phase } = useBracket();
    const { highlights } = useUI();
    const { actions, canUndo, canRedo, undo, redo, clear } = useHistory();
    const { scheduleValidation } = useSchedule();
    const [viewMode, setViewMode] = useState<ViewMode>('horizontal');
    const [hoveredRound, setHoveredRound] = useState<number | null>(null);

    const { nodes: layoutNodes, edges: layoutEdges } = useMemo(() => {
        if (!tree) return { nodes: [], edges: [] };

        const layout = layoutBracketTree(tree);
        const byeMatchIds = new Set(
            layout.nodes.filter((node) => node.id !== 'pool' && node.data?.match?.isBye).map((node) => node.id)
        );

        return {
            nodes: layout.nodes.filter((node) => node.id === 'pool' || !byeMatchIds.has(node.id)),
            edges: layout.edges.filter(
                (edge) => !byeMatchIds.has(edge.source) && !byeMatchIds.has(edge.target)
            ),
        };
    }, [tree]);

    const branchMap = useMemo(() => buildBranchMap(tree ?? undefined), [tree]);

    const positionedLayoutNodes = useMemo(() => {
        const transformed = transformNodesForView(layoutNodes, viewMode, branchMap, tree ?? undefined);

        // Điều chỉnh vị trí pool node để luôn ở bên trái nhất của tree
        const poolNode = transformed.find((node) => node.id === 'pool');
        const matchNodes = transformed.filter((node) => node.id !== 'pool');

        if (poolNode && matchNodes.length > 0) {
            // Tìm x nhỏ nhất của tất cả match nodes
            const minX = Math.min(...matchNodes.map((node) => node.position?.x ?? 0));

            // Đặt pool node ở bên trái của match node bên trái nhất (cách 400px)
            poolNode.position = {
                x: minX - 400,
                y: poolNode.position?.y ?? 100,
            };
        }

        return transformed;
    }, [layoutNodes, viewMode, branchMap, tree]);

    const matchNodes: Node[] = useMemo(() => {
        return positionedLayoutNodes.map((node) => {
            if (node.id === 'pool') {
                return { ...node, data: { teams: poolTeams }, draggable: true };
            }

            const matchId = Number(node.id);
            const teamAHighlight = highlights.find((h) => h.matchId === matchId && h.teamKey === 'A');
            const teamBHighlight = highlights.find((h) => h.matchId === matchId && h.teamKey === 'B');
            const scheduleHighlight = highlights.find((h) => h.matchId === matchId && !h.teamKey);
            const schedule = schedules.get(matchId);

            let matchValidation = validation?.get(matchId);
            if (phase === 'EDITING_SCHEDULE' && scheduleValidation) {
                const scheduleResult = scheduleValidation.get(matchId);
                if (scheduleResult?.error || scheduleResult?.warning) {
                    matchValidation = scheduleResult;
                }
            }

            const originalMatch = node.data?.match;
            let matchData = originalMatch;
            if (originalMatch && (matchValidation?.error || matchValidation?.warning)) {
                matchData = {
                    ...originalMatch,
                    error: matchValidation?.error ?? originalMatch.error,
                    warning: matchValidation?.warning ?? originalMatch.warning,
                };
            }

            const matchRoundNumber = matchData?.roundNumber;
            const isRoundHovered = hoveredRound !== null && matchRoundNumber === hoveredRound;
            const roundColor = matchRoundNumber ? getRoundColor(matchRoundNumber) : undefined;

            return {
                ...node,
                data: {
                    ...node.data,
                    match: matchData ?? originalMatch,
                    schedule,
                    highlightTeamA: teamAHighlight?.color,
                    highlightTeamB: teamBHighlight?.color,
                    highlightSchedule: !!scheduleHighlight,
                    highlightLocation: !!scheduleHighlight,
                    validation: matchValidation,
                    layoutMode: viewMode,
                    branchDirection: branchMap.get(matchId) || 'root',
                    roundHighlight: isRoundHovered ? roundColor : undefined,
                    roundColor: roundColor, // Background màu nền cho round
                },
                draggable: true,
            };
        });
    }, [positionedLayoutNodes, poolTeams, highlights, validation, schedules, phase, scheduleValidation, viewMode, branchMap, hoveredRound, tree]);

    const roundLabelNodes = useMemo(
        () => createRoundLabelNodes(positionedLayoutNodes, tree ?? undefined, viewMode, setHoveredRound),
        [positionedLayoutNodes, tree, viewMode]
    );

    const nodes = useMemo(() => [...matchNodes, ...roundLabelNodes], [matchNodes, roundLabelNodes]);

    const edges = useMemo(() => {
        if (viewMode !== 'split' || !tree?.root) return layoutEdges;

        const rootId = String(tree.root.id);
        return layoutEdges.map((edge) => {
            if (edge.target !== rootId) return edge;
            const branch = branchMap.get(Number(edge.source));
            if (branch === 'left') return { ...edge, targetHandle: 'input-left' };
            if (branch === 'right') return { ...edge, targetHandle: 'input-right' };
            return edge;
        });
    }, [layoutEdges, viewMode, tree, branchMap]);

    const onNodesChange = useCallback(() => { }, []);
    const onEdgesChange = useCallback(() => { }, []);

    if (!tree) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-brand-surface">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent mx-auto mb-4"></div>
                    <p className="text-brand-text-muted">Đang tải cây nhánh đấu...</p>
                </div>
            </div>
        );
    }

    const handleSwitchView = () => {
        const currentIndex = VIEW_MODE_SEQUENCE.indexOf(viewMode);
        const nextMode = VIEW_MODE_SEQUENCE[(currentIndex + 1) % VIEW_MODE_SEQUENCE.length];
        setViewMode(nextMode);
    };

    return (
        <div className="relative w-full h-full bg-brand-surface rounded-theme overflow-auto border border-theme">
            {nodes.length === 0 ? (
                <div className="text-center text-brand-text-muted py-20">
                    Không có dữ liệu cây nhánh đấu để hiển thị
                </div>
            ) : (
                <>
                    <style>
                        {`
          .react-flow__attribution {
            display: none !important;
          }
          
          /* ReactFlow Controls styling */
          .react-flow__controls {
            background: var(--color-brand-surface) !important;
            border: 1px solid var(--color-brand-border-subtle) !important;
            border-radius: var(--radius-theme) !important;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
          }
          
          .react-flow__controls-button {
            background: var(--color-brand-surface) !important;
            border-bottom: 1px solid var(--color-brand-border-subtle) !important;
            color: var(--color-brand-text-main) !important;
          }
          
          .react-flow__controls-button svg {
            fill: var(--color-brand-text-main) !important;
            stroke: var(--color-brand-text-main) !important;
          }
          
          .react-flow__controls-button:hover {
            background: var(--color-brand-surface-soft) !important;
            color: var(--color-brand-accent) !important;
          }
          
          .react-flow__controls-button:hover svg {
            fill: var(--color-brand-accent) !important;
            stroke: var(--color-brand-accent) !important;
          }
          
          .react-flow__controls-button:disabled {
            opacity: 0.4 !important;
            cursor: not-allowed !important;
          }
          
          .react-flow__controls-button:disabled svg {
            fill: var(--color-brand-text-muted) !important;
            stroke: var(--color-brand-text-muted) !important;
          }
          
          /* ReactFlow MiniMap styling */
          .react-flow__minimap {
            background: var(--color-brand-surface) !important;
            border: 1px solid var(--color-brand-border-subtle) !important;
            border-radius: var(--radius-theme) !important;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15) !important;
          }
          
          .react-flow__minimap-mask {
            fill: rgba(0, 0, 0, 0.3) !important;
          }
          
          /* ReactFlow Edge styling */
          .react-flow__edge-path {
            stroke: var(--color-brand-border-subtle) !important;
            stroke-width: 2px !important;
          }
          
          .react-flow__edge.selected .react-flow__edge-path {
            stroke: var(--color-brand-accent) !important;
            stroke-width: 3px !important;
          }
          
          .react-flow__edge:hover .react-flow__edge-path {
            stroke: var(--color-brand-accent) !important;
          }
          
          /* ReactFlow Handle styling */
          .react-flow__handle {
            background: var(--color-brand-accent) !important;
            border: 2px solid var(--color-brand-surface) !important;
            width: 10px !important;
            height: 10px !important;
          }
          
          .react-flow__handle-top {
            top: -5px !important;
          }
          
          .react-flow__handle-bottom {
            bottom: -5px !important;
          }
          
          .react-flow__handle-left {
            left: -5px !important;
          }
          
          .react-flow__handle-right {
            right: -5px !important;
          }
          
          .react-flow__handle:hover {
            background: var(--color-brand-accent-hover) !important;
            border-color: var(--color-brand-accent) !important;
            transform: scale(1.2) !important;
          }
          
          /* ReactFlow Connection Line */
          .react-flow__connection-line {
            stroke: var(--color-brand-accent) !important;
            stroke-width: 2px !important;
            stroke-dasharray: 5 5 !important;
          }
          
          /* View Mode Button Icon Filter */
          .react-flow__panel button img[src*="icon-bracket"] {
            filter: brightness(0) saturate(100%) invert(var(--icon-invert, 0)) brightness(var(--icon-brightness, 1));
          }
          
          [data-theme="moba"] .react-flow__panel button img[src*="icon-bracket"],
          [data-theme="cyber"] .react-flow__panel button img[src*="icon-bracket"] {
            --icon-invert: 1;
            --icon-brightness: 1.2;
          }
          
          [data-theme="light"] .react-flow__panel button img[src*="icon-bracket"] {
            --icon-invert: 0;
            --icon-brightness: 0.3;
          }
        `}
                    </style>
                    <ReactFlowProvider>
                        <ReactFlow
                            nodes={nodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            nodeTypes={nodeTypes}
                            connectionLineType={ConnectionLineType.SmoothStep}
                            fitView
                            fitViewOptions={{
                                padding: 0.2,
                                minZoom: 0.5,
                                maxZoom: 1.5,
                            }}
                            minZoom={0.3}
                            maxZoom={2}
                            panOnDrag
                            zoomOnScroll
                            className="bg-brand-surface-soft"
                        >
                            <Background color="var(--color-brand-border-subtle)" gap={16} />

                            <Controls />

                            <MiniMap
                                nodeColor={(node) => {
                                    if (node.type === 'pool') return 'var(--color-brand-accent)';
                                    if (node.type === 'roundLabel') return '#af69ee';
                                    return '#cd5c5c';
                                }}
                                maskColor="rgba(0, 0, 0, 0.3)"
                            />

                            {/* View Mode Button - góc dưới bên trái, cùng với Controls */}
                            <Panel position="bottom-left">
                                <button
                                    type="button"
                                    onClick={handleSwitchView}
                                    aria-label={`Chuyển chế độ hiển thị: ${VIEW_MODE_LABELS[viewMode]}`}
                                    title={`Chế độ: ${VIEW_MODE_LABELS[viewMode]}`}
                                    className="w-7 h-7 flex items-center justify-center bg-brand-surface-soft border border-theme text-brand-text-main hover:bg-brand-surface hover:border-brand-accent transition ml-7 rounded-theme"
                                >
                                    {viewMode === 'horizontal' ? (
                                        <img 
                                            src="/images/icons/icon-bracket-right.svg" 
                                            alt="Bracket Right" 
                                            className="w-5 h-5"
                                        />
                                    ) : (
                                        <img 
                                            src="/images/icons/icon-bracket-symmetrical.svg" 
                                            alt="Bracket Symmetrical" 
                                            className="w-5 h-5"
                                        />
                                    )}
                                </button>
                            </Panel>

                            <HistoryPanel
                                actions={actions}
                                canUndo={canUndo}
                                canRedo={canRedo}
                                onUndo={undo}
                                onRedo={redo}
                                onClear={clear}
                            />
                        </ReactFlow>
                    </ReactFlowProvider>
                </>
            )}
        </div>
    );
};