import React, { useEffect } from "react";
import { FiX } from "react-icons/fi";

interface TournamentSplitViewProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    title?: string;
    actions?: React.ReactNode;
}

const TournamentSplitView: React.FC<TournamentSplitViewProps> = ({
    isOpen,
    onClose,
    children,
    title,
    actions
}) => {
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 w-full bg-brand-surface shadow-2xl z-50 overflow-y-auto animate-slide-in-right">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b-2 border-brand-accent bg-brand-surface-secondary backdrop-blur-sm shadow-md">
                <h2 className="text-2xl font-extrabold bg-gradient-to-r from-brand-primary to-brand-accent bg-clip-text text-transparent drop-shadow-sm">{title || "Chi tiết"}</h2>
                <div className="flex items-center gap-2">
                    {actions}
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-all duration-200 hover:scale-110 group"
                        title="Đóng"
                    >
                        <FiX className="w-5 h-5 text-brand-text-muted group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors" />
                    </button>
                </div>
            </div>

            {/* Content */}
            <div>
                {children}
            </div>
        </div>
    );
};

export default TournamentSplitView;
