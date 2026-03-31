import { ReactElement } from 'react';

type NavItemProps = {
    id: string;
    label: string;
    icon: ReactElement;
    isActive: boolean;
    onClick: () => void;
};

export function NavItem({ label, icon, isActive, onClick }: NavItemProps) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-3 px-4 py-3 text-sm rounded-theme transition-all duration-200 ${isActive
                ? 'bg-gradient-to-r from-brand-accent to-brand-accent-hover text-white font-medium shadow-theme-md border border-brand-accent'
                : 'text-brand-text-muted hover:bg-brand-surface-soft hover:text-brand-text-main border border-transparent hover:border-theme'
                }`}
        >
            <span className={isActive ? 'text-white' : ''}>{icon}</span>
            <span>{label}</span>
        </button>
    );
}

type NavMenuProps = {
    activeTab: string;
    onTabChange: (id: string) => void;
    items: Array<{
        id: string;
        label: string;
        icon: ReactElement;
    }>;
};

export function NavMenu({ activeTab, onTabChange, items }: NavMenuProps) {
    return (
        <div className="p-4 space-y-4">
            <h4 className="text-xs uppercase font-bold tracking-wider text-brand-text-muted px-2">
                Cài đặt người dùng
            </h4>
            <nav className="space-y-2">
                {items.map((item) => (
                    <NavItem
                        key={item.id}
                        {...item}
                        isActive={activeTab === item.id}
                        onClick={() => onTabChange(item.id)}
                    />
                ))}
            </nav>
        </div>
    );
}
