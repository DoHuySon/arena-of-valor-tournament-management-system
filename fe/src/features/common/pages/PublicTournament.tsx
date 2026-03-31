import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { favoriteTournamentAPI } from '../../../api/favoriteTournamentAPI';
import PageMeta from '../../../components/common/PageMeta';
import { useAuth } from '../../../context/AuthContext';
import { useTournamentHeader } from '../../../context/TournamentHeaderContext';
import { ReceivedInvitesModal } from '../../teamFinder/components/ReceivedInvitesModal';
import { TeamFinderModal } from '../../teamFinder/components/TeamFinderModal';
import PersonalRegistrationConfirm from "../../tournamentRegistration/components/PersonalRegistrationConfirm";
import TournamentRegistrationModal from '../../tournamentRegistration/components/TournamentRegistrationModal';
import RegistrationManagementModal from '../../tournamentRegistration/components/teamRegistrationManage/modals/RegistrationManagementModal';
import tournamentRegistrationService from '../../tournamentRegistration/services/tournamentRegistrationService';
import waitingListService from '../../tournamentRegistration/services/waitingListService';
import userService from '../../user/services/userService';
import { PrizePoolCard } from '../components/Card/PrizePoolCard';
import { RegistrationCard } from '../components/Card/RegistrationCard';
import { TimelineCard } from '../components/Card/TimelineCard';
import { TournamentStatusCard } from '../components/Card/TournamentStatusCard';
import { RegulationsSection } from '../components/Section/RegulationsSection';
import { RulesSection } from '../components/Section/RulesSection';
import { TournamentBanner } from '../components/TournamentBanner';
import { TournamentInfoGrid } from '../components/TournamentInfoGrid';
import { useCountdown } from '../hooks/useCountdown';
import { useTournamentDetail } from '../hooks/useTournamentDetail';

export default function PublicTournament() {
    const { tournamentId } = useParams();
    const { user } = useAuth();
    const { setTournamentData } = useTournamentHeader();
    const navigate = useNavigate();

    // Use custom hooks
    const { tournament, loading } = useTournamentDetail(tournamentId);

    // Force update title when tournament loads
    useEffect(() => {
        if (tournament) {
            document.title = `${tournament.title} - Arenium`;
        }
    }, [tournament]);
    const { daysLeft, hoursLeft, minutesLeft, secondsLeft } = useCountdown(
        tournament?.status === 'REGISTRATION_OPEN' ? tournament?.registrationCloseDate : null
    );

    // Local states
    const [open, setOpen] = useState(false);
    const [isRegistered, setIsRegistered] = useState(false);
    const [isCheckingStatus, setIsCheckingStatus] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);
    const [showTeamFinder, setShowTeamFinder] = useState(false);
    const [showReceivedInvites, setShowReceivedInvites] = useState(false);
    const [isInWaitingList, setIsInWaitingList] = useState(false);
    const [showPersonalRegistrationConfirm, setShowPersonalRegistrationConfirm] = useState(false);
    const [hasPendingRegistration, setHasPendingRegistration] = useState(false);
    const [showFinalizeModal, setShowFinalizeModal] = useState(false);
    const [finalizeTeamId, setFinalizeTeamId] = useState<number | null>(null);
    const [finalizeRegistrationId, setFinalizeRegistrationId] = useState<number | null>(null);
    const [_registeredTeamName, setRegisteredTeamName] = useState<string>("");
    const [isFavorited, setIsFavorited] = useState(false);
    const [hasAcceptedInvitation, setHasAcceptedInvitation] = useState(false);
    const [hasPendingInvitation, setHasPendingInvitation] = useState(false);

    async function checkAcceptedInvitation() {
        if (!user?.id || !tournamentId) return;
        try {
            const teamsResponse = await userService.getMyTeams();
            const myTeams = teamsResponse?.data?.data || [];

            let foundAccepted = false;
            let foundPending = false;

            for (const team of myTeams) {
                try {
                    if (team.role?.toLowerCase() === 'leader') {
                        continue;
                    }

                    const invitationsResponse = await userService.getTournamentInvitations(
                        team.id,
                        Number(tournamentId)
                    );
                    const invitations = invitationsResponse?.data?.data || [];

                    const hasAccepted = invitations.some(
                        (inv: any) => inv.userId === Number(user.id) && inv.status === 'ACCEPTED'
                    );
                    const hasPending = invitations.some(
                        (inv: any) => inv.userId === Number(user.id) && inv.status === 'PENDING'
                    );

                    if (hasAccepted) foundAccepted = true;
                    if (hasPending) foundPending = true;

                    if (foundAccepted) break;
                } catch (err) {
                    console.error(`Error checking invitations for team ${team.id}:`, err);
                }
            }

            setHasAcceptedInvitation(foundAccepted);
            setHasPendingInvitation(foundPending && !foundAccepted);
        } catch (error) {
            console.error("Error checking accepted invitation:", error);
            setHasAcceptedInvitation(false);
            setHasPendingInvitation(false);
        }
    }

    async function checkFavoriteStatus() {
        if (!user?.id || !tournamentId) return;
        try {
            const favorited = await favoriteTournamentAPI.isFavorited(Number(user.id), Number(tournamentId));
            setIsFavorited(favorited);
        } catch (error) {
            console.error("Error checking favorite status:", error);
        }
    }

    async function checkWaitingListStatus() {
        if (!user?.id || !tournamentId) return;
        try {
            const response = await waitingListService.isUserInWaitingList(Number(user.id), Number(tournamentId));
            setIsInWaitingList(response.data.data);
        } catch (error) {
            console.error("Error checking waiting list status:", error);
            setIsInWaitingList(false);
        }
    }

    async function checkPendingRegistration() {
        if (!user?.id || !tournamentId) return;
        try {
            const payload = { userId: Number(user.id), tournamentId: parseInt(tournamentId) };
            const response = await tournamentRegistrationService.checkEligibility(payload);

            if (response.ineligibleReason === "ALREADY_IN_A_TEAM") {
                const teaminfo = await tournamentRegistrationService.getRegistrationInfo(
                    Number(user.id),
                    parseInt(tournamentId)
                );

                // Chỉ hiển thị "hoàn thiện đơn đăng ký" nếu là leader và status là PENDING
                if (teaminfo.leaderId === Number(user.id) && teaminfo.status === "PENDING") {
                    setHasPendingRegistration(true);
                    setFinalizeTeamId(teaminfo.teamId || null);
                    setFinalizeRegistrationId(teaminfo.registrationId || null);
                    setRegisteredTeamName(teaminfo.teamName || "");
                } else {
                    setHasPendingRegistration(false);
                }
            } else {
                setHasPendingRegistration(false);
            }
        } catch (error) {
            console.error("Error checking pending registration:", error);
            setHasPendingRegistration(false);
        }
    }

    // Update tournament header context
    useEffect(() => {
        if (!tournament) return;

        setTournamentData({
            id: tournament.id,
            title: tournament.title,
            status: tournament.status,
            endDate: tournament.endDate,
            registrationCloseDate: tournament.registrationCloseDate,
            registeredTeamsCount: tournament.registeredTeamsCount,
            numberOfTeam: tournament.numberOfTeam,
            maxTeams: tournament.maxTeams,
            isRegistered,
            isCheckingStatus,
            isCancelling,
            hasAcceptedInvitation,
            hasPendingInvitation,
            onRegister: () => setOpen(true),
            onCancelRegistration: isRegistered ? handleCancelRegistration : undefined
        });

        return () => {
            setTournamentData(null);
        };
    }, [tournament, isRegistered, isCheckingStatus, isCancelling, hasAcceptedInvitation, hasPendingInvitation, setTournamentData]);

    // Check registration status
    const checkRegistrationStatus = async () => {
        if (!user?.id || !tournamentId) return;

        setIsCheckingStatus(true);
        try {
            const status = await tournamentRegistrationService.checkRegistrationStatus(
                Number(user?.id),
                parseInt(tournamentId)
            );
            setIsRegistered(status.isRegistered);
        } catch (error) {
            console.error("Error checking registration status:", error);
            setIsRegistered(false);
        } finally {
            setIsCheckingStatus(false);
        }
    };
    useEffect(() => {
        checkRegistrationStatus();
        checkWaitingListStatus();
        checkPendingRegistration();
        checkFavoriteStatus();
        checkAcceptedInvitation();
    }, [user?.id, tournamentId]);

    const updateUi = async () => {
        setIsCheckingStatus(true);
        await Promise.all([
            checkRegistrationStatus(),
            checkAcceptedInvitation(),
            checkWaitingListStatus(),
            checkPendingRegistration()
        ]);
        setIsCheckingStatus(false);
    }

    const handleCancelRegistration = async () => {
        if (!user?.id || !tournamentId) {
            toast.error("Thiếu thông tin để hủy đăng ký.");
            return;
        }

        const result = await Swal.fire({
            title: 'Hủy đăng ký?',
            text: 'Bạn có chắc chắn muốn hủy đăng ký tham gia giải đấu này?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Hủy đăng ký',
            cancelButtonText: 'Đóng',
            background: '#1f2937',
            color: '#fff',
        });
        if (result.isConfirmed) {
            setIsCancelling(true);
            try {
                await tournamentRegistrationService.cancelRegistration(parseInt(tournamentId), Number(user.id));
                toast.success("Hủy đăng ký thành công!");
                await updateUi();
            } catch (error: any) {
                toast.error(error?.response?.data?.message || "Hủy đăng ký thất bại.");
            } finally {
                setIsCancelling(false);
            }
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-brand-bg-main">
                <div className="text-brand-text-main text-xl">Đang tải thông tin giải đấu...</div>
            </div>
        );
    }

    if (!tournament) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-brand-bg-main">
                <div className="text-brand-text-main text-xl">Không tìm thấy giải đấu</div>
            </div>
        );
    }

    return (
        <>
            <PageMeta
                title={tournament ? `${tournament.title} - Arenium` : "Chi tiết giải đấu - Arenium"}
                description={tournament?.description?.replace(/<[^>]*>/g, '').substring(0, 160) || "Xem chi tiết thông tin giải đấu Liên Quân Mobile tại Arenium"}
            />
            <div className="container mx-auto -mt-5">
                {/* Tournament Banner */}
                <TournamentBanner
                    title={tournament.title}
                    bannerImage={tournament.bannerImage}
                    startDate={tournament.registrationOpenDate}
                    endDate={tournament.endDate}
                    formatDate={formatDate}
                    tournamentId={tournament.id}
                    isFavorited={isFavorited}
                    onFavorite={async (id) => {
                        if (!user?.id) {
                            toast.info("Vui lòng đăng nhập để quan tâm giải đấu");
                            return;
                        }

                        try {
                            const added = await favoriteTournamentAPI.toggleFavorite(Number(user.id), id);
                            setIsFavorited(added);

                            if (added) {
                                toast.success(
                                    <div>
                                        <button
                                            onClick={() => {
                                                toast.dismiss();
                                                navigate('/user-profile?tab=favourite');
                                            }}
                                            className="mt-2 px-3 py-1 bg-brand-accent/20 hover:bg-brand-accent/30 rounded-theme text-sm font-medium transition-colors text-brand-text-main"
                                        >
                                            Đã thêm giải đấu vào danh sách quan tâm, xem ngay →
                                        </button>
                                    </div>,
                                    { autoClose: 5000 }
                                );
                            } else {
                                toast.info(`Đã bỏ quan tâm giải đấu`);
                            }
                        } catch (error: any) {
                            console.error('Error toggling favorite:', error);
                            toast.error(error?.response?.data?.message || "Không thể thực hiện thao tác");
                        }
                    }}
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* Left Column - Tournament Details */}
                    <div className="lg:col-span-2">
                        <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-4">
                            <h2 className="text-lg font-bold text-brand-text-main mb-4">
                                I. GIỚI THIỆU
                            </h2>

                            {/* Tournament Info Grid */}
                            <TournamentInfoGrid
                                organizationUnit={tournament.organizationUnit}
                                gameMode={tournament.gameMode || "Liên Quân Mobile"}
                                numberOfTeam={tournament.numberOfTeam}
                                competitionLocation={tournament.competitionLocation}
                                registrationFee={tournament.registrationFee}
                            />

                            {/* Tournament Description */}
                            <div className="prose prose-invert max-w-none">
                                <div
                                    className="text-brand-text-muted leading-relaxed text-sm"
                                    dangerouslySetInnerHTML={{ __html: tournament.description }}
                                />
                            </div>

                            {/* Regulations Section */}
                            <RegulationsSection regulations={tournament.regulations || []} />

                            {/* Rules Section */}
                            <RulesSection rules={tournament.tournamentRules || []} />
                        </div>
                    </div>

                    {/* Right Column - Cards */}
                    <div className="space-y-3">
                        {/* Registration Card */}
                        <RegistrationCard
                            tournament={tournament}
                            isRegistered={isRegistered}
                            isCheckingStatus={isCheckingStatus}
                            isCancelling={isCancelling}
                            daysLeft={daysLeft}
                            hoursLeft={hoursLeft}
                            minutesLeft={minutesLeft}
                            secondsLeft={secondsLeft}
                            onRegister={() => setOpen(true)}
                            onCancel={handleCancelRegistration}
                            onOpenTeamFinder={() => setShowReceivedInvites(true)}
                            isInWaitingList={isInWaitingList}
                            onOpenPersonalRegistration={() => setShowPersonalRegistrationConfirm(true)}
                            hasPendingRegistration={hasPendingRegistration}
                            onOpenFinalize={() => setShowFinalizeModal(true)}
                        />

                        {/* Status Card for FINISHED/UPCOMING/ONGOING */}
                        {(tournament.status === 'FINISHED' || tournament.status === 'UPCOMING' || tournament.status === 'ONGOING' || tournament.status === 'REGISTRATION_CLOSE') && (
                            <TournamentStatusCard
                                status={tournament.status}
                                tournamentId={tournament.id}
                            />
                        )}

                        {/* Prize Pool Card */}
                        <PrizePoolCard
                            totalPrize={tournament.totalPrize || 0}
                            prizeDistribution={tournament.prizeDistribution || []}
                            formatCurrency={formatCurrency}
                        />

                        {/* Timeline Card */}
                        <TimelineCard timeline={tournament.timeline || []} />
                    </div>
                </div>

                {/* Registration Modal */}
                <TournamentRegistrationModal
                    isOpen={open}
                    onClose={async () => {
                        setOpen(false);
                        // Reload all statuses after modal closes
                        await checkWaitingListStatus();
                        await checkPendingRegistration();
                    }}
                    tournamentId={tournament?.id ?? 0}
                />

                {/* Team Finder Modal */}
                {user?.id && tournament?.id && (
                    <TeamFinderModal
                        isOpen={showTeamFinder}
                        onClose={() => setShowTeamFinder(false)}
                        onSwitchToInvites={() => {
                            setShowTeamFinder(false);
                            setShowReceivedInvites(true);
                        }}
                        userId={Number(user.id)}
                        tournamentId={tournament.id}
                        onLeftWaitingList={async () => {
                            // Sau khi hủy đăng ký tham gia: cập nhật lại flag và các trạng thái liên quan
                            await updateUi();
                            setIsInWaitingList(false);
                        }}
                    />
                )}

                {/* Received Invites Modal */}
                {user?.id && tournament?.id && (
                    <ReceivedInvitesModal
                        isOpen={showReceivedInvites}
                        onClose={() => setShowReceivedInvites(false)}
                        onSwitchToFinder={() => {
                            setShowReceivedInvites(false);
                            setShowTeamFinder(true);
                        }}
                        userId={Number(user.id)}
                        tournamentId={tournament.id}
                        onLeftWaitingList={async () => {
                            await updateUi();
                            setIsInWaitingList(false);
                        }}
                    />
                )}

                {/* Personal Registration Confirm Modal */}
                {user?.id && tournament?.id && (
                    <PersonalRegistrationConfirm
                        isOpen={showPersonalRegistrationConfirm}
                        onClose={() => setShowPersonalRegistrationConfirm(false)}
                        userId={Number(user.id)}
                        tournamentId={tournament.id}
                        onSuccess={async () => {
                            setShowPersonalRegistrationConfirm(false);
                            toast.success("Đăng ký tham gia cá nhân thành công!");
                            // Reload all statuses
                            await updateUi();
                        }}
                    />
                )}
                {/* Finalize Team Review Modal (via RegistrationManagementModal) */}
                {showFinalizeModal && finalizeTeamId && finalizeRegistrationId && (
                    <RegistrationManagementModal
                        isOpen={showFinalizeModal}
                        onClose={() => {
                            setShowFinalizeModal(false);
                            setHasPendingRegistration(false);
                            setFinalizeTeamId(null);
                            setFinalizeRegistrationId(null);
                            setRegisteredTeamName("");
                            checkPendingRegistration();
                        }}
                        teamId={finalizeTeamId}
                        registrationId={finalizeRegistrationId}
                        tournamentId={tournament.id}
                        initialStep={2}
                    />
                )}
            </div>
        </>
    );
}
