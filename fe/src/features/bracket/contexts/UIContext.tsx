
import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import { HighlightEffect } from '../types';

type ValidationHighlight = 'error' | 'warning';

type UIContextValue = {
    selectedMatch: number | null;
    highlights: HighlightEffect[];
    validationHighlights: Record<number, ValidationHighlight>;
    isNavigatorCollapsed: boolean;
    hoveredValidationType: ValidationHighlight | null; // Track hovered error/warning type

    selectMatch: (matchId: number | null) => void;
    addHighlight: (
        matchId: number,
        teamKey: 'A' | 'B' | undefined,
        color: 'blue' | 'green' | 'yellow'
    ) => void;
    removeHighlight: (id: string) => void;
    clearHighlights: () => void;
    setValidationHighlights: (highlights: Record<number, ValidationHighlight>) => void;
    setHoveredValidationType: (type: ValidationHighlight | null) => void;
    toggleNavigator: () => void;
};

const UIContext = createContext<UIContextValue | undefined>(undefined);

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [selectedMatch, setSelectedMatch] = useState<number | null>(null);
    const [highlights, setHighlights] = useState<HighlightEffect[]>([]);
    const [validationHighlights, setValidationHighlightsState] = useState<
        Record<number, ValidationHighlight>
    >({});
    const [isNavigatorCollapsed, setIsNavigatorCollapsed] = useState(false);
    const [hoveredValidationType, setHoveredValidationTypeState] = useState<ValidationHighlight | null>(null);

    const selectMatch = useCallback((matchId: number | null) => {
        setSelectedMatch(matchId);
    }, []);

    const addHighlight = useCallback(
        (matchId: number, teamKey: 'A' | 'B' | undefined, color: 'blue' | 'green' | 'yellow') => {
            const id = `${matchId}-${teamKey || 'match'}-${Date.now()}`;
            const newHighlight: HighlightEffect = {
                id,
                matchId,
                teamKey,
                color,
                timestamp: Date.now(),
            };

            setHighlights((prev) => [...prev, newHighlight]);

            setTimeout(() => {
                setHighlights((prev) => prev.filter((h) => h.id !== id));
            }, 2000);
        },
        []
    );

    const removeHighlight = useCallback((id: string) => {
        setHighlights((prev) => prev.filter((h) => h.id !== id));
    }, []);

    const clearHighlights = useCallback(() => {
        setHighlights([]);
    }, []);

    const setValidationHighlights = useCallback(
        (newHighlights: Record<number, ValidationHighlight>) => {
            setValidationHighlightsState(newHighlights);
        },
        []
    );

    const setHoveredValidationType = useCallback((type: ValidationHighlight | null) => {
        setHoveredValidationTypeState(type);
    }, []);

    const toggleNavigator = useCallback(() => {
        setIsNavigatorCollapsed((prev) => !prev);
    }, []);

    const value = useMemo(
        () => ({
            selectedMatch,
            highlights,
            validationHighlights,
            isNavigatorCollapsed,
            hoveredValidationType,
            selectMatch,
            addHighlight,
            removeHighlight,
            clearHighlights,
            setValidationHighlights,
            setHoveredValidationType,
            toggleNavigator,
        }),
        [
            selectedMatch,
            highlights,
            validationHighlights,
            isNavigatorCollapsed,
            hoveredValidationType,
            selectMatch,
            addHighlight,
            removeHighlight,
            clearHighlights,
            setValidationHighlights,
            setHoveredValidationType,
            toggleNavigator,
        ]
    );

    return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
};

export const useUI = () => {
    const context = useContext(UIContext);
    if (!context) {
        throw new Error('useUI must be used within UIProvider');
    }
    return context;
};