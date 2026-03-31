import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import { BracketSnapshot, HistoryAction } from '../types';
import { Schedule } from '../types/schedule.types';
import { useBracket } from './BracketContext';

// CONTEXT TYPE
type HistoryState = {
    past: { snapshot: BracketSnapshot; action: HistoryAction }[];
    present: BracketSnapshot | null;
    future: { snapshot: BracketSnapshot; action: HistoryAction }[];
};

// CONTEXT TYPE
type HistoryContextValue = {
    // trạng thái
    actions: HistoryAction[];
    canUndo: boolean;
    canRedo: boolean;

    // hàm xử lý
    push: (
        action: HistoryAction,
        snapshot: BracketSnapshot,
        previousSnapshot?: BracketSnapshot
    ) => void;
    undo: () => void;
    redo: () => void;
    clear: () => void;
};

// tạo context
const HistoryContext = createContext<HistoryContextValue | undefined>(undefined);

// provider
export const HistoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // truy cập BracketContext để restore state
    const { setTree, setPoolTeams, setSchedules } = useBracket();

    const mapSchedules = useCallback((entries: BracketSnapshot['schedules']) => {
        const next = new Map<number, Schedule>();
        entries.forEach((schedule) => {
            next.set(schedule.matchId, { ...schedule });
        });
        return next;
    }, []);

    // trạng thái
    const [history, setHistory] = useState<HistoryState>({
        past: [],
        present: null,
        future: [],
    });

    // tính toán
    const actions = useMemo(() => {
        return [...history.past.map((h) => h.action)].reverse(); // Newest first
    }, [history.past]);

    const canUndo = history.past.length > 0;
    const canRedo = history.future.length > 0;

    // hàm xử lý

    const push = useCallback(
        (
            action: HistoryAction,
            snapshot: BracketSnapshot,
            previousSnapshot?: BracketSnapshot
        ) => {
            setHistory((prev) => {
                const past = [...prev.past];

                if (prev.present) {
                    past.push({ snapshot: prev.present, action });
                } else if (previousSnapshot) {
                    past.push({ snapshot: previousSnapshot, action });
                }

                return {
                    past,
                    present: snapshot,
                    future: [], // clear future khi có action mới
                };
            });
        },
        []
    );

    const undo = useCallback(() => {
        setHistory((prev) => {
            if (prev.past.length === 0) return prev;

            const previous = prev.past[prev.past.length - 1];
            const newPast = prev.past.slice(0, prev.past.length - 1);

            // restore state
            setTree(previous.snapshot.tree);
            setPoolTeams(previous.snapshot.poolTeams);
            setSchedules(mapSchedules(previous.snapshot.schedules));

            return {
                past: newPast,
                present: previous.snapshot,
                future: prev.present
                    ? [{ snapshot: prev.present, action: previous.action }, ...prev.future]
                    : prev.future,
            };
        });
    }, [setTree, setPoolTeams, setSchedules, mapSchedules]);

    const redo = useCallback(() => {
        setHistory((prev) => {
            if (prev.future.length === 0) return prev;

            const next = prev.future[0];
            const newFuture = prev.future.slice(1);

            // restore state
            setTree(next.snapshot.tree);
            setPoolTeams(next.snapshot.poolTeams);
            setSchedules(mapSchedules(next.snapshot.schedules));

            return {
                past: prev.present
                    ? [...prev.past, { snapshot: prev.present, action: next.action }]
                    : prev.past,
                present: next.snapshot,
                future: newFuture,
            };
        });
    }, [setTree, setPoolTeams, setSchedules, mapSchedules]);

    const clear = useCallback(() => {
        setHistory({
            past: [],
            present: null,
            future: [],
        });
    }, []);

    // tính toán giá trị
    const value = useMemo(
        () => ({
            actions,
            canUndo,
            canRedo,
            push,
            undo,
            redo,
            clear,
        }),
        [actions, canUndo, canRedo, push, undo, redo, clear]
    );

    return <HistoryContext.Provider value={value}>{children}</HistoryContext.Provider>;
};

// hook
export const useHistory = () => {
    const context = useContext(HistoryContext);
    if (!context) {
        throw new Error('useHistory must be used within HistoryProvider');
    }
    return context;
};