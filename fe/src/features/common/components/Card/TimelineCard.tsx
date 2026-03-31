import React from 'react';
import { BsCalendar, BsCheckCircle, BsClock } from 'react-icons/bs';

interface TimelinePhase {
    phase: string;
    date: string;
    description: string;
    completed: boolean;
}

interface TimelineCardProps {
    timeline: TimelinePhase[];
}

/**
 * Timeline card component
 * Displays tournament phases with progress indicators
 */
export const TimelineCard: React.FC<TimelineCardProps> = ({ timeline }) => {
    return (
        <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-4">
            <div className="flex items-center gap-2 mb-3">
                <BsCalendar className="text-lg text-purple-400" />
                <h3 className="text-base font-bold text-brand-text-main">Timeline giải đấu</h3>
            </div>

            <div className="relative">
                {/* Đường kết nối liền chạy xuyên suốt - đặt behind */}
                <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-gradient-to-b from-success-500 via-warning-500 to-brand-text-muted -z-10" />
                
                {timeline.map((phase, index) => {
                    const now = new Date();
                    const phaseDate = new Date(phase.date);
                    const isOngoing = !phase.completed && now >= phaseDate;

                    return (
                        <div key={index} className="flex gap-3 relative mb-6 last:mb-0">
                            <div className="flex flex-col items-center relative z-20">
                                <div
                                    className={`w-4 h-4 rounded-full border-2 shadow-lg flex items-center justify-center ${
                                        phase.completed
                                            ? 'border-success-500 bg-success-500'
                                            : isOngoing
                                            ? 'border-warning-500 bg-warning-500 animate-pulse'
                                            : 'border-brand-text-muted bg-brand-text-muted'
                                    }`}
                                >
                                    {phase.completed && (
                                        <BsCheckCircle className="text-white text-[10px]" />
                                    )}
                                </div>
                            </div>
                            <div className="flex-1 pb-4">
                                <div className="flex items-center gap-2 mb-1">
                                    <h4
                                        className={`font-semibold text-sm ${
                                            phase.completed
                                                ? 'text-success-400'
                                                : isOngoing
                                                ? 'text-warning-400 animate-pulse'
                                                : 'text-brand-text-main'
                                        }`}
                                    >
                                        {phase.phase}
                                        {isOngoing && (
                                            <span className="ml-2 text-xs">● Đang diễn ra</span>
                                        )}
                                    </h4>
                                    {!phase.completed && !isOngoing && (
                                        <BsClock className="text-brand-text-muted text-sm" />
                                    )}
                                </div>
                                <p className="text-sm text-brand-text-muted">{phase.description}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
