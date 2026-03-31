import React, { useMemo, useState, useEffect } from 'react';
import { BsX } from 'react-icons/bs';
import { FaFileAlt, FaHistory } from 'react-icons/fa';
import PortalModal from '../../../components/ui/modal/PortalModal';
import {
    BracketTreeNode,
    BracketPhase,
    MatchState,
    MatchFinishType,
    MatchDetailUpdatePayload,
    TeamCheckInInfo,
} from '../types';
import { MatchReportDTO, MatchPermissions, MatchAuditLog, EditMatchResultPayload } from '../types/matchDetail.types';
import { useSchedule } from '../contexts';
import { matchApiService } from '../services/matchApiService';
import { toast } from 'react-toastify';
import { MatchReportsModal } from './modals/MatchReportsModal';
import { MatchAuditLogModal } from './modals/MatchAuditLogModal';
import { EditResultModal } from './modals/EditResultModal';
import { EditResultConfirmModal } from './modals/EditResultConfirmModal';
import { TeamsSection } from './modals/TeamsSection';

interface MatchModalProps {
    isOpen?: boolean;
    match: BracketTreeNode;
    bracketPhase: BracketPhase; // Prop từ parent, không dùng trong logic hiện tại
    onClose: () => void;
    onSave?: (matchId: number, updates: Partial<BracketTreeNode>) => void;
}

export const MatchModal: React.FC<MatchModalProps> = ({
    isOpen = true,
    match,
    bracketPhase: _bracketPhase, // Prop từ parent, không dùng trong logic hiện tại
    onClose,
    onSave,
}) => {
    const { getScheduleById, setScheduleEntryDirect } = useSchedule();

    const initialSchedule = getScheduleById(match.id);

    const [detailScoreA, setDetailScoreA] = useState<number | null>(match.teamA?.score ?? null);
    const [detailScoreB, setDetailScoreB] = useState<number | null>(match.teamB?.score ?? null);
    const [detailWinnerId, setDetailWinnerId] = useState<number | null>(match.winnerId ?? null);
    const [scheduleDate, setScheduleDate] = useState<string>(initialSchedule?.date || '');
    const [scheduleTime, setScheduleTime] = useState<string>(initialSchedule?.time || '');
    const [scheduleLocation, setScheduleLocation] = useState<string>(initialSchedule?.location || '');
    const [detailSchedule, setDetailSchedule] = useState<{ date: string; time: string; location: string }>({
        date: initialSchedule?.date || '',
        time: initialSchedule?.time || '',
        location: initialSchedule?.location || '',
    });
    const [currentRefereeName, setCurrentRefereeName] = useState<string | null>(null);
    const [currentRefereePhone, setCurrentRefereePhone] = useState<string | null>(null);
    const [detailState, setDetailState] = useState(match.state);
    const [detailFinishType, setDetailFinishType] = useState<MatchFinishType | null>(match.finishType ?? null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [detailError, setDetailError] = useState<string | null>(null);
    const [reports, setReports] = useState<MatchReportDTO[]>([]);
    const [isReportsModalOpen, setIsReportsModalOpen] = useState(false);
    const [detailPermissions, setDetailPermissions] = useState<MatchPermissions | null>(null);
    const [auditLogs, setAuditLogs] = useState<MatchAuditLog[]>([]);
    const [isAuditLogModalOpen, setIsAuditLogModalOpen] = useState(false);
    const [isEditResultModalOpen, setIsEditResultModalOpen] = useState(false);
    const [isEditResultConfirmOpen, setIsEditResultConfirmOpen] = useState(false);
    const [editResultScoreA, setEditResultScoreA] = useState<string>('');
    const [editResultScoreB, setEditResultScoreB] = useState<string>('');
    const [editResultWinner, setEditResultWinner] = useState<number | null>(null);
    const [editResultFinishType, setEditResultFinishType] = useState<MatchFinishType>('NORMAL');
    const [editResultReason, setEditResultReason] = useState<string>('');
    const [unreadReportCount, setUnreadReportCount] = useState<number>(0);
    const [teamACheckIn, setTeamACheckIn] = useState<TeamCheckInInfo | null>(null);
    const [teamBCheckIn, setTeamBCheckIn] = useState<TeamCheckInInfo | null>(null);
    const [detailTeamA, setDetailTeamA] = useState<{ id: number; name: string; registrationId?: number | null } | null>(null);
    const [detailTeamB, setDetailTeamB] = useState<{ id: number; name: string; registrationId?: number | null } | null>(null);

    const errorMessages = useMemo(
        () =>
            match.error
                ? match.error
                    .split('\n')
                    .map((msg) => msg.trim())
                    .filter(Boolean)
                : [],
        [match.error]
    );

    const warningMessages = useMemo(
        () =>
            match.warning
                ? match.warning
                    .split('\n')
                    .map((msg) => msg.trim())
                    .filter(Boolean)
                : [],
        [match.warning]
    );

    const effectiveState = detailState as MatchState;

    const getMatchStateBadge = (state: MatchState | undefined) => {
        const badges = {
            waiting: { bg: 'bg-brand-surface-soft', text: 'text-brand-text-muted', border: 'border-theme', label: 'Đang chờ' },
            pending: { bg: 'bg-warning-500/20', text: 'text-warning-300', border: 'border-warning-500/30', label: 'Sắp diễn ra' },
            running: { bg: 'bg-brand-accent-soft', text: 'text-brand-accent', border: 'border-theme', label: 'Đang thi đấu' },
            finished: { bg: 'bg-success-500/20', text: 'text-success-300', border: 'border-success-500/30', label: 'Đã hoàn thành' },
        };
        return badges[state as keyof typeof badges] || badges.waiting;
    };

    // Check permission từ backend: canEditSchedule
    // Chỉ cho phép chỉnh khi match chưa running (pending/waiting)
    const canEditScheduleField =
        (effectiveState !== 'running' && effectiveState !== 'finished') &&
        (detailPermissions?.canEditSchedule ?? false);

    const convertScoreValue = (value: string) => {
        if (value === '' || value === null) return null;
        const parsed = Number(value);
        return Number.isNaN(parsed) ? null : parsed;
    };

    const loadMatchDetail = async (matchId: number) => {
        setIsLoadingDetail(true);
        setDetailError(null);
        try {
            const detail = await matchApiService.getMatchDetail(matchId);
            setDetailState(detail.state);
            setDetailFinishType(detail.finishType ?? null);
            setDetailScoreA(detail.teamA?.score ?? null);
            setDetailScoreB(detail.teamB?.score ?? null);
            setDetailWinnerId(detail.winnerId ?? null);
            setScheduleDate(detail.schedule?.date || '');
            setScheduleTime(detail.schedule?.time || '');
            setScheduleLocation(detail.schedule?.location || '');
            setDetailSchedule({
                date: detail.schedule?.date || '',
                time: detail.schedule?.time || '',
                location: detail.schedule?.location || '',
            });
            setCurrentRefereeName(detail.referee?.name ?? null);
            setCurrentRefereePhone(detail.referee?.phoneNumber ?? null);
            setDetailPermissions(detail.permissions ?? null);
            setUnreadReportCount(detail.unreadReportCount || 0);

            // Map boolean teamACheckedIn/teamBCheckedIn sang TeamCheckInInfo object
            setTeamACheckIn(detail.teamACheckedIn ? {
                status: 'CHECKED_IN',
                checkInTime: null,
                checkInBy: null,
                checkInByName: null,
                disqualifyReason: null,
            } : {
                status: 'PENDING',
                checkInTime: null,
                checkInBy: null,
                checkInByName: null,
                disqualifyReason: null,
            });

            setTeamBCheckIn(detail.teamBCheckedIn ? {
                status: 'CHECKED_IN',
                checkInTime: null,
                checkInBy: null,
                checkInByName: null,
                disqualifyReason: null,
            } : {
                status: 'PENDING',
                checkInTime: null,
                checkInBy: null,
                checkInByName: null,
                disqualifyReason: null,
            });

            setDetailTeamA(detail.teamA ? {
                id: detail.teamA.id,
                name: detail.teamA.name,
                registrationId: detail.teamA.registrationId
            } : null);
            setDetailTeamB(detail.teamB ? {
                id: detail.teamB.id,
                name: detail.teamB.name,
                registrationId: detail.teamB.registrationId
            } : null);
            // Note: reports và auditLogs không được trả về trong getMatchDetail, phải load riêng
        } catch (error: any) {
            console.error('Failed to load match detail:', error);
            setDetailError(error?.response?.data?.message || error?.message || 'Không thể tải chi tiết trận đấu');
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const loadAuditLogs = async (matchId: number) => {
        try {
            const logs = await matchApiService.getMatchAuditLogs(matchId);
            setAuditLogs(logs);
        } catch (error: any) {
            console.error('Failed to load audit logs:', error);
            toast.error('Không thể tải lịch sử thay đổi');
        }
    };

    const loadMatchReports = async (matchId: number) => {
        try {
            const reportsData = await matchApiService.getMatchReports(matchId);
            setReports(reportsData);
        } catch (error: any) {
            console.error('Failed to load match reports:', error);
            toast.error('Không thể tải danh sách báo cáo');
        }
    };

    const handleEditResult = async () => {
        const allowFullEdit = detailPermissions?.canEditResult ?? false;

        // Không cho phép chỉnh khi finishType hiện tại là BYE (hệ thống)
        if (detailFinishType === 'BYE') {
            toast.error('Trận BYE không thể hiệu chỉnh kết quả.');
            return;
        }

        const finalScoreA = convertScoreValue(editResultScoreA);
        const finalScoreB = convertScoreValue(editResultScoreB);

        // Xác định finishType và winner gửi lên
        const finishTypeToSend = allowFullEdit ? editResultFinishType : detailFinishType || 'NORMAL';
        let winnerIdToSend = allowFullEdit ? editResultWinner : detailWinnerId ?? null;

        // Với DOUBLE_FORFEIT: không có winner
        if (finishTypeToSend === 'DOUBLE_FORFEIT') {
            winnerIdToSend = null;
        }

        // Chỉ cho phép các finishType: NORMAL, DOUBLE_FORFEIT, KNOCKOUT
        if (!['NORMAL', 'DOUBLE_FORFEIT', 'KNOCKOUT'].includes(finishTypeToSend)) {
            toast.error('Loại kết thúc không hợp lệ.');
            return;
        }

        // Với NORMAL hoặc KNOCKOUT: cần có winner
        if (finishTypeToSend !== 'DOUBLE_FORFEIT' && !winnerIdToSend) {
            toast.error('Vui lòng chọn đội thắng.');
            return;
        }

        const payload: EditMatchResultPayload = {
            scoreA: finalScoreA,
            scoreB: finalScoreB,
            winnerId: winnerIdToSend,
            finishType: finishTypeToSend,
            reason: editResultReason || null,
        };

        try {
            setIsSaving(true);
            const updated = await matchApiService.editMatchResult(match.id, payload);

            // Update local state với data mới (có thể là refreshed data nếu có conflict)
            setDetailState(updated.state);
            setDetailScoreA(updated.teamA?.score ?? null);
            setDetailScoreB(updated.teamB?.score ?? null);
            setDetailWinnerId(updated.winnerId ?? null);

            const updates: Partial<BracketTreeNode> = {
                state: updated.state,
                winnerId: updated.winnerId ?? null,
            };
            if (updated.teamA) {
                updates.teamA = {
                    ...(match.teamA ?? { id: updated.teamA.id ?? 0, name: updated.teamA.name ?? '' }),
                    id: updated.teamA.id ?? match.teamA?.id ?? 0,
                    name: updated.teamA.name ?? match.teamA?.name ?? '',
                };
            }
            if (updated.teamB) {
                updates.teamB = {
                    ...(match.teamB ?? { id: updated.teamB.id ?? 0, name: updated.teamB.name ?? '' }),
                    id: updated.teamB.id ?? match.teamB?.id ?? 0,
                    name: updated.teamB.name ?? match.teamB?.name ?? '',
                };
            }

            onSave?.(match.id, updates);

            // Reload audit logs
            await loadAuditLogs(match.id);

            // matchApiService đã handle conflict và show toast nếu có
            // Chỉ show success toast nếu không có conflict
            toast.success('Đã hiệu chỉnh kết quả trận đấu.');
            setIsEditResultConfirmOpen(false);
            setIsEditResultModalOpen(false);
            onClose();
        } catch (error: any) {
            console.error('Failed to edit match result:', error);
            // matchApiService đã handle conflict và auto-refresh
            // Nếu vẫn có error, đó là error khác
            toast.error(error?.response?.data?.message || error?.message || 'Không thể hiệu chỉnh kết quả');
        } finally {
            setIsSaving(false);
        }
    };

    // Không còn handler riêng cho score-only; dùng handleEditResult với hạn chế trường

    useEffect(() => {
        const schedule = getScheduleById(match.id);
        setDetailScoreA(match.teamA?.score ?? null);
        setDetailScoreB(match.teamB?.score ?? null);
        setDetailWinnerId(match.winnerId ?? null);
        setScheduleDate(schedule?.date || '');
        setScheduleTime(schedule?.time || '');
        setScheduleLocation(schedule?.location || '');
        setDetailSchedule({
            date: schedule?.date || '',
            time: schedule?.time || '',
            location: schedule?.location || '',
        });
        setDetailPermissions(null);
        setDetailState(match.state);
        setCurrentRefereeName(null);
        setCurrentRefereePhone(null);
    }, [match.id, match.teamA?.score, match.teamB?.score, match.winnerId, match.state, getScheduleById]);

    useEffect(() => {
        loadMatchDetail(match.id);
    }, [match.id]);

    // Load reports khi mở Report Modal
    useEffect(() => {
        if (isReportsModalOpen) {
            loadMatchReports(match.id);
        }
    }, [isReportsModalOpen, match.id]);

    // Check nếu có thay đổi schedule
    const normalizedSchedule = {
        date: scheduleDate || '',
        time: scheduleTime || '',
        location: scheduleLocation || '',
    };
    const hasScheduleChange =
        canEditScheduleField &&
        (normalizedSchedule.date !== detailSchedule.date ||
            normalizedSchedule.time !== detailSchedule.time ||
            normalizedSchedule.location !== detailSchedule.location);

    const canSaveSchedule = hasScheduleChange && !isSaving;

    const handleSaveSchedule = async () => {
        if (!hasScheduleChange) return;

        const payload: MatchDetailUpdatePayload = {
            schedule: {
                date: normalizedSchedule.date || null,
                time: normalizedSchedule.time || null,
                location: normalizedSchedule.location || null,
            },
        };

        try {
            setIsSaving(true);
            const updated = await matchApiService.updateMatchDetail(match.id, payload);

            setScheduleDate(updated.schedule?.date || '');
            setScheduleTime(updated.schedule?.time || '');
            setScheduleLocation(updated.schedule?.location || '');
            setDetailSchedule({
                date: updated.schedule?.date || '',
                time: updated.schedule?.time || '',
                location: updated.schedule?.location || '',
            });

            if (updated.schedule) {
                setScheduleEntryDirect(match.id, {
                    matchId: match.id,
                    date: updated.schedule.date,
                    time: updated.schedule.time,
                    location: updated.schedule.location,
                });
            }

            toast.success('Đã lưu thay đổi lịch đấu');
        } catch (error: any) {
            console.error('Failed to save schedule:', error);
            toast.error(error?.response?.data?.message || error?.message || 'Không thể lưu thay đổi lịch đấu');
        } finally {
            setIsSaving(false);
        }
    };

    const stateBadge = getMatchStateBadge(effectiveState);

    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="w-full max-w-3xl">
            <div className="bg-brand-surface text-brand-text-main border border-theme rounded-theme overflow-hidden shadow-2xl">
                {/* Header */}
                <div className="bg-brand-surface-soft border-b border-theme px-6 py-5">
                    <div className="flex items-start justify-between">
                        <div className="flex-1">
                            <div className="mb-2">
                                <p className="text-xs uppercase tracking-widest text-brand-text-muted font-medium">Thông tin trận đấu</p>
                                <h2 className="text-xl font-bold text-brand-text-main mt-0.5">Match {match.id}</h2>
                            </div>
                            <div className="flex items-center gap-3 mt-3">
                                <span className={`px-3 py-1 rounded-theme text-xs font-semibold border ${stateBadge.bg} ${stateBadge.text} ${stateBadge.border}`}>
                                    {stateBadge.label}
                                </span>
                                <span className="px-3 py-1 rounded-theme text-xs font-medium bg-brand-surface-soft text-brand-text-muted border border-theme">
                                    Vòng {match.roundNumber}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => {
                                    setIsAuditLogModalOpen(true);
                                    loadAuditLogs(match.id);
                                }}
                                className="p-2.5 rounded-theme hover:bg-brand-accent-soft transition-colors border border-transparent hover:border-theme"
                                title="Xem lịch sử thay đổi"
                                aria-label="Xem lịch sử thay đổi"
                            >
                                <FaHistory className="w-5 h-5 text-brand-accent" />
                            </button>
                            <button
                                onClick={() => setIsReportsModalOpen(true)}
                                className="relative p-2.5 rounded-theme hover:bg-brand-accent-soft transition-colors border border-transparent hover:border-theme"
                                title={unreadReportCount > 0 ? `Xem tất cả báo cáo (${unreadReportCount} chưa đọc)` : "Xem tất cả báo cáo"}
                                aria-label="Xem tất cả báo cáo"
                            >
                                <FaFileAlt className="w-5 h-5 text-brand-accent" />
                                {unreadReportCount > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-error-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shadow-lg">
                                        {unreadReportCount}
                                    </span>
                                )}
                            </button>
                            <button 
                                onClick={onClose} 
                                className="p-2.5 rounded-theme hover:bg-brand-accent-soft transition-colors border border-transparent hover:border-theme" 
                                aria-label="Đóng"
                            >
                                <BsX className="w-5 h-5 text-brand-text-muted hover:text-brand-text-main transition-colors" />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
                    {detailError && (
                        <div className="bg-red-500/10 border-l-4 border-red-500 rounded-lg px-4 py-3 text-sm text-red-200">
                            <p className="font-semibold mb-1">Lỗi</p>
                            <p>{detailError}</p>
                        </div>
                    )}

                    {isLoadingDetail ? (
                        <div className="py-16 text-center">
                            <div className="inline-flex flex-col items-center gap-3">
                                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-accent"></div>
                                <p className="text-brand-text-muted text-sm">Đang tải chi tiết trận đấu...</p>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Referee Section - Compact, chỉ hiển thị khi có */}
                            {currentRefereeName && (
                                <div className="flex items-center gap-3 px-4 py-2.5 bg-brand-surface-soft border border-theme rounded-theme">
                                    <span className="text-xs text-brand-text-muted font-medium uppercase tracking-wide whitespace-nowrap">Trọng tài:</span>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-brand-text-main truncate">
                                            {currentRefereeName}
                                        </p>
                                        {currentRefereePhone && (
                                            <p className="text-xs text-brand-text-muted mt-0.5">
                                                {currentRefereePhone}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Schedule Section */}
                            <div className="bg-brand-surface border border-theme rounded-theme px-5 py-4">
                                <p className="text-sm font-semibold text-brand-text-main uppercase tracking-wide mb-4">Lịch đấu</p>
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs text-brand-text-muted mb-2 font-medium">
                                            Ngày
                                        </label>
                                        {canEditScheduleField ? (
                                            <input
                                                type="date"
                                                value={scheduleDate}
                                                onChange={(e) => setScheduleDate(e.target.value)}
                                                className="input-theme w-full text-sm"
                                            />
                                        ) : (
                                            <div className="px-3 py-2.5 bg-brand-surface-soft border border-theme rounded-theme">
                                                <p className="text-sm text-brand-text-main">
                                                    {scheduleDate || <span className="text-brand-text-muted italic">Chưa có</span>}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-xs text-brand-text-muted mb-2 font-medium">
                                            Giờ
                                        </label>
                                        {canEditScheduleField ? (
                                            <input
                                                type="time"
                                                value={scheduleTime}
                                                onChange={(e) => setScheduleTime(e.target.value)}
                                                className="input-theme w-full text-sm"
                                            />
                                        ) : (
                                            <div className="px-3 py-2.5 bg-brand-surface-soft border border-theme rounded-theme">
                                                <p className="text-sm text-brand-text-main">
                                                    {scheduleTime || <span className="text-brand-text-muted italic">Chưa có</span>}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-xs text-brand-text-muted mb-2 font-medium">
                                            Địa điểm
                                        </label>
                                        {canEditScheduleField ? (
                                            <input
                                                type="text"
                                                value={scheduleLocation}
                                                onChange={(e) => setScheduleLocation(e.target.value)}
                                                placeholder="Nhập địa điểm"
                                                className="input-theme w-full text-sm"
                                            />
                                        ) : (
                                            <div className="px-3 py-2.5 bg-brand-surface-soft border border-theme rounded-theme">
                                                <p className="text-sm text-brand-text-main">
                                                    {scheduleLocation || <span className="text-brand-text-muted italic">Chưa có</span>}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Warning khi đã quá giờ bắt đầu trận */}
                            {(() => {
                                if (!scheduleDate || !scheduleTime || effectiveState === 'finished' || effectiveState === 'running') {
                                    return null;
                                }
                                const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}`);
                                const now = new Date();
                                if (now > scheduledDateTime) {
                                    return (
                                        <div className="bg-warning-500/10 border-l-4 border-warning-500 rounded-lg px-4 py-3">
                                            <p className="text-sm font-semibold text-warning-300 mb-1">Cảnh báo thời gian</p>
                                            <p className="text-xs text-warning-200">
                                                Đã quá thời gian bắt đầu trận đấu ({scheduledDateTime.toLocaleString('vi-VN')})
                                            </p>
                                        </div>
                                    );
                                }
                                return null;
                            })()}

                            {/* Teams Section - Unified: Check-in, Score, Winner */}
                            <TeamsSection
                                matchId={match.id}
                                matchState={effectiveState}
                                finishType={detailFinishType}
                                permissions={detailPermissions}
                                teamA={detailTeamA ? {
                                    id: detailTeamA.id,
                                    name: detailTeamA.name,
                                    registrationId: detailTeamA.registrationId ?? undefined
                                } : null}
                                teamB={detailTeamB ? {
                                    id: detailTeamB.id,
                                    name: detailTeamB.name,
                                    registrationId: detailTeamB.registrationId ?? undefined
                                } : null}
                                teamACheckIn={teamACheckIn}
                                teamBCheckIn={teamBCheckIn}
                                scoreA={detailScoreA}
                                scoreB={detailScoreB}
                                winnerId={detailWinnerId}
                                roundNumber={match.roundNumber}
                                scheduledTime={scheduleDate && scheduleTime ? `${scheduleDate}T${scheduleTime}` : null}
                                onMatchUpdated={(result) => {
                                    // Update local state from API response
                                    setDetailState(result.state);
                                    setDetailFinishType(result.finishType ?? null);
                                    setDetailScoreA(result.teamA?.score ?? null);
                                    setDetailScoreB(result.teamB?.score ?? null);
                                    setDetailWinnerId(result.winnerId ?? null);
                                    setDetailPermissions(result.permissions ?? null);

                                    // Map boolean teamACheckedIn/teamBCheckedIn sang TeamCheckInInfo
                                    if (result.teamACheckedIn !== undefined) {
                                        setTeamACheckIn(result.teamACheckedIn ? {
                                            status: 'CHECKED_IN',
                                            checkInTime: null,
                                            checkInBy: null,
                                            checkInByName: null,
                                            disqualifyReason: null,
                                        } : {
                                            status: 'PENDING',
                                            checkInTime: null,
                                            checkInBy: null,
                                            checkInByName: null,
                                            disqualifyReason: null,
                                        });
                                    }

                                    if (result.teamBCheckedIn !== undefined) {
                                        setTeamBCheckIn(result.teamBCheckedIn ? {
                                            status: 'CHECKED_IN',
                                            checkInTime: null,
                                            checkInBy: null,
                                            checkInByName: null,
                                            disqualifyReason: null,
                                        } : {
                                            status: 'PENDING',
                                            checkInTime: null,
                                            checkInBy: null,
                                            checkInByName: null,
                                            disqualifyReason: null,
                                        });
                                    }

                                    // Update bracket tree
                                    const updates: Partial<BracketTreeNode> = {
                                        state: result.state,
                                        winnerId: result.winnerId ?? null,
                                        finishType: result.finishType ?? null,
                                    };
                                    if (result.teamA) {
                                        updates.teamA = {
                                            ...(match.teamA ?? { id: result.teamA.id ?? 0, name: result.teamA.name ?? '' }),
                                            id: result.teamA.id ?? match.teamA?.id ?? 0,
                                            name: result.teamA.name ?? match.teamA?.name ?? '',
                                            score: result.teamA.score ?? null,
                                        };
                                    }
                                    if (result.teamB) {
                                        updates.teamB = {
                                            ...(match.teamB ?? { id: result.teamB.id ?? 0, name: result.teamB.name ?? '' }),
                                            id: result.teamB.id ?? match.teamB?.id ?? 0,
                                            name: result.teamB.name ?? match.teamB?.name ?? '',
                                            score: result.teamB.score ?? null,
                                        };
                                    }
                                    onSave?.(match.id, updates);
                                }}
                            />

                            {errorMessages.length > 0 && (
                                <div className="bg-error-500/10 border-l-4 border-error-500 rounded-lg px-4 py-3">
                                    <p className="text-sm font-semibold text-error-300 uppercase tracking-wide mb-2">
                                        Lỗi cần xử lý
                                    </p>
                                    <ul className="space-y-1.5 text-sm text-error-200 ml-6 list-disc">
                                        {errorMessages.map((message, index) => (
                                            <li key={index}>{message}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {warningMessages.length > 0 && (
                                <div className="bg-warning-500/10 border-l-4 border-warning-500 rounded-lg px-4 py-3">
                                    <p className="text-sm font-semibold text-warning-200 uppercase tracking-wide mb-2">
                                        Cảnh báo
                                    </p>
                                    <ul className="space-y-1.5 text-sm text-warning-100 ml-6 list-disc">
                                        {warningMessages.map((message, index) => (
                                            <li key={index}>{message}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <div className="flex justify-between items-center gap-3 px-6 py-4 border-t border-theme bg-brand-surface">
                    <div className="flex items-center gap-2">
                        {canSaveSchedule && (
                            <button
                                onClick={handleSaveSchedule}
                                disabled={isSaving}
                                className="btn-primary-theme px-4 py-2.5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSaving ? 'Đang lưu...' : 'Lưu lịch đấu'}
                            </button>
                        )}
                        {(() => {
                            const canFull =
                                effectiveState === 'finished' &&
                                detailPermissions?.canEditResult &&
                                detailFinishType !== 'BYE';
                            const canScoreOnly =
                                effectiveState === 'finished' &&
                                detailPermissions?.canEditScoreOnly &&
                                (detailFinishType === 'NORMAL' || detailFinishType === 'KNOCKOUT');
                            if (!canFull && !canScoreOnly) return null;
                            return (
                                <button
                                    onClick={() => {
                                        setEditResultScoreA(detailScoreA !== null ? String(detailScoreA) : '');
                                        setEditResultScoreB(detailScoreB !== null ? String(detailScoreB) : '');
                                        setEditResultWinner(detailWinnerId);
                                        setEditResultFinishType(detailFinishType || 'NORMAL');
                                        setEditResultReason('');
                                        setIsEditResultModalOpen(true);
                                    }}
                                    className="px-4 py-2.5 text-sm font-medium rounded-theme bg-orange-600 hover:bg-orange-500 text-white transition-all"
                                >
                                    {canFull ? 'Hiệu chỉnh kết quả' : 'Hiệu chỉnh tỉ số'}
                                </button>
                            );
                        })()}
                    </div>
                    <button 
                        onClick={onClose} 
                        className="btn-outline-theme px-4 py-2.5 text-sm font-medium"
                    >
                        Đóng
                    </button>
                </div>
            </div>

            {/* Reports Modal */}
            <MatchReportsModal
                isOpen={isReportsModalOpen}
                onClose={() => setIsReportsModalOpen(false)}
                match={match}
                reports={reports}
                setReports={setReports}
                unreadReportCount={unreadReportCount}
                setUnreadReportCount={setUnreadReportCount}
            />

            {/* Audit Log Modal */}
            <MatchAuditLogModal
                isOpen={isAuditLogModalOpen}
                onClose={() => setIsAuditLogModalOpen(false)}
                match={match}
                auditLogs={auditLogs}
            />

            {/* Edit Result Modal */}
            <EditResultModal
                isOpen={isEditResultModalOpen}
                onClose={() => setIsEditResultModalOpen(false)}
                match={match}
                permissions={detailPermissions}
                editResultScoreA={editResultScoreA}
                editResultScoreB={editResultScoreB}
                editResultWinner={editResultWinner}
                editResultFinishType={editResultFinishType}
                editResultReason={editResultReason}
                setEditResultScoreA={setEditResultScoreA}
                setEditResultScoreB={setEditResultScoreB}
                setEditResultWinner={setEditResultWinner}
                setEditResultFinishType={setEditResultFinishType}
                setEditResultReason={setEditResultReason}
                onContinue={() => setIsEditResultConfirmOpen(true)}
                isSaving={isSaving}
            />

            {/* Edit Result Confirm Modal */}
            <EditResultConfirmModal
                isOpen={isEditResultConfirmOpen}
                onClose={() => setIsEditResultConfirmOpen(false)}
                matchId={match.id}
                editResultScoreA={editResultScoreA}
                editResultScoreB={editResultScoreB}
                editResultWinner={editResultWinner}
                editResultFinishType={editResultFinishType}
                editResultReason={editResultReason}
                detailScoreA={detailScoreA}
                detailScoreB={detailScoreB}
                detailWinnerId={detailWinnerId}
                detailFinishType={detailFinishType}
                teamAId={match.teamA?.id}
                teamAName={match.teamA?.name}
                teamBName={match.teamB?.name}
                permissions={detailPermissions}
                onConfirm={handleEditResult}
                isSaving={isSaving}
            />

        </PortalModal>
    );
};

