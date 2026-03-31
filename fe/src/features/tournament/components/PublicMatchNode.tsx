import clsx from 'clsx';
import React, { useMemo } from 'react';
import { FaClock, FaMapMarkerAlt, FaTrophy } from 'react-icons/fa';
import { Handle, NodeProps, Position } from 'reactflow';
import type { BranchDirection, MatchLiveState, PublicBracketTreeNode, PublicSchedule, ViewMode } from '../types/publicBracket.types';

// --- DEFINITIONS ---
export type ThemeType = 'moba' | 'light' | 'cyber';

export type PublicMatchNodeData = {
    match: PublicBracketTreeNode;
    schedule?: PublicSchedule | null;
    liveState?: MatchLiveState;
    layoutMode?: ViewMode;
    branchDirection?: BranchDirection;
    roundHighlight?: string;
    roundColor?: string;
    theme?: ThemeType; // Added theme prop
    isSelected?: boolean;
    isHovered?: boolean;
    isChildHovered?: boolean; // Highlight when parent is hovered
};

// --- THEME CONFIGURATION ---
const THEME_STYLES = {
    moba: {
        containerBg: 'bg-[#0b1426]', // Dark Navy
        borderColor: 'border-slate-700',
        headerBg: 'bg-[#010a13]/60',
        divider: 'bg-slate-700/50',
        textMuted: 'text-slate-500',
        textNormal: 'text-slate-300',
        textHighlight: 'text-[#f0e6d2]', // Parchment
        winnerGradient: 'from-[#c8aa6e]/20', // Gold gradient
        winnerColor: 'text-[#c8aa6e]',
        logoBg: 'bg-slate-800',
        logoBorder: 'border-slate-600',
        winnerLogoBg: 'bg-[#c8aa6e] text-black',

        // Border Left Status
        borderLive: 'border-l-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]',
        borderFinished: 'border-l-[#c8aa6e]',
        borderDefault: 'border-l-slate-700 hover:border-l-[#c8aa6e]',

        shine: 'via-white/5'
    },
    light: {
        containerBg: '!bg-white shadow-sm',
        borderColor: '!border-gray-200',
        headerBg: '!bg-gray-50',
        divider: 'bg-gray-200',
        textMuted: '!text-gray-500',
        textNormal: '!text-gray-700',
        textHighlight: '!text-gray-900',
        winnerGradient: 'from-blue-500/15', // Blue gradient - tăng opacity
        winnerColor: '!text-blue-600',
        logoBg: '!bg-gray-100',
        logoBorder: '!border-gray-300',
        winnerLogoBg: '!bg-blue-600 !text-white shadow-sm',

        // Border Left Status - thêm shadow và glow effects
        borderLive: '!border-l-red-500 shadow-[0_0_12px_rgba(239,68,68,0.3)] shadow-red-500/20',
        borderFinished: '!border-l-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.25)] shadow-blue-500/15',
        borderDefault: '!border-l-gray-300 hover:!border-l-blue-500 hover:shadow-[0_0_6px_rgba(37,99,235,0.15)] transition-all duration-300',

        shine: 'via-blue-400/8' // Tăng opacity cho shine effect rõ hơn
    },
    cyber: {
        containerBg: 'bg-[#121225]', // Deep Void
        borderColor: 'border-cyan-900/50',
        headerBg: 'bg-[#050510]/80',
        divider: 'bg-cyan-900/30',
        textMuted: 'text-slate-600',
        textNormal: 'text-cyan-600/80',
        textHighlight: 'text-cyan-400', // Neon Cyan
        winnerGradient: 'from-fuchsia-500/20', // Neon Pink gradient
        winnerColor: 'text-fuchsia-500',
        logoBg: 'bg-[#0a0a1f]',
        logoBorder: 'border-cyan-900',
        winnerLogoBg: 'bg-fuchsia-500 text-black',

        // Border Left Status
        borderLive: 'border-l-red-500 shadow-[0_0_15px_rgba(239,68,68,0.6)]',
        borderFinished: 'border-l-fuchsia-500 shadow-[0_0_10px_#d946ef]',
        borderDefault: 'border-l-cyan-900 hover:border-l-fuchsia-500',

        shine: 'via-fuchsia-500/10'
    }
};

const PublicMatchNode: React.FC<NodeProps<PublicMatchNodeData>> = React.memo(({ data }) => {
    const { match, schedule, liveState, layoutMode, branchDirection = 'root', theme = 'moba', isSelected = false, isHovered = false, isChildHovered = false } = data;

    // Get styles based on current theme (fallback to moba)
    const s = THEME_STYLES[theme] || THEME_STYLES.moba;

    // --- LOGIC GIỮ NGUYÊN ---
    const effectiveState = (liveState?.state ?? match.state) as PublicBracketTreeNode['state'];
    const effectiveScoreA = liveState?.scoreA ?? match.scoreA ?? null;
    const effectiveScoreB = liveState?.scoreB ?? match.scoreB ?? null;
    const effectiveWinnerId = liveState?.winnerId ?? match.winnerId ?? null;
    const effectiveFinishType = liveState?.finishType ?? match.finishType;

    // Calculate winner
    const winner = useMemo(() => {
        if (effectiveState === 'finished' && effectiveScoreA !== null && effectiveScoreB !== null) {
            if (effectiveScoreA > effectiveScoreB) return 'A';
            if (effectiveScoreB > effectiveScoreA) return 'B';
        }
        if (effectiveWinnerId) {
            if (match.teamA && effectiveWinnerId === match.teamA.id) return 'A';
            if (match.teamB && effectiveWinnerId === match.teamB.id) return 'B';
        }
        return null;
    }, [effectiveState, effectiveScoreA, effectiveScoreB, effectiveWinnerId, match.teamA, match.teamB]);

    // Format schedule
    const formattedDate = useMemo(() =>
        schedule?.date ? new Date(schedule.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }).replace(/\//g, '/') : '',
        [schedule?.date]);

    const formattedTime = useMemo(() => {
        if (!schedule?.time) return '';
        let time = schedule.time;
        if (/^\d{2}:\d{2}$/.test(time)) time = `${time}:00`;
        const date = new Date(`1970-01-01T${time}`);
        return isNaN(date.getTime()) ? '' : date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    }, [schedule?.time]);

    const hasScheduleInfo = Boolean(schedule?.date || schedule?.time);
    const hasLocation = Boolean(schedule?.location && schedule.location.trim().length > 0);

    // Convert roundNumber to round name
    const getRoundName = (roundNumber: number): string => {
        if (roundNumber === 1) return 'Chung kết';
        if (roundNumber === 2) return 'Bán kết';
        if (roundNumber === 3) return 'Tứ kết';

        // For larger rounds, calculate team count: Round 4 = 16 teams, Round 5 = 32 teams, etc.
        const teams = Math.pow(2, roundNumber);
        return `Vòng ${teams} đội`;
    };

    const isSplitMode = layoutMode === 'split';
    const isSplitRoot = isSplitMode && branchDirection === 'root';
    const targetPosition = isSplitMode && branchDirection === 'right' ? Position.Right : Position.Left;
    const sourcePosition = isSplitMode && branchDirection === 'right' ? Position.Left : Position.Right;

    // --- STYLING LOGIC ---
    const isLive = effectiveState === 'running';
    const isFinished = effectiveState === 'finished';

    const containerClasses = clsx(
        'nodrag relative min-w-[260px] w-[260px] rounded overflow-hidden transition-all duration-300 group font-sans border-y border-r',
        s.containerBg,
        s.borderColor,
        'border-l-[3px]',
        isLive ? s.borderLive : isFinished ? s.borderFinished : s.borderDefault,
        // Thêm hover effect cho container
        theme === 'light' && 'hover:shadow-lg hover:shadow-blue-500/10',
        theme === 'moba' && 'hover:shadow-[0_0_20px_rgba(0,0,0,0.5)]',
        theme === 'cyber' && 'hover:shadow-[0_0_15px_rgba(168,85,247,0.3)]',
        // Selected state
        isSelected && theme === 'light' && 'ring-2 ring-blue-500 ring-offset-2 shadow-lg shadow-blue-500/20',
        isSelected && theme === 'moba' && 'ring-2 ring-[#c8aa6e] ring-offset-2 shadow-[0_0_25px_rgba(200,170,110,0.5)]',
        isSelected && theme === 'cyber' && 'ring-2 ring-fuchsia-500 ring-offset-2 shadow-[0_0_20px_#d946ef]',
        // Hovered state (from sidebar) - pulse animation
        isHovered && 'animate-pulse scale-105 z-50',
        isHovered && theme === 'light' && 'shadow-lg shadow-blue-500/30',
        isHovered && theme === 'moba' && 'shadow-[0_0_25px_rgba(200,170,110,0.6)]',
        isHovered && theme === 'cyber' && 'shadow-[0_0_20px_#d946ef]',
        // Child hovered state (when parent is hovered) - glow effect
        isChildHovered && 'animate-pulse z-40',
        isChildHovered && theme === 'light' && 'shadow-lg shadow-blue-500/25 ring-1 ring-blue-400',
        isChildHovered && theme === 'moba' && 'shadow-[0_0_20px_rgba(200,170,110,0.5)] ring-1 ring-[#c8aa6e]',
        isChildHovered && theme === 'cyber' && 'shadow-[0_0_15px_#d946ef] ring-1 ring-fuchsia-500'
    );

    // Component hiển thị 1 dòng team
    const TeamRow = ({ team, score, isWinner, isLoser }: { team: any, score: number | null, isWinner: boolean, isLoser: boolean }) => (
        <div className={clsx(
            "flex items-center justify-between px-3 py-2 transition-all duration-200 relative z-10",
            isWinner && `bg-gradient-to-r ${s.winnerGradient} to-transparent`,
            theme === 'light' && isWinner && "shadow-sm",
            isLoser && "opacity-50",
            !team && "opacity-40",
            // Hover effect cho team row
            theme === 'light' && "hover:bg-gray-50/50"
        )}>
            <div className="flex items-center gap-3 overflow-hidden">
                {/* Logo */}
                <div className={clsx(
                    "w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold flex-shrink-0 transition-colors",
                    isWinner ? s.winnerLogoBg : `${s.logoBg} ${s.textMuted} border ${s.logoBorder}`
                )}>
                    {team?.logoUrl ? (
                        <img src={team.logoUrl} alt={team.name} className="w-full h-full object-cover rounded" />
                    ) : (
                        <span>{team?.name?.charAt(0) || '?'}</span>
                    )}
                </div>

                {/* Name */}
                <span className={clsx(
                    "text-sm font-bold uppercase truncate max-w-[140px]",
                    isWinner ? s.textHighlight : s.textNormal
                )}>
                    {team?.name || 'Đang chờ đội'}
                </span>

                {/* Winner Icon */}
                {isWinner && <FaTrophy className={clsx("text-xs", s.winnerColor)} />}
            </div>

            {/* Score */}
            <span className={clsx(
                "font-mono text-base font-bold w-6 text-center",
                isWinner ? s.winnerColor : s.textMuted,
                score === null && "invisible"
            )}>
                {score ?? '-'}
            </span>
        </div>
    );

    return (
        <div className={containerClasses}>

            {/* --- Handles --- */}
            {isSplitRoot ? (
                <>
                    <Handle type="target" position={Position.Left} id="input-left" className="!opacity-0" />
                    <Handle type="target" position={Position.Right} id="input-right" className="!opacity-0" />
                </>
            ) : (
                <Handle type="target" position={targetPosition} id="input" className="!opacity-0" />
            )}

            {/* --- CONTENT --- */}

            {/* 1. Header */}
            <div className={clsx(
                "flex justify-between items-center px-3 py-1.5 border-b transition-colors",
                s.borderColor,
                isLive ? (theme === 'light' ? "bg-red-50 border-red-200" : "bg-red-500/10") : s.headerBg
            )}>
                {/* Left: Round Name */}
                <span className={clsx(
                    "text-xs font-black uppercase tracking-widest transition-colors",
                    s.textMuted
                )}>
                    {getRoundName(match.roundNumber)}
                </span>

                {/* Right: Status/Time/Badges */}
                <div className="flex items-center gap-2">
                    {/* Finish Type Badges */}
                    {effectiveFinishType && effectiveFinishType !== 'NORMAL' && (
                        <span className={clsx(
                            "text-[9px] px-1.5 py-0.5 rounded font-bold uppercase transition-colors",
                            effectiveFinishType === 'DOUBLE_FORFEIT'
                                ? theme === 'light'
                                    ? "bg-orange-500 text-white border border-orange-600 shadow-sm"
                                    : theme === 'moba'
                                        ? "bg-orange-600/80 text-white border border-orange-500 shadow-[0_0_8px_rgba(234,88,12,0.5)]"
                                        : "bg-orange-500/90 text-white border border-orange-400 shadow-[0_0_8px_rgba(234,88,12,0.6)]"
                                : effectiveFinishType === 'KNOCKOUT'
                                    ? theme === 'light'
                                        ? "bg-red-500 text-white border border-red-600 shadow-sm"
                                        : theme === 'moba'
                                            ? "bg-red-600/80 text-white border border-red-500 shadow-[0_0_8px_rgba(220,38,38,0.5)]"
                                            : "bg-red-500/90 text-white border border-red-400 shadow-[0_0_8px_rgba(220,38,38,0.6)]"
                                    : theme === 'light'
                                        ? "bg-blue-100 text-blue-700 border border-blue-200"
                                        : "bg-blue-900/50 text-blue-400"
                        )}>
                            {effectiveFinishType === 'DOUBLE_FORFEIT' ? 'DF' : effectiveFinishType === 'KNOCKOUT' ? 'KO' : 'BYE'}
                        </span>
                    )}

                    {/* LIVE Badge */}
                    {isLive && (
                        <div className="flex items-center gap-1.5">
                            <span className="relative flex h-2 w-2">
                                <span className={clsx(
                                    "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                                    theme === 'light' ? "bg-red-500" : "bg-red-400"
                                )}></span>
                                <span className={clsx(
                                    "relative inline-flex rounded-full h-2 w-2",
                                    theme === 'light' ? "bg-red-600" : "bg-red-500"
                                )}></span>
                            </span>
                            <span className={clsx(
                                "text-xs font-bold uppercase",
                                theme === 'light' ? "text-red-600" : "text-red-500"
                            )}>
                                LIVE
                            </span>
                        </div>
                    )}

                    {/* Schedule Time (only if not live and not finished) */}
                    {hasScheduleInfo && !isFinished && !isLive && (
                        <span className={clsx("text-xs font-mono flex items-center gap-1", s.textMuted)}>
                            <FaClock size={8} /> {formattedTime} {formattedDate}
                        </span>
                    )}
                </div>
            </div>

            {/* 2. Body */}
            <div className="flex flex-col relative">
                <TeamRow
                    team={match.teamA}
                    score={effectiveScoreA}
                    isWinner={winner === 'A'}
                    isLoser={effectiveState === 'finished' && winner !== 'A'}
                />

                <div className={clsx("h-[1px] w-full mx-auto", s.divider)} />

                <TeamRow
                    team={match.teamB}
                    score={effectiveScoreB}
                    isWinner={winner === 'B'}
                    isLoser={effectiveState === 'finished' && winner !== 'B'}
                />

                {/* Hover Shine */}
                <div className={clsx(
                    "absolute inset-0 bg-gradient-to-r from-transparent to-transparent -translate-x-full group-hover:translate-x-full duration-700 transition-transform pointer-events-none z-20",
                    s.shine,
                    // Thêm shadow cho shine effect ở theme light
                    theme === 'light' && "group-hover:shadow-[inset_0_0_20px_rgba(59,130,246,0.1)]"
                )} />
            </div>

            {/* 3. Footer */}
            {hasLocation && (
                <div className={clsx(
                    "px-3 py-1 border-t text-xs flex items-center gap-1 truncate",
                    s.headerBg, s.borderColor, s.textMuted
                )}>
                    <FaMapMarkerAlt size={8} /> {schedule?.location}
                </div>
            )}

            <Handle type="source" position={sourcePosition} id="output" className="!opacity-0" />
        </div>
    );
}, (prevProps, nextProps) => {
    // Custom comparison function for React.memo
    const prev = prevProps.data;
    const next = nextProps.data;
    
    // Only re-render if these props change
    return (
        prev.match?.id === next.match?.id &&
        prev.match?.state === next.match?.state &&
        prev.match?.scoreA === next.match?.scoreA &&
        prev.match?.scoreB === next.match?.scoreB &&
        prev.match?.winnerId === next.match?.winnerId &&
        prev.match?.finishType === next.match?.finishType &&
        prev.schedule?.date === next.schedule?.date &&
        prev.schedule?.time === next.schedule?.time &&
        prev.schedule?.location === next.schedule?.location &&
        prev.liveState?.state === next.liveState?.state &&
        prev.liveState?.scoreA === next.liveState?.scoreA &&
        prev.liveState?.scoreB === next.liveState?.scoreB &&
        prev.liveState?.winnerId === next.liveState?.winnerId &&
        prev.isSelected === next.isSelected &&
        prev.isHovered === next.isHovered &&
        prev.isChildHovered === next.isChildHovered &&
        prev.theme === next.theme &&
        prev.layoutMode === next.layoutMode &&
        prev.branchDirection === next.branchDirection &&
        prev.roundHighlight === next.roundHighlight
    );
});

PublicMatchNode.displayName = 'PublicMatchNode';

export default PublicMatchNode;
