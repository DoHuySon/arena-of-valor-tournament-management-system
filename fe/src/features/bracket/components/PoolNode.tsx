import React from 'react';
import { NodeProps } from 'reactflow';
import { Team } from '../types';
import { useBracket } from '../contexts/BracketContext';
import { useBracketOperations } from '../hooks';

export type PoolNodeData = {
    teams: Team[];
};

export const PoolNode: React.FC<NodeProps<PoolNodeData>> = () => {
    const { poolTeams } = useBracket();
    const { canEditTeams, swapTeams, returnTeamToPool } = useBracketOperations();

    // các hàm drag handlers
    const handleDragStart = (e: React.DragEvent, team: Team) => {
        if (!canEditTeams) {
            e.preventDefault();
            return;
        }

        // set data để TeamNode nhận được
        e.dataTransfer.setData(
            'text/plain',
            JSON.stringify({
                type: 'pool',
                teamId: team.id,
                teamName: team.name,
            })
        );
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleTeamDrop = (poolTeam: Team) => (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (!canEditTeams) return;

        try {
            const data = JSON.parse(e.dataTransfer.getData('text/plain'));
            if (data.matchId && data.teamKey) {
                swapTeams({ type: 'pool', teamId: poolTeam.id }, { matchId: Number(data.matchId), teamKey: data.teamKey });
            }
        } catch (error) {
            console.error('Pool swap drop error:', error);
        }
    };

    const handleEmptyDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (!canEditTeams) return;

        try {
            const data = JSON.parse(e.dataTransfer.getData('text/plain'));
            if (data.matchId && data.teamKey) {
                returnTeamToPool(Number(data.matchId), data.teamKey);
            }
        } catch (error) {
            console.error('Pool empty drop error:', error);
        }
    };

    return (
        <div
            className="nodrag bg-brand-surface rounded-theme border border-theme shadow-md p-4 min-w-[200px]"
            onMouseDown={(e) => e.stopPropagation()}
        >
            <div className="text-center mb-3 pb-2 border-b border-theme">
                <h3 className="font-bold text-brand-text-main">Team Pool</h3>
                <p className="text-xs text-brand-text-muted mt-1">{poolTeams.length} team còn lại</p>
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {poolTeams.length === 0 ? (
                    <p className="text-sm text-brand-text-muted text-center py-4">Tất cả team đã được gán</p>
                ) : (
                    poolTeams.map((team) => (
                        <div key={team.id} onDragOver={handleDragOver} onDrop={handleTeamDrop(team)}>
                            <div
                                draggable={canEditTeams}
                                onDragStart={(e) => handleDragStart(e, team)}
                                className={`p-2 rounded-theme border border-theme bg-brand-surface-soft
                text-sm font-medium text-brand-text-main
                ${canEditTeams ? 'cursor-move hover:bg-brand-accent-soft hover:border-brand-accent' : 'cursor-not-allowed opacity-50'}
                transition-colors`}
                            >
                                <div className="flex items-center gap-2">
                                    <span className="text-brand-text-muted">::</span>
                                    <span className="flex-1">{team.name}</span>
                                </div>
                            </div>
                        </div>
                    ))
                )}

                <div
                    className="nodrag p-2 bg-brand-surface-soft border-2 border-dashed border-theme rounded-theme text-center text-xs text-brand-text-muted hover:bg-brand-surface hover:border-brand-accent transition-colors"
                    onDragOver={handleDragOver}
                    onDrop={handleEmptyDrop}
                >
                    <span>Thả team vào đây để đưa về pool</span>
                </div>
            </div>

            {!canEditTeams && (
                <div className="mt-3 pt-2 border-t border-theme">
                    <p className="text-xs text-amber-600 text-center">Nhánh đấu đã bị khóa</p>
                </div>
            )}
        </div>
    );
};