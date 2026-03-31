import React from "react";
import { statusConfig } from "../../utils/tournamentUtils";

interface Season {
    id: number;
    name: string;
}

interface TournamentFiltersProps {
    // Search
    search: string;
    setSearch: (value: string) => void;

    // Season filter
    selectedSeasons: number[];
    seasons: Season[];
    isSeasonDropdownOpen: boolean;
    setIsSeasonDropdownOpen: (value: boolean) => void;
    handleSeasonToggle: (seasonId: number) => void;
    handleSelectAllSeasons: () => void;

    // Status filter
    selectedStatuses: string[];
    isStatusDropdownOpen: boolean;
    setIsStatusDropdownOpen: (value: boolean) => void;
    handleStatusToggle: (status: string) => void;
    handleSelectAllStatuses: () => void;
    groupedTournaments: { [key: string]: any[] };
}

const TournamentFilters: React.FC<TournamentFiltersProps> = ({
    search,
    setSearch,
    selectedSeasons,
    seasons,
    isSeasonDropdownOpen,
    setIsSeasonDropdownOpen,
    handleSeasonToggle,
    handleSelectAllSeasons,
    selectedStatuses,
    isStatusDropdownOpen,
    setIsStatusDropdownOpen,
    handleStatusToggle,
    handleSelectAllStatuses,
    groupedTournaments
}) => {
    return (
        <div className="flex gap-2 mb-3">
            {/* Search Input */}
            <div className="relative flex-grow">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="bg-brand-surface border border-theme text-brand-text-main text-xs rounded-theme focus:ring-brand-accent focus:border-brand-accent block w-full p-1.5 pl-7"
                    placeholder="Tìm kiếm giải đấu..."
                />
                <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
                    <svg className="w-3.5 h-3.5 text-brand-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                    </svg>
                </div>
            </div>

            {/* Season Filter */}
            <div className="relative w-48">
                <button
                    onClick={() => setIsSeasonDropdownOpen(!isSeasonDropdownOpen)}
                    className="bg-brand-surface border border-theme text-brand-text-main text-xs rounded-theme focus:ring-brand-accent focus:border-brand-accent block w-full p-1.5 text-left flex items-center justify-between hover:bg-brand-surface-hover transition-colors"
                >
                    <span>
                        {selectedSeasons.length === 0
                            ? 'Chọn mùa...'
                            : selectedSeasons.length === seasons.length
                                ? 'Tất cả mùa'
                                : selectedSeasons.length === 1
                                    ? seasons.find(s => s.id === selectedSeasons[0])?.name || `${selectedSeasons.length} mùa`
                                    : `${selectedSeasons.length} mùa`}
                    </span>
                    <svg className={`w-3.5 h-3.5 transition-transform ${isSeasonDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                </button>

                {isSeasonDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-brand-surface border border-theme rounded-theme shadow-theme max-h-60 overflow-y-auto">
                        <div className="p-2 border-b border-theme">
                            <label className="flex items-center gap-2 cursor-pointer hover:bg-brand-surface-hover p-1 rounded-theme">
                                <input
                                    type="checkbox"
                                    checked={selectedSeasons.length === seasons.length}
                                    onChange={handleSelectAllSeasons}
                                    className="w-3.5 h-3.5 text-brand-accent rounded focus:ring-brand-accent"
                                />
                                <span className="text-xs font-semibold text-brand-text-main">
                                    {selectedSeasons.length === seasons.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                                </span>
                            </label>
                        </div>
                        {seasons && seasons.length > 0 && seasons.map((season) => {
                            const isLatest = season.id === Math.max(...seasons.map(s => s.id));
                            return (
                                <label
                                    key={season.id}
                                    className="flex items-center gap-2 p-2 cursor-pointer hover:bg-brand-surface-hover"
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedSeasons.includes(season.id)}
                                        onChange={() => handleSeasonToggle(season.id)}
                                        className="w-3.5 h-3.5 text-brand-accent rounded focus:ring-brand-accent"
                                    />
                                    <span className="text-xs text-brand-text-main">
                                        {season.name} {isLatest ? '(Hiện tại)' : ''}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Status Filter */}
            <div className="relative w-48">
                <button
                    onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
                    className="bg-brand-surface border border-theme text-brand-text-main text-xs rounded-theme focus:ring-brand-accent focus:border-brand-accent block w-full p-1.5 text-left flex items-center justify-between hover:bg-brand-surface-hover transition-colors"
                >
                    <span>
                        {selectedStatuses.length === 0
                            ? 'Tất cả trạng thái'
                            : selectedStatuses.length === Object.keys(statusConfig).length
                                ? 'Tất cả trạng thái'
                                : `${selectedStatuses.length} trạng thái`}
                    </span>
                    <svg className={`w-3.5 h-3.5 transition-transform ${isStatusDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                </button>

                {isStatusDropdownOpen && (
                    <div className="absolute z-10 w-48 mt-1 bg-brand-surface border border-theme rounded-theme shadow-theme max-h-96 overflow-y-auto">
                        <div className="p-2 border-b border-theme">
                            <label className="flex items-center gap-2 cursor-pointer hover:bg-brand-surface-hover p-1 rounded-theme">
                                <input
                                    type="checkbox"
                                    checked={selectedStatuses.length === Object.keys(statusConfig).length}
                                    onChange={handleSelectAllStatuses}
                                    className="w-3.5 h-3.5 text-brand-accent rounded focus:ring-brand-accent"
                                />
                                <span className="text-xs font-semibold text-brand-text-main">
                                    {selectedStatuses.length === Object.keys(statusConfig).length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                                </span>
                            </label>
                        </div>
                        {(Object.keys(statusConfig) as Array<keyof typeof statusConfig>).map((status) => {
                            const config = statusConfig[status];
                            const count = groupedTournaments[status]?.length || 0;
                            return (
                                <label
                                    key={status}
                                    className="flex items-center gap-2 p-2 cursor-pointer hover:bg-brand-surface-hover"
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedStatuses.includes(status)}
                                        onChange={() => handleStatusToggle(status)}
                                        className="w-3.5 h-3.5 text-brand-accent rounded focus:ring-brand-accent"
                                    />
                                    <span className={`text-xs ${config.color} flex-grow`}>
                                        {config.title}
                                    </span>
                                    <span className="text-[10px] text-brand-text-muted bg-brand-surface-soft px-1.5 py-0.5 rounded-full border border-theme">
                                        {count}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default TournamentFilters;
