import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { teamFinderService } from '../services/mockData';
import service from '../services/service';
import { RecruitingTeam } from '../types/teamFinder.types';
import { ProfileEditor } from './ProfileEditor';
import { SentRequestsTab } from './SentRequestsTab';
import { TeamListTab } from './TeamListTab';

interface TeamFinderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSwitchToInvites?: () => void;
    userId: number;
    tournamentId: number;
    onLeftWaitingList?: () => void; // callback sau khi hủy đăng ký tham gia
}

export const TeamFinderModal: React.FC<TeamFinderModalProps> = ({
    isOpen,
    onClose,
    onSwitchToInvites,
    userId,
    tournamentId,
    onLeftWaitingList
}) => {
    const [teams, setTeams] = useState<RecruitingTeam[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('teams');
    const [memberFilter, setMemberFilter] = useState<string>('ALL');
    const [waitingListInfo, setWaitingListInfo] = useState<any>(null);
    const [requests, setRequests] = useState<any[]>([]);
    const [isLoadingRequests, setIsLoadingRequests] = useState(false);
    const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
    const [isLeaving, setIsLeaving] = useState(false);

    // Load initial data - reload mỗi khi modal được mở
    useEffect(() => {
        if (isOpen) {
            loadData();
            // Load requests data một lần khi mở modal
            if (requests.length === 0) {
                loadRequests();
            }
        }
    }, [isOpen, tournamentId, userId]);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const infoResponse = await service.getInfo(userId, tournamentId);
            setWaitingListInfo(infoResponse.data.data);
        } catch (error) {
            console.error('Error loading waiting list info:', error);
        }
        try {
            const recruitingTeamsResponse = await service.getRecruitingTeams(userId, tournamentId);
            setTeams(recruitingTeamsResponse.data.data);

        } catch (error) {
            console.error('Error loading team finder data:', error);
            const recruitingTeams = await teamFinderService.getRecruitingTeamsMock
                (tournamentId);
            setTeams(recruitingTeams);
        }
        setIsLoading(false);
    };

    const loadRequests = async () => {
        setIsLoadingRequests(true);
        try {
            const response = await service.getMyJoinRequests(userId, tournamentId);
            setRequests(response.data.data);
        } catch (error) {
            console.error('Error loading requests:', error);
        } finally {
            setIsLoadingRequests(false);
        }
    };

    const handleJoinRequest = async (teamId: number) => {
        try {
            await service.sendJoinRequest(userId, teamId, tournamentId);
            console.log('Join request sent successfully');

            // Cập nhật state local thay vì reload toàn bộ
            setTeams(prevTeams =>
                prevTeams.map(team =>
                    team.id === teamId
                        ? { ...team, hasRequestSent: true, requestStatus: 'PENDING' }
                        : team
                )
            );

            // Xóa request cũ của team này (nếu có) và thêm request mới
            // Đảm bảo chỉ có 1 request duy nhất cho mỗi team
            const team = teams.find(t => t.id === teamId);
            const newRequest = {
                id: Date.now(), // temporary id
                teamId: teamId,
                teamName: team?.name || '',
                teamLogoUrl: team?.logoUrl || '',
                userId: userId,
                status: 'PENDING' as const,
                createdAt: new Date().toISOString(), // Sửa từ sentAt thành createdAt
                expiredAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 ngày sau
            };

            setRequests(prevRequests => {
                // Loại bỏ request cũ của team này (nếu có)
                const filteredRequests = prevRequests.filter(req => req.teamId !== teamId);
                // Thêm request mới lên đầu
                return [newRequest, ...filteredRequests];
            });

        } catch (error: any) {
            console.error('Error sending join request:', error);
            toast.error(error?.response?.data?.message || 'Có lỗi xảy ra khi gửi yêu cầu');
        }
    };

    const handleUpdateRequest = (requestId: number, updates: Partial<any>) => {
        setRequests(prevRequests =>
            prevRequests.map(req =>
                req.id === requestId
                    ? { ...req, ...updates }
                    : req
            )
        );

        // Cũng cập nhật status trong teams list nếu cần
        if (updates.status) {
            const request = requests.find(r => r.id === requestId);
            if (request) {
                setTeams(prevTeams =>
                    prevTeams.map(team =>
                        team.id === request.teamId
                            ? { ...team, requestStatus: updates.status }
                            : team
                    )
                );
            }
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

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            // Prevent scroll on both html and body
            document.documentElement.style.overflow = 'hidden';
            document.body.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.width = '100%';
            document.body.style.top = `-${window.scrollY}px`;
        } else {
            const scrollY = document.body.style.top;
            document.documentElement.style.overflow = '';
            document.body.style.overflow = '';
            document.body.style.position = '';
            document.body.style.width = '';
            document.body.style.top = '';
            window.scrollTo(0, parseInt(scrollY || '0') * -1);
        }

        return () => {
            const scrollY = document.body.style.top;
            document.documentElement.style.overflow = '';
            document.body.style.overflow = '';
            document.body.style.position = '';
            document.body.style.width = '';
            document.body.style.top = '';
            window.scrollTo(0, parseInt(scrollY || '0') * -1);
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
            className="fixed inset-0 z-[70] flex items-center justify-center p-0 overflow-hidden isolate"
            onClick={handleBackdropClick}
        >
            {/* Backdrop with blur effect */}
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
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <div>
                            <h2 className="text-[10px] text-[#c8aa6e] font-bold uppercase tracking-widest mb-0.5">Tìm Kiếm Đội</h2>
                            <h1 className="text-xl text-[#f0e6d2] font-bold tracking-wide">Danh Sách Các Đội</h1>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-3">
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
                        {/* Switch to Invites button - compact size */}
                        <button
                            onClick={() => {
                                onClose();
                                onSwitchToInvites?.();
                            }}
                            className="px-4 py-3 rounded border border-[#c8aa6e]/30 bg-[#010a13] hover:bg-[#c8aa6e]/10
                               text-[#c8aa6e] hover:border-[#c8aa6e] transition-all duration-200 text-xs font-bold uppercase tracking-wider
                               flex items-center space-x-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 19v-8.93a2 2 0 01.89-1.664l7-4.666a2 2 0 012.22 0l7 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76" />
                            </svg>
                            <span>Nhận Lời Mời</span>
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="border-b border-[#c8aa6e]/20 bg-[#0b1426] flex-shrink-0">
                    <nav className="flex space-x-0 px-6">
                        <button
                            onClick={() => {
                                setActiveTab('teams');
                                loadData();
                            }}
                            className={`py-3 px-5 border-b-2 font-medium text-xs transition-all duration-200 ${activeTab === 'teams'
                                ? 'border-[#c8aa6e] text-[#c8aa6e]'
                                : 'border-transparent text-slate-500 hover:text-slate-300'
                                }`}
                        >
                            Các Đội Đang Tuyển Thành Viên
                        </button>
                        <button
                            onClick={() => {
                                setActiveTab('sent-requests');
                                loadRequests();
                            }}
                            className={`py-3 px-5 border-b-2 font-medium text-xs transition-all duration-200 ${activeTab === 'sent-requests'
                                ? 'border-[#c8aa6e] text-[#c8aa6e]'
                                : 'border-transparent text-slate-500 hover:text-slate-300'
                                }`}
                        >
                            Yêu cầu đã gửi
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

                {/* Tab Content */}
                <div className="flex-1 overflow-y-auto bg-[#09101f] p-6"
                    style={{
                        scrollbarWidth: 'thin',
                        scrollbarColor: 'rgba(200, 170, 110, 0.3) transparent'
                    }}>
                    {activeTab === 'teams' && (
                        <TeamListTab
                            teams={teams}
                            isLoading={isLoading}
                            memberFilter={memberFilter}
                            onMemberFilterChange={setMemberFilter}
                            onRefresh={loadData}
                            onJoinRequest={handleJoinRequest}
                        />
                    )}

                    {activeTab === 'sent-requests' && (
                        <SentRequestsTab
                            requests={requests}
                            isLoading={isLoadingRequests}
                            onRefresh={loadRequests}
                            userId={userId}
                            tournamentId={tournamentId}
                            onUpdateRequest={handleUpdateRequest}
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
