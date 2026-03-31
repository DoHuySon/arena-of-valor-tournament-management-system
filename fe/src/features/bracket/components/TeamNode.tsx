import React, { useState, memo, useMemo } from 'react';
import { Team } from '../types';
import { useBracketOperations } from '../hooks';
import { useUI } from '../contexts/UIContext';
import clsx from 'clsx';

type TeamNodeProps = {
    matchId: number;
    teamKey: 'A' | 'B';
    team: Team | null;
    state: 'pending' | 'waiting' | 'running' | 'finished';
    isWinner?: boolean;
    isBye?: boolean;
    isChildBye?: boolean;
};

// Highlight shadow map
const HIGHLIGHT_SHADOWS = {
    blue: '0 0 0 3px rgba(59, 130, 246, 0.5)',
    green: '0 0 0 3px rgba(34, 197, 94, 0.5)',
    yellow: '0 0 0 3px rgba(234, 179, 8, 0.5)',
} as const;

const TeamNodeComponent: React.FC<TeamNodeProps> = ({
    matchId,
    teamKey,
    team,
    state,
    isWinner,
    isBye,
    isChildBye,
}) => {
    const { swapTeams, returnTeamToPool, canEditTeams } = useBracketOperations();
    const { highlights } = useUI();

    const [isDragOver, setIsDragOver] = useState(false);

    // kiểm tra xem team này có được highlight không
    const highlight = useMemo(
        () => highlights.find((h) => h.matchId === matchId && h.teamKey === teamKey),
        [highlights, matchId, teamKey]
    );

    // Tính draggable dựa trên state và canEditTeams
    const draggable = useMemo(
        () => canEditTeams && state !== 'finished' && !!team,
        [canEditTeams, state, team]
    );

    // Highlight shadow
    const highlightShadow = useMemo(
        () => (highlight ? HIGHLIGHT_SHADOWS[highlight.color] : ''),
        [highlight]
    );

    // các hàm drag handlers
    const handleMouseDown = (e: React.MouseEvent) => {
        e.stopPropagation();
    };

    const handleDragStart = (e: React.DragEvent) => {
        if (!draggable || !team) {
            e.preventDefault();
            return;
        }

        e.stopPropagation();

        e.dataTransfer.setData(
            'text/plain',
            JSON.stringify({
                type: 'match',
                matchId,
                teamKey,
                teamId: team.id,
                teamName: team.name,
            })
        );
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent) => {
        // Cho phép drag over vào match có state = 'pending' hoặc state = 'waiting' với child là bye
        if (!canEditTeams) return;
        if (state !== 'pending' && !(state === 'waiting' && isChildBye)) return;

        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        setIsDragOver(true);
    };

    const handleDragLeave = () => {
        setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);

        if (!canEditTeams) return;

        // Cho phép drop vào match có state = 'pending' hoặc state = 'waiting' với child là bye
        if (state !== 'pending' && !(state === 'waiting' && isChildBye)) return;

        try {
            const data = JSON.parse(e.dataTransfer.getData('text/plain'));

            // case 1: drop từ pool
            if (data.type === 'pool') {
                swapTeams({ type: 'pool', teamId: Number(data.teamId) }, { matchId, teamKey });
            }
            // case 2: drop từ match khác vào match hiện tại
            else if (data.type === 'match') {
                // không swap với chính nó
                if (Number(data.matchId) === matchId && data.teamKey === teamKey) return;

                swapTeams(
                    { type: 'match', matchId: Number(data.matchId), teamKey: data.teamKey },
                    { matchId, teamKey }
                );
            }
        } catch (error) {
            console.error('Drop error:', error);
        }
    };

    // hàm return về pool
    const handleReturnToPool = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!canEditTeams || !team) return;
        returnTeamToPool(matchId, teamKey);
    };

    // render

    // bye team (special style)
    if (isBye) {
        return (
            <div
                className="relative w-full h-10 flex items-center px-3 bg-brand-surface-soft border border-theme rounded-theme text-sm text-brand-text-muted italic"
                onMouseDown={handleMouseDown}
            >
                Bye
            </div>
        );
    }

    // empty slot
    if (!team) {
        // Cho phép drop vào match có state = 'pending' hoặc state = 'waiting' với child là bye
        const canDrop = canEditTeams && (
            state === 'pending' ||
            (state === 'waiting' && isChildBye)
        );

        return (
            <div
                onDragOver={canDrop ? handleDragOver : undefined}
                onDragLeave={canDrop ? handleDragLeave : undefined}
                onDrop={canDrop ? handleDrop : undefined}
                onMouseDown={handleMouseDown}
                className={clsx(
                    'relative w-full h-10 flex items-center justify-center px-3',
                    'border-2 border-dashed rounded-theme transition-all duration-200',
                    isDragOver && canDrop
                        ? 'border-brand-accent bg-brand-accent-soft'
                        : state === 'waiting'
                            ? 'border-theme bg-brand-surface-soft'
                            : 'border-theme bg-brand-surface',
                    canDrop ? 'cursor-pointer' : 'cursor-not-allowed'
                )}
            >
                <span className="text-xs text-brand-text-muted">
                    {state === 'waiting'
                        ? (isChildBye
                            ? (canEditTeams ? 'Thả team vào đây' : 'Trống')
                            : 'Chờ xác định...')
                        : canEditTeams
                            ? 'Thả team vào đây'
                            : 'Trống'}
                </span>
            </div>
        );
    }

    // team filled
    return (
        <div
            draggable={draggable}
            onMouseDown={handleMouseDown}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={clsx(
                'nodrag',
                'relative w-full h-10 flex items-center px-3 rounded-theme transition-all duration-200 border border-theme',
                isDragOver && canEditTeams
                    ? 'border-brand-accent bg-brand-accent-soft'
                    : isWinner
                        ? 'bg-gradient-to-r from-brand-accent-soft/40 to-brand-accent-soft border border-brand-accent shadow-sm'
                        : 'bg-brand-surface hover:bg-brand-surface-soft',
                state === 'finished' && 'opacity-60',
                highlight &&
                (highlight.color === 'blue'
                    ? 'border-blue-400 bg-blue-50'
                    : highlight.color === 'green'
                        ? 'border-green-400 bg-green-50'
                        : highlight.color === 'yellow'
                            ? 'border-yellow-400 bg-yellow-50'
                            : ''),
                canEditTeams && team ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
            )}
            style={{
                userSelect: 'none',
                boxShadow: highlightShadow,
            }}
            title={
                canEditTeams
                    ? draggable
                        ? 'Kéo để đổi vị trí team'
                        : 'Không thể đổi team đã kết thúc'
                    : 'Bracket đã bị khóa'
            }
        >
            {/* team name */}
            <span
                className={clsx(
                    'flex-1 text-sm font-medium truncate',
                    isWinner ? 'text-brand-accent' : 'text-brand-text-main'
                )}
                style={{ pointerEvents: 'none' }}
            >
                {team.name}
            </span>

            {/* score (nếu có) */}
            {team.score !== undefined && (
                <span
                    className={clsx(
                        'ml-2 text-sm font-bold min-w-[24px] text-center',
                        isWinner ? 'text-brand-accent' : 'text-brand-text-muted'
                    )}
                    style={{ pointerEvents: 'none' }}
                >
                    {team.score}
                </span>
            )}

            {/* return to pool button (chỉ khi editing) */}
            {canEditTeams && (
                <button
                    onClick={handleReturnToPool}
                    className="ml-2 text-xs text-error-400 hover:text-error-300 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Return to pool"
                    onMouseDown={(e) => e.stopPropagation()}
                >
                    ✕
                </button>
            )}
        </div>
    );
};

// Memoize component to prevent unnecessary re-renders
export const TeamNode = memo(TeamNodeComponent);
