import React, { useState } from 'react';
import { MatchPermissions, TeamCheckInInfo, TeamCheckInStatus } from '../../types/matchDetail.types';
import { MatchState, MatchFinishType } from '../../types/bracket.types';
import { matchApiService } from '../../services/matchApiService';
import { toast } from 'react-toastify';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import { TeamCheckInDetailModal } from './TeamCheckInDetailModal';
import { ScoreEntryModal } from './ScoreEntryModal';

interface TeamsSectionProps {
    matchId: number;
    matchState: MatchState;
    finishType: MatchFinishType | null;
    permissions: MatchPermissions | null;
    teamA: { id: number; name: string; registrationId?: number } | null;
    teamB: { id: number; name: string; registrationId?: number } | null;
    teamACheckIn: TeamCheckInInfo | null;
    teamBCheckIn: TeamCheckInInfo | null;
    scoreA: number | null;
    scoreB: number | null;
    winnerId: number | null;
    roundNumber?: number;
    scheduledTime?: string | null;
    onMatchUpdated: (updates: any) => void;
}

export const TeamsSection: React.FC<TeamsSectionProps> = ({
    matchId,
    matchState,
    finishType,
    permissions,
    teamA,
    teamB,
    teamACheckIn,
    teamBCheckIn,
    scoreA,
    scoreB,
    winnerId,
    roundNumber,
    scheduledTime,
    onMatchUpdated,
}) => {
    // === STATE ===
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [detailModalAction, setDetailModalAction] = useState<'checkIn' | 'disqualify'>('checkIn');
    const [selectedTeamForDetail, setSelectedTeamForDetail] = useState<{ id: number; name: string; registrationId: number } | null>(null);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState<'startMatch' | 'finishMatch'>('startMatch');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showScoreEntryModal, setShowScoreEntryModal] = useState(false);

    // === HELPERS ===
    const getTeamCheckInStatus = (checkIn: TeamCheckInInfo | null): TeamCheckInStatus => {
        return checkIn?.status ?? 'PENDING';
    };

    const getStatusBadge = (status: TeamCheckInStatus) => {
        const badges = {
            CHECKED_IN: { 
                text: 'Đã check-in', 
                bg: 'bg-success-500/20', 
                textColor: 'text-success-300', 
                border: 'border-success-500/30' 
            },
            DISQUALIFIED: { 
                text: 'Bỏ giải', 
                bg: 'bg-error-500/20', 
                textColor: 'text-error-300', 
                border: 'border-error-500/30' 
            },
            PENDING: { 
                text: 'Đang chờ', 
                bg: 'bg-warning-500/20', 
                textColor: 'text-warning-300', 
                border: 'border-warning-500/30' 
            },
        };
        const badge = badges[status];
        return (
            <span className={`px-2.5 py-1 text-[10px] font-semibold ${badge.bg} ${badge.textColor} rounded-theme border ${badge.border}`}>
                {badge.text}
            </span>
        );
    };

    const getCardBorderClass = (team: { id: number } | null, checkInStatus: TeamCheckInStatus) => {
        if (winnerId && team && team.id === winnerId) {
            return 'border-brand-accent shadow-[0_0_16px_var(--color-brand-glow)] bg-brand-accent-soft';
        }
        if (permissions?.canCheckIn || permissions?.canForfeit) {
            if (checkInStatus === 'DISQUALIFIED') return 'border-error-500/50 bg-error-500/5';
            if (checkInStatus === 'CHECKED_IN') return 'border-success-500/50 bg-success-500/5';
        }
        return 'border-theme bg-brand-surface-soft';
    };

    // === COMPUTED STATE ===
    const teamAStatus = getTeamCheckInStatus(teamACheckIn);
    const teamBStatus = getTeamCheckInStatus(teamBCheckIn);
    const bothTeamsProcessed = (teamAStatus !== 'PENDING') && (teamBStatus !== 'PENDING');
    const bothCheckedIn = teamAStatus === 'CHECKED_IN' && teamBStatus === 'CHECKED_IN';
    const hasAnyDisqualified = teamAStatus === 'DISQUALIFIED' || teamBStatus === 'DISQUALIFIED';
    const canFinishWithoutStart = bothTeamsProcessed && hasAnyDisqualified;

    // === HANDLERS ===
    const openDetailModal = (action: 'checkIn' | 'disqualify', team: { id: number; name: string; registrationId?: number }) => {
        if (!team.registrationId) {
            toast.error('Không tìm thấy thông tin đăng ký của đội');
            return;
        }
        setDetailModalAction(action);
        setSelectedTeamForDetail({ id: team.id, name: team.name, registrationId: team.registrationId });
        setShowDetailModal(true);
    };

    const handleDetailModalConfirm = async (reason?: string) => {
        if (!selectedTeamForDetail) return;

        const result = detailModalAction === 'checkIn'
            ? await matchApiService.checkInTeam(matchId, selectedTeamForDetail.registrationId)
            : await matchApiService.forfeitTeam(matchId, selectedTeamForDetail.registrationId, reason!);

        toast.success(detailModalAction === 'checkIn'
            ? `${selectedTeamForDetail.name} đã check-in thành công!`
            : `Đã bỏ giải đội ${selectedTeamForDetail.name}`
        );

        if (result) onMatchUpdated(result);
    };

    const openConfirmModal = (action: 'startMatch' | 'finishMatch') => {
        setConfirmAction(action);
        setShowConfirmModal(true);
    };

    const handleConfirm = async () => {
        setIsSubmitting(true);
        try {
            const result = confirmAction === 'startMatch'
                ? await matchApiService.startMatch(matchId)
                : await matchApiService.finishMatch(matchId);

            toast.success(confirmAction === 'startMatch' ? 'Trận đấu đã bắt đầu!' : 'Trận đấu đã kết thúc!');
            if (result) onMatchUpdated(result);
            setShowConfirmModal(false);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Không thể thực hiện thao tác');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleScoreEntrySubmit = async (newScoreA: number, newScoreB: number, evidenceImages: File[], evidenceText: string) => {
        try {
            const result = await matchApiService.updateScore(
                matchId,
                { scoreA: newScoreA, scoreB: newScoreB },
                evidenceImages,
                evidenceText
            );
            onMatchUpdated(result);
        } catch (error: any) {
            // matchApiService đã handle conflict và auto-refresh
            // Nếu vẫn có error, đó là error khác
            console.error('Failed to update score:', error);
            // onMatchUpdated sẽ được gọi với refreshed data từ matchApiService nếu có conflict
        }
    };

    // === RENDER FUNCTIONS ===
    const renderTeamCard = (
        team: { id: number; name: string; registrationId?: number } | null,
        checkIn: TeamCheckInInfo | null,
        score: number | null,
        isTeamA: boolean
    ) => {
        const status = getTeamCheckInStatus(checkIn);
        const isWinner = winnerId && team && team.id === winnerId;
        const isPending = status === 'PENDING';
        const hasRegistrationId = team?.registrationId !== undefined && team?.registrationId !== null;
        const canCheckIn = permissions?.canCheckIn && isPending && matchState === 'pending' && hasRegistrationId;
        const canDisqualify = permissions?.canForfeit && isPending && matchState === 'pending' && hasRegistrationId;
        const hasCheckInPermission = permissions?.canCheckIn || permissions?.canForfeit;

        return (
            <div className={`rounded-xl border-2 px-5 py-4 transition-all ${getCardBorderClass(team, status)}`}>
                <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                        <p className="text-base font-bold text-brand-text-main truncate mb-1">
                            {team?.name || `Đội ${isTeamA ? 'A' : 'B'}`}
                        </p>
                        {hasCheckInPermission && (matchState === 'pending' || checkIn) && (
                            <div className="flex items-center gap-2">
                                {getStatusBadge(status)}
                            </div>
                        )}
                    </div>
                    {isWinner && (
                        <span className="text-brand-accent text-xs font-bold px-2 py-1 bg-brand-accent-soft rounded-theme border border-theme">
                            Thắng
                        </span>
                    )}
                </div>

                {/* Score Display */}
                <div className="my-4">
                    <p className="text-4xl font-black text-brand-text-main text-center py-2">
                        {score !== null && score !== undefined ? score : <span className="text-brand-text-muted">-</span>}
                    </p>
                </div>

                {/* Check-in Info */}
                {hasCheckInPermission && (matchState === 'pending' || checkIn) && (
                    <div className="space-y-1 mb-3">
                        {status === 'CHECKED_IN' && checkIn?.checkInTime && (
                            <p className="text-[10px] text-brand-text-muted">
                                {new Date(checkIn.checkInTime).toLocaleString('vi-VN')}
                            </p>
                        )}
                        {status === 'CHECKED_IN' && checkIn?.checkInByName && (
                            <p className="text-[10px] text-brand-text-muted">
                                {checkIn.checkInByName}
                            </p>
                        )}
                        {status === 'DISQUALIFIED' && checkIn?.disqualifyReason && (
                            <p className="text-[10px] text-error-400 mt-1 italic bg-error-500/10 px-2 py-1 rounded-theme">
                                Lý do: "{checkIn.disqualifyReason}"
                            </p>
                        )}
                    </div>
                )}

                {/* Action Buttons */}
                {isPending && matchState === 'pending' && (canCheckIn || canDisqualify) && team && (
                    <div className="flex gap-2 mt-4">
                        {canCheckIn && (
                            <button
                                onClick={() => openDetailModal('checkIn', team)}
                                className="flex-1 px-3 py-2 bg-success-600 hover:bg-success-500 text-white rounded-theme text-xs font-semibold transition-all"
                            >
                                Check-in
                            </button>
                        )}
                        {canDisqualify && (
                            <button
                                onClick={() => openDetailModal('disqualify', team)}
                                className="flex-1 px-3 py-2 bg-error-600 hover:bg-error-500 text-white rounded-theme text-xs font-semibold transition-all"
                            >
                                Bỏ giải
                            </button>
                        )}
                    </div>
                )}

                {isPending && matchState === 'pending' && !hasRegistrationId && hasCheckInPermission && (
                    <p className="text-[10px] text-warning-400 mt-3 text-center bg-warning-500/10 px-2 py-1 rounded-theme">
                        Chưa có thông tin đăng ký
                    </p>
                )}
            </div>
        );
    };

    const renderConfirmModal = () => {
        const modalConfig = {
            startMatch: {
                title: 'Bắt đầu trận đấu',
                message: 'Trận đấu sẽ chuyển sang trạng thái "Đang thi đấu". Bạn có thể ghi điểm trong khi trận đang diễn ra.',
                buttonText: 'Bắt đầu trận',
                buttonClass: '',
                bgClass: 'bg-brand-accent-soft border-theme',
                textClass: 'text-brand-text-main',
            },
            finishMatch: {
                title: 'Kết thúc trận đấu',
                message: hasAnyDisqualified
                    ? 'Trận đấu sẽ kết thúc. Đội bỏ giải sẽ bị xử thua.'
                    : 'Trận đấu sẽ kết thúc với tỉ số hiện tại. Đội có tỉ số cao hơn sẽ thắng.',
                buttonText: 'Kết thúc trận',
                buttonClass: '',
                bgClass: 'bg-brand-accent-soft border-theme',
                textClass: 'text-brand-text-main',
            },
        };

        const config = modalConfig[confirmAction];

        return (
            <PortalModal isOpen={showConfirmModal} onClose={() => setShowConfirmModal(false)} className="w-full max-w-md">
                <div className="bg-brand-surface border border-theme rounded-theme overflow-hidden shadow-2xl">
                    <div className="px-6 py-5 border-b border-theme">
                        <h3 className="text-xl font-bold text-brand-text-main">{config.title}</h3>
                    </div>
                    <div className="px-6 py-5">
                        <div className={`p-4 rounded-theme mb-5 border ${config.bgClass}`}>
                            <p className={`text-sm font-medium ${config.textClass}`}>{config.message}</p>
                        </div>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setShowConfirmModal(false)}
                                disabled={isSubmitting}
                                className="btn-outline-theme px-4 py-2.5 disabled:opacity-50 font-medium"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={handleConfirm}
                                disabled={isSubmitting}
                                className={`btn-primary-theme px-5 py-2.5 flex items-center gap-2 font-semibold ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                {isSubmitting && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>}
                                {config.buttonText}
                            </button>
                        </div>
                    </div>
                </div>
            </PortalModal>
        );
    };

    // === MAIN RENDER ===
    return (
        <div className="bg-brand-surface border border-theme rounded-theme px-5 py-4 space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-brand-text-main uppercase tracking-wide">Đối đầu</p>
                <div className="flex items-center gap-2">
                    {bothTeamsProcessed && matchState === 'pending' && (
                        <span className="text-xs px-3 py-1 rounded-theme bg-success-500/20 text-success-300 border border-success-500/30 font-semibold">
                            Đã xử lý xong
                        </span>
                    )}
                    {matchState === 'finished' && finishType && (
                        <span className="text-xs px-3 py-1 rounded-theme bg-brand-surface-soft text-brand-text-muted border border-theme font-semibold">
                            {finishType}
                        </span>
                    )}
                    {matchState === 'running' && (
                        <span className="text-xs px-3 py-1 rounded-theme bg-brand-accent-soft text-brand-accent border border-theme animate-pulse font-semibold">
                            Đang thi đấu
                        </span>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                {renderTeamCard(teamA, teamACheckIn, scoreA, true)}
                {renderTeamCard(teamB, teamBCheckIn, scoreB, false)}
            </div>

            {matchState === 'pending' && bothTeamsProcessed && (
                <div className="pt-4 border-t border-theme">
                    {canFinishWithoutStart ? (
                        permissions?.canFinishMatch && (
                            <button
                                onClick={() => openConfirmModal('finishMatch')}
                                className="w-full px-5 py-3 bg-brand-accent hover:opacity-90 text-brand-text-main rounded-theme text-sm font-semibold transition-all"
                            >
                                Kết thúc trận (có đội bỏ giải)
                            </button>
                        )
                    ) : bothCheckedIn && permissions?.canStartMatch ? (
                        <button
                            onClick={() => openConfirmModal('startMatch')}
                            className="w-full btn-primary-theme px-5 py-3 text-sm font-semibold"
                        >
                            Bắt đầu trận đấu
                        </button>
                    ) : null}
                </div>
            )}

            {matchState === 'running' && (
                <div className="pt-4 border-t border-theme flex gap-3">
                    {permissions?.canUpdateScore && (
                        <button
                            onClick={() => setShowScoreEntryModal(true)}
                            className="flex-1 btn-primary-theme px-5 py-3 text-sm font-semibold"
                        >
                            Ghi điểm
                        </button>
                    )}
                    {permissions?.canFinishMatch && (
                        <button
                            onClick={() => openConfirmModal('finishMatch')}
                            className="px-5 py-3 bg-brand-accent hover:opacity-90 text-brand-text-main rounded-theme text-sm font-semibold transition-all"
                        >
                            Kết thúc trận
                        </button>
                    )}
                </div>
            )}

            {renderConfirmModal()}

            {selectedTeamForDetail && (
                <TeamCheckInDetailModal
                    isOpen={showDetailModal}
                    onClose={() => setShowDetailModal(false)}
                    teamId={selectedTeamForDetail.id}
                    teamName={selectedTeamForDetail.name}
                    registrationId={selectedTeamForDetail.registrationId}
                    matchId={matchId}
                    roundNumber={roundNumber}
                    scheduledTime={scheduledTime}
                    action={detailModalAction}
                    onConfirm={handleDetailModalConfirm}
                />
            )}

            <ScoreEntryModal
                isOpen={showScoreEntryModal}
                onClose={() => setShowScoreEntryModal(false)}
                teamAName={teamA?.name || 'Đội A'}
                teamBName={teamB?.name || 'Đội B'}
                currentScoreA={scoreA ?? 0}
                currentScoreB={scoreB ?? 0}
                onSubmit={handleScoreEntrySubmit}
            />
        </div>
    );
};
