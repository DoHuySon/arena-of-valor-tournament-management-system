import React, { useState } from "react";
import { FiMail, FiPhone, FiUser, FiCheckCircle, FiXCircle, FiAlertCircle, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";
import { TournamentReferee, tournamentRefereeAPI } from "../../../../api/tournamentRefereeAPI";

interface RefereesTableProps {
    referees: TournamentReferee[];
    isLoading: boolean;
    tournamentId: number;
    onRefereesChange: () => void;
    readOnly?: boolean;
}

interface ConfirmModalProps {
    isOpen: boolean;
    referee: TournamentReferee | null;
    activeMatchCount: number;
    isLoading: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

interface ConfirmReactivateModalProps {
    isOpen: boolean;
    referee: TournamentReferee | null;
    isLoading: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

// Modal xác nhận kích hoạt lại
const ConfirmReactivateModal: React.FC<ConfirmReactivateModalProps> = ({ isOpen, referee, isLoading, onConfirm, onCancel }) => {
    if (!isOpen || !referee) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={onCancel}
            />
            
            {/* Modal Content */}
            <div className="relative bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 rounded-2xl shadow-2xl max-w-md w-full animate-fadeIn">
                {/* Header */}
                <div className="p-6 border-b border-gray-200 dark:border-white/10">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                        Xác nhận kích hoạt lại trọng tài
                    </h3>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                    <p className="text-gray-600 dark:text-gray-400">
                        Bạn có chắc chắn muốn kích hoạt lại trọng tài <strong className="text-gray-900 dark:text-white">{referee.name}</strong>?
                    </p>
                    
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                        <p className="text-sm text-green-800 dark:text-green-200">
                            Trọng tài sẽ được chuyển sang trạng thái hoạt động và có thể được phân công vào các trận đấu.
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-white/10">
                    <button
                        onClick={onCancel}
                        disabled={isLoading}
                        className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 transition-colors disabled:opacity-50"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                        {isLoading ? (
                            <>
                                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                                Đang xử lý...
                            </>
                        ) : (
                            'Xác nhận kích hoạt lại'
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

// Modal xác nhận vô hiệu hóa
const ConfirmRemoveModal: React.FC<ConfirmModalProps> = ({ isOpen, referee, activeMatchCount, isLoading, onConfirm, onCancel }) => {
    if (!isOpen || !referee) return null;

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={onCancel}
            />
            
            {/* Modal Content */}
            <div className="relative bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 rounded-2xl shadow-2xl max-w-md w-full animate-fadeIn">
                {/* Header */}
                <div className="p-6 border-b border-gray-200 dark:border-white/10">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                        Xác nhận vô hiệu hóa trọng tài
                    </h3>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                    <p className="text-gray-600 dark:text-gray-400">
                        Bạn có chắc chắn muốn vô hiệu hóa trọng tài <strong className="text-gray-900 dark:text-white">{referee.name}</strong>?
                    </p>
                    
                    {activeMatchCount > 0 && (
                        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                            <p className="text-sm text-yellow-800 dark:text-yellow-200">
                                ⚠️ Trọng tài đang được phân công cho {activeMatchCount} trận đấu chưa hoàn thành.
                            </p>
                        </div>
                    )}
                    {activeMatchCount === 0 && (
                        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                            <p className="text-sm text-blue-700 dark:text-blue-300">
                                ℹ️ Trọng tài chưa được phân công vào trận đấu nào.
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-white/10">
                    <button
                        onClick={onCancel}
                        disabled={isLoading}
                        className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-white/5 border border-gray-300 dark:border-white/10 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 transition-colors disabled:opacity-50"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                        {isLoading ? (
                            <>
                                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                </svg>
                                Đang xử lý...
                            </>
                        ) : (
                            'Xác nhận vô hiệu hóa'
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

const statusConfig = {
    ACTIVE: {
        label: "Hoạt động",
        icon: FiCheckCircle,
        className: "text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400"
    },
    INACTIVE: {
        label: "Chưa kích hoạt",
        icon: FiAlertCircle,
        className: "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400"
    },
    DISABLED: {
        label: "Vô hiệu hóa",
        icon: FiXCircle,
        className: "text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400"
    }
};

const RefereesTable: React.FC<RefereesTableProps> = ({ referees, isLoading, tournamentId, onRefereesChange, readOnly = false }) => {
    const [removingReferee, setRemovingReferee] = useState<TournamentReferee | null>(null);
    const [activeMatchCount, setActiveMatchCount] = useState(0);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [reactivatingReferee, setReactivatingReferee] = useState<TournamentReferee | null>(null);
    const [isReactivateModalOpen, setIsReactivateModalOpen] = useState(false);
    const [isReactivating, setIsReactivating] = useState(false);

    const handleShowConfirmModal = async (referee: TournamentReferee) => {
        try {
            setRemovingReferee(referee);
            setIsModalOpen(true);
            
            // Lấy TẤT CẢ các trận được phân công
            try {
                const response = await tournamentRefereeAPI.getActiveMatchesByReferee(tournamentId, referee.id);
                // Chỉ đếm các trận CHƯA có winner (chưa hoàn thành)
                const upcomingMatchesCount = response.data?.filter(match => !match.hasWinner).length || 0;
                setActiveMatchCount(upcomingMatchesCount);
            } catch (error: any) {
                // Nếu lỗi 404, nghĩa là chưa có trận nào
                if (error.response?.status === 404) {
                    setActiveMatchCount(0);
                } else {
                    console.error('Error checking active matches:', error);
                    setActiveMatchCount(0);
                }
            }
        } catch (error: any) {
            console.error('Error opening modal:', error);
            toast.error('Không thể mở hộp thoại xác nhận');
        }
    };

    const handleConfirmRemove = async () => {
        if (!removingReferee) return;
        
        try {
            setIsProcessing(true);
            
            // Dùng tournament_referee_id (referee.id) thay vì userId
            const response = await tournamentRefereeAPI.removeRefereeFromTournament(tournamentId, removingReferee.id);
            
            if (response.code === 200) {
                toast.success('Đã vô hiệu hóa trọng tài thành công!');
                setIsModalOpen(false);
                setRemovingReferee(null);
                onRefereesChange();
            } else {
                toast.error(response.message || 'Có lỗi xảy ra khi vô hiệu hóa trọng tài');
            }
        } catch (error: any) {
            console.error('Error removing referee:', error);
            const errorMessage = error.response?.data?.message || 'Không thể vô hiệu hóa trọng tài';
            toast.error(errorMessage);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCancelRemove = () => {
        setIsModalOpen(false);
        setRemovingReferee(null);
        setActiveMatchCount(0);
    };

    const handleShowReactivateModal = (referee: TournamentReferee) => {
        setReactivatingReferee(referee);
        setIsReactivateModalOpen(true);
    };

    const handleConfirmReactivate = async () => {
        if (!reactivatingReferee) return;
        
        try {
            setIsReactivating(true);
            
            const response = await tournamentRefereeAPI.reactivateReferee(tournamentId, reactivatingReferee.id);
            
            if (response.code === 200) {
                toast.success('Đã kích hoạt lại trọng tài thành công!');
                setIsReactivateModalOpen(false);
                setReactivatingReferee(null);
                onRefereesChange();
            } else {
                toast.error(response.message || 'Có lỗi xảy ra khi kích hoạt lại trọng tài');
            }
        } catch (error: any) {
            console.error('Error reactivating referee:', error);
            const errorMessage = error.response?.data?.message || 'Không thể kích hoạt lại trọng tài';
            toast.error(errorMessage);
        } finally {
            setIsReactivating(false);
        }
    };

    const handleCancelReactivate = () => {
        setIsReactivateModalOpen(false);
        setReactivatingReferee(null);
    };
    
    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="flex flex-col items-center gap-3">
                    <svg
                        className="animate-spin h-8 w-8 text-indigo-600"
                        viewBox="0 0 24 24"
                    >
                        <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                            fill="none"
                        />
                        <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                    </svg>
                    <p className="text-gray-600 dark:text-gray-400">Đang tải danh sách trọng tài...</p>
                </div>
            </div>
        );
    }

    if (referees.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700">
                <FiUser className="w-16 h-16 text-gray-400 dark:text-gray-600 mb-4" />
                <p className="text-lg font-medium text-gray-600 dark:text-gray-400 mb-2">
                    Chưa có trọng tài nào
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-500">
                    Nhấn nút "Thêm trọng tài" để bắt đầu
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Trọng tài
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Liên hệ
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Tổng số trận được phân
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            Trạng thái
                        </th>
                        {!readOnly && (
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                Hành động
                            </th>
                        )}
                    </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                    {referees.map((referee) => {
                        const StatusIcon = statusConfig[referee.status].icon;
                        
                        return (
                            <tr
                                key={referee.id}
                                className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                            >
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center">
                                        <div className="flex-shrink-0 h-10 w-10 bg-indigo-100 dark:bg-indigo-900 rounded-full flex items-center justify-center">
                                            <FiUser className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                                        </div>
                                        <div className="ml-4">
                                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                {referee.name}
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="space-y-1">
                                        <div className="flex items-center text-sm text-gray-900 dark:text-gray-300">
                                            <FiMail className="h-4 w-4 mr-2 text-gray-400" />
                                            {referee.email}
                                        </div>
                                        {referee.phoneNumber && (
                                            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                                                <FiPhone className="h-4 w-4 mr-2 text-gray-400" />
                                                {referee.phoneNumber}
                                            </div>
                                        )}
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                                        {referee.totalMatches || 0}
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span
                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${statusConfig[referee.status].className}`}
                                    >
                                        <StatusIcon className="w-3.5 h-3.5" />
                                        {statusConfig[referee.status].label}
                                    </span>
                                </td>
                                {!readOnly && (
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        {referee.status === 'DISABLED' ? (
                                        <button
                                            onClick={() => handleShowReactivateModal(referee)}
                                            className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300 inline-flex items-center gap-1"
                                            title="Kích hoạt lại trọng tài"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            Kích hoạt lại
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => handleShowConfirmModal(referee)}
                                            disabled={isProcessing && removingReferee?.id === referee.id}
                                            className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1"
                                            title="Vô hiệu hóa trọng tài"
                                        >
                                            {isProcessing && removingReferee?.id === referee.id ? (
                                                <svg
                                                    className="animate-spin h-4 w-4"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <circle
                                                        className="opacity-25"
                                                        cx="12"
                                                        cy="12"
                                                        r="10"
                                                        stroke="currentColor"
                                                        strokeWidth="4"
                                                        fill="none"
                                                    />
                                                    <path
                                                        className="opacity-75"
                                                        fill="currentColor"
                                                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                                    />
                                                </svg>
                                            ) : (
                                                <FiTrash2 className="w-4 h-4" />
                                            )}
                                            Vô hiệu hóa
                                        </button>
                                    )}
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            
            {/* Modal xác nhận vô hiệu hóa */}
            <ConfirmRemoveModal
                isOpen={isModalOpen}
                referee={removingReferee}
                activeMatchCount={activeMatchCount}
                isLoading={isProcessing}
                onConfirm={handleConfirmRemove}
                onCancel={handleCancelRemove}
            />

            {/* Modal xác nhận kích hoạt lại */}
            <ConfirmReactivateModal
                isOpen={isReactivateModalOpen}
                referee={reactivatingReferee}
                isLoading={isReactivating}
                onConfirm={handleConfirmReactivate}
                onCancel={handleCancelReactivate}
            />
        </div>
    );
};

export default RefereesTable;
