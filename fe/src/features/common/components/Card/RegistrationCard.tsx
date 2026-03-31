import React, { useEffect, useState } from 'react';
import { BsPeople } from 'react-icons/bs';
import { FiCheckCircle, FiClock } from 'react-icons/fi';
import { GiCrown } from 'react-icons/gi';
import { toast } from 'react-toastify';
import type { Tournament } from '../../hooks/useTournamentDetail';
import userService from '../../../user/services/userService';
import { useAuth } from '../../../../context/AuthContext';
import { useTournamentHeader } from '../../../../context/TournamentHeaderContext';

interface TournamentInvitationData {
    id: number;
    userId: number;
    userName: string;
    userAvatar?: string;
    teamId: number;
    teamName: string;
    tournamentId: number;
    tournamentName: string;
    status: string;
    sentDate: string;
    expiredDate: string;
}

interface RegistrationCardProps {
    tournament: Tournament;
    isRegistered: boolean;
    isCheckingStatus: boolean;
    isCancelling: boolean;
    daysLeft: number | null;
    hoursLeft: number | null;
    minutesLeft: number | null;
    secondsLeft: number | null;
    onRegister: () => void;
    onCancel: () => void;
    onOpenTeamFinder: () => void;
    isInWaitingList: boolean;
    onOpenPersonalRegistration: () => void;
    hasPendingRegistration?: boolean;
    onOpenFinalize?: () => void;
}

/**
 * Registration card component with countdown timer and registration actions
 * Handles different tournament statuses (OPEN, CLOSE, ONGOING)
 * Shows team preparation UI when user has tournament invitation
 */
export const RegistrationCard: React.FC<RegistrationCardProps> = ({
    tournament,
    isRegistered,
    isCheckingStatus,
    isCancelling,
    onRegister,
    onCancel : _onCancel,
    onOpenTeamFinder,
    isInWaitingList,
    hasPendingRegistration,
    onOpenFinalize
}) => {
    const [myInvitation, setMyInvitation] = useState<TournamentInvitationData | null>(null);
    const [allMyInvitations, setAllMyInvitations] = useState<TournamentInvitationData[]>([]);
    const [teamInvitations, setTeamInvitations] = useState<TournamentInvitationData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isResponding, setIsResponding] = useState(false);
    const [isLeader, setIsLeader] = useState(false);
    const [leaderId, setLeaderId] = useState<number | null>(null);
    const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
    const [memberAvatarMap, setMemberAvatarMap] = useState<Record<number, string>>({});
    const { user } = useAuth();
    const { setTournamentData, tournamentData: headerData } = useTournamentHeader();

    const isFull = (tournament.registeredTeamsCount || 0) >= (tournament.maxTeams || tournament.numberOfTeam);
    const isOpen = tournament.status === 'REGISTRATION_OPEN';
    const isClosed = tournament.status === 'REGISTRATION_CLOSE' || tournament.status === 'ONGOING';

    // Don't show for FINISHED or UPCOMING
    if (tournament.status === 'FINISHED' || tournament.status === 'UPCOMING') {
        return null;
    }

    // Fetch user's invitations (pending or accepted) and check if there's one for this tournament
    useEffect(() => {
        const fetchInvitationData = async () => {
            try {
                setIsLoading(true);
                setIsLeader(false); // Reset leader status

                // Get all user's teams
                const teamsResponse = await userService.getMyTeams();
                const myTeams = teamsResponse?.data?.data || [];



                const allInvitations: TournamentInvitationData[] = [];
                const teamsMap = new Map<number, any>(); // teamId -> team data

                // For each team, check if there's an invitation for this tournament
                for (const team of myTeams) {
                    try {

                        const teamInvitationsResponse = await userService.getTournamentInvitations(
                            team.id,
                            tournament.id
                        );
                        // Backend đã filter chỉ trả về PENDING và ACCEPTED
                        const teamInvitations = teamInvitationsResponse?.data?.data || [];


                        // Check if current user has an invitation in this team
                        const currentUserInvite = teamInvitations.find(
                            (inv: TournamentInvitationData) => inv.userId === Number(user?.id)
                        );



                        if (currentUserInvite) {
                            allInvitations.push(currentUserInvite);
                            teamsMap.set(team.id, team);
                        }
                    } catch (err) {
                        console.error(`Error fetching invitations for team ${team.id}:`, err);
                    }
                }


                setAllMyInvitations(allInvitations);

                // Priority: Show ACCEPTED invitation if exists, otherwise show first PENDING
                const acceptedInvite = allInvitations.find(inv => inv.status === 'ACCEPTED');
                const inviteToShow = acceptedInvite || allInvitations[0];



                if (inviteToShow) {
                    setMyInvitation(inviteToShow);
                    setSelectedTeamId(inviteToShow.teamId);

                    // Update header context if user has ACCEPTED invitation
                    if (inviteToShow.status === 'ACCEPTED' && headerData) {
                        setTournamentData({
                            ...headerData,
                            hasAcceptedInvitation: true
                        });
                    }

                    // Check if user is LEADER by fetching team details
                    try {
                        const teamDetailsResponse = await userService.getTeamDetails(inviteToShow.teamId);
                        const teamData = teamDetailsResponse?.data?.data;
                        const members = teamData?.members || [];

                        // Build avatar map for quick lookup when rendering
                        const avatarMap: Record<number, string> = {};
                        (Array.isArray(members) ? members : []).forEach((m: any) => {
                            const uid = Number(m?.userId ?? m?.id);
                            const avatar = m?.userAvatar ?? m?.avatar ?? m?.user?.avatar ?? m?.user?.avatarUrl;
                            if (uid && avatar) avatarMap[uid] = avatar;
                        });
                        setMemberAvatarMap(avatarMap);

                        const leaderMember = members.find((m: any) => m.role === 'LEADER');
                        if (leaderMember) {
                            setLeaderId(leaderMember.userId || leaderMember.id);
                        } else {
                            setLeaderId(null);
                        }

                        const currentUserId = Number(user?.id);

                        const currentUserMember = members.find(
                            (member: any) => {
                                const memberId = member.userId || member.id;
                                return Number(memberId) === currentUserId;
                            }
                        );

                        if (currentUserMember && currentUserMember.role === 'LEADER') {
                            setIsLeader(true);
                        } else {
                            setIsLeader(false);
                        }
                    } catch (err) {
                        console.error('Error checking leader status:', err);
                        setIsLeader(false);
                        setLeaderId(null);
                    }

                    try {
                        const teamResponse = await userService.getTournamentInvitations(
                            inviteToShow.teamId,
                            tournament.id
                        );
                        setTeamInvitations(teamResponse?.data?.data || []);
                    } catch (err) {
                        console.error('Error fetching team invitations:', err);
                    }
                } else {
                    setMyInvitation(null);
                    setIsLeader(false);
                }
            } catch (err) {
                console.error('Error fetching invitation data:', err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchInvitationData();
    }, [tournament.id, user?.id]);

    const handleRespond = async (action: 'accept' | 'decline') => {
        if (!myInvitation) return;

        try {
            setIsResponding(true);
            await userService.respondToTournamentInvitation(myInvitation.id, action);

            toast.success(action === 'accept'
                ? 'Bạn đã chấp nhận lời mời!'
                : 'Bạn đã từ chối lời mời'
            );

            if (action === 'accept') {
                // After accepting, update the invitation status locally
                setMyInvitation({
                    ...myInvitation,
                    status: 'ACCEPTED'
                });

                // Update tournament header context to hide registration button
                if (headerData) {
                    setTournamentData({
                        ...headerData,
                        hasAcceptedInvitation: true
                    });
                }

                // Refresh team invitations to show updated member count
                if (myInvitation.teamId) {
                    const teamResponse = await userService.getTournamentInvitations(
                        myInvitation.teamId,
                        tournament.id
                    );
                    setTeamInvitations(teamResponse?.data?.data || []);
                }
            } else {
                // After declining, remove the invitation from view
                setMyInvitation(null);
                setTeamInvitations([]);
            }
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Có lỗi xảy ra');
        } finally {
            setIsResponding(false);
        }
    };


    // Show loading spinner while fetching invitation data
    if (isLoading) {
        return (
            <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-4">
                <div className="flex items-center gap-2 mb-3">
                    <BsPeople className="text-lg text-brand-accent" />
                    <h3 className="text-base font-bold text-brand-text-main">Đăng ký tham gia</h3>
                </div>
                <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-3 border-brand-accent border-t-transparent rounded-full animate-spin"></div>
                </div>
            </div>
        );
    }

    if (myInvitation && !isLeader && !isRegistered && !hasPendingRegistration) {
                const acceptedInvitations = teamInvitations.filter(inv => inv.status === 'ACCEPTED');
                const orderedInvitations = leaderId
                        ? [
                                ...acceptedInvitations.filter(inv => inv.userId === leaderId),
                                ...acceptedInvitations.filter(inv => inv.userId !== leaderId)
                            ]
                        : acceptedInvitations;
        const isPending = myInvitation.status === 'PENDING';

        return (
            <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-4">
                <div className="flex items-center gap-2 mb-3">
                    <BsPeople className="text-lg text-brand-accent" />
                    <h3 className="text-base font-bold text-brand-text-main">Chuẩn bị tham gia</h3>
                </div>

                <div className="space-y-3">
                    {/* Team selector dropdown if multiple PENDING invitations */}
                    {allMyInvitations.length > 1 && !allMyInvitations.some(inv => inv.status === 'ACCEPTED') && (
                        <div className="bg-warning-500/10 border border-warning-500/30 rounded-theme p-3">
                            <p className="text-sm text-warning-300 mb-2 flex items-center gap-1">
                                <FiClock className="flex-shrink-0" />
                                Bạn có {allMyInvitations.length} lời mời cho giải đấu này
                            </p>
                            <select
                                value={selectedTeamId || ''}
                                onChange={async (e) => {
                                    const newTeamId = Number(e.target.value);
                                    setSelectedTeamId(newTeamId);

                                    const newInvite = allMyInvitations.find(inv => inv.teamId === newTeamId);
                                    if (newInvite) {
                                        setMyInvitation(newInvite);

                                        // Fetch team details to check leader
                                        try {
                                            const teamDetailsResponse = await userService.getTeamDetails(newTeamId);
                                            const teamData = teamDetailsResponse?.data?.data;
                                            const members = teamData?.members || [];

                                            // Build avatar map for new team
                                            const avatarMap: Record<number, string> = {};
                                            (Array.isArray(members) ? members : []).forEach((m: any) => {
                                                const uid = Number(m?.userId ?? m?.id);
                                                const avatar = m?.userAvatar ?? m?.avatar ?? m?.user?.avatar ?? m?.user?.avatarUrl;
                                                if (uid && avatar) avatarMap[uid] = avatar;
                                            });
                                            setMemberAvatarMap(avatarMap);

                                            // Find the leader of the team
                                            // Backend only returns ACTIVE members, so no need to check status
                                            const leaderMember = members.find((m: any) => m.role === 'LEADER');
                                            if (leaderMember) {
                                                setLeaderId(leaderMember.userId || leaderMember.id);
                                            } else {
                                                setLeaderId(null);
                                            }

                                            // Check if current user is leader
                                            const currentUserId = Number(user?.id);
                                            const currentUserMember = members.find(
                                                (member: any) => {
                                                    const memberId = member.userId || member.id;
                                                    return Number(memberId) === currentUserId;
                                                }
                                            );

                                            if (currentUserMember && currentUserMember.role === 'LEADER') {
                                                setIsLeader(true);
                                            } else {
                                                setIsLeader(false);
                                            }
                                        } catch (err) {
                                            console.error('Error checking leader status:', err);
                                            setIsLeader(false);
                                            setLeaderId(null);
                                        }

                                        // Fetch team invitations for new team
                                        try {
                                            const teamResponse = await userService.getTournamentInvitations(
                                                newTeamId,
                                                tournament.id
                                            );
                                            setTeamInvitations(teamResponse?.data?.data || []);
                                        } catch (err) {
                                            console.error('Error fetching team invitations:', err);
                                        }
                                    }
                                }}
                                className="w-full px-3 py-2 rounded-theme input-theme focus:ring-2 focus:ring-brand-accent focus:border-brand-accent outline-none"
                            >
                                {allMyInvitations.map((inv) => (
                                    <option key={inv.teamId} value={inv.teamId}>
                                        {inv.teamName}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Team name */}
                    <div className="text-sm text-brand-text-muted">
                        Đội: <span className="text-brand-text-main font-semibold">{myInvitation.teamName}</span>
                    </div>

                    {/* 7 Avatar Slots */}
                    <div className="bg-brand-surface-soft border border-theme rounded-theme p-4">
                        <div className="text-xs text-brand-text-muted mb-2">Thành viên xác nhận tham gia giải đấu</div>
                        <div className="grid grid-cols-7 gap-2">
                            {[...Array(7)].map((_, index) => {
                                const invitation = orderedInvitations[index];
                                // Check if this invitation belongs to the leader
                                const isLeaderSlot = invitation && leaderId && invitation.userId === leaderId;
                                return (
                                    <div
                                        key={index}
                                        className="aspect-square relative group"
                                        title={invitation ? invitation.userName : 'Chưa có thành viên'}
                                    >
                                        {invitation ? (
                                            <div className="relative w-full h-full">
                                                <img
                                                    src={
                                                        memberAvatarMap[invitation.userId] ||
                                                        invitation.userAvatar ||
                                                        `https://ui-avatars.com/api/?name=${encodeURIComponent(invitation.userName)}&background=random`
                                                    }
                                                    alt={invitation.userName}
                                                    className="w-full h-full rounded-full object-cover border-2 border-green-400 shadow-lg"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(invitation.userName)}&background=random`;
                                                    }}
                                                />
                                                <FiCheckCircle className="absolute -bottom-0.5 -right-0.5 w-3 h-3 text-success-400 bg-brand-surface rounded-full" />
                                                {isLeaderSlot && (
                                                    <div className="absolute -top-1.5 -left-1 text-warning-400 drop-shadow-md transform -rotate-12">
                                                        <GiCrown className="w-4 h-4 fill-warning-400" />
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="w-full h-full rounded-full bg-brand-surface-soft border-2 border-dashed border-theme flex items-center justify-center">
                                                <span className="text-brand-text-muted text-xs">{index + 1}</span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        <div className="text-xs text-brand-text-muted mt-2 text-center">
                            {acceptedInvitations.length}/7 đã xác nhận
                        </div>
                    </div>

                    {/* User's invitation status */}
                    {isPending ? (
                        <div className="bg-warning-500/10 border border-warning-500/30 rounded-theme p-4">
                            <div className="flex items-center gap-2 mb-3">
                                <FiClock className="text-warning-400" />
                                <span className="text-sm text-warning-300 font-semibold">
                                    Bạn được đội {myInvitation.teamName} mời tham gia giải đấu này
                                </span>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => handleRespond('accept')}
                                    disabled={isResponding}
                                    className="flex-1 py-2 px-4 rounded-theme bg-success-500 hover:bg-success-600 text-white font-semibold transition-all disabled:opacity-50"
                                >
                                    {isResponding ? '...' : 'Chấp nhận'}
                                </button>
                                <button
                                    onClick={() => handleRespond('decline')}
                                    disabled={isResponding}
                                    className="flex-1 py-2 px-4 rounded-theme bg-error-500 hover:bg-error-600 text-white font-semibold transition-all disabled:opacity-50"
                                >
                                    {isResponding ? '...' : 'Từ chối'}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-success-500/10 border border-success-500/30 rounded-theme p-3 text-center">
                            <p className="text-success-400 font-semibold text-sm flex items-center justify-center gap-2">
                                <FiCheckCircle /> Bạn đã xác nhận tham gia
                            </p>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // Original UI for users without invitations
    return (
        <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-4">
            <div className="flex items-center gap-2 mb-3">
                <BsPeople className="text-lg text-brand-accent" />
                <h3 className="text-base font-bold text-brand-text-main">Đăng ký tham gia</h3>
            </div>

            <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <span className="text-brand-text-muted text-sm">Đã đăng ký:</span>
                    <span className="text-brand-text-main font-semibold text-sm">
                        {tournament.registeredTeamsCount || 0}/{tournament.numberOfTeam} đội
                    </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-brand-surface-soft rounded-full h-2">
                    <div
                        className={`h-2 rounded-full transition-all duration-300 ${isFull
                            ? 'bg-error-500'
                            : 'bg-brand-accent'
                            }`}
                        style={{
                            width: `${Math.min(100, ((tournament.registeredTeamsCount || 0) / (tournament.maxTeams || tournament.numberOfTeam)) * 100)}%`
                        }}
                    />
                </div>

                {/* Status Messages */}
                {isClosed && (
                    <div className="bg-warning-500/10 border border-warning-500/30 rounded-theme p-4 text-center">
                        <p className="text-warning-400 font-semibold text-lg">
                            {tournament.status === 'ONGOING' ? '⚔️ Giải đấu đang diễn ra' : '🔒 Đã đóng đăng ký'}
                        </p>
                    </div>
                )}

                {isFull && isOpen && (
                    <div className="bg-error-500/10 border border-error-500/30 rounded-theme p-4 text-center">
                        <p className="text-error-400 font-semibold text-lg">🚫 Đã đủ đội</p>
                    </div>
                )}

                {/* Pending Registration Notice - Chỉ hiển khi giải đấu đang mở đăng ký */}
                {isOpen && hasPendingRegistration && onOpenFinalize && (
                    <div className="bg-warning-500/10 border border-warning-500/30 rounded-theme p-4">
                        <div className="flex items-start gap-3 mb-3">
                            <div className="p-2 rounded-theme bg-warning-500/20">
                                <svg className="w-5 h-5 text-warning-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div className="flex-1">
                                <h4 className="font-semibold text-sm text-warning-300">
                                    📝 Bạn có đơn đăng ký chưa hoàn tất
                                </h4>
                                <p className="text-xs text-brand-text-muted mt-1">
                                    Vui lòng điền thông tin thành viên và hoàn tất thanh toán để hoàn thành đăng ký
                                </p>
                            </div>
                        </div>
                        <button
                            className="w-full font-semibold py-2.5 px-4 rounded-theme bg-warning-500 hover:bg-warning-600 text-white transition-all duration-200 shadow-lg hover:shadow-warning-500/30 transform hover:scale-[1.02]"
                            onClick={onOpenFinalize}
                        >
                            ✨ Hoàn thiện đơn đăng ký
                        </button>
                    </div>
                )}

                {/* Registration Actions */}
                {!isFull && isOpen && !hasPendingRegistration && (
                    <div className="space-y-3">
                        {/* Countdown Display - Commented out but kept for future use
                        {daysLeft !== null && daysLeft >= 0 && (
                            <div className={`rounded-lg p-3 text-center ${
                                daysLeft < 1
                                    ? 'bg-red-500/10 border border-red-500/30'
                                    : 'bg-blue-500/10 border border-blue-500/30'
                            }`}>
                                <p className={`font-semibold ${
                                    daysLeft < 1 ? 'text-red-400 animate-pulse' : 'text-blue-400'
                                }`}>
                                    ⏰ Còn {daysLeft < 1
                                        ? `${hoursLeft}h:${minutesLeft?.toString().padStart(2, '0')}m:${secondsLeft?.toString().padStart(2, '0')}s`
                                        : `${daysLeft} ngày`
                                    } để đăng ký
                                </p>
                            </div>
                        )} */}

                        {/* Only show registration button if not in waiting list */}
                        {!isInWaitingList && (
                            <div className="flex items-center gap-2">
                                <button
                                    className={`w-full font-semibold py-3 px-4 rounded-theme transition-all duration-200 ${isRegistered
                                        ? 'bg-success-500/40 border border-success-500/60 text-success-300 shadow-lg shadow-success-500/30 cursor-default'
                                        : 'btn-primary-theme'
                                        }`}
                                    onClick={() => !isRegistered && onRegister()}
                                    disabled={isCheckingStatus || isRegistered || isCancelling}
                                >
                                    {isCheckingStatus ? (
                                        <span className="flex items-center justify-center gap-1">
                                            <span className="w-3 h-3 border-2 border-t-transparent rounded-full animate-spin"></span>
                                            <span>...</span>
                                        </span>
                                    ) : isRegistered ? (
                                        <span className="flex items-center justify-center gap-1">
                                            <span></span> Đã xác nhận tham gia
                                        </span>
                                    ) : (
                                        'Bắt đầu đăng ký'
                                    )}
                                </button>
                            </div>
                        )}

                        {/* Waiting list (personal registration) highlight */}
                        {isInWaitingList && (
                            <div className="rounded-theme p-5 border-2 bg-brand-accent-soft border-brand-accent/40 shadow-theme">
                                <div className="flex items-start gap-4 mb-4">
                                    <div className="p-2.5 rounded-theme bg-brand-accent/25 ring-2 ring-brand-accent/30">
                                        <svg className="w-6 h-6 text-brand-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-3.33 0-6 2.24-6 5 0 .55.45 1 1 1h10c.55 0 1-.45 1-1 0-2.76-2.67-5-6-5z" />
                                        </svg>
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-sm md:text-base text-brand-accent animate-pulse">
                                            Bạn đã đăng ký tham gia cá nhân
                                        </h4>
                                        <p className="text-[11px] md:text-xs text-brand-text-muted mt-2 leading-relaxed">
                                            Hồ sơ của bạn đang hiển thị cho các đội. Hãy chờ họ xem xét và gửi <span className="text-brand-accent font-medium">lời mời vào đội</span>. Bạn cũng có thể chủ động gửi yêu cầu tham gia các đội đang tìm thành viên để tăng cơ hội được chọn.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    className="w-full font-semibold py-3 px-4 rounded-theme text-white text-sm btn-primary-theme transition-all duration-200 tracking-wide"
                                    onClick={onOpenTeamFinder}
                                >
                                    Quản lý tham gia cá nhân
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
