import React from "react";
import { Spinner } from "../../../../components/ui/loading/Spinner";

interface DeleteConfirmationModalProps {
    isOpen: boolean;
    tournamentTitle: string;
    onConfirm: () => void;
    onCancel: () => void;
    isDeleting?: boolean;
}

const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
    isOpen,
    tournamentTitle,
    onConfirm,
    onCancel,
    isDeleting = false
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 flex items-center justify-center z-[9999] pointer-events-none">
            {/* Modal Content */}
            <div className="bg-brand-surface rounded-lg p-6 max-w-md w-full mx-4 shadow-2xl border border-brand-border pointer-events-auto">
                <h3 className="text-xl font-bold text-brand-text-main mb-4">
                    Xác nhận xóa giải đấu
                </h3>
                <p className="text-brand-text-muted mb-6">
                    Bạn có chắc chắn muốn xóa giải đấu{" "}
                    <span className="font-semibold text-brand-text-main">"{tournamentTitle}"</span>?
                    <br />
                    <span className="text-red-600 dark:text-red-400 font-medium">Hành động này không thể hoàn tác!</span>
                </p>
                <div className="flex gap-3 justify-end">
                    <button
                        onClick={onCancel}
                        disabled={isDeleting}
                        className="px-4 py-2 bg-brand-surface-soft hover:bg-brand-surface-hover text-brand-text-main font-semibold rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-brand-border"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isDeleting}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white font-semibold rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {isDeleting && <Spinner size="sm" />}
                        {isDeleting ? "Đang xóa..." : "Xóa"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeleteConfirmationModal;
