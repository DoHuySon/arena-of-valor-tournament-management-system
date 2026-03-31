import React from "react";
import { TabType } from "../../types";

interface Tab {
    id: TabType;
    label: string;
    icon?: React.ReactNode;
    disabled?: boolean;
}

interface TabNavigationProps {
    tabs: Tab[];
    activeTab: TabType;
    onTabChange: (tab: TabType) => void;
}

const TabNavigation: React.FC<TabNavigationProps> = ({
    tabs,
    activeTab,
    onTabChange
}) => {
    return (
        <>
            <nav className="flex space-x-2 border-b border-brand-border">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => !tab.disabled && onTabChange(tab.id)}
                        disabled={tab.disabled}
                        className={`
                            whitespace-nowrap py-3 px-5 -mb-px border-b-2 font-medium text-sm transition-all duration-200 rounded-t-lg
                            ${
                                activeTab === tab.id
                                    ? 'border-brand-accent text-brand-accent bg-brand-surface shadow-sm'
                                    : tab.disabled
                                    ? 'border-transparent text-gray-400 bg-gray-100 dark:bg-gray-800 cursor-not-allowed opacity-50'
                                    : 'border-transparent text-brand-text-muted hover:text-brand-text-main hover:bg-brand-surface-hover'
                            }
                        `}
                    >
                        <div className="flex items-center gap-2">
                            {tab.icon}
                            {tab.label}
                        </div>
                    </button>
                ))}
            </nav>
        </>
    );
};

export default TabNavigation;
