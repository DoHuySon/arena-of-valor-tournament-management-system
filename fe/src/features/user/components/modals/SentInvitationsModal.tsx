import { useState, useEffect } from 'react';
import { BsX, BsClock, BsCheckCircle, BsXCircle } from 'react-icons/bs';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import userService from '../../services/userService';
import axiosInstance from '../../../../api/axios';

interface SentInvitation {
    id: number;
    email: string;
    userName: string | null;
    avatarUrl: string | null;
    status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'CANCELED';
    createdAt: string;
    expiredAt: string;
    daysUntilExpiration: number | null;
}

interface SentInvitationsModalProps {
    isOpen: boolean;
    onClose: () => void;
    teamId: string | number;
    teamName: string;
}

export default function SentInvitationsModal({ isOpen, onClose, teamId, teamName }: SentInvitationsModalProps) {
    const [invitations, setInvitations] = useState<SentInvitation[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const loadInvitations = async () => {
            if (isOpen && teamId) {
                setLoading(true);
                try {
                    const response = await userService.getSentInvitations(teamId);
                    if (response?.data?.data) {
                        setInvitations(response.data.data);
                    } else {
                        setInvitations([]);
                    }
                } catch (error) {
                    console.error('Failed to load sent invitations:', error);
                    setInvitations([]);
                } finally {
                    setLoading(false);
                }
            } else if (!isOpen) {
                setInvitations([]);
            }
        };

        loadInvitations();
    }, [isOpen, teamId]);

    const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

    const handleCancel = async (inviteId: number) => {
        setActionLoadingId(inviteId);
        try {
            await axiosInstance.delete(`/api/teams/invites/${inviteId}/cancel`);
            // Reload invitations
            const response = await userService.getSentInvitations(teamId);
            setInvitations(response?.data?.data || []);
        } catch (error) {
            // Optionally show error
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleResend = async (invite: SentInvitation) => {
        setActionLoadingId(invite.id);
        try {
            await userService.inviteTeamMember(teamId, invite.email);
            // Reload invitations
            const response = await userService.getSentInvitations(teamId);
            setInvitations(response?.data?.data || []);
        } catch (error) {
            // Optionally show error
        } finally {
            setActionLoadingId(null);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'PENDING':
                return (
                    <span className="flex items-center gap-1.5 px-2 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-medium rounded-full border border-yellow-500/30">
                        <BsClock className="w-3 h-3" />
                        Đang chờ
                    </span>
                );
            case 'ACCEPTED':
                return (
                    <span className="flex items-center gap-1.5 px-2 py-1 bg-green-500/20 text-green-400 text-xs font-medium rounded-full border border-green-500/30">
                        <BsCheckCircle className="w-3 h-3" />
                        Đã chấp nhận
                    </span>
                );
            case 'DECLINED':
                return (
                    <span className="flex items-center gap-1.5 px-2 py-1 bg-red-500/20 text-red-400 text-xs font-medium rounded-full border border-red-500/30">
                        <BsXCircle className="w-3 h-3" />
                        Đã từ chối
                    </span>
                );
            case 'EXPIRED':
                return (
                    <span className="flex items-center gap-1.5 px-2 py-1 bg-gray-500/20 text-gray-400 text-xs font-medium rounded-full border border-gray-500/30">
                        <BsXCircle className="w-3 h-3" />
                        Đã hết hạn
                    </span>
                );
            default:
                return null;
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="w-full max-w-3xl">
            <div className="bg-black/80 backdrop-blur-xl border border-white/10 rounded-xl shadow-lg overflow-hidden">
                {/* Header */}
                <div className="flex justify-between items-center p-5 border-b border-white/10">
                    <div>
                        <h3 className="text-lg font-medium text-white">Lịch sử lời mời</h3>
                        <p className="text-sm text-gray-400 mt-1">Team: {teamName}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full"
                    >
                        <BsX className="w-6 h-6 text-gray-400" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-gray-400">Đang tải lịch sử...</div>
                        </div>
                    ) : invitations.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12">
                            <div className="text-gray-400 text-center">
                                <p className="text-lg mb-2">Chưa có lời mời nào</p>
                                <p className="text-sm">Các lời mời bạn gửi sẽ hiển thị ở đây</p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3 max-h-[500px] overflow-y-auto">
                            {invitations.map((invitation) => (
                                <div
                                    key={invitation.id}
                                    className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-lg"
                                >
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        {/* Avatar */}
                                        <div className="w-12 h-12 rounded-full overflow-hidden bg-white/10 flex items-center justify-center flex-shrink-0">
                                            {invitation.avatarUrl ? (
                                                <img
                                                    src={invitation.avatarUrl}
                                                    alt={invitation.userName || invitation.email}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <span className="text-white font-medium text-lg">
                                                    {invitation.userName
                                                        ? invitation.userName.charAt(0).toUpperCase()
                                                        : invitation.email.charAt(0).toUpperCase()
                                                    }
                                                </span>
                                            )}
                                        </div>

                                        {/* User Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <p className="text-white font-medium truncate">
                                                    {invitation.userName || invitation.email.split('@')[0]}
                                                </p>
                                                {getStatusBadge(invitation.status)}
                                            </div>
                                            <p className="text-gray-400 text-sm truncate">{invitation.email}</p>
                                            <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                                                <span>Gửi: {formatDate(invitation.createdAt)}</span>
                                                {invitation.status === 'PENDING' && invitation.daysUntilExpiration !== null && (
                                                    <span className="text-yellow-400">
                                                        {invitation.daysUntilExpiration > 0
                                                            ? `Còn ${invitation.daysUntilExpiration} ngày`
                                                            : 'Sắp hết hạn'
                                                        }
                                                    </span>
                                                )}
                                                {(invitation.status === 'EXPIRED' || invitation.status === 'DECLINED') && (
                                                    <span>Hết hạn: {formatDate(invitation.expiredAt)}</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    {/* Action buttons */}
                                    <div className="flex items-center gap-2">
                                        {invitation.status === 'PENDING' && (
                                            <button
                                                onClick={() => handleCancel(invitation.id)}
                                                disabled={actionLoadingId === invitation.id}
                                                className="px-3 py-1 rounded-lg bg-red-500/80 text-white text-xs font-medium disabled:opacity-50"
                                            >
                                                {actionLoadingId === invitation.id ? 'Đang hủy...' : 'Hủy lời mời'}
                                            </button>
                                        )}
                                        {invitation.status === 'DECLINED' && (
                                            <button
                                                onClick={() => handleResend(invitation)}
                                                disabled={actionLoadingId === invitation.id}
                                                className="px-3 py-1 rounded-lg bg-emerald-600/80 text-white text-xs font-medium disabled:opacity-50"
                                            >
                                                {actionLoadingId === invitation.id ? 'Đang gửi...' : 'Mời lại'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {invitations.length > 0 && (
                        <div className="mt-6 pt-4 border-t border-white/10">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                                <div className="p-3 bg-yellow-500/10 rounded-lg">
                                    <p className="text-yellow-400 font-semibold text-lg">
                                        {invitations.filter(i => i.status === 'PENDING').length}
                                    </p>
                                    <p className="text-gray-400 mt-1">Đang chờ</p>
                                </div>
                                <div className="p-3 bg-green-500/10 rounded-lg">
                                    <p className="text-green-400 font-semibold text-lg">
                                        {invitations.filter(i => i.status === 'ACCEPTED').length}
                                    </p>
                                    <p className="text-gray-400 mt-1">Đã chấp nhận</p>
                                </div>
                                <div className="p-3 bg-red-500/10 rounded-lg">
                                    <p className="text-red-400 font-semibold text-lg">
                                        {invitations.filter(i => i.status === 'DECLINED').length}
                                    </p>
                                    <p className="text-gray-400 mt-1">Đã từ chối</p>
                                </div>
                                <div className="p-3 bg-gray-500/10 rounded-lg">
                                    <p className="text-gray-400 font-semibold text-lg">
                                        {invitations.filter(i => i.status === 'EXPIRED').length}
                                    </p>
                                    <p className="text-gray-400 mt-1">Đã hết hạn</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 p-5 border-t border-white/10">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg border border-white/10 text-white"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </PortalModal>
    );
}
