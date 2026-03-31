import React from 'react';

interface ConfirmLeaveTeamModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    oldTeamName: string;
    newTeamName: string;
    isLoading?: boolean;
}

export const ConfirmLeaveTeamModal: React.FC<ConfirmLeaveTeamModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    oldTeamName,
    newTeamName,
    isLoading = false
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 max-w-md w-full mx-4 border border-white/10 shadow-2xl">
                {/* Icon */}
                <div className="flex justify-center mb-4">
                    <div className="w-16 h-16 rounded-full bg-orange-500/20 flex items-center justify-center">
                        <svg className="w-8 h-8 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                </div>

                {/* Title */}
                <h3 className="text-xl font-bold text-white text-center mb-2">
                    Xác nhận rời đội
                </h3>

                {/* Message */}
                <div className="text-center text-gray-300 mb-6 space-y-3">
                    <p>
                        Bạn hiện đang là thành viên của đội <span className="font-semibold text-white">{oldTeamName}</span>
                    </p>
                    <p>
                        Bạn có muốn rời đội này để tham gia đội <span className="font-semibold text-white">{newTeamName}</span> không?
                    </p>
                    <p className="text-sm text-orange-300">
                        ⚠️ Hành động này không thể hoàn tác!
                    </p>
                </div>

                {/* Buttons */}
                <div className="flex space-x-3">
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        className="flex-1 px-4 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="flex-1 px-4 py-3 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isLoading ? 'Đang xử lý...' : 'Xác nhận rời đội'}
                    </button>
                </div>
            </div>
        </div>
    );
};
