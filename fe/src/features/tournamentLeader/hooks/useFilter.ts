import { useState, useCallback } from 'react';

interface UseFilterOptions {
    initialSeasons?: number[];
    initialStatuses?: string[];
    initialSearch?: string;
}

interface UseFilterReturn {
    selectedSeasons: number[];
    selectedStatuses: string[];
    search: string;
    isSeasonDropdownOpen: boolean;
    isStatusDropdownOpen: boolean;
    setSearch: (value: string) => void;
    setSelectedSeasons: (value: number[] | ((prev: number[]) => number[])) => void;
    toggleSeason: (seasonId: number) => void;
    toggleStatus: (status: string) => void;
    selectAllSeasons: (seasonIds: number[]) => void;
    selectAllStatuses: (statuses: string[]) => void;
    clearFilters: () => void;
    setIsSeasonDropdownOpen: (value: boolean) => void;
    setIsStatusDropdownOpen: (value: boolean) => void;
    filterItems: <T>(items: T[], filterFn: (item: T) => boolean) => T[];
}

export const useFilter = (options: UseFilterOptions = {}): UseFilterReturn => {
    const {
        initialSeasons = [],
        initialStatuses = [],
        initialSearch = ''
    } = options;

    const [selectedSeasons, setSelectedSeasons] = useState<number[]>(initialSeasons);
    const [selectedStatuses, setSelectedStatuses] = useState<string[]>(initialStatuses);
    const [search, setSearch] = useState(initialSearch);
    const [isSeasonDropdownOpen, setIsSeasonDropdownOpen] = useState(false);
    const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);

    const toggleSeason = useCallback((seasonId: number) => {
        setSelectedSeasons(prev =>
            prev.includes(seasonId)
                ? prev.filter(id => id !== seasonId)
                : [...prev, seasonId]
        );
    }, []);

    const toggleStatus = useCallback((status: string) => {
        setSelectedStatuses(prev =>
            prev.includes(status)
                ? prev.filter(s => s !== status)
                : [...prev, status]
        );
    }, []);

    const selectAllSeasons = useCallback((seasonIds: number[]) => {
        setSelectedSeasons(prev =>
            prev.length === seasonIds.length ? [] : seasonIds
        );
    }, []);

    const selectAllStatuses = useCallback((statuses: string[]) => {
        setSelectedStatuses(prev =>
            prev.length === statuses.length ? [] : statuses
        );
    }, []);

    const clearFilters = useCallback(() => {
        setSelectedSeasons([]);
        setSelectedStatuses([]);
        setSearch('');
    }, []);

    const filterItems = useCallback(<T,>(items: T[], filterFn: (item: T) => boolean): T[] => {
        return items.filter(filterFn);
    }, []);

    return {
        selectedSeasons,
        selectedStatuses,
        search,
        isSeasonDropdownOpen,
        isStatusDropdownOpen,
        setSearch,
        setSelectedSeasons,
        toggleSeason,
        toggleStatus,
        selectAllSeasons,
        selectAllStatuses,
        clearFilters,
        setIsSeasonDropdownOpen,
        setIsStatusDropdownOpen,
        filterItems
    };
};
