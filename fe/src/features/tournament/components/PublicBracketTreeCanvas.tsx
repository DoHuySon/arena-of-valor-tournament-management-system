import React, { useMemo, useState, useCallback } from 'react';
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
import { MdViewModule, MdViewColumn } from 'react-icons/md';
import { FaSpinner } from 'react-icons/fa';
import { layoutBracketTree } from '../../bracket/utils/treeLayout';
import { RoundLabelNode } from '../../bracket/components/RoundLabelNode';
import PublicMatchNode from './PublicMatchNode';
import {
    buildBranchMap,
    createRoundLabelNodes,
    transformNodesForSplitView,
    getRoundColor,
} from '../utils/publicBracketUtils';
import type { ViewMode } from '../types/publicBracket.types';
import { useTheme } from '../../../context/ThemeContext';
import { usePublicBracket } from '../contexts/PublicBracketContext';

const PublicBracketTreeCanvas: React.FC = () => {
    const {
        bracketTree: tree,
        schedules,
        matchLiveStates,
        selectedMatchId,
        hoveredMatchId,
        setSelectedMatchId,
        setHoveredMatchId,
        tournamentMetadata,
    } = usePublicBracket();
    const { theme } = useTheme();
    const [viewMode, setViewMode] = useState<ViewMode>('horizontal');
    const [hoveredRound, setHoveredRound] = useState<number | null>(null);
    const [, setViewport] = useState({ x: 0, y: 0, zoom: 1 });
    
    // Throttle viewport updates to avoid excessive re-renders during pan/zoom
    const viewportTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const throttledSetViewport = useCallback((newViewport: { x: number; y: number; zoom: number }) => {
        if (viewportTimeoutRef.current) {
            clearTimeout(viewportTimeoutRef.current);
        }
        viewportTimeoutRef.current = setTimeout(() => {
            setViewport(newViewport);
            viewportTimeoutRef.current = null;
        }, 100); // Update at most every 100ms
    }, []);

    // Calculate layout
    const { nodes: layoutNodes, edges: layoutEdges } = useMemo(() => {
        if (!tree) return { nodes: [], edges: [] };
        const layout = layoutBracketTree(tree as any); // Type cast vì layoutBracketTree expect BracketTree
        // Filter out bye matches (matches with isBye === true)
        // Note: isBye is different from finishType === 'BYE'
        // - isBye: matches that got bye during bracket pairing (usually in outermost round), these should NOT be displayed on canvas
        // - finishType === 'BYE': a finish type badge that can be displayed on regular matches
        const byeMatchIds = new Set(
            layout.nodes
                .filter((node) => node.id !== 'pool' && node.data?.match?.isBye === true)
                .map((node) => node.id)
        );
        return {
            nodes: layout.nodes.filter((node) => node.id === 'pool' || !byeMatchIds.has(node.id)),
            edges: layout.edges.filter((edge) => !byeMatchIds.has(edge.source) && !byeMatchIds.has(edge.target)),
        };
    }, [tree]);

    const branchMap = useMemo(() => buildBranchMap(tree ?? undefined), [tree]);

    // Pre-compute all children relationships once
    const childrenMap = useMemo(() => {
        const map = new Map<number, Set<number>>();

        if (!tree?.root) return map;

        const findAllChildren = (node: any): Set<number> => {
            const childrenIds = new Set<number>();
            if (node.leftChild) {
                childrenIds.add(node.leftChild.id);
                const leftChildren = findAllChildren(node.leftChild);
                leftChildren.forEach(id => childrenIds.add(id));
            }
            if (node.rightChild) {
                childrenIds.add(node.rightChild.id);
                const rightChildren = findAllChildren(node.rightChild);
                rightChildren.forEach(id => childrenIds.add(id));
            }
            return childrenIds;
        };

        const traverse = (node: any) => {
            if (!node) return;
            map.set(node.id, findAllChildren(node));
            traverse(node.leftChild);
            traverse(node.rightChild);
        };

        traverse(tree.root);
        return map;
    }, [tree]);

    // Get hovered children IDs without causing re-render
    const getHoveredChildrenIds = useCallback((matchId: number | null): Set<number> => {
        if (!matchId) return new Set();
        return childrenMap.get(matchId) || new Set();
    }, [childrenMap]);

    // Calculate winning paths - edges that should be highlighted
    const winningPathEdges = useMemo(() => {
        if (!tree?.root) return new Set<string>();

        const edgeSet = new Set<string>();
        const isTournamentFinished = tournamentMetadata?.tournamentStatus === 'FINISHED';

        // Helper function to get effective winner of a match
        const getMatchWinner = (match: any): number | null => {
            const liveState = matchLiveStates.get(match.id);
            const effectiveState = liveState?.state ?? match.state;
            const effectiveWinnerId = liveState?.winnerId ?? match.winnerId;

            if (effectiveState === 'finished' && effectiveWinnerId) {
                return effectiveWinnerId;
            }
            return null;
        };

        // Helper function to find parent match ID for a given match
        const findParentMatchId = (targetMatchId: number, node: any): number | null => {
            if (!node) return null;
            
            // Check if this node has the target as a child
            if (node.leftChild?.id === targetMatchId || node.rightChild?.id === targetMatchId) {
                return node.id;
            }
            
            // Recursively search in children
            const leftParent = findParentMatchId(targetMatchId, node.leftChild);
            if (leftParent !== null) return leftParent;
            
            const rightParent = findParentMatchId(targetMatchId, node.rightChild);
            if (rightParent !== null) return rightParent;
            
            return null;
        };

        if (isTournamentFinished) {
            // Only highlight champion path when tournament is finished
            const rootMatch = tree.root;
            const championId = getMatchWinner(rootMatch);
            
            if (championId) {
                // Recursively highlight path from root down to matches where champion won
                const highlightChampionPath = (node: any): void => {
                    if (!node) return;
                    
                    const winnerId = getMatchWinner(node);
                    
                    // If this match was won by champion, highlight edge from this match to parent
                    if (winnerId === championId && node.state === 'finished') {
                        // Find parent match
                        const parentId = findParentMatchId(node.id, tree.root);
                        if (parentId !== null) {
                            // Edge goes from child (source) to parent (target)
                            edgeSet.add(`${node.id}-${parentId}`);
                        }
                        
                        // Determine which child match the champion came from
                        // and continue highlighting that path downward
                        if (node.leftChild) {
                            const leftWinnerId = getMatchWinner(node.leftChild);
                            if (leftWinnerId === championId && node.leftChild.state === 'finished') {
                                highlightChampionPath(node.leftChild);
                            }
                        }
                        
                        if (node.rightChild) {
                            const rightWinnerId = getMatchWinner(node.rightChild);
                            if (rightWinnerId === championId && node.rightChild.state === 'finished') {
                                highlightChampionPath(node.rightChild);
                            }
                        }
                    }
                };
                
                highlightChampionPath(rootMatch);
            }
        } else {
            // Highlight all winning paths during tournament
            // For each finished match with a winner, highlight edge to parent
            const traverseTree = (node: any): void => {
                if (!node) return;

                const winnerId = getMatchWinner(node);
                
                // If match is finished and has a winner, highlight edge to parent
                if (winnerId && node.state === 'finished') {
                    const parentId = findParentMatchId(node.id, tree.root);
                    if (parentId !== null) {
                        // Edge goes from child (source) to parent (target)
                        edgeSet.add(`${node.id}-${parentId}`);
                    }
                }

                // Continue traversing children
                if (node.leftChild) traverseTree(node.leftChild);
                if (node.rightChild) traverseTree(node.rightChild);
            };
            
            traverseTree(tree.root);
        }

        return edgeSet;
    }, [tree, matchLiveStates, tournamentMetadata]);

    // Transform nodes for split view
    const positionedLayoutNodes = useMemo(() => {
        if (!tree || viewMode !== 'split') return layoutNodes;
        return transformNodesForSplitView(layoutNodes, branchMap, tree);
    }, [layoutNodes, viewMode, branchMap, tree]);

    // Base nodes without hover/select state - stable across hover/select changes
    const baseMatchNodes: Node[] = useMemo(() => {
        return positionedLayoutNodes
            .filter((node) => {
                if (node.id === 'pool') return false;
                const match = node.data?.match as any;
                return !match?.isBye;
            })
            .map((node) => {
                const matchId = Number(node.id);
                const match = node.data?.match as any;
                const schedule = schedules.get(matchId);
                const liveState = matchLiveStates.get(matchId);
                const matchRoundNumber = match?.roundNumber;
                const roundColor = matchRoundNumber ? getRoundColor(matchRoundNumber) : undefined;

                return {
                    ...node,
                    id: String(matchId), // Ensure consistent ID
                    data: {
                        match,
                        schedule,
                        liveState,
                        layoutMode: viewMode,
                        branchDirection: branchMap.get(matchId) || 'root',
                        roundColor,
                        theme,
                    },
                    draggable: false,
                };
            });
    }, [positionedLayoutNodes, schedules, matchLiveStates, viewMode, branchMap, theme]);

    // Add hover/select state to nodes - only recalculate when hover/select changes
    const matchNodes: Node[] = useMemo(() => {
        const hoveredChildrenIds = hoveredMatchId ? getHoveredChildrenIds(hoveredMatchId) : new Set<number>();

        return baseMatchNodes.map((node) => {
            const matchId = Number(node.id);
            const match = node.data?.match as any;
            const matchRoundNumber = match?.roundNumber;
            const isRoundHovered = hoveredRound !== null && matchRoundNumber === hoveredRound;
            const roundColor = matchRoundNumber ? getRoundColor(matchRoundNumber) : undefined;
            const isSelected = selectedMatchId === matchId;
            const isHovered = hoveredMatchId === matchId;
            const isChildHovered = hoveredChildrenIds.has(matchId);

            return {
                ...node,
                data: {
                    ...node.data,
                    roundHighlight: isRoundHovered ? roundColor : undefined,
                    isSelected,
                    isHovered,
                    isChildHovered,
                },
            };
        });
    }, [baseMatchNodes, hoveredRound, selectedMatchId, hoveredMatchId, getHoveredChildrenIds]);

    // Create round label nodes
    const roundLabelNodes = useMemo(
        () => createRoundLabelNodes(matchNodes, tree ?? undefined, viewMode, setHoveredRound),
        [matchNodes, tree, viewMode]
    );

    const nodes = useMemo(() => [...matchNodes, ...roundLabelNodes], [matchNodes, roundLabelNodes]);

    // Transform edges for split view - memoized to avoid re-render
    const edges = useMemo(() => {
        let processedEdges = layoutEdges;

        // Transform for split view
        if (viewMode === 'split' && tree?.root) {
            const rootId = String(tree.root.id);
            processedEdges = layoutEdges.map((edge) => {
                if (edge.target !== rootId) return edge;
                const branch = branchMap.get(Number(edge.source));
                if (branch === 'left') return { ...edge, targetHandle: 'input-left' };
                if (branch === 'right') return { ...edge, targetHandle: 'input-right' };
                return edge;
            });
        }

        // Add data attributes for CSS-based highlighting (no inline styles to avoid re-render)
        const hoveredChildrenIds = hoveredMatchId ? getHoveredChildrenIds(hoveredMatchId) : new Set<number>();

        return processedEdges.map((edge) => {
            const sourceId = Number(edge.source);
            const targetId = Number(edge.target);
            const isHighlighted = hoveredChildrenIds.has(sourceId) || hoveredChildrenIds.has(targetId) ||
                (hoveredMatchId && (sourceId === hoveredMatchId || targetId === hoveredMatchId));
            
            // Check if this edge is part of a winning path
            const edgeKey1 = `${edge.source}-${edge.target}`;
            const edgeKey2 = `${edge.target}-${edge.source}`;
            const isWinningPath = winningPathEdges.has(edgeKey1) || winningPathEdges.has(edgeKey2);

            const classNames = [
                isHighlighted ? 'edge-highlighted' : '',
                isWinningPath ? 'edge-winning-path' : '',
            ].filter(Boolean).join(' ');

            return {
                ...edge,
                data: {
                    ...edge.data,
                    isHighlighted,
                    isWinningPath,
                    hoveredMatchId: hoveredMatchId || null,
                },
                className: classNames,
            };
        });
    }, [layoutEdges, viewMode, tree, branchMap, hoveredMatchId, getHoveredChildrenIds, winningPathEdges]);

    const nodeTypes: NodeTypes = {
        match: PublicMatchNode as any,
        roundLabel: RoundLabelNode,
    };

    const handleSwitchView = useCallback(() => {
        setViewMode((prev) => (prev === 'horizontal' ? 'split' : 'horizontal'));
    }, []);
    
    // Memoize event handlers to prevent re-renders
    const handleNodeClick = useCallback((_event: any, node: any) => {
        const matchId = Number(node.id);
        if (!isNaN(matchId)) {
            setSelectedMatchId(matchId);
        }
    }, [setSelectedMatchId]);
    
    const handleNodeMouseEnter = useCallback((_event: any, node: any) => {
        const matchId = Number(node.id);
        if (!isNaN(matchId)) {
            setHoveredMatchId(matchId);
        }
    }, [setHoveredMatchId]);
    
    const handleNodeMouseLeave = useCallback(() => {
        setHoveredMatchId(null);
    }, [setHoveredMatchId]);
    
    const handleMove = useCallback((_: any, viewport: { x: number; y: number; zoom: number }) => {
        throttledSetViewport(viewport);
    }, [throttledSetViewport]);
    
    const handleMoveStart = useCallback((_: any, viewport: { x: number; y: number; zoom: number }) => {
        setViewport(viewport); // Immediate update for start
    }, []);
    
    const handleMoveEnd = useCallback((_: any, viewport: { x: number; y: number; zoom: number }) => {
        setViewport(viewport); // Immediate update for end
    }, []);
    
    // Cleanup timeout on unmount
    React.useEffect(() => {
        return () => {
            if (viewportTimeoutRef.current) {
                clearTimeout(viewportTimeoutRef.current);
            }
        };
    }, []);

    if (!tree) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-transparent">
                <div className="text-center">
                    <FaSpinner className="text-4xl animate-spin mx-auto mb-3" style={{ color: 'var(--color-brand-accent)' }} />
                    <p style={{ color: 'var(--color-brand-text-main)' }}>Đang tải cây nhánh đấu...</p>
                </div>
            </div>
        );
    }

    return (
        <div
            className="relative w-full h-full rounded-lg overflow-auto"
            style={{
                backgroundColor: theme === 'light'
                    ? '#f3f4f6' // gray-100 for light theme
                    : 'transparent',
            }}
        >
            {nodes.length === 0 ? (
                <div className="text-center py-20" style={{ color: 'var(--color-brand-text-muted)' }}>
                    Không có dữ liệu cây nhánh đấu để hiển thị
                </div>
            ) : (
                <>
                    <style>
                        {`
                            .react-flow__attribution {
                                display: none !important;
                            }
                            .react-flow__controls {
                                background: var(--color-brand-surface) !important;
                                backdrop-filter: blur(8px);
                                border: var(--border-width-theme) solid var(--color-brand-border-subtle) !important;
                                border-radius: var(--radius-theme) !important;
                            }
                            .react-flow__controls-button {
                                background: var(--color-brand-surface-soft) !important;
                                border-bottom: var(--border-width-theme) solid var(--color-brand-border-subtle) !important;
                                color: var(--color-brand-text-main) !important;
                                transition: all 0.2s ease !important;
                            }
                            .react-flow__controls-button svg {
                                fill: var(--color-brand-text-main) !important;
                                stroke: var(--color-brand-text-main) !important;
                            }
                            .react-flow__controls-button:hover {
                                background: var(--color-brand-accent-soft) !important;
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
                            .react-flow__controls-button:last-child {
                                border-bottom: none !important;
                            }
                            .react-flow__minimap {
                                background: var(--color-brand-surface) !important;
                                backdrop-filter: blur(8px);
                                border: var(--border-width-theme) solid var(--color-brand-border-subtle) !important;
                                border-radius: var(--radius-theme) !important;
                            }
                            .react-flow__minimap-mask {
                                fill: rgba(0, 0, 0, 0.3) !important;
                            }
                            .react-flow__edge-path {
                                stroke: var(--color-brand-border-subtle) !important;
                                stroke-width: 2px !important;
                                z-index: 10 !important;
                                transition: stroke-width 0.2s ease, stroke 0.2s ease, filter 0.2s ease !important;
                            }
                            .react-flow__edge.selected .react-flow__edge-path {
                                stroke: var(--color-brand-accent) !important;
                            }
                            /* Highlighted edge styles - using CSS for better performance */
                            .react-flow__edge.edge-highlighted .react-flow__edge-path {
                                stroke-width: 4px !important;
                                opacity: 1 !important;
                            }
                            [data-theme="light"] .react-flow__edge.edge-highlighted .react-flow__edge-path {
                                stroke: #3b82f6 !important; /* blue-500 */
                                filter: drop-shadow(0 0 4px rgba(59, 130, 246, 0.6)) !important;
                            }
                            [data-theme="moba"] .react-flow__edge.edge-highlighted .react-flow__edge-path {
                                stroke: #c8aa6e !important; /* gold */
                                filter: drop-shadow(0 0 6px rgba(200, 170, 110, 0.8)) !important;
                            }
                            [data-theme="cyber"] .react-flow__edge.edge-highlighted .react-flow__edge-path {
                                stroke: #d946ef !important; /* fuchsia-500 */
                                filter: drop-shadow(0 0 6px rgba(217, 70, 239, 0.8)) !important;
                            }
                            /* Winning path edge styles */
                            .react-flow__edge.edge-winning-path .react-flow__edge-path {
                                stroke-width: 4px !important;
                                opacity: 1 !important;
                                animation: winningPathPulse 2s ease-in-out infinite;
                            }
                            [data-theme="light"] .react-flow__edge.edge-winning-path .react-flow__edge-path {
                                stroke: #10b981 !important; /* green-500 */
                                filter: drop-shadow(0 0 6px rgba(16, 185, 129, 0.7)) !important;
                            }
                            [data-theme="moba"] .react-flow__edge.edge-winning-path .react-flow__edge-path {
                                stroke: #c8aa6e !important; /* gold */
                                filter: drop-shadow(0 0 8px rgba(200, 170, 110, 0.9)) !important;
                            }
                            [data-theme="cyber"] .react-flow__edge.edge-winning-path .react-flow__edge-path {
                                stroke: #fbbf24 !important; /* amber-400 */
                                filter: drop-shadow(0 0 8px rgba(251, 191, 36, 0.9)) !important;
                            }
                            @keyframes winningPathPulse {
                                0%, 100% {
                                    opacity: 1;
                                }
                                50% {
                                    opacity: 0.8;
                                }
                            }
                            .react-flow__background {
                                background: transparent !important;
                            }
                            /* Enhanced edge visibility for light theme */
                            [data-theme="light"] .react-flow__edge-path {
                                stroke: #6366f1 !important; /* indigo-500 - different from separator */
                                stroke-width: 2.5px !important;
                                opacity: 0.9 !important;
                            }
                            [data-theme="light"] .react-flow__edge.selected .react-flow__edge-path {
                                stroke: var(--color-brand-accent) !important;
                                stroke-width: 3px !important;
                            }
                            /* Enhanced edge visibility for moba theme */
                            [data-theme="moba"] .react-flow__edge-path {
                                stroke: rgba(34, 211, 238, 0.6) !important; /* cyan - different from gold separator */
                                stroke-width: 2px !important;
                                opacity: 0.8 !important;
                            }
                            /* Enhanced edge visibility for cyber theme */
                            [data-theme="cyber"] .react-flow__edge-path {
                                stroke: rgba(34, 211, 238, 0.7) !important; /* cyan - different from fuchsia separator */
                                stroke-width: 2px !important;
                                opacity: 0.8 !important;
                            }
                            /* Enhanced visibility for light theme */
                            [data-theme="light"] .react-flow__node {
                                filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.12));
                            }
                        `}
                    </style>
                    <ReactFlowProvider>
                        <ReactFlow
                            nodes={nodes}
                            edges={edges}
                            nodeTypes={nodeTypes}
                            connectionLineType={ConnectionLineType.SmoothStep}
                            fitView
                            fitViewOptions={{
                                padding: viewMode === 'split' ? 0.3 : 0.2, // More padding for split view
                                minZoom: 0.3,
                                maxZoom: 1.5,
                            }}
                            minZoom={0.3}
                            maxZoom={2}
                            panOnDrag
                            zoomOnScroll
                            className="bg-transparent"
                            nodesDraggable={false}
                            nodesConnectable={false}
                            elementsSelectable={false}
                            onNodeClick={handleNodeClick}
                            onNodeMouseEnter={handleNodeMouseEnter}
                            onNodeMouseLeave={handleNodeMouseLeave}
                            onMove={handleMove}
                            onMoveStart={handleMoveStart}
                            onMoveEnd={handleMoveEnd}
                        >
                            <Background
                                color={theme === 'light'
                                    ? '#d1d5db' // gray-300 for light theme
                                    : 'var(--color-brand-border-subtle)'}
                                gap={20}
                                size={1}
                                style={{
                                    opacity: theme === 'light'
                                        ? 0.25 // More visible for light theme
                                        : 0.15,
                                    backgroundColor: 'transparent',
                                }}
                            />
                            <Controls />
                            <MiniMap
                                nodeColor={(node) => {
                                    if (node.type === 'roundLabel') return '#af69ee';
                                    return '#cd5c5c';
                                }}
                                maskColor="rgba(0, 0, 0, 0.4)"
                            />
                            {/* View Mode Button - góc dưới bên trái, cùng với Controls */}
                            <Panel position="bottom-left">
                                <button
                                    type="button"
                                    onClick={handleSwitchView}
                                    aria-label={`Chuyển chế độ hiển thị: ${viewMode === 'horizontal' ? 'Đối xứng' : 'Chuẩn'}`}
                                    title={`Chế độ: ${viewMode === 'horizontal' ? 'Chuẩn' : 'Đối xứng'}`}
                                    className="w-7 h-7 flex items-center justify-center bg-brand-surface-soft border border-theme text-brand-text-main hover:bg-brand-surface hover:border-brand-accent transition ml-7 rounded-theme"
                                >
                                    {viewMode === 'horizontal' ? (
                                        <MdViewColumn className="w-5 h-5" style={{ color: 'inherit' }} />
                                    ) : (
                                        <MdViewModule className="w-5 h-5" style={{ color: 'inherit' }} />
                                    )}
                                </button>
                            </Panel>
                        </ReactFlow>
                    </ReactFlowProvider>
                </>
            )}
        </div>
    );
};


export default PublicBracketTreeCanvas;
