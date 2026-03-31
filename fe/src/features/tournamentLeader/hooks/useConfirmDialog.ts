import { useState, useCallback } from 'react';

interface UseConfirmDialogReturn<T = any> {
    isOpen: boolean;
    data: T | null;
    openConfirm: (data: T) => void;
    closeConfirm: () => void;
    confirmAction: (callback: () => void | Promise<void>) => Promise<void>;
}

export const useConfirmDialog = <T = any>(): UseConfirmDialogReturn<T> => {
    const [isOpen, setIsOpen] = useState(false);
    const [data, setData] = useState<T | null>(null);

    const openConfirm = useCallback((confirmData: T) => {
        setData(confirmData);
        setIsOpen(true);
    }, []);

    const closeConfirm = useCallback(() => {
        setIsOpen(false);
        setData(null);
    }, []);

    const confirmAction = useCallback(async (callback: () => void | Promise<void>) => {
        await callback();
        closeConfirm();
    }, [closeConfirm]);

    return {
        isOpen,
        data,
        openConfirm,
        closeConfirm,
        confirmAction
    };
};
