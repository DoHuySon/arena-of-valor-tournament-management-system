import React, { useEffect, useMemo, useState } from 'react';
import { BracketTreeCanvas } from '../components/BracketTreeCanvas';
import { StatisticNotify, StatisticNotifyScheduleInfo } from '../components/Navigator/StatisticNotify';
import { MatchModal } from '../components/MatchModal';
import { useBracket, useUI, useConfig, useSchedule, TournamentStatus } from '../contexts';
import { usePhaseControl } from '../hooks';
import { BracketProviders } from '../providers/BracketProviders';
import { BracketsAndSchedulesTabs } from '../components/BracketsAndSchedulesTabs';
import { BracketTabGuard } from '../components';
import { findMatchById } from '../services/bracketTreeService';
import { AutoPublishConfigPayload, BracketPhase, BracketTreeNode } from '../types';
import { MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight } from 'react-icons/md';
import { Dropdown } from '../../../components/ui/dropdown/Dropdown';
import { DropdownItem } from '../../../components/ui/dropdown/DropdownItem';
import { FiChevronDown } from 'react-icons/fi';
import PortalModal from '../../../components/ui/modal/PortalModal';
import { toast } from 'react-toastify';
import DateTimePicker from '../../../components/form/date-time-picker';
import TimePicker from '../../../components/form/time-picker';
import { bracketApiService } from '../services/bracketApiService';

// Helper: Lấy trạng thái hiển thị (priority cao nhất)
const getPhaseStatus = (bracketPhase: BracketPhase) => {
    if (bracketPhase === 'EDITING_BRACKET') {
        return {
            text: 'Đang chỉnh sửa nhánh đấu',
            color: 'bg-brand-accent-soft border border-brand-accent text-brand-accent',
        };
    } else if (bracketPhase === 'EDITING_SCHEDULE') {
        return {
            text: 'Đang chỉnh sửa lịch đấu',
            color: 'bg-success-500/10 border border-success-500/40 text-success-300',
        };
    } else if (bracketPhase === 'LOCKED') {
        return {
            text: 'Đã công bố',
            color: 'bg-warning-500/10 border border-warning-500/40 text-warning-300',
        };
    } else if (bracketPhase === 'FINISHED') {
        return {
            text: 'Đã hoàn thành',
            color: 'bg-brand-surface-soft border border-theme text-brand-text-main',
        };
    }
    return {
        text: 'Đang chỉnh sửa',
        color: 'bg-brand-accent-soft border border-brand-accent text-brand-accent',
    };
};

// component này chứa các logic và state cho bracket tab
const BracketTabContent: React.FC = () => {
    const {
        tree,
        errors,
        warnings,
        statistics,
        phase,
        validation,
        bracketId,
        matches,
        updateMatchInTree,
        bracketAutoPublishAt,
        scheduleAutoPublishAt,
        bracketAutoPublishStatus,
        scheduleAutoPublishStatus,
        bracketAutoPublishMessage,
        scheduleAutoPublishMessage,
        updateAutoPublishConfig,
    } = useBracket();
    const {
        selectedMatch,
        selectMatch,
        isNavigatorCollapsed,
        toggleNavigator,
        setValidationHighlights,
    } = useUI();
    const { selectedVersion } = useConfig();
    const {
        scheduleValidation,
        schedules,
        editingRule,
        scheduleRule,
        selectedScheduleVersion,
    } = useSchedule();
    const {
        canLockBracket,
        lockBracket,
        canPublishBracket,
        publishBracket,
        publishSchedule,
        canPublishSchedule,
        publishBracketAndSchedule,
        canPublishBracketAndSchedule,
        isBracketPublished,
        isSchedulePublished,
    } = usePhaseControl();

    const [openDropdown, setOpenDropdown] = useState<'bracket' | 'schedule' | null>(null);
    const [isAutoPublishModalOpen, setIsAutoPublishModalOpen] = useState(false);
    // State cho date/time picker: tách riêng date và time
    const [bracketDate, setBracketDate] = useState('');
    const [bracketTime, setBracketTime] = useState('');
    const [scheduleDate, setScheduleDate] = useState('');
    const [scheduleTime, setScheduleTime] = useState('');
    const [bracketAutoClear, setBracketAutoClear] = useState(false);
    const [scheduleAutoClear, setScheduleAutoClear] = useState(false);
    const [isSavingAutoPublish, setIsSavingAutoPublish] = useState(false);

    // Convert ISO string từ backend sang date và time riêng biệt (local time)
    const parseDateTime = (iso?: string | null): { date: string; time: string } => {
        if (!iso) return { date: '', time: '' };
        const date = new Date(iso);
        // Lấy local date và time (không convert timezone)
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return {
            date: `${year}-${month}-${day}`,
            time: `${hours}:${minutes}`,
        };
    };

    // Convert date và time (local) sang ISO string để gửi backend
    // Gửi với timezone offset để đảm bảo backend hiểu đúng local time
    const combineDateTime = (date: string, time: string): string | null => {
        if (!date || !time) return null;
        // Tạo local datetime với timezone offset: "YYYY-MM-DDTHH:mm:ss+HH:mm"
        const localDate = new Date(`${date}T${time}:00`);
        const tzOffset = -localDate.getTimezoneOffset(); // getTimezoneOffset trả về offset theo phút, dấu ngược lại
        const offsetHours = Math.floor(Math.abs(tzOffset) / 60);
        const offsetMinutes = Math.abs(tzOffset) % 60;
        const offsetSign = tzOffset >= 0 ? '+' : '-';
        const offsetString = `${offsetSign}${String(offsetHours).padStart(2, '0')}:${String(offsetMinutes).padStart(2, '0')}`;
        return `${date}T${time}:00${offsetString}`;
    };


    useEffect(() => {
        if (!isAutoPublishModalOpen) return;
        const bracket = parseDateTime(bracketAutoPublishAt);
        const schedule = parseDateTime(scheduleAutoPublishAt);
        setBracketDate(bracket.date);
        setBracketTime(bracket.time);
        setScheduleDate(schedule.date);
        setScheduleTime(schedule.time);
        setBracketAutoClear(false);
        setScheduleAutoClear(false);
    }, [isAutoPublishModalOpen, bracketAutoPublishAt, scheduleAutoPublishAt]);

    // Tìm match node từ selectedMatch (string | null)
    const selectedMatchNode = useMemo<BracketTreeNode | null>(() => {
        if (!selectedMatch || !tree) return null;
        return findMatchById(tree.root, selectedMatch);
    }, [selectedMatch, tree]);

    useEffect(() => {
        const highlights: Record<number, 'error' | 'warning'> = {};

        // Nếu phase = EDITING_SCHEDULE, ưu tiên scheduleValidation
        if (phase === 'EDITING_SCHEDULE' && scheduleValidation) {
            scheduleValidation.forEach((result, matchId) => {
                if (result?.error) {
                    highlights[matchId] = 'error';
                } else if (result?.warning) {
                    highlights[matchId] = 'warning';
                }
            });
        } else if (validation) {
            // Các phase khác, dùng bracket validation
            validation.forEach((result, matchId) => {
                if (result.error) {
                    highlights[matchId] = 'error';
                } else if (result.warning) {
                    highlights[matchId] = 'warning';
                }
            });
        }

        setValidationHighlights(highlights);
    }, [phase, validation, scheduleValidation, setValidationHighlights]);

    // Chuyển đổi scheduleValidation thành errors và warnings arrays
    const scheduleErrors = useMemo(() => {
        if (!scheduleValidation || scheduleValidation.size === 0) return [];
        const errorMessages: string[] = [];
        scheduleValidation.forEach((result) => {
            if (result?.error) {
                errorMessages.push(result.error);
            }
        });
        return errorMessages;
    }, [scheduleValidation]);

    const scheduleWarnings = useMemo(() => {
        if (!scheduleValidation || scheduleValidation.size === 0) return [];
        const warningMessages: string[] = [];
        scheduleValidation.forEach((result) => {
            if (result?.warning) {
                warningMessages.push(result.warning);
            }
        });
        return warningMessages;
    }, [scheduleValidation]);

    // gộp các errors và warnings: ưu tiên schedule khi phase = EDITING_SCHEDULE
    const finalErrors = useMemo(() => {
        if (phase === 'EDITING_SCHEDULE') {
            return scheduleErrors;
        }
        return errors || [];
    }, [phase, scheduleErrors, errors]);

    const finalWarnings = useMemo(() => {
        if (phase === 'EDITING_SCHEDULE') {
            return scheduleWarnings;
        }
        return warnings || [];
    }, [phase, scheduleWarnings, warnings]);

    const activeRule = useMemo(() => editingRule ?? scheduleRule, [editingRule, scheduleRule]);

    const scheduledMatches = useMemo(() => {
        let count = 0;
        if (schedules) {
            schedules.forEach((entry) => {
                if (entry?.date && entry?.time) {
                    count += 1;
                }
            });
        }
        return count;
    }, [schedules]);

    const totalMatchesCount = useMemo(() => {
        if (statistics?.totalMatches !== undefined) {
            return statistics.totalMatches;
        }
        return matches?.length ?? 0;
    }, [statistics, matches]);

    const scheduleSummary = useMemo(() => {
        if (!selectedScheduleVersion && !activeRule) {
            return undefined;
        }
        return {
            scheduledMatches,
            totalMatches: totalMatchesCount,
            workStart: activeRule?.workStart ?? null,
            workEnd: activeRule?.workEnd ?? null,
            venueCount: activeRule?.venueIds?.length ?? 0,
            blackDayCount: activeRule?.blackDays?.length ?? 0,
        };
    }, [selectedScheduleVersion, activeRule, scheduledMatches, totalMatchesCount]);

    const selectedScheduleInfo = useMemo<StatisticNotifyScheduleInfo | null>(() => {
        if (!selectedScheduleVersion) return null;
        return {
            version: selectedScheduleVersion.version,
            matchCount: scheduleSummary?.totalMatches ?? totalMatchesCount,
            startDate: activeRule?.startDate || null,
            endDate: activeRule?.endDate || null,
        };
    }, [selectedScheduleVersion, scheduleSummary, totalMatchesCount, activeRule]);

    const showStatistics = phase === 'EDITING_BRACKET';
    const isLockedPhase = phase === 'LOCKED';
    // Cho phép hẹn auto publish bracket khi bracket chưa được publish
    const allowBracketAutoConfig = !isBracketPublished;
    // Cho phép hẹn auto publish schedule khi schedule chưa được publish
    // (không cần điều kiện phase hay bracket published - có thể hẹn độc lập)
    const allowScheduleAutoConfig = !isSchedulePublished;
    const hasAutoPublishOptions = allowBracketAutoConfig || allowScheduleAutoConfig;

    // Mock data cho StatisticNotify
    const selectedBracket = useMemo(() => {
        if (!selectedVersion && !tree) return null;
        return selectedVersion || {
            id: bracketId ?? 0,
            name: 'Current Bracket',
            teamCount: tree?.totalTeams || 0,
            rounds: tree?.totalRounds || 0,
            isOfficial: false,
        };
    }, [selectedVersion, tree, bracketId]);

    // render
    return (
        <div className="flex h-screen bg-brand-bg-main rounded-md">
            <div className="canvas-section flex-1 flex flex-col p-3">
                <div className="flex-1 border border-theme bg-brand-surface rounded-theme overflow-hidden shadow-inner">
                    <BracketTreeCanvas />
                </div>
            </div>

            <div
                className={`navigator-section rounded-r-theme relative bg-brand-surface border-l border-theme transition-all duration-300 ease-in-out ${isNavigatorCollapsed ? 'w-16' : 'w-[420px]'
                    }`}>
                <div className="relative top-4 left-4 z-10">
                    <button
                        onClick={toggleNavigator}
                        className="absolute left-0 top-1/2 -translate-x-[100%] -translate-y-[-50%]
               z-10 w-6 h-8 flex items-center justify-center 
               bg-brand-surface-soft text-brand-accent rounded-full shadow-md 
               hover:bg-brand-surface transition-colors"
                        title={isNavigatorCollapsed ? 'Mở Navigator' : 'Thu gọn Navigator'}
                    >
                        {isNavigatorCollapsed ? (
                            <MdKeyboardDoubleArrowLeft className="h-4 w-4" />
                        ) : (
                            <MdKeyboardDoubleArrowRight className="h-4 w-4" />
                        )}
                    </button>
                </div>


                {/* Navigator Content */}
                {!isNavigatorCollapsed && (
                    <div className="navigator-content flex flex-col h-full overflow-hidden rounded-r-theme">
                        {/* Phase Control Section */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-theme bg-brand-surface-soft space-y-2 shrink-0">

                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium">
                                <span className={`size-2 rounded-full ${getPhaseStatus(phase).color}`}></span>
                                {getPhaseStatus(phase).text}
                            </span>

                            {/* Action Buttons */}
                            {isLockedPhase ? (
                                <div className="text-xs text-brand-text-muted italic">
                                    Bạn chỉ có thể phân công trọng tài.
                                </div>
                            ) : (
                                <>
                                    {phase === 'EDITING_BRACKET' && !isBracketPublished && (
                                        <div className="relative inline-flex">
                                            <button
                                                onClick={publishBracket}
                                                disabled={!canPublishBracket}
                                                title="Công bố nhánh đấu"
                                                className={`inline-flex items-center px-4 py-2 rounded-l-md font-medium transition-colors text-sm border-r
                                            ${canPublishBracket
                                                        ? 'bg-success-600 hover:bg-success-500 text-white border-success-700'
                                                        : 'bg-brand-surface-soft text-brand-text-muted cursor-not-allowed border-theme'
                                                    }`}
                                            >
                                                Công bố nhánh đấu
                                            </button>
                                            <button
                                                onClick={() => setOpenDropdown((prev) => prev === 'bracket' ? null : 'bracket')}
                                                disabled={!canPublishBracket}
                                                className={`dropdown-toggle inline-flex items-center px-2 py-2 rounded-r-md font-medium transition-colors text-sm
                                            ${canPublishBracket
                                                        ? 'bg-success-600 hover:bg-success-500 text-white'
                                                        : 'bg-brand-surface-soft text-brand-text-muted cursor-not-allowed'
                                                    }`}
                                                aria-label="Toggle dropdown"
                                            >
                                                <FiChevronDown size={16} />
                                            </button>
                                            <Dropdown
                                                isOpen={openDropdown === 'bracket'}
                                                onClose={() => setOpenDropdown(null)}
                                                className="min-w-[200px] right-0"
                                            >
                                                <DropdownItem
                                                    onClick={lockBracket}
                                                    disabled={!canLockBracket}
                                                    onItemClick={() => setOpenDropdown(null)}
                                                className={`${!canLockBracket ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                >
                                                    Khóa nhánh đấu
                                                </DropdownItem>
                                                {allowBracketAutoConfig && (
                                                    <DropdownItem
                                                        onClick={() => {
                                                            setOpenDropdown(null);
                                                            setIsAutoPublishModalOpen(true);
                                                        }}
                                                        className="flex items-center gap-2"
                                                    >
                                                        Hẹn giờ công bố
                                                    </DropdownItem>
                                                )}
                                            </Dropdown>
                                        </div>
                                    )}

                                    {phase === 'EDITING_SCHEDULE' && !isBracketPublished && (
                                        <div className="relative inline-flex">
                                            <button
                                                onClick={publishBracket}
                                                disabled={!canPublishBracket}
                                                title="Công bố nhánh đấu"
                                                className={`inline-flex items-center px-4 py-2 rounded-l-md font-medium transition-colors text-sm border-r
                                            ${canPublishBracket
                                                        ? 'bg-success-600 hover:bg-success-500 text-white border-success-700'
                                                        : 'bg-brand-surface-soft text-brand-text-muted cursor-not-allowed border-theme'
                                                    }`}
                                            >
                                                Công bố nhánh đấu
                                            </button>
                                            <button
                                                onClick={() => setOpenDropdown((prev) => prev === 'bracket' ? null : 'bracket')}
                                                disabled={!canPublishBracket}
                                                className={`dropdown-toggle inline-flex items-center px-2 py-2 rounded-r-md font-medium transition-colors text-sm
                                            ${canPublishBracket
                                                        ? 'bg-success-600 hover:bg-success-500 text-white'
                                                        : 'bg-brand-surface-soft text-brand-text-muted cursor-not-allowed'
                                                    }`}
                                                aria-label="Toggle dropdown"
                                            >
                                                <FiChevronDown size={16} />
                                            </button>
                                            <Dropdown
                                                isOpen={openDropdown === 'bracket'}
                                                onClose={() => setOpenDropdown(null)}
                                                className="min-w-[240px] right-0"
                                            >
                                                <DropdownItem
                                                    onClick={publishBracketAndSchedule}
                                                    disabled={!canPublishBracketAndSchedule}
                                                    onItemClick={() => setOpenDropdown(null)}
                                                    className={`${!canPublishBracketAndSchedule ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                >
                                                    Công bố cả nhánh đấu và lịch
                                                </DropdownItem>
                                                {(allowBracketAutoConfig || allowScheduleAutoConfig) && (
                                                    <DropdownItem
                                                        onClick={() => {
                                                            setOpenDropdown(null);
                                                            setIsAutoPublishModalOpen(true);
                                                        }}
                                                        className="flex items-center gap-2"
                                                    >
                                                        Hẹn giờ công bố
                                                    </DropdownItem>
                                                )}
                                            </Dropdown>
                                        </div>
                                    )}

                                    {phase === 'EDITING_SCHEDULE' && isBracketPublished && !isSchedulePublished && (
                                        <div className="relative inline-flex">
                                            <button
                                                onClick={publishSchedule}
                                                disabled={!canPublishSchedule}
                                                title="Công bố lịch đấu"
                                                className={`inline-flex items-center px-4 py-2 rounded-l-md font-medium transition-colors text-sm border-r
                                            ${canPublishSchedule
                                                        ? 'bg-brand-accent hover:bg-brand-accent-hover text-brand-text-main border-brand-accent'
                                                        : 'bg-brand-surface-soft text-brand-text-muted cursor-not-allowed border-theme'
                                                    }`}
                                            >
                                                Công bố lịch
                                            </button>
                                            <button
                                                onClick={() => setOpenDropdown((prev) => prev === 'schedule' ? null : 'schedule')}
                                                disabled={!allowScheduleAutoConfig && !canPublishSchedule}
                                                className={`inline-flex items-center px-2 py-2 rounded-r-md font-medium transition-colors text-sm
                                            ${(allowScheduleAutoConfig || canPublishSchedule)
                                                        ? 'bg-brand-accent hover:bg-brand-accent-hover text-brand-text-main'
                                                        : 'bg-brand-surface-soft text-brand-text-muted cursor-not-allowed'
                                                    }`}
                                                aria-label="Toggle dropdown"
                                            >
                                                <FiChevronDown size={16} />
                                            </button>
                                            <Dropdown
                                                isOpen={openDropdown === 'schedule'}
                                                onClose={() => setOpenDropdown(null)}
                                                className="min-w-[220px] right-0"
                                            >
                                                <DropdownItem
                                                    onClick={() => {
                                                        setOpenDropdown(null);
                                                        setIsAutoPublishModalOpen(true);
                                                    }}
                                                    disabled={!allowScheduleAutoConfig}
                                                    className={`${!allowScheduleAutoConfig ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                >
                                                    Hẹn giờ công bố
                                                </DropdownItem>
                                            </Dropdown>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        <StatisticNotify
                            selectedBracket={selectedBracket}
                            selectedSchedule={selectedScheduleInfo}
                            statistics={statistics || undefined}
                            errors={finalErrors}
                            warnings={finalWarnings}
                            bracketPublished={isBracketPublished}
                            schedulePublished={isSchedulePublished}
                            showStatistics={showStatistics}
                            scheduleSummary={scheduleSummary}
                            bracketAutoPublishAt={bracketAutoPublishAt}
                            scheduleAutoPublishAt={scheduleAutoPublishAt}
                            bracketAutoPublishStatus={bracketAutoPublishStatus}
                            scheduleAutoPublishStatus={scheduleAutoPublishStatus}
                            bracketAutoPublishMessage={bracketAutoPublishMessage}
                            scheduleAutoPublishMessage={scheduleAutoPublishMessage}
                        />

                        <BracketsAndSchedulesTabs />
                    </div>
                )}
            </div>

            {/* Match Modal */}
            {selectedMatchNode && (
                <MatchModal
                    match={selectedMatchNode}
                    bracketPhase={phase}
                    onClose={() => selectMatch(null)}
                    onSave={(matchId, updates) => {
                        updateMatchInTree(matchId, updates);
                        selectMatch(null);
                    }}
                />
            )}
            <PortalModal
                isOpen={isAutoPublishModalOpen}
                onClose={() => {
                    if (!isSavingAutoPublish) {
                        setIsAutoPublishModalOpen(false);
                    }
                }}
                className="max-w-2xl w-full mx-4"
            >
                <div className="bg-brand-surface rounded-theme border border-theme shadow-xl p-6 space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-semibold text-brand-text-main">Hẹn giờ công bố</h3>
                            <p className="text-sm text-brand-text-muted">
                                Chọn thời điểm hệ thống sẽ tự động công bố.
                            </p>
                        </div>
                        <button
                            onClick={() => !isSavingAutoPublish && setIsAutoPublishModalOpen(false)}
                            className="text-brand-text-muted hover:text-brand-text-main text-xl leading-none"
                            aria-label="Close"
                        >
                            &times;
                        </button>
                    </div>
                    {!hasAutoPublishOptions ? (
                        <p className="text-sm text-brand-text-muted">
                            Không còn hành động nào cần hẹn giờ. {isBracketPublished && isSchedulePublished
                                ? 'Nhánh đấu và lịch đã được công bố.'
                                : isBracketPublished
                                    ? 'Nhánh đấu đã được công bố.'
                                    : 'Lịch đã được công bố.'}
                        </p>
                    ) : (
                        <>
                            {allowBracketAutoConfig && (
                                <div className="space-y-3 border border-theme rounded-theme p-4 bg-brand-surface-soft">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="text-sm font-semibold text-brand-text-main">Nhánh đấu</h4>
                                            <p className="text-xs text-brand-text-muted">
                                                Chọn thời gian công bố nhánh đấu tự động.
                                            </p>
                                        </div>
                                        {bracketAutoPublishAt && (
                                            <span className="text-xs text-brand-text-muted">
                                                Đang hẹn: {new Date(bracketAutoPublishAt).toLocaleString('vi-VN', {
                                                    dateStyle: 'short',
                                                    timeStyle: 'short',
                                                })}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-col gap-3">
                                        <div className="grid grid-cols-2 gap-3">
                                            <DateTimePicker
                                                id="bracket-date-picker"
                                                label="Ngày"
                                                value={bracketDate}
                                                onChange={(dateStr) => setBracketDate(dateStr)}
                                                disabled={bracketAutoClear}
                                                minDate={new Date().toISOString().split('T')[0]}
                                                placeholder="Chọn ngày"
                                            />
                                            <TimePicker
                                                id="bracket-time-picker"
                                                label="Giờ"
                                                value={bracketTime}
                                                onChange={(time) => setBracketTime(time)}
                                                disabled={bracketAutoClear}
                                                placeholder="Chọn giờ"
                                            />
                                        </div>
                                        <label className="flex items-center gap-2 text-xs text-brand-text-muted cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={bracketAutoClear}
                                                disabled={!bracketAutoPublishAt}
                                                onChange={(e) => setBracketAutoClear(e.target.checked)}
                                                className="cursor-pointer"
                                            />
                                            <span>Hủy hẹn giờ nhánh đấu hiện tại</span>
                                        </label>
                                    </div>
                                </div>
                            )}
                            {allowScheduleAutoConfig && (
                                <div className="space-y-3 border border-theme rounded-theme p-4 bg-brand-surface-soft">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="text-sm font-semibold text-brand-text-main">Lịch thi đấu</h4>
                                            <p className="text-xs text-brand-text-muted">
                                                Chọn thời gian công bố lịch đấu tự động.
                                            </p>
                                        </div>
                                        {scheduleAutoPublishAt && (
                                            <span className="text-xs text-brand-text-muted">
                                                Đang hẹn: {new Date(scheduleAutoPublishAt).toLocaleString('vi-VN', {
                                                    dateStyle: 'short',
                                                    timeStyle: 'short',
                                                })}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-col gap-3">
                                        <div className="grid grid-cols-2 gap-3">
                                            <DateTimePicker
                                                id="schedule-date-picker"
                                                label="Ngày"
                                                value={scheduleDate}
                                                onChange={(dateStr) => setScheduleDate(dateStr)}
                                                disabled={scheduleAutoClear}
                                                minDate={new Date().toISOString().split('T')[0]}
                                                placeholder="Chọn ngày"
                                            />
                                            <TimePicker
                                                id="schedule-time-picker"
                                                label="Giờ"
                                                value={scheduleTime}
                                                onChange={(time) => setScheduleTime(time)}
                                                disabled={scheduleAutoClear}
                                                placeholder="Chọn giờ"
                                            />
                                        </div>
                                        <label className="flex items-center gap-2 text-xs text-brand-text-muted cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={scheduleAutoClear}
                                                disabled={!scheduleAutoPublishAt}
                                                onChange={(e) => setScheduleAutoClear(e.target.checked)}
                                                className="cursor-pointer"
                                            />
                                            <span>Hủy hẹn giờ lịch hiện tại</span>
                                        </label>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                    {hasAutoPublishOptions && (
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setIsAutoPublishModalOpen(false)}
                                disabled={isSavingAutoPublish}
                                className="px-4 py-2 rounded-theme border border-theme text-sm font-medium text-brand-text-main hover:bg-brand-surface-soft disabled:opacity-50"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={async () => {
                                    const payload: AutoPublishConfigPayload = {};
                                    let hasChange = false;
                                    if (allowBracketAutoConfig) {
                                        if (bracketAutoClear && bracketAutoPublishAt) {
                                            payload.clearBracketAutoPublish = true;
                                            hasChange = true;
                                        } else if (bracketDate && bracketTime) {
                                            const iso = combineDateTime(bracketDate, bracketTime);
                                            if (iso) {
                                                payload.bracketAutoPublishAt = iso;
                                                hasChange = true;
                                            }
                                        }
                                    }
                                    if (allowScheduleAutoConfig) {
                                        if (scheduleAutoClear && scheduleAutoPublishAt) {
                                            payload.clearScheduleAutoPublish = true;
                                            hasChange = true;
                                        } else if (scheduleDate && scheduleTime) {
                                            const iso = combineDateTime(scheduleDate, scheduleTime);
                                            if (iso) {
                                                payload.scheduleAutoPublishAt = iso;
                                                hasChange = true;
                                            }
                                        }
                                    }
                                    if (!hasChange) {
                                        toast.info('Không có thay đổi để lưu.');
                                        return;
                                    }
                                    try {
                                        setIsSavingAutoPublish(true);
                                        await updateAutoPublishConfig(payload);
                                        toast.success('Đã cập nhật lịch công bố.');
                                        setIsAutoPublishModalOpen(false);
                                    } catch (error: any) {
                                        const message =
                                            error?.response?.data?.message ||
                                            error?.message ||
                                            'Không thể cập nhật hẹn giờ.';
                                        toast.error(message);
                                    } finally {
                                        setIsSavingAutoPublish(false);
                                    }
                                }}
                                disabled={isSavingAutoPublish}
                                className="px-4 py-2 rounded-theme text-sm font-semibold bg-brand-accent text-brand-text-main hover:bg-brand-accent-hover disabled:opacity-50"
                            >
                                {isSavingAutoPublish ? 'Đang lưu...' : 'Lưu'}
                            </button>
                        </div>
                    )}
                </div>
            </PortalModal>
        </div>
    );
};

interface BracketTabProps {
    tournamentId?: number;
}

// exported component - Load status trước, rồi quyết định mount gì
export const BracketTab: React.FC<BracketTabProps> = ({ tournamentId }) => {
    const [tournamentStatus, setTournamentStatus] = useState<TournamentStatus | null>(null);
    const [isLoadingStatus, setIsLoadingStatus] = useState(true);

    // Load tournament status trước tiên
    useEffect(() => {
        if (!tournamentId) {
            setTournamentStatus(null);
            setIsLoadingStatus(false);
            return;
        }

        const loadStatus = async () => {
            try {
                setIsLoadingStatus(true);
                const status = await bracketApiService.loadTournamentStatus(tournamentId);
                setTournamentStatus(status);
            } catch (error) {
                console.error('Failed to load tournament status:', error);
                setTournamentStatus(null);
            } finally {
                setIsLoadingStatus(false);
            }
        };

        loadStatus();
    }, [tournamentId]);

    // Loading state
    if (isLoadingStatus) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Đang tải thông tin giải đấu...</p>
                </div>
            </div>
        );
    }

    return (
        <BracketProviders tournamentId={tournamentId} initialStatus={tournamentStatus}>
            <BracketTabGuard>
                <BracketTabContent />
            </BracketTabGuard>
        </BracketProviders>
    );
};