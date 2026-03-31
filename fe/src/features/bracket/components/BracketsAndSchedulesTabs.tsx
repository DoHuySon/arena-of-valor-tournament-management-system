import React, { useState, useMemo, useEffect } from 'react';
import { BracketsConfiguration } from './Navigator/BracketsConfiguration';
import { SchedulesConfiguration } from './Navigator/SchedulesConfiguration';
import { RefereeAssignment } from './Navigator/RefereeAssignment';
import { useSchedule, useBracket } from '../contexts';

type TabKey = 'bracket' | 'schedule' | 'referee';

export const BracketsAndSchedulesTabs: React.FC = () => {
    const [activeTab, setActiveTab] = useState<TabKey>('bracket');
    const { isBracketPublished, phase } = useBracket();
    const { schedulePhase, isScheduleDirty } = useSchedule();

    // Auto-switch to schedule tab when phase is EDITING_SCHEDULE
    useEffect(() => {
        if (phase === 'LOCKED') {
            setActiveTab('referee');
        } else if (phase === 'EDITING_SCHEDULE') {
            setActiveTab('schedule');
        }
    }, [phase]);

    const isBracketTabDisabled = phase === 'EDITING_SCHEDULE' || phase === 'LOCKED' || phase === 'FINISHED';
    // Disable tab Lịch thi đấu khi đang chỉnh nhánh (EDITING_BRACKET) hoặc đã LOCKED/FINISHED
    const isScheduleTabDisabled = phase === 'EDITING_BRACKET' || phase === 'LOCKED' || phase === 'FINISHED';
    const canViewRefereeTab = schedulePhase !== 'not-created';

    const tabs = useMemo(
        () => [
            {
                key: 'bracket' as TabKey,
                label: 'Nhánh đấu',
                status: isBracketPublished ? 'Đã công bố' : 'Nháp',
                disabled: isBracketTabDisabled,
            },
            {
                key: 'schedule' as TabKey,
                label: 'Lịch thi đấu',
                status:
                    schedulePhase === 'published'
                        ? 'Đã công bố'
                        : schedulePhase === 'editing'
                            ? isScheduleDirty
                                ? 'Chưa lưu'
                                : 'Đang chỉnh'
                            : 'Chưa tạo',
                disabled: isScheduleTabDisabled,
            },
            {
                key: 'referee' as TabKey,
                label: 'Trọng tài',
                status: canViewRefereeTab
                    ? schedulePhase === 'published'
                        ? 'Lịch đã khóa'
                        : 'Có thể chỉnh'
                    : 'Chưa có lịch',
                disabled: !canViewRefereeTab,
            },
        ],
        [isBracketPublished, schedulePhase, isScheduleDirty, isBracketTabDisabled, canViewRefereeTab, isScheduleTabDisabled]
    );

    const renderContent = () => {
        if (activeTab === 'referee') {
            return <RefereeAssignment />;
        }
        if (activeTab === 'schedule') {
            return <SchedulesConfiguration />;
        }
        return <BracketsConfiguration />;
    };

    return (
        <div className="flex flex-col h-full border border-theme rounded-theme overflow-hidden bg-brand-surface">
            <div className="flex border-b border-theme bg-brand-surface-soft">
                {tabs.map((tab) => {
                    const isActive = tab.key === activeTab;
                    const isDisabled = tab.disabled;
                    return (
                        <button
                            key={tab.key}
                            onClick={() => {
                                if (!isDisabled) {
                                    setActiveTab(tab.key);
                                }
                            }}
                            disabled={isDisabled}
                            className={`flex-1 px-3 py-2 text-sm font-semibold transition-colors ${isActive
                                ? 'text-brand-accent border-b-2 border-brand-accent bg-brand-surface'
                                : isDisabled
                                    ? 'text-brand-text-muted cursor-not-allowed opacity-50'
                                    : 'text-brand-text-muted hover:text-brand-text-main hover:bg-brand-surface'
                                }`}
                            title={
                                isDisabled
                                    ? tab.key === 'bracket'
                                        ? 'Không thể chỉnh sửa nhánh đấu khi đang chỉnh sửa lịch'
                                        : tab.key === 'schedule'
                                            ? 'Không thể chỉnh sửa lịch khi đang chỉnh sửa nhánh đấu hoặc khi giải đã khóa'
                                            : undefined
                                    : undefined
                            }
                        >
                            <div className="flex flex-col">
                                <span>{tab.label}</span>
                            </div>
                        </button>
                    );
                })}
            </div>
            <div className="flex-1 overflow-hidden">{renderContent()}</div>
        </div>
    );
};


