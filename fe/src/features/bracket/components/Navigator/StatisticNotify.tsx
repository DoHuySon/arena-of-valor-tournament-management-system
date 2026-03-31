import { BracketVersion } from "../../types";
import { useUI } from "../../contexts/UIContext";
import { FaUsers, FaBullseye, FaCalendarAlt, FaClock, FaSyncAlt, FaStopwatch, FaCalendarCheck } from 'react-icons/fa';
import { MdStadium, MdSkipNext, MdError, MdWarning } from 'react-icons/md';
import { GiCrossedSwords } from 'react-icons/gi';
import { IoGameController } from 'react-icons/io5';

export type StatisticNotifyScheduleInfo = {
    version: string;
    matchCount?: number;
    startDate?: string | null;
    endDate?: string | null;
};

type ScheduleSummary = {
    scheduledMatches: number;
    totalMatches: number;
    workStart?: string | null;
    workEnd?: string | null;
    venueCount?: number;
    blackDayCount?: number;
};

interface StatisticNotifyProps {
    selectedBracket: BracketVersion | null;
    selectedSchedule: StatisticNotifyScheduleInfo | null;
    statistics?: {
        totalMatches: number;
        totalRounds: number;
        byeCount: number;
        estimatedDuration: string;
    };
    errors?: string[];
    warnings?: string[];
    bracketPublished?: boolean;
    schedulePublished?: boolean;
    showStatistics?: boolean;
    scheduleSummary?: ScheduleSummary;
    bracketAutoPublishAt?: string | null;
    scheduleAutoPublishAt?: string | null;
    bracketAutoPublishStatus?: string | null;
    scheduleAutoPublishStatus?: string | null;
    bracketAutoPublishMessage?: string | null;
    scheduleAutoPublishMessage?: string | null;
}

export const StatisticNotify = ({
    selectedBracket,
    selectedSchedule,
    statistics,
    errors = [],
    warnings = [],
    bracketPublished,
    schedulePublished,
    showStatistics = true,
    scheduleSummary,
    bracketAutoPublishAt,
    scheduleAutoPublishAt,
    bracketAutoPublishStatus,
    scheduleAutoPublishStatus,
    bracketAutoPublishMessage,
    scheduleAutoPublishMessage,
}: StatisticNotifyProps) => {
    const { setHoveredValidationType } = useUI();

    // Debug schedulePublished prop
    console.log('[StatisticNotify] schedulePublished:', schedulePublished, 'selectedSchedule:', selectedSchedule);

    // Loại bỏ trùng lặp và giới hạn số lượng
    const uniqueErrors = Array.from(new Set(errors)).slice(0, 3);
    const uniqueWarnings = Array.from(new Set(warnings)).slice(0, 2);
    const formatDateTime = (value?: string | null) => {
        if (!value) return '';
        return new Date(value).toLocaleString('vi-VN', {
            dateStyle: 'short',
            timeStyle: 'short',
        });
    };

    // Format giờ cho thống kê lịch (chỉ hiển thị giờ:phút, bỏ giây)
    const formatTimeHM = (value?: string | null) => {
        if (!value) return '--:--';
        const parts = value.split(':');
        if (parts.length < 2) return value;
        const [hour, minute] = parts;
        return `${hour}:${minute}`;
    };

    return (
        <div className="p-4 bg-brand-surface flex flex-col gap-3 border-b border-theme">
            {/* Thông tin chính */}
            {(selectedBracket || selectedSchedule) && (
                <div className="p-3 bg-brand-accent-soft rounded-theme border border-brand-accent/30 space-y-3">
                    {selectedBracket && (
                        <div>
                            <div className="flex items-center justify-between mb-1">
                                <h4 className="text-sm font-semibold text-brand-accent flex items-center gap-2">
                                    <span>{selectedBracket.name}</span>
                                </h4>
                                <div className="flex gap-1">
                                    {selectedBracket.isOfficial && (
                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-accent-soft text-brand-accent border border-brand-accent/40 font-semibold">
                                            Chính thức
                                        </span>
                                    )}
                                    {typeof bracketPublished === 'boolean' && (
                                        <span
                                            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${bracketPublished ? 'bg-success-500/20 text-success-300 border-success-500/40' : 'bg-brand-surface-soft text-brand-text-muted border-theme'}`}
                                        >
                                            {bracketPublished ? 'Đã công bố' : 'Chưa công bố'}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-4 text-xs text-brand-text-muted">
                                <span className="flex items-center gap-1"><FaUsers className="text-brand-accent" /> {selectedBracket.teamCount} đội</span>
                                <span className="flex items-center gap-1"><FaBullseye className="text-brand-accent" /> {selectedBracket.rounds} vòng</span>
                            </div>
                        </div>
                    )}

                    {selectedSchedule && (
                        <div className={selectedBracket ? "pt-3 border-t border-brand-accent/30" : ""}>
                            <div className="flex items-center justify-between mb-1">
                                <h4 className="text-sm font-semibold text-success-300 flex items-center gap-2">
                                    <FaCalendarCheck className="text-success-400" /> {selectedSchedule.version}
                                </h4>
                                <div className="flex gap-1">
                                    {typeof schedulePublished === 'boolean' && (
                                        <span
                                            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${schedulePublished ? 'bg-success-500/20 text-success-300 border-success-500/40' : 'bg-brand-surface-soft text-brand-text-muted border-theme'}`}
                                        >
                                            {schedulePublished ? 'Đã công bố' : 'Chưa công bố'}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-4 text-xs text-brand-text-muted">
                                <span className="flex items-center gap-1">
                                    <IoGameController className="text-success-400" /> {scheduleSummary?.scheduledMatches ?? 0}/{scheduleSummary?.totalMatches ?? selectedSchedule.matchCount ?? 0} trận đã xếp
                                </span>
                                <span className="flex items-center gap-1">
                                    <FaCalendarAlt className="text-success-400" /> {selectedSchedule.startDate || '--'} - {selectedSchedule.endDate || '--'}
                                </span>
                            </div>
                            {scheduleSummary && (
                                <div className="flex flex-wrap gap-4 text-xs text-brand-text-muted mt-1">
                                    <span className="flex items-center gap-1">
                                        <FaClock className="text-brand-text-muted" /> {formatTimeHM(scheduleSummary.workStart)} - {formatTimeHM(scheduleSummary.workEnd)}
                                    </span>
                                    <span className="flex items-center gap-1"><MdStadium className="text-brand-text-muted" /> {scheduleSummary.venueCount ?? 0} nơi thi đấu</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Statistics - compact */}
            {statistics && showStatistics && (
                <div className="p-3 bg-brand-accent-soft rounded-theme border border-brand-accent/30">
                    <div className="flex items-center justify-between text-sm">
                        <div className="flex gap-4 text-xs text-brand-text-main">
                            <span className="font-medium flex items-center gap-1"><GiCrossedSwords className="text-brand-accent" /> {statistics.totalMatches} trận</span>
                            <span className="flex items-center gap-1"><FaSyncAlt className="text-brand-accent" /> {statistics.totalRounds} vòng</span>
                            <span className="flex items-center gap-1"><MdSkipNext className="text-brand-accent" /> {statistics.byeCount} bye</span>
                        </div>
                        <span className="text-xs text-brand-accent font-semibold flex items-center gap-1">
                            <FaStopwatch /> {statistics.estimatedDuration}
                        </span>
                    </div>
                </div>
            )}

            {/* Auto publish status */}
            {((bracketAutoPublishAt && !bracketPublished) || (scheduleAutoPublishAt && !schedulePublished)) && (
                <div className="p-3 bg-warning-500/10 rounded-theme border border-warning-500/30 text-xs text-warning-300 space-y-2">
                    {!bracketPublished && bracketAutoPublishAt && (
                        <div>
                            <div className="font-semibold flex items-center gap-2">
                                <FaClock className="text-warning-400" /> Nhánh đấu sẽ công bố lúc {formatDateTime(bracketAutoPublishAt)}
                                {bracketAutoPublishStatus && (
                                    <span className="px-2 py-0.5 rounded-full bg-brand-surface/60 text-[10px] uppercase font-bold border border-theme">
                                        {bracketAutoPublishStatus === 'pending'
                                            ? 'Đang chờ'
                                            : bracketAutoPublishStatus === 'failed'
                                                ? 'Thất bại'
                                                : bracketAutoPublishStatus}
                                    </span>
                                )}
                            </div>
                            {bracketAutoPublishMessage && (
                                <p className="text-[11px] mt-0.5 text-warning-200">
                                    {bracketAutoPublishMessage}
                                </p>
                            )}
                        </div>
                    )}
                    {!schedulePublished && scheduleAutoPublishAt && (
                        <div>
                            <div className="font-semibold flex items-center gap-2">
                                <FaClock className="text-warning-400" /> Lịch thi đấu sẽ công bố lúc {formatDateTime(scheduleAutoPublishAt)}
                                {scheduleAutoPublishStatus && (
                                    <span className="px-2 py-0.5 rounded-full bg-brand-surface/60 text-[10px] uppercase font-bold border border-theme">
                                        {scheduleAutoPublishStatus === 'pending'
                                            ? 'Đang chờ'
                                            : scheduleAutoPublishStatus === 'failed'
                                                ? 'Thất bại'
                                                : scheduleAutoPublishStatus}
                                    </span>
                                )}
                            </div>
                            {scheduleAutoPublishMessage && (
                                <p className="text-[11px] mt-0.5 text-warning-200">
                                    {scheduleAutoPublishMessage}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Tổng quan lỗi */}
            {uniqueErrors.length > 0 && (
                <div
                    className="p-2.5 bg-error-500/10 rounded-theme border border-error-500/30 cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredValidationType('error')}
                    onMouseLeave={() => setHoveredValidationType(null)}
                >
                    <div className="flex items-start gap-2">
                        <MdError className="text-error-400 text-base flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                            {uniqueErrors.map((error, index) => (
                                <div key={index} className="text-xs text-error-300 leading-relaxed">
                                    • {error}
                                </div>
                            ))}
                            {errors.length > 3 && (
                                <div className="text-xs text-error-400 mt-1 italic">
                                    +{errors.length - 3} loại lỗi khác
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Tổng quan cảnh báo */}
            {uniqueWarnings.length > 0 && (
                <div
                    className="p-2.5 bg-warning-500/10 rounded-theme border border-warning-500/30 cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredValidationType('warning')}
                    onMouseLeave={() => setHoveredValidationType(null)}
                >
                    <div className="flex items-start gap-2">
                        <MdWarning className="text-warning-400 text-base flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                            {uniqueWarnings.map((warning, index) => (
                                <div key={index} className="text-xs text-warning-300 leading-relaxed">
                                    • {warning}
                                </div>
                            ))}
                            {warnings.length > 2 && (
                                <div className="text-xs text-warning-200 mt-1 italic">
                                    +{warnings.length - 2} loại cảnh báo khác
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Empty State */}
            {!selectedBracket && !selectedSchedule && (!statistics || !showStatistics) && uniqueErrors.length === 0 && uniqueWarnings.length === 0 && (
                <div className="p-6 text-center text-brand-text-muted">
                    <p className="text-sm">Chọn bracket hoặc schedule để xem thông tin</p>
                </div>
            )}
        </div>
    );
};
