import { FiChevronDown, FiChevronRight } from "react-icons/fi";
import Badge from "./badge/Badge";

interface AccordionItemProps {
    title: string;
    icon: React.ElementType;
    isOpen: boolean;
    onToggle: () => void;
    children: React.ReactNode;
    subTitle?: string;
    badge?: number;
}

export const AccordionItem: React.FC<AccordionItemProps> = ({ title, icon: Icon, isOpen, onToggle, children, subTitle, badge }) => {

    return (
        <div className="border-b border-theme last:border-b-0 bg-brand-surface">
            <button
                onClick={onToggle}
                className="w-full flex items-center justify-between py-3 px-4 hover:bg-brand-surface-soft transition-colors text-sm font-medium text-brand-text-main group"
            >
                <div className="flex items-center gap-3">
                    <div className={`p-1.5 rounded-theme transition-colors ${isOpen ? 'bg-brand-accent-soft text-brand-accent' : 'bg-brand-surface-soft text-brand-text-muted group-hover:text-brand-text-main'}`}>
                        {Icon && <Icon size={18} />}
                    </div>
                    <div className="text-left flex items-center gap-2">
                        <div className={`font-semibold ${isOpen ? 'text-brand-accent' : 'text-brand-text-main'}`}>{title}</div>
                        {subTitle && <div className="text-[10px] text-brand-text-muted font-normal mt-0.5">{subTitle}</div>}
                        {badge && badge > 0 ? (
                            <Badge variant="light" color="primary" size="sm">{badge}</Badge>
                        ) : null}
                    </div>
                </div>
                {isOpen ? <FiChevronDown size={16} className="text-brand-accent" /> : <FiChevronRight size={16} className="text-brand-text-muted" />}
            </button>
            {isOpen && (
                <div className="px-4 py-2 bg-brand-surface-soft text-sm text-brand-text-main border-t border-theme animate-in fade-in slide-in-from-top-1 duration-200">
                    {children}
                </div>
            )}
        </div>
    );
};