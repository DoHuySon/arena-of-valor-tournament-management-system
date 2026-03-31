import React, { useState } from 'react';
import { Panel } from 'reactflow';
import { HistoryAction } from '../types';
import { MdHistory } from 'react-icons/md';
import {
    IoClose,
    IoArrowRedoOutline,
    IoArrowUndoOutline,
    IoTrashOutline,
    IoSwapHorizontalOutline,
    IoAddCircleOutline,
    IoRemoveCircleOutline,
    IoCalendarOutline,
    IoLocationOutline,
    IoCreateOutline,
} from 'react-icons/io5';

interface HistoryPanelProps {
    actions: HistoryAction[];
    canUndo: boolean;
    canRedo: boolean;
    onUndo: () => void;
    onRedo: () => void;
    onClear: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
    actions,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    onClear,
}) => {
    const [hidden, setHidden] = useState(false);

    const formatTime = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    };

    const getActionIcon = (type: HistoryAction['type']) => {
        switch (type) {
            case 'team-swap':
                return <IoSwapHorizontalOutline className="w-5 h-5 text-brand-accent" />;
            case 'team-add':
                return <IoAddCircleOutline className="w-5 h-5 text-success-400" />;
            case 'team-remove':
                return <IoRemoveCircleOutline className="w-5 h-5 text-warning-400" />;
            case 'schedule-edit':
                return <IoCalendarOutline className="w-5 h-5 text-brand-accent" />;
            case 'location-edit':
                return <IoLocationOutline className="w-5 h-5 text-purple-400" />;
            case 'match-edit':
                return (
                    <IoCreateOutline className="w-5 h-5 text-brand-text-muted" />
                );
            default:
                return (
                    <IoCreateOutline className="w-5 h-5 text-brand-text-muted" />
                );
        }
    };

    const getActionColor = (type: HistoryAction['type']) => {
        switch (type) {
            case 'team-swap':
                return 'text-brand-accent bg-brand-accent-soft';
            case 'team-add':
                return 'text-success-300 bg-success-500/10';
            case 'team-remove':
                return 'text-warning-300 bg-warning-500/10';
            case 'schedule-edit':
                return 'text-brand-accent bg-brand-accent-soft';
            case 'location-edit':
                return 'text-purple-300 bg-purple-500/10';
            case 'match-edit':
                return 'text-brand-text-main bg-brand-surface-soft';
            default:
                return 'text-brand-text-main bg-brand-surface-soft';
        }
    };

    const getActionTextColor = (type: HistoryAction['type']) => {
        switch (type) {
            case 'team-swap':
                return 'text-brand-accent';
            case 'team-add':
                return 'text-success-300';
            case 'team-remove':
                return 'text-warning-300';
            case 'schedule-edit':
                return 'text-brand-accent';
            case 'location-edit':
                return 'text-purple-300';
            case 'match-edit':
                return 'text-brand-text-main';
            default:
                return 'text-brand-text-main';
        }
    };

    if (hidden) {
        return (
            <Panel position="top-left">
                <button
                    onClick={() => setHidden(false)}
                    className="bg-brand-surface shadow-sm !p-1 hover:bg-brand-surface-soft transition-colors border border-theme rounded-theme"
                    title="Hiện History Panel"
                >
                    <MdHistory className="w-5 h-5 text-brand-text-main" />
                </button>
            </Panel>
        );
    }

    return (
        <Panel position="top-left">
            <div className="bg-brand-surface rounded-theme shadow-lg border border-theme overflow-hidden w-75">
                {/* Header */}
                <div className="bg-brand-surface-soft text-brand-text-main !p-1 flex items-center justify-between border-b border-theme">
                    <div className="flex items-center gap-2">
                        <MdHistory className="w-5 h-5" />
                        <span className="font-semibold text-sm">Lịch sử thay đổi</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setHidden(true)}
                            className="hover:bg-error-500/20 rounded-theme !p-1 transition-colors text-brand-text-muted hover:text-error-300"
                            title="Ẩn panel"
                        >
                            <IoClose className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 !p-1 bg-brand-surface-soft border-b border-theme">
                    <button
                        onClick={onUndo}
                        disabled={!canUndo}
                        className={`
                            flex items-center gap-1 !p-1 rounded-theme text-xs font-medium transition-colors
                            ${canUndo
                                ? 'bg-brand-accent text-brand-text-main hover:bg-brand-accent-hover'
                                : 'bg-brand-surface text-brand-text-muted cursor-not-allowed'
                            }
                        `}
                        title="Hoàn tác (Ctrl+Z)"
                    >
                        <IoArrowUndoOutline className="w-4 h-4" />
                        Hoàn tác
                    </button>
                    <button
                        onClick={onRedo}
                        disabled={!canRedo}
                        className={`
                            flex items-center gap-1 !p-1 rounded-theme text-xs font-medium transition-colors
                            ${canRedo
                                ? 'bg-brand-accent text-brand-text-main hover:bg-brand-accent-hover'
                                : 'bg-brand-surface text-brand-text-muted cursor-not-allowed'
                            }
                        `}
                        title="Làm lại (Ctrl+Y)"
                    >
                        Làm lại
                        <IoArrowRedoOutline className="w-4 h-4" />
                    </button>
                    <button
                        onClick={onClear}
                        disabled={actions.length === 0}
                        className={`
                            ml-auto px-2 py-1 rounded-theme text-xs font-medium transition-colors
                            ${actions.length > 0
                                ? 'text-error-400 hover:bg-error-500/10'
                                : 'text-brand-text-muted cursor-not-allowed'
                            }
                        `}
                        title="Xóa lịch sử"
                    >
                        <IoTrashOutline className="w-4 h-4" />
                    </button>
                </div>

                {/* History List */}
                <div className="max-h-60 overflow-y-auto">
                    {actions.length === 0 ? (
                        <div className="text-center text-brand-text-muted text-sm !px-1 !py-2">
                            Chưa có thay đổi nào
                        </div>
                    ) : (
                        <div className="divide-y divide-theme">
                            {actions.map((action) => (
                                <div
                                    key={action.id}
                                    className={`!p-1 hover:opacity-80 transition-all ${getActionColor(action.type)}`}
                                >
                                    <div className="flex items-start gap-2">
                                        <span className="shrink-0 mt-0.5" title={action.type}>
                                            {getActionIcon(action.type)}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                            <p
                                                className={`text-xs font-medium leading-snug ${getActionTextColor(action.type)}`}
                                            >
                                                {action.description}
                                            </p>
                                            <p className="text-xs text-brand-text-muted mt-0.5">
                                                {formatTime(action.timestamp)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </Panel>
    );
};
