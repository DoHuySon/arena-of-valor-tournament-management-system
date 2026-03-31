import { BsTrophy, BsExclamationTriangle, BsArrowCounterclockwise, BsX, BsChevronDown } from 'react-icons/bs';
import { useState, useEffect } from 'react';

// Types for suggestions
export interface TeamSuggestion {
    id: string;
    type: 'opportunity' | 'warning' | 'reactivation';
    title: string;
    description?: string; // Made optional
    actionButton: {
        label: string;
        onClick: () => void;
    };
    teamId?: string;
    expiresAt?: Date;
}

interface TeamSuggestionsProps {
    suggestions: TeamSuggestion[];
}

export default function TeamSuggestions({ suggestions }: TeamSuggestionsProps) {
    const [isExpanded, setIsExpanded] = useState(suggestions.length === 1);

    // Auto-expand if there's only one suggestion
    useEffect(() => {
        setIsExpanded(suggestions.length === 1);
    }, [suggestions.length]);

    if (!suggestions || suggestions.length === 0) return null;

    return (
        <div className="mb-8 space-y-4">
            <div
                className="flex items-center justify-between cursor-pointer py-1.5 px-2 rounded-lg hover:bg-white/5 transition-colors"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <h5 className="text-sm font-medium text-indigo-400 uppercase tracking-wide flex items-center">
                    <span className="mr-1.5">Đề xuất cho bạn</span>
                    {suggestions.length > 1 && (
                        <span className="bg-indigo-500/20 text-indigo-300 text-xs rounded-full px-2 py-0.5">
                            {suggestions.length}
                        </span>
                    )}
                </h5>
                {suggestions.length > 1 && (
                    <BsChevronDown
                        className={`text-indigo-400 transition-transform duration-200 ${isExpanded ? 'transform rotate-180' : ''}`}
                    />
                )}
            </div>

            <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}
            >
                <div className="mt-4 space-y-3">
                    {suggestions.map((suggestion) => {
                        // Set style based on suggestion type
                        let bgColor = 'bg-emerald-500/10';
                        let borderColor = 'border-emerald-500/20';
                        let icon = <BsTrophy className="h-5 w-5 text-emerald-400" />;

                        if (suggestion.type === 'warning') {
                            bgColor = 'bg-amber-500/10';
                            borderColor = 'border-amber-500/20';
                            icon = <BsExclamationTriangle className="h-5 w-5 text-amber-400" />;
                        } else if (suggestion.type === 'reactivation') {
                            bgColor = 'bg-purple-500/10';
                            borderColor = 'border-purple-500/20';
                            icon = <BsArrowCounterclockwise className="h-5 w-5 text-purple-400" />;
                        }

                        return (
                            <div
                                key={suggestion.id}
                                id={`suggestion-${suggestion.id}`}
                                className={`py-2.5 px-3 rounded-xl border ${borderColor} ${bgColor} backdrop-blur-lg shadow-sm`}
                            >
                                <div className="flex items-center gap-3">
                                    {/* Fixed width column for close button */}
                                    <div className="flex-none w-8 flex justify-center">
                                        <button
                                            onClick={(e) => {
                                                // Prevent the click from toggling the collapsed state
                                                e.stopPropagation();

                                                // Remove this suggestion (in a real app, we'd call an API)
                                                console.log(`Closing suggestion ${suggestion.id}`);
                                                const element = document.getElementById(`suggestion-${suggestion.id}`);
                                                if (element) {
                                                    element.style.display = 'none';
                                                }
                                            }}
                                            className="p-1 text-gray-400 hover:text-white transition-colors"
                                            aria-label="Đóng"
                                        >
                                            <BsX className="h-5 w-5" />
                                        </button>
                                    </div>

                                    {/* Title column with fixed padding */}
                                    <div className="flex-1 flex items-center min-w-0">
                                        {icon}
                                        <h4 className="ml-2 text-base font-medium text-white leading-tight truncate">{suggestion.title}</h4>
                                    </div>

                                    {/* Action button column */}
                                    <div className="flex-none ml-3">
                                        <button
                                            onClick={(e) => {
                                                // Prevent the click from toggling the collapsed state
                                                e.stopPropagation();
                                                suggestion.actionButton.onClick();
                                            }}
                                            className="px-3 py-1.5 text-sm rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-white transition-colors whitespace-nowrap"
                                        >
                                            {suggestion.actionButton.label}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}