import React, { useState, useMemo, memo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NodeProps, Handle, Position } from 'reactflow';
import { BracketTreeNode, ValidationResult } from '../types';
import { Schedule } from '../types/schedule.types';
import { TeamNode } from './TeamNode';
import { useUI } from '../contexts/UIContext';
import { useBracket } from '../contexts/BracketContext';
import { canEditSchedule } from '../services';
import { MdOutlineError } from 'react-icons/md';
import { IoCalendarOutline, IoLocationOutline } from 'react-icons/io5';
import { FiUserCheck, FiUserPlus } from 'react-icons/fi';
import clsx from 'clsx';
import { useScheduleOperations } from '../hooks';
import { useSchedule, useReferee } from '../contexts';

export type MatchNodeData = {
    match: BracketTreeNode;
    schedule?: Schedule;
    highlightTeamA?: 'blue' | 'green' | 'yellow' | null;
    highlightTeamB?: 'blue' | 'green' | 'yellow' | null;
    highlightSchedule?: boolean;
    highlightLocation?: boolean;
    validation?: ValidationResult;
    layoutMode?: 'horizontal' | 'split';
    branchDirection?: 'left' | 'right' | 'root';
    roundHighlight?: string;
    roundColor?: string; // Background màu nền cho round
};

const MatchNodeComponent: React.FC<NodeProps<MatchNodeData>> = ({ data }) => {
    const {
        match,
        schedule: scheduleProp,
        highlightSchedule,
        highlightLocation,
        validation,
        layoutMode,
        branchDirection = 'root',
    } = data;
    const { selectMatch, validationHighlights, hoveredValidationType } = useUI();
    const { tournamentStatus, phase } = useBracket();
    const { schedulePhase } = useSchedule();
    const {
        getMatchReferee,
        assignReferee,
        referees,
        isLoadingReferees,
        showRefereesOnCanvas,
    } = useReferee();
    const { updateMatchSchedule, getScheduleById } = useScheduleOperations();

    // Lấy schedule từ context hoặc prop
    const schedule = scheduleProp || getScheduleById(match.id);

    const [editingSchedule, setEditingSchedule] = useState(false);
    const [editingLocation, setEditingLocation] = useState(false);
    const [tempSchedule, setTempSchedule] = useState<Schedule>(
        schedule || { matchId: match.id, date: '', time: '', location: '' }
    );

    useEffect(() => {
        if (schedule) {
            setTempSchedule({
                matchId: match.id,
                date: schedule.date || '',
                time: schedule.time || '',
                location: schedule.location || '',
            });
        } else {
            setTempSchedule({ matchId: match.id, date: '', time: '', location: '' });
        }
    }, [schedule?.date, schedule?.time, schedule?.location, match.id]);

    // Note: match object already has live state merged from MatchLiveContext via BracketContext
    const effectiveState = match.state as BracketTreeNode['state'];
    const effectiveScoreA = match.scoreA ?? match.teamA?.score ?? null;
    const effectiveScoreB = match.scoreB ?? match.teamB?.score ?? null;
    const effectiveWinnerId = match.winnerId ?? null;
    const effectiveFinishType = match.finishType;

    // Memoize winner calculation từ scores
    const winner = useMemo(() => {
        const scoreA = effectiveScoreA;
        const scoreB = effectiveScoreB;

        if (effectiveState === 'finished' && scoreA !== null && scoreB !== null) {
            if (scoreA > scoreB) return 'A';
            if (scoreB > scoreA) return 'B';
        }
        // Nếu có winnerId, sử dụng nó
        if (effectiveWinnerId) {
            if (match.teamA && effectiveWinnerId === match.teamA.id) return 'A';
            if (match.teamB && effectiveWinnerId === match.teamB.id) return 'B';
        }
        return null;
    }, [effectiveState, effectiveScoreA, effectiveScoreB, effectiveWinnerId, match.teamA, match.teamB]);

    // Ưu tiên validationHighlights từ UIContext (được set từ BracketTab)
    // sau đó mới kiểm tra validation prop (fallback)
    const validationStatus =
        validationHighlights[match.id] ||
        (validation?.error
            ? 'error'
            : validation?.warning
                ? 'warning'
                : undefined);

    // Kiểm tra nếu match này đang được hover từ statistic/notify
    const isHoveredFromStatistic = hoveredValidationType !== null &&
        validationHighlights[match.id] === hoveredValidationType;

    // Memoize format functions
    const formattedDate = useMemo(
        () =>
            schedule?.date
                ? new Date(schedule.date).toLocaleDateString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                })
                : '',
        [schedule?.date]
    );

    const formattedTime = useMemo(() => {
        if (!schedule?.time) return '';

        // Nếu time là HH:mm → tự động thêm :00
        let time = schedule.time;
        if (/^\d{2}:\d{2}$/.test(time)) {
            time = `${time}:00`;
        }

        const date = new Date(`1970-01-01T${time}`);

        if (isNaN(date.getTime())) return 'Invalid time';

        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        });
    }, [schedule?.time]);

    const hasScheduleInfo = Boolean(schedule?.date && schedule?.time);
    const hasLocation = Boolean(schedule?.location && schedule.location.trim().length > 0);


    const errorMessages = useMemo(() => {
        const source = validation?.error ?? match.error ?? '';
        return source
            .split('\n')
            .map((msg) => msg.trim())
            .filter(Boolean);
    }, [validation?.error, match.error]);

    const warningMessages = useMemo(() => {
        const source = validation?.warning ?? match.warning ?? '';
        return source
            .split('\n')
            .map((msg) => msg.trim())
            .filter(Boolean);
    }, [validation?.warning, match.warning]);

    const canEditScheduleField = useMemo(
        () => canEditSchedule(match, tournamentStatus, { phase, schedulePhase }),
        [match, tournamentStatus, phase, schedulePhase]
    );

    const handleScheduleSave = () => {
        setEditingSchedule(false);
        if (!canEditScheduleField) return;
        updateMatchSchedule(match.id, {
            date: tempSchedule.date || '',
            time: tempSchedule.time || '',
            location: schedule?.location || '',
        });
    };

    const handleLocationSave = () => {
        setEditingLocation(false);
        if (!canEditScheduleField) return;
        updateMatchSchedule(match.id, {
            date: schedule?.date || '',
            time: schedule?.time || '',
            location: tempSchedule.location || '',
        });
    };

    const handleMatchClick = () => {
        selectMatch(match.id);
    };


    const finishTypeBadge = useMemo(() => {
        if (!effectiveFinishType || effectiveFinishType === 'NORMAL') return null;
        switch (effectiveFinishType) {
            case 'DOUBLE_FORFEIT':
                return {
                    label: 'Double forfeit',
                    className: 'bg-orange-100 text-orange-700 border border-orange-200',
                };
            case 'KNOCKOUT':
                return {
                    label: 'Xử thua / bỏ cuộc',
                    className: 'bg-red-100 text-red-700 border border-red-200',
                };
            case 'BYE':
                return {
                    label: 'Bye - auto advance',
                    className: 'bg-blue-100 text-blue-700 border border-blue-200',
                };
            default:
                return null;
        }
    }, [effectiveFinishType]);

    const { teamA, teamB, isBye } = match;

    // Merge live scores (scoreA/scoreB) vào teamA/teamB để TeamNode hiển thị
    const teamAWithScore = useMemo(
        () => (teamA ? { ...teamA, score: effectiveScoreA ?? teamA.score } : null),
        [teamA, effectiveScoreA]
    );
    const teamBWithScore = useMemo(
        () => (teamB ? { ...teamB, score: effectiveScoreB ?? teamB.score } : null),
        [teamB, effectiveScoreB]
    );

    const currentReferee = useMemo(() => getMatchReferee(match.id), [getMatchReferee, match.id]);
    const [isRefPopoverOpen, setIsRefPopoverOpen] = useState(false);
    const refereeBadgeRef = useRef<HTMLDivElement | null>(null);
    const [isHovered, setIsHovered] = useState(false);
    const matchNodeRef = useRef<HTMLDivElement | null>(null);
    const [tooltipPosition, setTooltipPosition] = useState<{ top: number; left: number } | null>(null);

    useEffect(() => {
        if (!isRefPopoverOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (refereeBadgeRef.current && !refereeBadgeRef.current.contains(event.target as Node)) {
                setIsRefPopoverOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isRefPopoverOpen]);

    const handleSelectRefereeInline = (refereeId: number | null) => {
        // Cho phép gán trọng tài khi match ở trạng thái pending hoặc waiting
        if (match.state !== 'pending' && match.state !== 'waiting') {
            return; // Không cho phép thay đổi trọng tài cho match đã running/finished
        }
        const referee = referees.find((ref) => ref.id === refereeId) ?? null;
        assignReferee(match.id, referee);
        setIsRefPopoverOpen(false);
    };

    const canAssignReferee = match.state === 'pending' || match.state === 'waiting';

    const isSplitMode = layoutMode === 'split';
    const isSplitRoot = isSplitMode && branchDirection === 'root';
    const targetPosition =
        isSplitMode && branchDirection === 'right' ? Position.Right : Position.Left;
    const sourcePosition =
        isSplitMode && branchDirection === 'right' ? Position.Left : Position.Right;

    // Tính toán vị trí tooltip khi hover
    useEffect(() => {
        if (isHovered && matchNodeRef.current) {
            const rect = matchNodeRef.current.getBoundingClientRect();
            setTooltipPosition({
                top: rect.top,
                left: rect.left + rect.width / 2,
            });
        } else {
            setTooltipPosition(null);
        }
    }, [isHovered]);

    return (
        <div
            ref={matchNodeRef}
            className={clsx(
                'nodrag',
                'relative min-w-[220px] max-w-[300px] flex items-center justify-center',
                'focus:outline-none focus:ring-2 focus:ring-brand-accent-soft',
                'transition-transform duration-150 hover:scale-[1.02]',
                'group'
            )}
            tabIndex={0}
            role="button"
            aria-label={`Match ${match.id}`}
            onClick={handleMatchClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onMouseDown={(e) => {
                e.stopPropagation();
            }}
        >
            {/* Match status badge (LOCKED phase) */}
            {phase === 'LOCKED' && match.state === 'running' && (
                <div
                    className="absolute -top-1 -left-1 z-40"
                    title="Trận đang diễn ra"
                >
                    <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error-500 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-error-600"></span>
                    </span>
                </div>
            )}
            {finishTypeBadge && (
                <div className="absolute -top-4 left-3 z-40 flex flex-col gap-1 text-[10px] font-semibold">
                    <span className={clsx('px-2 py-0.5 rounded-full shadow-sm', finishTypeBadge.className)}>
                        {finishTypeBadge.label}
                    </span>
                </div>
            )}
            {showRefereesOnCanvas && (
                <div
                    ref={refereeBadgeRef}
                    className="absolute -top-4 right-2 z-40 flex flex-col items-end gap-1 text-xs"
                >
                    <button
                        type="button"
                        className={clsx(
                            'flex items-center gap-1 rounded-full text-[11px] font-semibold transition px-2 py-1',
                            currentReferee?.refereeName
                                ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm max-w-[140px]'
                                : 'border border-dashed border-gray-400 text-gray-600 hover:border-gray-600 bg-white',
                            !canAssignReferee && 'opacity-50 cursor-not-allowed'
                        )}
                        onClick={(event) => {
                            event.stopPropagation();
                            if (canAssignReferee) {
                                setIsRefPopoverOpen((prev) => !prev);
                            }
                        }}
                        disabled={!canAssignReferee}
                        title={
                            !canAssignReferee
                                ? 'Không thể thay đổi trọng tài cho trận đang thi đấu hoặc đã kết thúc'
                                : currentReferee?.refereeName
                                    ? `Trọng tài: ${currentReferee.refereeName}`
                                    : 'Chưa gán trọng tài'
                        }
                    >
                        {currentReferee?.refereeName ? (
                            <>
                                <FiUserCheck size={12} />
                                <span className="truncate">{currentReferee.refereeName}</span>
                            </>
                        ) : (
                            <FiUserPlus size={14} />
                        )}
                    </button>
                    {isRefPopoverOpen && (
                        <div
                            className="absolute top-7 right-0 w-56 bg-white border border-gray-200 rounded-md shadow-xl p-2 space-y-2"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="text-[11px] font-semibold text-gray-500 uppercase">
                                {isLoadingReferees ? 'Đang tải...' : 'Chọn trọng tài'}
                            </div>
                            <div className="max-h-48 overflow-y-auto space-y-1">
                                <button
                                    className="w-full text-left px-2 py-1 rounded-md text-xs hover:bg-gray-100"
                                    onClick={() => handleSelectRefereeInline(null)}
                                >
                                    Bỏ gán
                                </button>
                                {referees.map((referee) => (
                                    <button
                                        key={referee.id}
                                        className={clsx(
                                            'w-full text-left px-2 py-1 rounded-md text-xs hover:bg-blue-50',
                                            referee.id === currentReferee?.tournamentRefereeId
                                                ? 'bg-blue-100 text-blue-700 font-semibold'
                                                : 'text-gray-700'
                                        )}
                                        onClick={() => handleSelectRefereeInline(referee.id)}
                                    >
                                        {referee.name} ({referee.phoneNumber})
                                    </button>
                                ))}
                                {!isLoadingReferees && referees.length === 0 && (
                                    <p className="text-[11px] text-gray-400 text-center py-2">
                                        Chưa có trọng tài khả dụng
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
            {isSplitRoot ? (
                <>
                    <Handle
                        type="target"
                        position={Position.Left}
                        id="input-left"
                        className="bg-indigo-200 w-3 h-3 rounded-full border-2 border-indigo-500"
                    />
                    <Handle
                        type="target"
                        position={Position.Right}
                        id="input-right"
                        className="bg-indigo-200 w-3 h-3 rounded-full border-2 border-indigo-500"
                    />
                </>
            ) : (
                <Handle
                    type="target"
                    position={targetPosition}
                    id="input"
                    className="bg-indigo-200 w-3 h-3 rounded-full border-2 border-indigo-500"
                />
            )}

            <div
                className={clsx(
                    'rounded-theme bg-brand-surface shadow-lg w-full transition-all duration-200 relative overflow-visible !p-2 border-2 border-theme',
                    !data.roundHighlight && 'rounded-theme',
                    validation?.error || match.error
                        ? 'border-red-400 shadow-red-300/80 ring-2 ring-red-200'
                        : validation?.warning || match.warning
                            ? 'border-yellow-400 shadow-yellow-300/80 ring-2 ring-yellow-200'
                            : !data.roundHighlight && 'border border-slate-600',
                    'group',
                    validationStatus === 'error' &&
                    'border-1 border-red-400 shadow-red-300/80 ring-2 ring-red-200',
                    validationStatus === 'warning' &&
                    'ring-2 ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.35)]',
                    // Visual indicators cho match states (ưu tiên live effectiveState)
                    effectiveState === 'finished' && 'opacity-75 bg-brand-surface-soft',
                    effectiveState === 'running' && 'ring-2 ring-green-300 bg-success-500/10',
                    effectiveState === 'waiting' && 'bg-brand-accent-soft',
                    effectiveState === 'pending' && 'bg-brand-surface-soft',
                    // Scale và highlight khi hover từ statistic/notify
                    isHoveredFromStatistic && 'scale-105 z-50 shadow-2xl',
                    isHoveredFromStatistic && validationStatus === 'error' && 'ring-4 ring-red-400',
                    isHoveredFromStatistic && validationStatus === 'warning' && 'ring-4 ring-amber-400'
                )}
                style={{
                    ...(data.roundHighlight && {
                        borderWidth: '2px',
                        borderStyle: 'solid',
                        borderColor: data.roundHighlight,
                        boxShadow: `0 4px 12px ${data.roundHighlight}40, 0 0 0 2px ${data.roundHighlight}60`,
                        backgroundColor: `${data.roundHighlight}08`,
                    }),
                }}
                onMouseDown={(e) => e.stopPropagation()}
            >
                {/* Error tooltip - render qua Portal */}
                {errorMessages.length > 0 && isHovered && tooltipPosition && createPortal(
                    <div
                        className="fixed pointer-events-none z-[99999]"
                        style={{
                            top: tooltipPosition.top - 12,
                            left: tooltipPosition.left,
                            transform: 'translate(-50%, -100%)'
                        }}
                    >
                        <div className="bg-red-500/95 backdrop-blur-sm text-white text-xs px-3 py-2 rounded-lg shadow-lg min-w-40 max-w-[220px]">
                            <div className="flex items-start gap-2">
                                <MdOutlineError className="w-4 h-4 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <ul className="list-disc list-outside pl-4 space-y-0.5">
                                        {errorMessages.map((message: string, index: number) => (
                                            <li key={index}>{message}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* Warning tooltip - render qua Portal */}
                {warningMessages.length > 0 && errorMessages.length === 0 && isHovered && tooltipPosition && createPortal(
                    <div
                        className="fixed pointer-events-none z-[99999]"
                        style={{
                            top: tooltipPosition.top - 12,
                            left: tooltipPosition.left,
                            transform: 'translate(-50%, -100%)'
                        }}
                    >
                        <div className="bg-yellow-500/95 backdrop-blur-sm text-white text-xs px-3 py-2 rounded-lg shadow-lg min-w-40 max-w-[220px]">
                            <div className="flex items-start gap-2">
                                <MdOutlineError className="w-4 h-4 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <ul className="list-disc list-outside pl-4 space-y-0.5">
                                        {warningMessages.map((message: string, index: number) => (
                                            <li key={index}>{message}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* Teams section */}
                <div className="flex flex-col gap-1">
                    <TeamNode
                        matchId={match.id}
                        teamKey="A"
                        team={teamAWithScore}
                        state={effectiveState}
                        isWinner={winner === 'A' || effectiveWinnerId === teamA?.id}
                        isBye={isBye && !teamA}
                        isChildBye={!!match.leftChild?.isBye}
                    />
                    <TeamNode
                        matchId={match.id}
                        teamKey="B"
                        team={teamBWithScore}
                        state={effectiveState}
                        isWinner={winner === 'B' || effectiveWinnerId === teamB?.id}
                        isBye={isBye && !teamB}
                        isChildBye={!!match.rightChild?.isBye}
                    />
                </div>

                {/* Header with schedule info */}
                <div className="flex items-center justify-between">
                    {/* Date and Time */}
                    <div className="flex items-center justify-between py-0.5">
                                {editingSchedule ? (
                            <input
                                type="datetime-local"
                                className="border rounded-md text-xs w-35 px-1 focus:ring-2 focus:ring-brand-accent-soft focus:border-brand-accent"
                                value={
                                    tempSchedule.date && tempSchedule.time
                                        ? `${tempSchedule.date}T${tempSchedule.time}`
                                        : ''
                                }
                                onChange={(e) => {
                                    const [date, time] = e.target.value.split('T');
                                    setTempSchedule((prev) => ({ ...prev, date: date || '', time: time || '' }));
                                }}
                                onBlur={handleScheduleSave}
                                onKeyDown={(e) => e.key === 'Enter' && handleScheduleSave()}
                                autoFocus
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => e.stopPropagation()}
                            />
                        ) : (
                            <div
                                className={clsx(
                                    'inline-flex items-center gap-2 py-0.5 text-xs font-semibold cursor-pointer transition-colors rounded-theme border',
                                    hasScheduleInfo
                                        ? 'bg-brand-surface-soft text-brand-text-main border-theme hover:bg-brand-surface'
                                        : 'bg-error-500/10 px-1 py-0.5 text-error-300 border-error-500/40 hover:bg-error-500/20',
                                    highlightSchedule && 'ring-2 ring-brand-accent ring-offset-0'
                                )}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingSchedule(true);
                                }}
                                title="Click để chỉnh sửa lịch"
                                onMouseDown={(e) => e.stopPropagation()}
                            >
                                <IoCalendarOutline className="w-4 h-4 text-brand-accent" />
                                {hasScheduleInfo ? (
                                        <span className="text-xs font-semibold text-brand-text-main">
                                        {formattedDate} • {formattedTime}
                                    </span>
                                ) : (
                                    <span className="text-xs font-semibold">
                                        N/A
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Location */}
                    <div className="flex items-center justify-between py-0.5">
                        {editingLocation ? (
                            <input
                                type="text"
                                className="border rounded-md p-1 text-xs w-15 focus:ring-2 focus:ring-brand-accent-soft focus:border-brand-accent"
                                value={tempSchedule.location || ''}
                                onChange={(e) =>
                                    setTempSchedule((prev) => ({ ...prev, location: e.target.value }))
                                }
                                onBlur={handleLocationSave}
                                onKeyDown={(e) => e.key === 'Enter' && handleLocationSave()}
                                autoFocus
                                placeholder="Địa điểm"
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => e.stopPropagation()}
                            />
                        ) : (
                            <div
                                className={clsx(
                                    'inline-flex items-center text-xs font-semibold cursor-pointer transition-colors w-20 py-0.5 rounded-theme border',
                                    hasLocation
                                        ? 'bg-brand-surface-soft text-brand-text-main border-theme hover:bg-brand-surface'
                                        : 'bg-error-500/10 px-1 py-0.5 text-error-300 border-error-500/40 hover:bg-error-500/20',
                                    highlightLocation && 'ring-2 ring-brand-accent ring-offset-0'
                                )}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingLocation(true);
                                }}
                                title={schedule?.location ? schedule?.location : 'Thêm địa điểm'}
                                onMouseDown={(e) => e.stopPropagation()}
                            >
                                <IoLocationOutline className="w-4 h-4 text-brand-accent" />
                                <span className="text-xs font-semibold text-brand-text-main max-w-[120px] truncate">
                                    {hasLocation ? schedule?.location : 'N/A'}
                                </span>
                            </div>
                        )}
                    </div>
                </div>


            </div>

            <Handle
                type="source"
                position={sourcePosition}
                id="output"
                className="bg-indigo-200 w-3 h-3 rounded-full border-2 border-indigo-500"
            />
        </div>
    );
};

// Memoize component to prevent unnecessary re-renders
export const MatchNode = memo(MatchNodeComponent);
