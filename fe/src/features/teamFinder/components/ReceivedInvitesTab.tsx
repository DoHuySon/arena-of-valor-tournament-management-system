import React, { useEffect, useMemo, useState } from 'react';
import { TeamInvite } from '../types/teamFinder.types';

interface ReceivedInvitesTabProps {
    invites: TeamInvite[];
    isLoading: boolean;
    onRefresh: () => void;
    onAccept: (inviteId: number) => Promise<void>;
    onDecline: (inviteId: number) => Promise<void>;
}

const STATUS_OPTIONS = [
    { value: 'ALL', label: 'Tất cả' },
    { value: 'PENDING', label: 'Đang chờ' },
    { value: 'ACCEPTED', label: 'Đã chấp nhận' },
    { value: 'DECLINED', label: 'Đã từ chối' },
    { value: 'EXPIRED', label: 'Hết hạn' },
    { value: 'CANCELLED', label: 'Đã hủy' },
    { value: 'BLOCKED', label: 'Bị chặn' }
];

export const ReceivedInvitesTab: React.FC<ReceivedInvitesTabProps> = ({
    invites,
    isLoading,
    onRefresh,
    onAccept,
    onDecline
}) => {
    const [statusFilter, setStatusFilter] = useState<string>('PENDING');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [acceptingId, setAcceptingId] = useState<number | null>(null);
    const [decliningId, setDecliningId] = useState<number | null>(null);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const filteredInvites = useMemo(() => {
        let filtered = statusFilter === 'ALL' ? invites : invites.filter(invite => invite.status === statusFilter);

        // Search filter
        if (debouncedSearch.trim()) {
            const searchLower = debouncedSearch.toLowerCase().trim();
            filtered = filtered.filter(invite =>
                invite.teamName.toLowerCase().includes(searchLower) ||
                invite.invitedBy?.name?.toLowerCase().includes(searchLower)
            );
        }

        // Sort by createdAt descending
        return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [invites, statusFilter, debouncedSearch]);

    const getStatusCount = (status: string) => {
        if (status === 'ALL') return invites.length;
        return invites.filter(invite => invite.status === status).length;
    };

    const handleAcceptInvite = async (inviteId: number) => {
        setAcceptingId(inviteId);
        try {
            await onAccept(inviteId);
        } catch (error) {
            // Error handled in parent
        } finally {
            setAcceptingId(null);
        }
    };

    const handleDeclineInvite = async (inviteId: number) => {
        setDecliningId(inviteId);
        try {
            await onDecline(inviteId);
        } catch (error) {
            // Error handled in parent
        } finally {
            setDecliningId(null);
        }
    };

    const getStatusBadge = (status: string) => {
        const badges: Record<string, string> = {
            'PENDING': 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
            'ACCEPTED': 'bg-green-500/20 text-green-300 border-green-500/30',
            'DECLINED': 'bg-red-500/20 text-red-300 border-red-500/30',
            'EXPIRED': 'bg-orange-500/20 text-orange-300 border-orange-500/30',
            'CANCELLED': 'bg-gray-500/20 text-gray-300 border-gray-500/30',
            'BLOCKED': 'bg-red-700/20 text-red-400 border-red-700/30'
        };

        const labels: Record<string, string> = {
            'PENDING': 'Đang chờ',
            'ACCEPTED': 'Đã chấp nhận',
            'DECLINED': 'Đã từ chối',
            'EXPIRED': 'Hết hạn',
            'CANCELLED': 'Đã hủy',
            'BLOCKED': 'Bị chặn'
        };

        return {
            className: badges[status] || badges['PENDING'],
            label: labels[status] || status
        };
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

    return (
        <div className="space-y-4 text-xs pb-6">
            {/* Header with refresh */}
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                    Danh Sách Lời Mời Nhận Được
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
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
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
                            {STATUS_OPTIONS.map(option => (
                                <option key={option.value} value={option.value} className="bg-gray-800 text-white">
                                    {option.label} ({getStatusCount(option.value)})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Result count */}
                <div className="text-xs text-gray-400 mt-2 pt-2 border-t border-white/5">
                    Tìm thấy <span className="text-white font-medium">{filteredInvites.length}</span> lời mời
                    {searchTerm && <span> với từ khóa "{searchTerm}"</span>}
                </div>
            </div>

            {/* Invites list */}
            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin border-[var(--color-brand-accent)]"></div>
                </div>
            ) : filteredInvites.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                    <div className="text-4xl mb-3">📨</div>
                    <div className="text-base font-medium mb-2">
                        {statusFilter === 'ALL'
                            ? 'Không có lời mời nào'
                            : `Không có lời mời ${STATUS_OPTIONS.find(opt => opt.value === statusFilter)?.label.toLowerCase()}`
                        }
                    </div>
                    <div className="text-sm">
                        {statusFilter === 'ALL'
                            ? 'Bạn chưa nhận được lời mời tham gia đội nào'
                            : 'Thử chọn bộ lọc khác để xem các lời mời khác'
                        }
                    </div>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredInvites.map(invite => {
                        const statusBadge = getStatusBadge(invite.status);
                        const canRespond = invite.status === 'PENDING';
                        const isAccepting = acceptingId === invite.id;
                        const isDeclining = decliningId === invite.id;

                        return (
                            <div key={invite.id}
                                className="border border-white/10 rounded-xl p-4 hover:shadow-lg transition-all duration-200 bg-white/5 backdrop-blur-sm">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-start space-x-3 flex-1">
                                        {/* Team logo */}
                                        <div
                                            className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-lg bg-gradient-to-br from-purple-500 to-blue-500"
                                            style={{
                                                backgroundImage: invite.teamLogoUrl ? `url(${invite.teamLogoUrl})` : undefined,
                                                backgroundSize: 'cover',
                                                backgroundPosition: 'center'
                                            }}
                                        >
                                            {!invite.teamLogoUrl && invite.teamName.charAt(0)}
                                        </div>

                                        <div className="flex-1">
                                            <h4 className="font-semibold text-sm text-white">
                                                {invite.teamName}
                                            </h4>

                                            {invite.invitedBy && (
                                                <p className="text-xs text-gray-400 mt-1">
                                                    Mời bởi: <span className="text-gray-300">{invite.invitedBy.name}</span>
                                                </p>
                                            )}

                                            <div className="text-xs text-gray-400 mt-1 space-y-1">
                                                <p>Gửi lúc: {formatDate(invite.createdAt)}</p>
                                                {invite.status === 'EXPIRED' && invite.expiredAt && (
                                                    <p className="text-orange-400">Hết hạn lúc: {formatDate(invite.expiredAt)}</p>
                                                )}
                                                {invite.respondedAt && (
                                                    <p>Phản hồi lúc: {formatDate(invite.respondedAt)}</p>
                                                )}
                                            </div>

                                            {invite.message && (
                                                <div className="mt-2 p-2 bg-purple-500/10 border border-purple-500/20 rounded text-xs text-purple-300">
                                                    <strong>Lời nhắn:</strong> {invite.message}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end">
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusBadge.className}`}>
                                            {statusBadge.label}
                                        </span>

                                        {/* Action buttons */}
                                        {canRespond && (
                                            <div className="flex space-x-2 mt-2">
                                                <button
                                                    onClick={() => handleAcceptInvite(invite.id)}
                                                    disabled={isAccepting || isDeclining}
                                                    className="px-3 py-1 rounded-lg bg-green-500/20 hover:bg-green-500/30
                                                        text-green-300 border border-green-500/30 transition-all text-xs font-medium
                                                        disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {isAccepting ? 'Đang xử lý...' : 'Chấp nhận'}
                                                </button>
                                                <button
                                                    onClick={() => handleDeclineInvite(invite.id)}
                                                    disabled={isAccepting || isDeclining}
                                                    className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30
                                                        text-red-300 border border-red-500/30 transition-all text-xs font-medium
                                                        disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {isDeclining ? 'Đang xử lý...' : 'Từ chối'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
