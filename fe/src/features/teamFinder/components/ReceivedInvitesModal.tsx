import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../../../context/AuthContext';
import service from '../services/service';
import { TeamInvite } from '../types/teamFinder.types';
import { ConfirmLeaveTeamModal } from './ConfirmLeaveTeamModal';
import { ProfileEditor } from './ProfileEditor';
import { ReceivedInvitesTab } from './ReceivedInvitesTab';

interface ReceivedInvitesModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSwitchToFinder: () => void;
    userId: number;
    tournamentId: number;
    onLeftWaitingList?: () => void; // callback sau khi hủy đăng ký tham gia
}

export const ReceivedInvitesModal: React.FC<ReceivedInvitesModalProps> = ({
    isOpen,
    onClose,
    onSwitchToFinder,
    userId,
    tournamentId,
    onLeftWaitingList
}) => {
    const { user } = useAuth();
    const [isSeekingTeam, setIsSeekingTeam] = useState(false);
    const [isToggling, setIsToggling] = useState(false);
    const [activeTab, setActiveTab] = useState('invites');
    const [waitingListInfo, setWaitingListInfo] = useState<any>(null);
    const [invites, setInvites] = useState<TeamInvite[]>([]);
    const [isLoadingInvites, setIsLoadingInvites] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmData, setConfirmData] = useState<{
        inviteId: number;
        oldTeamName: string;
        newTeamName: string;
    } | null>(null);
    const [isConfirming, setIsConfirming] = useState(false);
    const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
    const [isLeaving, setIsLeaving] = useState(false);

    // Load initial data - reload mỗi khi modal được mở
    useEffect(() => {
        if (isOpen) {
            loadData();
            loadInvites();
        }
    }, [isOpen, tournamentId, userId]);

    const loadData = async () => {
        try {
            const response = await service.getInfo(userId, tournamentId);
            const waitingInfo = response.data.data;
            setWaitingListInfo(waitingInfo);
            setIsSeekingTeam(waitingInfo?.isSeeking || false);
        } catch (error) {
            console.error('Error loading waiting list info:', error);
        }
    };

    const loadInvites = async () => {
        if (!user?.email) {
            console.error('User email not found');
            return;
        }

        setIsLoadingInvites(true);
        try {
            const response = await service.getTournamentInvites(user.email, tournamentId);
            setInvites(response.data.data);
        } catch (error) {
            console.error('Error loading invites:', error);
            toast.error('Không thể tải danh sách lời mời');
        } finally {
            setIsLoadingInvites(false);
        }
    };

    const handleUpdateInvite = (inviteId: number, updates: Partial<TeamInvite>) => {
        setInvites(prevInvites =>
            prevInvites.map(invite =>
                invite.id === inviteId
                    ? { ...invite, ...updates }
                    : invite
            )
        );
    };

    const handleAcceptInvite = async (inviteId: number) => {
        if (!user?.email) {
            toast.error('Không tìm thấy thông tin người dùng');
            return;
        }

        try {
            await service.acceptTournamentInvite(inviteId, user.email);
            toast.success('Đã chấp nhận lời mời thành công! Bạn đã là thành viên của đội.');

            // Cập nhật state local thay vì reload
            handleUpdateInvite(inviteId, {
                status: 'ACCEPTED',
                respondedAt: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Error accepting invite:', error);
            const errorMessage = error?.response?.data?.message || '';

            // Check nếu error là ALREADY_IN_CONFIRMED_TEAM (team đã xác nhận)
            if (errorMessage.startsWith('ALREADY_IN_CONFIRMED_TEAM:')) {
                const parts = errorMessage.split(':');
                const oldTeamName = parts[1];
                const invite = invites.find(inv => inv.id === inviteId);

                if (invite) {
                    // Show confirmation modal
                    setConfirmData({
                        inviteId,
                        oldTeamName,
                        newTeamName: invite.teamName
                    });
                    setShowConfirmModal(true);
                }
            } else {
                toast.error(errorMessage || 'Không thể chấp nhận lời mời');
            }
        }
    };

    const handleForceAccept = async () => {
        if (!confirmData || !user?.email) return;

        setIsConfirming(true);
        try {
            await service.forceAcceptTournamentInvite(confirmData.inviteId, user.email);
            toast.success('Đã rời đội cũ và tham gia đội mới thành công!');

            // Cập nhật state local
            handleUpdateInvite(confirmData.inviteId, {
                status: 'ACCEPTED',
                respondedAt: new Date().toISOString()
            });

            // Đóng modal
            setShowConfirmModal(false);
            setConfirmData(null);
        } catch (error: any) {
            console.error('Error force accepting invite:', error);
            toast.error(error?.response?.data?.message || 'Không thể thực hiện thao tác');
        } finally {
            setIsConfirming(false);
        }
    };

    const handleDeclineInvite = async (inviteId: number) => {
        if (!user?.email) {
            toast.error('Không tìm thấy thông tin người dùng');
            return;
        }

        try {
            await service.declineTournamentInvite(inviteId, user.email);
            toast.success('Đã từ chối lời mời');

            // Cập nhật state local thay vì reload
            handleUpdateInvite(inviteId, {
                status: 'DECLINED',
                respondedAt: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Error declining invite:', error);
            toast.error(error?.response?.data?.message || 'Không thể từ chối lời mời');
        }
    };

    const handleLeaveWaitingList = async () => {
        setIsLeaving(true);
        try {
            await service.leaveWaitingList(userId, tournamentId);
            toast.success('Bạn đã hủy đăng ký tham gia thành công!');
            setShowLeaveConfirm(false);
            // Gọi callback để trang PublicTournament cập nhật lại UI
            onLeftWaitingList?.();
            // Đóng modal
            onClose();
        } catch (error: any) {
            console.error('Error leaving waiting list:', error);
            toast.error(error?.response?.data?.message || 'Không thể hủy đăng ký');
        } finally {
            setIsLeaving(false);
        }
    };

    const handleSeekingToggle = async () => {
        if (isToggling) return;

        setIsToggling(true);
        const previousState = isSeekingTeam;

        try {
            setIsSeekingTeam(prev => !prev);
            await service.toggleStatus(userId, tournamentId);
            console.log('Seeking status toggled successfully');
        } catch (error: any) {
            console.error('Error updating seeking status:', error);
            if (error?.response?.status === 400) {
                console.warn('User not found in tournament waiting list.');
            }
            setIsSeekingTeam(previousState);
        } finally {
            setIsToggling(false);
        }
    };

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    // Handle ESC key
    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onClose]);

    // Handle backdrop click
    const handleBackdropClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-0"
            onClick={handleBackdropClick}
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/80 backdrop-blur-xs" />

            {/* Modal content - Full screen */}
            <div
                className="w-full h-full bg-[#09101f] border border-blue-900/40 rounded-none shadow-2xl overflow-hidden relative flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-[60] p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                {/* Header */}
                <div className="relative z-50 bg-[#0b1426] border-b border-[#c8aa6e]/30 p-6">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-10 h-10 bg-[#010a13] border border-[#c8aa6e] rounded flex items-center justify-center">
                            <svg className="w-5 h-5 text-[#c8aa6e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 19v-8.93a2 2 0 01.89-1.664l7-4.666a2 2 0 012.22 0l7 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-[10px] text-[#c8aa6e] font-bold uppercase tracking-widest mb-0.5">Quản Lý Cá Nhân</h2>
                            <h1 className="text-xl text-[#f0e6d2] font-bold tracking-wide">Lời Mời Tham Gia</h1>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-3 mb-4">
                        {/* Unregister button - moved to left */}
                        <button
                            onClick={() => setShowLeaveConfirm(true)}
                            className="px-5 py-3 rounded border border-red-500/50 bg-red-900/20 hover:bg-red-900/30
                               text-red-300 hover:text-red-200 hover:border-red-500
                               transition-all duration-200 text-xs font-bold uppercase tracking-wider
                               flex items-center space-x-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            <span>Hủy Đăng Ký</span>
                        </button>
                        {/* Switch to Finder button - compact size */}
                        <button
                            onClick={() => {
                                onClose();
                                onSwitchToFinder();
                            }}
                            className="px-4 py-3 rounded border border-[#c8aa6e]/30 bg-[#010a13] hover:bg-[#c8aa6e]/10
                               text-[#c8aa6e] hover:border-[#c8aa6e] transition-all duration-200 text-xs font-bold uppercase tracking-wider
                               flex items-center space-x-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <span>Tìm Đội</span>
                        </button>
                    </div>

                    {/* Toggle Section - moved below buttons */}
                    <div>
                        <div className="flex items-center justify-between p-4 bg-[#010a13] border border-[#c8aa6e]/20 rounded">
                            <div className="flex items-center space-x-3 flex-1">
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={isSeekingTeam}
                                        onChange={handleSeekingToggle}
                                        disabled={isToggling}
                                        className="sr-only peer"
                                    />
                                    <div className={`w-11 h-6 bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[#c8aa6e]/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#c8aa6e] ${isToggling ? 'opacity-50 cursor-not-allowed' : ''}`}></div>
                                </label>
                                <div className="text-left flex-1">
                                    <span className="text-xs font-medium text-[#f0e6d2]/90">
                                        Cho phép các đội tham gia giải đấu có thể nhìn thấy bạn trong danh sách các cá nhân muốn tìm đội và mời bạn vào đội của họ
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="border-b border-[#c8aa6e]/20 bg-[#0b1426] flex-shrink-0">
                    <nav className="flex space-x-0 px-6">
                        <button
                            onClick={() => setActiveTab('invites')}
                            className={`py-3 px-5 border-b-2 font-medium text-xs transition-all duration-200 ${activeTab === 'invites'
                                ? 'border-[#c8aa6e] text-[#c8aa6e]'
                                : 'border-transparent text-slate-500 hover:text-slate-300'
                                }`}
                        >
                            Lời mời nhận được
                        </button>
                        <button
                            onClick={() => setActiveTab('profile')}
                            className={`py-3 px-5 border-b-2 font-medium text-xs transition-all duration-200 ${activeTab === 'profile'
                                ? 'border-[#c8aa6e] text-[#c8aa6e]'
                                : 'border-transparent text-slate-500 hover:text-slate-300'
                                }`}
                        >
                            Thông tin đã đăng ký
                        </button>
                    </nav>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto bg-[#09101f] p-6"
                    style={{
                        scrollbarWidth: 'thin',
                        scrollbarColor: 'rgba(200, 170, 110, 0.3) transparent'
                    }}>
                    {activeTab === 'invites' && (
                        <ReceivedInvitesTab
                            invites={invites}
                            isLoading={isLoadingInvites}
                            onRefresh={loadInvites}
                            onAccept={handleAcceptInvite}
                            onDecline={handleDeclineInvite}
                        />
                    )}

                    {activeTab === 'profile' && (
                        <div className="pb-6">
                            <ProfileEditor
                                mainPosition={waitingListInfo?.mainPosition}
                                subPosition={waitingListInfo?.subPosition}
                                description={waitingListInfo?.description}
                                editable={true}
                                onSave={async (data) => {
                                    try {
                                        await service.updateProfile(userId, tournamentId, {
                                            mainPosition: data.mainPosition || '',
                                            subPosition: data.subPosition || '',
                                            description: data.description || ''
                                        });
                                        loadData();
                                    } catch (error) {
                                        console.error('Error updating profile:', error);
                                    }
                                }}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Confirmation Modal */}
            {confirmData && (
                <ConfirmLeaveTeamModal
                    isOpen={showConfirmModal}
                    onClose={() => {
                        setShowConfirmModal(false);
                        setConfirmData(null);
                    }}
                    onConfirm={handleForceAccept}
                    oldTeamName={confirmData.oldTeamName}
                    newTeamName={confirmData.newTeamName}
                    isLoading={isConfirming}
                />
            )}

            {/* Leave Waiting List Confirmation Modal */}
            {showLeaveConfirm && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80" onClick={() => !isLeaving && setShowLeaveConfirm(false)} />
                    <div className="relative bg-gray-900 rounded-xl p-6 max-w-md w-full border border-red-500/30">
                        <h3 className="text-lg font-bold text-white mb-3">Xác nhận hủy đăng ký</h3>
                        <p className="text-gray-300 text-sm mb-6">
                            Bạn có chắc chắn muốn hủy đăng ký tham gia giải đấu này không?
                            <span className="block mt-2 text-red-400 font-medium">
                                Tất cả thông tin ứng tuyển và yêu cầu tham gia của bạn sẽ bị hủy.
                            </span>
                        </p>
                        <div className="flex justify-end space-x-3">
                            <button
                                onClick={() => setShowLeaveConfirm(false)}
                                disabled={isLeaving}
                                className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors disabled:opacity-50"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleLeaveWaitingList}
                                disabled={isLeaving}
                                className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white transition-colors disabled:opacity-50 flex items-center space-x-2"
                            >
                                {isLeaving && (
                                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                )}
                                <span>Xác nhận hủy</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
