import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import type { PublicBracketTree, PublicSchedule, MatchLiveState, BracketPublishStatus, PublicBracketTreeNode } from '../types/publicBracket.types';
import publicBracketService from '../services/publicBracketService';
import {
    connectPublicBracketWebSocket,
    subscribeToTournamentMatches,
    disconnectPublicBracketWebSocket,
    type MatchUpdateMessage
} from '../services/publicBracketWebSocket';

type PublicBracketContextValue = {
    // State
    tournamentId: string | null;
    loading: boolean;
    bracketTree: PublicBracketTree | null;
    schedules: Map<number, PublicSchedule>;
    matchLiveStates: Map<number, MatchLiveState>;
    isBracketPublished: boolean;
    selectedMatchId: number | null;
    hoveredMatchId: number | null;
    isSidebarCollapsed: boolean;

    // Tournament metadata
    tournamentMetadata: BracketPublishStatus | null;

    // Actions
    setSelectedMatchId: (matchId: number | null) => void;
    setHoveredMatchId: (matchId: number | null) => void;
    setIsSidebarCollapsed: (collapsed: boolean) => void;
    updateMatchLiveState: (matchId: number, state: Partial<MatchLiveState>) => void;
    loadBracketData: (tournamentId: string) => Promise<void>;
};

const PublicBracketContext = createContext<PublicBracketContextValue | undefined>(undefined);

type PublicBracketProviderProps = {
    children: ReactNode;
    tournamentId?: string;
};

export const PublicBracketProvider: React.FC<PublicBracketProviderProps> = ({ children, tournamentId: propTournamentId }) => {
    const [tournamentId, setTournamentId] = useState<string | null>(propTournamentId ?? null);
    const [loading, setLoading] = useState(true);
    const [bracketTree, setBracketTree] = useState<PublicBracketTree | null>(null);
    const [schedules, setSchedules] = useState<Map<number, PublicSchedule>>(new Map());
    const [matchLiveStates, setMatchLiveStates] = useState<Map<number, MatchLiveState>>(new Map());
    const [isBracketPublished, setIsBracketPublished] = useState(false);
    const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
    const [hoveredMatchId, setHoveredMatchId] = useState<number | null>(null);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [tournamentMetadata, setTournamentMetadata] = useState<BracketPublishStatus | null>(null);

    // Load bracket data - new flow: metadata first, then load tree/schedules based on status
    const loadBracketData = useCallback(async (id: string) => {
        console.log('loadBracketData called with id:', id);
        setLoading(true);
        setTournamentId(id);

        let publishStatus: { isBracketPublished: boolean } | null = null;

        try {
            // Step 1: Get publish status (metadata) - includes tournament info
            console.log('Step 1: Getting publish status with tournament metadata...');
            const status = await publicBracketService.getBracketPublishStatus(id);
            console.log('Publish status received:', status);
            console.log('isBracketPublished:', status.isBracketPublished);
            console.log('isSchedulePublished:', status.isSchedulePublished);
            console.log('Tournament name:', status.tournamentName);
            console.log('Tournament status:', status.tournamentStatus);

            publishStatus = status;

            // Set metadata and publish status immediately
            setTournamentMetadata(status);
            setIsBracketPublished(status.isBracketPublished);
            console.log('setIsBracketPublished called with:', status.isBracketPublished);

            // Step 2: Load bracket tree if published
            if (status.isBracketPublished) {
                console.log('Step 2: Loading bracket tree...');
                const tree = await publicBracketService.loadBracketTree(id);
                setBracketTree(tree);
                console.log('Bracket tree loaded:', tree ? 'success' : 'null');
            } else {
                console.log('Bracket not published, skipping tree load');
                setBracketTree(null);
            }

            // Step 3: Load schedules if published
            if (status.isSchedulePublished) {
                console.log('Step 3: Loading schedules...');
                const scheduleMap = await publicBracketService.loadSchedules(id);
                setSchedules(scheduleMap);
                console.log('Schedules loaded:', scheduleMap.size);
            } else {
                console.log('Schedule not published, skipping schedule load');
                setSchedules(new Map());
            }

            // Final state check before setting loading to false
            console.log('Final state before setting loading=false:', {
                isBracketPublished: status.isBracketPublished,
                hasBracketTree: status.isBracketPublished ? 'will be set' : 'null',
            });
        } catch (error) {
            console.error('Failed to load bracket data:', error);
            setIsBracketPublished(false);
            setBracketTree(null);
            setSchedules(new Map());
            setTournamentMetadata(null);
        } finally {
            console.log('Setting loading to false. isBracketPublished should be:', publishStatus?.isBracketPublished ?? 'false (error)');
            setLoading(false);
        }
    }, []);

    // Update match live state
    const updateMatchLiveState = useCallback((matchId: number, state: Partial<MatchLiveState>) => {
        setMatchLiveStates((prev) => {
            const newMap = new Map(prev);
            const existing = newMap.get(matchId) || {};
            newMap.set(matchId, { ...existing, ...state });
            return newMap;
        });
    }, []);

    // Load data when tournamentId changes
    useEffect(() => {
        console.log('useEffect triggered, propTournamentId:', propTournamentId);
        if (propTournamentId) {
            console.log('Loading bracket data for tournament:', propTournamentId);
            loadBracketData(propTournamentId).catch((error) => {
                console.error('Error in loadBracketData:', error);
            });
        } else {
            // If no tournamentId provided, set loading to false
            console.log('No tournamentId provided, setting loading to false');
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [propTournamentId]); // loadBracketData is stable (useCallback with empty deps)

    // Helper function to update a match in the bracket tree (immutable update)
    // Match update from WebSocket doesn't include children, so we preserve existing children
    const updateMatchInTree = useCallback((tree: PublicBracketTree | null, matchId: number, matchUpdate: Omit<PublicBracketTreeNode, 'leftChild' | 'rightChild'>): PublicBracketTree | null => {
        if (!tree) return null;

        const updateNode = (node: PublicBracketTreeNode | undefined): PublicBracketTreeNode | null => {
            if (!node) return null;

            // If this is the match to update, merge update data with existing children (trust backend for all fields except children)
            if (node.id === matchId) {
                return {
                    ...matchUpdate, // All fields from backend (trust completely)
                    leftChild: node.leftChild, // Preserve existing children
                    rightChild: node.rightChild, // Preserve existing children
                };
            }

            // Recursively update children
            const updatedLeft = node.leftChild ? updateNode(node.leftChild) : null;
            const updatedRight = node.rightChild ? updateNode(node.rightChild) : null;

            // If children changed, create new node
            if (updatedLeft !== node.leftChild || updatedRight !== node.rightChild) {
                return {
                    ...node,
                    leftChild: updatedLeft || undefined,
                    rightChild: updatedRight || undefined,
                };
            }

            return node;
        };

        const updatedRoot = updateNode(tree.root);
        if (!updatedRoot) return null;

        return {
            ...tree,
            root: updatedRoot,
        };
    }, []);

    // WebSocket: Connect and subscribe to match updates
    useEffect(() => {
        if (!isBracketPublished || !tournamentId) {
            return;
        }

        console.log('[PublicBracketContext] Connecting to WebSocket for tournament:', tournamentId);

        // Connect WebSocket
        connectPublicBracketWebSocket();

        // Subscribe to match updates
        const unsubscribe = subscribeToTournamentMatches(Number(tournamentId), (update: MatchUpdateMessage) => {
            console.log('[PublicBracketContext] Received match update:', update);

            // Trust backend completely - update match in tree with full match data
            setBracketTree((prevTree) => {
                if (!prevTree) return null;
                return updateMatchInTree(prevTree, update.match.id, update.match);
            });

            // Also update matchLiveStates for immediate UI updates
            setMatchLiveStates((prev) => {
                const newMap = new Map(prev);
                newMap.set(update.match.id, {
                    scoreA: update.match.scoreA ?? null,
                    scoreB: update.match.scoreB ?? null,
                    state: update.match.state,
                    winnerId: update.match.winnerId ?? null,
                    finishType: update.match.finishType ?? null,
                });
                return newMap;
            });
        });

        // Cleanup: unsubscribe on unmount or when tournamentId changes
        return () => {
            console.log('[PublicBracketContext] Unsubscribing from WebSocket for tournament:', tournamentId);
            unsubscribe();
        };
    }, [isBracketPublished, tournamentId, updateMatchInTree]);

    // Cleanup WebSocket on unmount
    useEffect(() => {
        return () => {
            console.log('[PublicBracketContext] Cleaning up WebSocket');
            disconnectPublicBracketWebSocket();
        };
    }, []);

    const value = useMemo(
        () => ({
            tournamentId,
            loading,
            bracketTree,
            schedules,
            matchLiveStates,
            isBracketPublished,
            selectedMatchId,
            hoveredMatchId,
            isSidebarCollapsed,
            tournamentMetadata,
            setSelectedMatchId,
            setHoveredMatchId,
            setIsSidebarCollapsed,
            updateMatchLiveState,
            loadBracketData,
        }),
        [
            tournamentId,
            loading,
            bracketTree,
            schedules,
            matchLiveStates,
            isBracketPublished,
            selectedMatchId,
            hoveredMatchId,
            isSidebarCollapsed,
            tournamentMetadata,
            updateMatchLiveState,
            loadBracketData,
        ]
    );

    return <PublicBracketContext.Provider value={value}>{children}</PublicBracketContext.Provider>;
};

export const usePublicBracket = () => {
    const context = useContext(PublicBracketContext);
    if (context === undefined) {
        throw new Error('usePublicBracket must be used within a PublicBracketProvider');
    }
    return context;
};
