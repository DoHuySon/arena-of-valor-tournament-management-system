import { useState, useMemo } from 'react';

interface UsePaginationOptions {
    initialPage?: number;
    itemsPerPage?: number;
}

interface UsePaginationReturn<T> {
    currentPage: number;
    totalPages: number;
    paginatedItems: T[];
    setCurrentPage: (page: number) => void;
    nextPage: () => void;
    prevPage: () => void;
    goToPage: (page: number) => void;
    resetPage: () => void;
}

export const usePagination = <T,>(
    items: T[],
    options: UsePaginationOptions = {}
): UsePaginationReturn<T> => {
    const { initialPage = 1, itemsPerPage = 6 } = options;
    const [currentPage, setCurrentPage] = useState(initialPage);

    const totalPages = Math.ceil(items.length / itemsPerPage);

    const paginatedItems = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return items.slice(startIndex, endIndex);
    }, [items, currentPage, itemsPerPage]);

    const goToPage = (page: number) => {
        const validPage = Math.max(1, Math.min(page, totalPages));
        setCurrentPage(validPage);
    };

    const nextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(prev => prev + 1);
        }
    };

    const prevPage = () => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1);
        }
    };

    const resetPage = () => {
        setCurrentPage(initialPage);
    };

    return {
        currentPage,
        totalPages,
        paginatedItems,
        setCurrentPage,
        nextPage,
        prevPage,
        goToPage,
        resetPage
    };
};
