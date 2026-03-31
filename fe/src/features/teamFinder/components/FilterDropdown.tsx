import React from 'react';

interface FilterOption {
    value: string;
    label: string;
}

interface FilterDropdownProps {
    label: string;
    value: string;
    options: FilterOption[];
    onChange: (value: string) => void;
    getCount: (value: string) => number;
    resultCount: number;
    resultLabel?: string; // e.g., "đội", "yêu cầu"
}

export const FilterDropdown: React.FC<FilterDropdownProps> = ({
    label,
    value,
    options,
    onChange,
    getCount,
}) => {
    return (
        <div className="flex items-center space-x-3 p-4 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
            <span className="text-xs font-medium text-gray-200">{label}</span>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="px-3 py-2 bg-white/10 hover:bg-white/15 border border-white/20 rounded-lg
                    text-xs text-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500/50
                    cursor-pointer transition-all duration-200"
            >
                {options.map(option => (
                    <option key={option.value} value={option.value} className="bg-gray-800 text-white">
                        {option.label} ({getCount(option.value)})
                    </option>
                ))}
            </select>
        </div>
    );
};
