import React, { useState } from 'react';
import { MatchPermissions, TeamCheckInInfo, TeamCheckInStatus } from '../../types/matchDetail.types';
import { MatchState, MatchFinishType } from '../../types/bracket.types';
import { matchApiService } from '../../services/matchApiService';
import { toast } from 'react-toastify';
import PortalModal from '../../../../components/ui/modal/PortalModal';

interface MatchOperationsSectionProps {
    matchId: number;
    matchState: MatchState;
    finishType: MatchFinishType | null;
    permissions: MatchPermissions | null;
    teamA: { id: number; name: string } | null;
    teamB: { id: number; name: string } | null;
    teamACheckIn: TeamCheckInInfo | null;
    teamBCheckIn: TeamCheckInInfo | null;
    scoreA: number | null;
    scoreB: number | null;
    onMatchUpdated: (updates: any) => void;
}

type ConfirmModalAction = 'checkIn' | 'disqualify' | 'startMatch' | 'finishMatch';

export const MatchOperationsSection: React.FC<MatchOperationsSectionProps> = ({
    matchId,
    matchState,
    finishType: _finishType, // Reserved for future use
    permissions,
    teamA,
    teamB,
    teamACheckIn,
    teamBCheckIn,
    scoreA,
    scoreB,
    onMatchUpdated,
}) => {
    // States for confirmation modal
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState<ConfirmModalAction>('checkIn');
    const [selectedTeam, setSelectedTeam] = useState<{ id: number; name: string } | null>(null);
    const [disqualifyReason, setDisqualifyReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Live score states
    const [liveScoreA, setLiveScoreA] = useState<string>(scoreA?.toString() || '0');
    const [liveScoreB, setLiveScoreB] = useState<string>(scoreB?.toString() || '0');
    const [isUpdatingScore, setIsUpdatingScore] = useState(false);

    // Helper functions
    const getStatusBadge = (status: TeamCheckInStatus | undefined) => {
        switch (status) {
            case 'CHECKED_IN':
                return (
                    <span className="px-2 py-1 text-xs font-medium bg-green-500/20 text-green-300 rounded-full border border-green-500/30">
                        Đã check-in
                    </span>
                );
            case 'DISQUALIFIED':
                return (
                    <span className="px-2 py-1 text-xs font-medium bg-red-500/20 text-red-300 rounded-full border border-red-500/30">
                        Bỏ giải
                    </span>
                );
            default:
                return (
                    <span className="px-2 py-1 text-xs font-medium bg-yellow-500/20 text-yellow-300 rounded-full border border-yellow-500/30">
                        Đang chờ
                    </span>
                );
        }
    };

    const getCardColor = (status: TeamCheckInStatus | undefined) => {
        switch (status) {
            case 'CHECKED_IN':
                return 'border-green-500/50 bg-green-500/10';
            case 'DISQUALIFIED':
                return 'border-red-500/50 bg-red-500/10';
            default:
                return 'border-white/10 bg-white/5';
        }
    };

    // Check if both teams have been processed (check-in or disqualify)
    const isTeamAProcessed = teamACheckIn?.status === 'CHECKED_IN' || teamACheckIn?.status === 'DISQUALIFIED';
    const isTeamBProcessed = teamBCheckIn?.status === 'CHECKED_IN' || teamBCheckIn?.status === 'DISQUALIFIED';
    const bothTeamsProcessed = isTeamAProcessed && isTeamBProcessed;

    // Check if can start match (both checked-in)
    const bothCheckedIn = teamACheckIn?.status === 'CHECKED_IN' && teamBCheckIn?.status === 'CHECKED_IN';

    // Check for disqualified scenario (can finish without starting)
    const hasAnyDisqualified = teamACheckIn?.status === 'DISQUALIFIED' || teamBCheckIn?.status === 'DISQUALIFIED';
    const canFinishWithoutStart = bothTeamsProcessed && hasAnyDisqualified;

    // Handlers
    const openConfirmModal = (action: ConfirmModalAction, team?: { id: number; name: string }) => {
        setConfirmAction(action);
        setSelectedTeam(team || null);
        setDisqualifyReason('');
        setShowConfirmModal(true);
    };

    const handleConfirm = async () => {
        if (confirmAction === 'disqualify' && !disqualifyReason.trim()) {
            toast.error('Vui lòng nhập lý do bỏ giải');
            return;
        }

        setIsSubmitting(true);
        try {
            let result;

            switch (confirmAction) {
                case 'checkIn':
                    if (!selectedTeam) return;
                    result = await matchApiService.checkInTeam(matchId, selectedTeam.id);
                    toast.success(`${selectedTeam.name} đã check-in thành công!`);
                    break;

                case 'disqualify':
                    if (!selectedTeam) return;
                    result = await matchApiService.forfeitTeam(matchId, selectedTeam.id, disqualifyReason.trim());
                    toast.success(`Đã bỏ giải đội ${selectedTeam.name}`);
                    break;

                case 'startMatch':
                    result = await matchApiService.startMatch(matchId);
                    toast.success('Trận đấu đã bắt đầu!');
                    break;

                case 'finishMatch':
                    result = await matchApiService.finishMatch(matchId);
                    toast.success('Trận đấu đã kết thúc!');
                    break;
            }

            if (result) {
                onMatchUpdated(result);
            }

            setShowConfirmModal(false);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Không thể thực hiện thao tác');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdateScore = async () => {
        const newScoreA = parseInt(liveScoreA, 10);
        const newScoreB = parseInt(liveScoreB, 10);

        if (isNaN(newScoreA) || isNaN(newScoreB) || newScoreA < 0 || newScoreB < 0) {
            toast.error('Tỉ số không hợp lệ');
            return;
        }

        setIsUpdatingScore(true);
        try {
            const result = await matchApiService.updateScore(matchId, {
                scoreA: newScoreA,
                scoreB: newScoreB,
            });
            toast.success('Đã cập nhật tỉ số');
            onMatchUpdated(result);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Không thể cập nhật tỉ số');
        } finally {
            setIsUpdatingScore(false);
        }
    };

    // Render confirmation modal
    const renderConfirmModal = () => {
        const getModalContent = () => {
            switch (confirmAction) {
                case 'checkIn':
                    return {
                        title: 'Xác nhận Check-in',
                        message: `Đội "${selectedTeam?.name}" sẽ được check-in và có thể tham gia trận đấu.`,
                        buttonText: 'Check-in',
                        buttonColor: 'bg-green-600 hover:bg-green-500',
                        bgColor: 'bg-green-500/10 border-green-500/30',
                        textColor: 'text-green-300',
                    };
                case 'disqualify':
                    return {
                        title: 'Xác nhận Bỏ giải',
                        message: `Đội "${selectedTeam?.name}" sẽ bị loại khỏi trận đấu và không thể tham gia.`,
                        buttonText: 'Xác nhận',
                        buttonColor: 'bg-red-600 hover:bg-red-500',
                        bgColor: 'bg-red-500/10 border-red-500/30',
                        textColor: 'text-red-300',
                        showReason: true,
                    };
                case 'startMatch':
                    return {
                        title: 'Bắt đầu trận đấu',
                        message: 'Trận đấu sẽ chuyển sang trạng thái "Đang thi đấu". Bạn có thể ghi điểm trong khi trận đang diễn ra.',
                        buttonText: 'Bắt đầu trận',
                        buttonColor: 'bg-blue-600 hover:bg-blue-500',
                        bgColor: 'bg-blue-500/10 border-blue-500/30',
                        textColor: 'text-blue-300',
                    };
                case 'finishMatch':
                    return {
                        title: 'Kết thúc trận đấu',
                        message: hasAnyDisqualified
                            ? 'Trận đấu sẽ kết thúc. Đội bỏ giải sẽ bị xử thua.'
                            : 'Trận đấu sẽ kết thúc với tỉ số hiện tại. Đội có tỉ số cao hơn sẽ thắng.',
                        buttonText: 'Kết thúc trận',
                        buttonColor: 'bg-purple-600 hover:bg-purple-500',
                        bgColor: 'bg-purple-500/10 border-purple-500/30',
                        textColor: 'text-purple-300',
                    };
                default:
                    return {
                        title: '',
                        message: '',
                        buttonText: '',
                        buttonColor: '',
                        bgColor: '',
                        textColor: '',
                    };
            }
        };

        const content = getModalContent();

        return (
            <PortalModal isOpen={showConfirmModal} onClose={() => setShowConfirmModal(false)} className="w-full max-w-md">
                <div className="bg-slate-800 border border-white/10 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">{content.title}</h3>

                    {selectedTeam && (
                        <div className="mb-4 space-y-1 text-sm text-slate-300">
                            <p><strong>Đội:</strong> {selectedTeam.name}</p>
                        </div>
                    )}

                    {confirmAction === 'disqualify' && (
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-slate-300 mb-2">
                                Lý do bỏ giải <span className="text-red-400">*</span>
                            </label>
                            <textarea
                                value={disqualifyReason}
                                onChange={(e) => setDisqualifyReason(e.target.value)}
                                rows={3}
                                className="w-full px-3 py-2 bg-slate-700 border border-white/10 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="Ví dụ: Quá thời gian check-in, vi phạm quy định..."
                            />
                        </div>
                    )}

                    <div className={`p-3 rounded-lg mb-4 border ${content.bgColor}`}>
                        <p className={`text-sm font-medium ${content.textColor}`}>{content.message}</p>
                    </div>

                    <div className="flex justify-end gap-3">
                        <button
                            onClick={() => setShowConfirmModal(false)}
                            disabled={isSubmitting}
                            className="px-4 py-2 border border-white/10 rounded-lg hover:bg-white/10 text-slate-300 transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            onClick={handleConfirm}
                            disabled={isSubmitting}
                            className={`px-4 py-2 text-white rounded-lg flex items-center gap-2 transition-colors ${content.buttonColor} ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {isSubmitting && (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            )}
                            {content.buttonText}
                        </button>
                    </div>
                </div>
            </PortalModal>
        );
    };

    // Don't render if no relevant permissions
    const hasAnyPermission =
        permissions?.canCheckIn ||
        permissions?.canForfeit ||
        permissions?.canStartMatch ||
        permissions?.canUpdateScore ||
        permissions?.canFinishMatch;

    if (!hasAnyPermission) return null;

    // Render based on match state
    return (
        <div className="space-y-4">
            {/* CHECK-IN PHASE - Only show when match is pending */}
            {matchState === 'pending' && (permissions?.canCheckIn || permissions?.canForfeit) && (
                <div className="bg-white/5 border border-white/10 rounded-lg px-4 py-3 space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-white uppercase tracking-wide">Quản lý Check-in</p>
                        {bothTeamsProcessed && (
                            <span className="text-xs px-2 py-1 rounded-full bg-green-500/20 text-green-300 border border-green-500/30">
                                Đã xử lý xong
                            </span>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        {/* Team A Card */}
                        {teamA && (
                            <div className={`rounded-lg border p-3 transition-all ${getCardColor(teamACheckIn?.status)}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm font-medium text-white truncate">{teamA.name}</p>
                                    {getStatusBadge(teamACheckIn?.status)}
                                </div>

                                {teamACheckIn?.status === 'CHECKED_IN' && teamACheckIn.checkInTime && (
                                    <p className="text-xs text-slate-400 mb-2">
                                        Check-in: {new Date(teamACheckIn.checkInTime).toLocaleString('vi-VN')}
                                    </p>
                                )}

                                {teamACheckIn?.status === 'DISQUALIFIED' && teamACheckIn.disqualifyReason && (
                                    <p className="text-xs text-red-300 mb-2">
                                        Lý do: {teamACheckIn.disqualifyReason}
                                    </p>
                                )}

                                {teamACheckIn?.status === 'PENDING' && (
                                    <div className="flex gap-2 mt-2">
                                        {permissions?.canCheckIn && (
                                            <button
                                                onClick={() => openConfirmModal('checkIn', teamA)}
                                                className="flex-1 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded text-xs font-medium transition-colors"
                                            >
                                                Check-in
                                            </button>
                                        )}
                                        {permissions?.canForfeit && (
                                            <button
                                                onClick={() => openConfirmModal('disqualify', teamA)}
                                                className="flex-1 px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded text-xs font-medium transition-colors"
                                            >
                                                Bỏ giải
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Team B Card */}
                        {teamB && (
                            <div className={`rounded-lg border p-3 transition-all ${getCardColor(teamBCheckIn?.status)}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm font-medium text-white truncate">{teamB.name}</p>
                                    {getStatusBadge(teamBCheckIn?.status)}
                                </div>

                                {teamBCheckIn?.status === 'CHECKED_IN' && teamBCheckIn.checkInTime && (
                                    <p className="text-xs text-slate-400 mb-2">
                                        Check-in: {new Date(teamBCheckIn.checkInTime).toLocaleString('vi-VN')}
                                    </p>
                                )}

                                {teamBCheckIn?.status === 'DISQUALIFIED' && teamBCheckIn.disqualifyReason && (
                                    <p className="text-xs text-red-300 mb-2">
                                        Lý do: {teamBCheckIn.disqualifyReason}
                                    </p>
                                )}

                                {teamBCheckIn?.status === 'PENDING' && (
                                    <div className="flex gap-2 mt-2">
                                        {permissions?.canCheckIn && (
                                            <button
                                                onClick={() => openConfirmModal('checkIn', teamB)}
                                                className="flex-1 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded text-xs font-medium transition-colors"
                                            >
                                                Check-in
                                            </button>
                                        )}
                                        {permissions?.canForfeit && (
                                            <button
                                                onClick={() => openConfirmModal('disqualify', teamB)}
                                                className="flex-1 px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded text-xs font-medium transition-colors"
                                            >
                                                Bỏ giải
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Start Match / Finish without start */}
                    {bothTeamsProcessed && (
                        <div className="pt-2 border-t border-white/10">
                            {canFinishWithoutStart ? (
                                // At least one team disqualified - can finish directly
                                permissions?.canFinishMatch && (
                                    <button
                                        onClick={() => openConfirmModal('finishMatch')}
                                        className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-medium transition-colors"
                                    >
                                        Kết thúc trận (có đội bỏ giải)
                                    </button>
                                )
                            ) : bothCheckedIn && permissions?.canStartMatch ? (
                                // Both checked in - can start match
                                <button
                                    onClick={() => openConfirmModal('startMatch')}
                                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors"
                                >
                                    🎮 Bắt đầu trận đấu
                                </button>
                            ) : null}
                        </div>
                    )}
                </div>
            )}

            {/* RUNNING PHASE - Live score update */}
            {matchState === 'running' && permissions?.canUpdateScore && (
                <div className="bg-white/5 border border-white/10 rounded-lg px-4 py-3 space-y-3">
                    <p className="text-sm font-semibold text-white uppercase tracking-wide">Ghi điểm trực tiếp</p>

                    <div className="grid grid-cols-5 gap-3 items-center">
                        <div className="col-span-2">
                            <label className="block text-xs text-slate-400 mb-1 truncate">{teamA?.name || 'Team A'}</label>
                            <input
                                type="number"
                                min="0"
                                value={liveScoreA}
                                onChange={(e) => setLiveScoreA(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white text-center text-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div className="text-center text-slate-400 text-lg font-bold">-</div>
                        <div className="col-span-2">
                            <label className="block text-xs text-slate-400 mb-1 truncate text-right">{teamB?.name || 'Team B'}</label>
                            <input
                                type="number"
                                min="0"
                                value={liveScoreB}
                                onChange={(e) => setLiveScoreB(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-800 border border-white/10 rounded-lg text-white text-center text-lg font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button
                            onClick={handleUpdateScore}
                            disabled={isUpdatingScore}
                            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {isUpdatingScore && (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            )}
                            Cập nhật tỉ số
                        </button>

                        {permissions?.canFinishMatch && (
                            <button
                                onClick={() => openConfirmModal('finishMatch')}
                                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm font-medium transition-colors"
                            >
                                Kết thúc trận
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Confirmation Modal */}
            {renderConfirmModal()}
        </div>
    );
};
