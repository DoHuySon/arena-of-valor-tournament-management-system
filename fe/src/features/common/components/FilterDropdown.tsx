import { useState, useRef, useEffect } from "react";

interface FilterDropdownProps {
    icon: React.ReactNode;
    label: string;
    children: React.ReactNode;
}

export const FilterDropdown: React.FC<FilterDropdownProps> = ({ icon, label, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div ref={dropdownRef} className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="btn-outline-theme flex items-center gap-2 px-4 py-2 backdrop-blur-sm hover:bg-brand-accent-soft transition-all"
            >
                <span className="text-brand-accent">{icon}</span>
                <span className="text-sm font-medium text-brand-text-main">{label}</span>
                <svg
                    className={`w-4 h-4 transition-transform text-brand-text-muted ${isOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {isOpen && (
                <div className="absolute top-full right-0 mt-2 bg-brand-surface rounded-theme shadow-theme-xl border-theme border-brand-border-subtle overflow-hidden z-40 min-w-[430px] backdrop-blur-xl">
                    {children}
                </div>
            )}
        </div>
    );
};
