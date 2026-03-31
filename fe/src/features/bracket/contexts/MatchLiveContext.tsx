import React, { createContext, useContext, useState, useEffect } from 'react';
import { subscribeMatchLive, connectBracketWebSocket, MatchResultEvent } from '../utils/bracketWebSocket';
import { useAuth } from '../../../context/AuthContext';
import { MatchState, MatchFinishType } from '../types';

type MatchLiveState = {
    scoreA?: number | null;
    scoreB?: number | null;
    state?: MatchState;
    winnerId?: number | null;
    finishType?: MatchFinishType | null;
    errors?: string[] | null;
    warnings?: string[] | null;
};

type MatchLiveContextValue = {
    matchLiveStates: Record<number, MatchLiveState>;
};

const MatchLiveContext = createContext<MatchLiveContextValue | undefined>(undefined);

export const MatchLiveProvider: React.FC<{ tournamentId: number; children: React.ReactNode }> = ({
    tournamentId,
    children,
}) => {
    const { user } = useAuth();
    const [matchLiveStates, setMatchLiveStates] = useState<Record<number, MatchLiveState>>({});

    // WebSocket connection & subscription for match live updates
    useEffect(() => {
        if (!tournamentId || !user?.id) return;

        console.log('[MatchLiveContext] Setting up WebSocket for tournamentId:', tournamentId);
        // Connect WebSocket once per tournament
        connectBracketWebSocket(user.id.toString());

        // Queue-based debouncing for match live updates
        const pendingMatchUpdates = new Map<number, MatchResultEvent>();
        let flushTimeout: ReturnType<typeof setTimeout> | null = null;

        const flushMatchUpdates = () => {
            if (pendingMatchUpdates.size === 0) return;

            const updates = Array.from(pendingMatchUpdates.values());
            console.log('[MatchLiveContext] Flushing', updates.length, 'match updates:', updates.map(u => u.id));
            pendingMatchUpdates.clear();

            // Batch apply all pending match updates
            setMatchLiveStates((prev) => {
                const next = { ...prev };
                updates.forEach((event) => {
                    const prevState = next[event.id] || {};
                    const nextState: MatchLiveState = {
                        ...prevState,
                        scoreA: event.scoreA ?? prevState.scoreA ?? null,
                        scoreB: event.scoreB ?? prevState.scoreB ?? null,
                        state: (event.status as MatchState) ?? prevState.state,
                        winnerId: event.winnerId ?? prevState.winnerId ?? null,
                        finishType: (event.finishType as MatchFinishType) ?? prevState.finishType ?? null,
                        errors: event.errors ?? prevState.errors ?? null,
                        warnings: event.warnings ?? prevState.warnings ?? null,
                    };
                    next[event.id] = nextState;
                });
                return next;
            });
        };

        const unsubscribeMatchLive = subscribeMatchLive(tournamentId, (event: MatchResultEvent) => {
            console.log('[MatchLiveContext] Queuing match update:', event.id, event);
            // Queue match update instead of applying immediately
            pendingMatchUpdates.set(event.id, event);

            // Debounce flush: clear existing timeout and schedule new one
            if (flushTimeout) clearTimeout(flushTimeout);
            flushTimeout = setTimeout(() => {
                flushMatchUpdates();
                flushTimeout = null;
            }, 2000); // Batch updates every 2 seconds
        });

        return () => {
            unsubscribeMatchLive();
            // Clean up pending updates and timeout on unmount
            if (flushTimeout) clearTimeout(flushTimeout);
            pendingMatchUpdates.clear();
        };
    }, [tournamentId, user?.id]);

    const value: MatchLiveContextValue = {
        matchLiveStates,
    };

    return <MatchLiveContext.Provider value={value}>{children}</MatchLiveContext.Provider>;
};

export const useMatchLive = () => {
    const context = useContext(MatchLiveContext);
    if (!context) {
        throw new Error('useMatchLive must be used within MatchLiveProvider');
    }
    return context;
};
