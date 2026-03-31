import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import service from '../services/service';
import { JoinRequest } from '../types/teamFinder.types';


interface SentRequestsTabProps {
    requests: JoinRequest[];
    isLoading: boolean;
    onRefresh: () => void;
    userId: number;
    tournamentId: number;
    onUpdateRequest?: (requestId: number, updates: Partial<JoinRequest>) => void;
}

const filterOptions = [
    { value: 'ALL', label: 'Tất cả' },
    { value: 'PENDING', label: 'Đang chờ' },
    { value: 'DECLINED', label: 'Bị từ chối' },
    { value: 'EXPIRED', label: 'Hết hạn' },
    { value: 'CANCELLED', label: 'Đã hủy' }
];

export const SentRequestsTab: React.FC<SentRequestsTabProps> = ({
    requests,
    isLoading,
    onRefresh,
    userId,
    tournamentId,
    onUpdateRequest
}) => {
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [sendingRequestId, setSendingRequestId] = useState<number | null>(null);
    const [cancellingRequestId, setCancellingRequestId] = useState<number | null>(null);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const handleResendRequest = async (teamId: number, requestId: number) => {
        setSendingRequestId(requestId);
        try {
            await service.sendJoinRequest(userId, teamId, tournamentId);
            toast.success('Đã gửi lại yêu cầu thành công!');

            // Cập nhật state local thay vì reload
            if (onUpdateRequest) {
                onUpdateRequest(requestId, {
                    status: 'PENDING',
                    updatedAt: new Date().toISOString(), // Track lần gửi lại
                    expiredAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 ngày sau
                });
            }
        } catch (error: any) {
            console.error('Error resending join request:', error);
            toast.error(error?.response?.data?.message || 'Có lỗi xảy ra khi gửi yêu cầu');
        } finally {
            setSendingRequestId(null);
        }
    };

    const handleCancelRequest = async (requestId: number) => {
        setCancellingRequestId(requestId);
        try {
            await service.cancelJoinRequest(requestId, userId);
            toast.success('Đã hủy yêu cầu thành công!');

            // Refresh để cập nhật danh sách
            onRefresh();
        } catch (error: any) {
            console.error('Error cancelling join request:', error);
            toast.error(error?.response?.data?.message || 'Có lỗi xảy ra khi hủy yêu cầu');
        } finally {
            setCancellingRequestId(null);
        }
    };

    const getStatusColor = (status: string) => {
        const colors: Record<string, string> = {
            'PENDING': 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30',
            'ACCEPTED': 'bg-green-500/20 text-green-300 border border-green-500/30',
            'DECLINED': 'bg-red-500/20 text-red-300 border border-red-500/30',
            'EXPIRED': 'bg-gray-500/20 text-gray-300 border border-gray-500/30',
            'BLOCKED': 'bg-orange-500/20 text-orange-300 border border-orange-500/30',
            'CANCELLED': 'bg-gray-600/20 text-gray-400 border border-gray-600/30'
        };
        return colors[status] || 'bg-gray-500/20 text-gray-300 border border-gray-500/30';
    };

    const getStatusText = (status: string) => {
        const texts: Record<string, string> = {
            'PENDING': 'Đang chờ phản hồi',
            'ACCEPTED': 'Đã chấp nhận',
            'DECLINED': 'Đã từ chối',
            'EXPIRED': 'Đã hết hạn',
            'BLOCKED': 'Bị chặn',
            'CANCELLED': 'Đã hủy'
        };
        return texts[status] || status;
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Filter requests based on status and search
    const filteredRequests = useMemo(() => {
        let filtered = statusFilter === 'ALL' ? requests : requests.filter(req => req.status === statusFilter);

        // Search filter
        if (debouncedSearch.trim()) {
            const searchLower = debouncedSearch.toLowerCase().trim();
            filtered = filtered.filter(req =>
                req.teamName.toLowerCase().includes(searchLower)
            );
        }

        // Sort by updatedAt descending
        return filtered.sort((a, b) => {
            const dateA = new Date(a.updatedAt || a.createdAt).getTime();
            const dateB = new Date(b.updatedAt || b.createdAt).getTime();
            return dateB - dateA;
        });
    }, [requests, statusFilter, debouncedSearch]);

    // Đếm số lượng theo từng status
    const getStatusCount = (status: string) => {
        if (status === 'ALL') return requests.length;
        return requests.filter(req => req.status === status).length;
    };

    return (
        <div className="space-y-4 text-xs pb-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                    Yêu Cầu Đã Gửi
                </h3>
                <button
                    onClick={onRefresh}
                    disabled={isLoading}
                    className="flex items-center space-x-2 px-3 py-2 bg-white/10 hover:bg-white/20
                        rounded-lg text-xs text-gray-300 hover:text-white transition-colors
                        disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <svg
                        className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span>Làm mới</span>
                </button>
            </div>

            {/* Search and Filter - Unified container */}
            <div className="p-3 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
                <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                    {/* Search Input */}
                    <div className="flex-1 relative">
                        <svg
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Tìm kiếm theo tên đội..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-8 py-2 bg-white/5 border border-white/10 rounded-lg
                                text-sm text-white placeholder-gray-500
                                focus:outline-none focus:border-[var(--color-brand-accent)]"
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>

                    {/* Divider */}
                    <div className="hidden sm:block w-px bg-white/10"></div>

                    {/* Status Filter */}
                    <div className="flex items-center gap-2 sm:flex-shrink-0">
                        <span className="text-xs text-gray-400 whitespace-nowrap">Trạng thái:</span>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg
                                text-xs text-gray-300 focus:outline-none focus:border-[var(--color-brand-accent)]
                                cursor-pointer"
                        >
                            {filterOptions.map(option => (
                                <option key={option.value} value={option.value} className="bg-gray-800 text-white">
                                    {option.label} ({getStatusCount(option.value)})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Result count */}
                <div className="text-xs text-gray-400 mt-2 pt-2 border-t border-white/5">
                    Tìm thấy <span className="text-white font-medium">{filteredRequests.length}</span> yêu cầu
                    {searchTerm && <span> với từ khóa "{searchTerm}"</span>}
                </div>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin border-[var(--color-brand-accent)]"></div>
                </div>
            ) : filteredRequests.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                    <div className="text-4xl mb-3">📤</div>
                    <div className="text-base font-medium mb-2">
                        {statusFilter === 'ALL'
                            ? 'Bạn chưa gửi yêu cầu tham gia đội nào'
                            : `Không có yêu cầu ${filterOptions.find(o => o.value === statusFilter)?.label.toLowerCase()}`
                        }
                    </div>
                    <div className="text-sm">
                        {statusFilter === 'ALL'
                            ? 'Để gửi yêu cầu tham gia hãy gửi yêu cầu đến các đội trong phần "Các đội đang tuyển thành viên"'
                            : 'Thử chọn bộ lọc khác để xem các yêu cầu khác'
                        }
                    </div>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredRequests.map((request) => (
                        <div key={request.id} className="border border-white/10 rounded-xl p-4 bg-white/5 backdrop-blur-sm">
                            <div className="flex items-start justify-between">
                                <div className="flex items-start space-x-3 flex-1">
                                    <div
                                        className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-lg bg-gradient-to-br from-purple-500 to-blue-500"
                                        style={{
                                            backgroundImage: request.teamLogoUrl ? `url(${request.teamLogoUrl})` : undefined,
                                            backgroundSize: 'cover',
                                            backgroundPosition: 'center'
                                        }}
                                    >
                                        {!request.teamLogoUrl && request.teamName.charAt(0)}
                                    </div>

                                    <div className="flex-1">
                                        <h4 className="font-semibold text-sm text-white">
                                            {request.teamName}
                                        </h4>
                                        <div className="text-xs text-gray-400 mt-1 space-y-1">
                                            <p>Gửi lúc: {formatDate(request.createdAt)}</p>
                                            {request.updatedAt && request.updatedAt !== request.createdAt && (
                                                <p className="text-blue-400">Gửi lại lúc: {formatDate(request.updatedAt)}</p>
                                            )}
                                            {request.status === 'PENDING' && request.expiredAt && (
                                                <p className="text-yellow-400">Hết hạn: {formatDate(request.expiredAt)}</p>
                                            )}
                                            {request.status === 'EXPIRED' && request.expiredAt && (
                                                <p className="text-orange-400">Đã hết hạn lúc: {formatDate(request.expiredAt)}</p>
                                            )}
                                            {request.respondedAt && (
                                                <p>Phản hồi lúc: {formatDate(request.respondedAt)}</p>
                                            )}
                                        </div>
                                        {request.rejectionReason && (
                                            <div className="mt-2 p-2 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-300">
                                                <strong>Lý do từ chối:</strong> {request.rejectionReason}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col items-end space-y-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                                        {getStatusText(request.status)}
                                    </span>

                                    {/* Nút hủy nếu PENDING */}
                                    {request.status === 'PENDING' && (
                                        <button
                                            onClick={() => handleCancelRequest(request.id)}
                                            disabled={cancellingRequestId === request.id}
                                            className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 text-xs rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed border border-red-500/30"
                                        >
                                            {cancellingRequestId === request.id ? 'Đang hủy...' : 'Hủy yêu cầu'}
                                        </button>
                                    )}

                                    {/* Nút gửi lại nếu DECLINED, EXPIRED hoặc CANCELLED */}
                                    {(request.status === 'DECLINED' || request.status === 'EXPIRED' || request.status === 'CANCELLED') && (
                                        <button
                                            onClick={() => handleResendRequest(request.teamId, request.id)}
                                            disabled={sendingRequestId === request.id}
                                            className="px-3 py-1 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white text-xs rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {sendingRequestId === request.id ? 'Đang gửi...' : 'Gửi lại'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
