import clsx from 'clsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight, FaClock, FaFilter, FaMapMarkerAlt, FaSearch, FaTimes, FaTrophy } from 'react-icons/fa';
import { usePublicBracket } from '../contexts/PublicBracketContext';
import type { MatchLiveState, PublicSchedule } from '../types/publicBracket.types';
import { getRoundLabel } from '../utils/publicBracketUtils';

type MatchInfo = {
    id: number;
    roundNumber: number;
    teamA: { id: number; name: string; logoUrl?: string } | null;
    teamB: { id: number; name: string; logoUrl?: string } | null;
    scoreA: number | null;
    scoreB: number | null;
    state: 'pending' | 'waiting' | 'running' | 'finished';
    winnerId?: number | null;
    schedule?: PublicSchedule | null;
    liveState?: MatchLiveState;
};

// Collect all matches from tree recursively
const collectMatches = (node: any, schedules: Map<number, PublicSchedule>, matchLiveStates: Map<number, MatchLiveState>): MatchInfo[] => {
    if (!node) return [];

    // Ensure id is a number
    const matchId = typeof node.id === 'string' ? Number(node.id) : node.id;

    const matches: MatchInfo[] = [{
        id: matchId,
        roundNumber: node.roundNumber,
        teamA: node.teamA,
        teamB: node.teamB,
        scoreA: node.scoreA,
        scoreB: node.scoreB,
        state: node.state,
        winnerId: node.winnerId,
        schedule: schedules.get(matchId),
        liveState: matchLiveStates.get(matchId),
    }];

    if (node.leftChild) {
        matches.push(...collectMatches(node.leftChild, schedules, matchLiveStates));
    }
    if (node.rightChild) {
        matches.push(...collectMatches(node.rightChild, schedules, matchLiveStates));
    }

    return matches;
};

const MatchSidebar: React.FC = () => {
    const {
        bracketTree: tree,
        schedules,
        matchLiveStates,
        selectedMatchId,
        isSidebarCollapsed,
        setSelectedMatchId,
        setHoveredMatchId,
        setIsSidebarCollapsed,
    } = usePublicBracket();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedLocations, setSelectedLocations] = useState<Set<string>>(new Set());
    const [selectedStates, setSelectedStates] = useState<Set<string>>(new Set());
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterDropdownRef = useRef<HTMLDivElement>(null);

    // Collect all matches
    const allMatches = useMemo(() => {
        if (!tree?.root) return [];
        return collectMatches(tree.root, schedules, matchLiveStates);
    }, [tree, schedules, matchLiveStates]);

    // Sort matches: LIVE → running → waiting → pending → finished
    const sortedMatches = useMemo(() => {
        return [...allMatches].sort((a, b) => {
            const getPriority = (match: MatchInfo) => {
                const effectiveState = match.liveState?.state ?? match.state;
                if (effectiveState === 'running') return 0; // LIVE first
                if (effectiveState === 'waiting') return 1;
                if (effectiveState === 'pending') return 2;
                return 3; // finished last
            };
            return getPriority(a) - getPriority(b);
        });
    }, [allMatches]);

    // Filter matches
    const filteredMatches = useMemo(() => {
        return sortedMatches.filter(match => {
            // Hide TBD matches (matches without both teams)
            if (!match.teamA || !match.teamB) {
                return false;
            }

            const teamAName = match.teamA?.name?.toLowerCase() || '';
            const teamBName = match.teamB?.name?.toLowerCase() || '';
            const searchLower = searchQuery.toLowerCase();

            // Search filter
            const matchesSearch = !searchQuery ||
                teamAName.includes(searchLower) ||
                teamBName.includes(searchLower);

            // Location filter (multiple selection)
            const matchesLocation = selectedLocations.size === 0 ||
                (match.schedule?.location && selectedLocations.has(match.schedule.location));

            // State filter (multiple selection)
            const effectiveState = match.liveState?.state ?? match.state;
            const matchesState = selectedStates.size === 0 || selectedStates.has(effectiveState);

            return matchesSearch && matchesLocation && matchesState;
        });
    }, [sortedMatches, searchQuery, selectedLocations, selectedStates]);

    // Get unique locations for filter
    const locations = useMemo(() => {
        const locs = new Set<string>();
        allMatches.forEach(match => {
            if (match.schedule?.location) {
                locs.add(match.schedule.location);
            }
        });
        return Array.from(locs).sort();
    }, [allMatches]);

    // Get selected match
    const selectedMatch = useMemo(() => {
        if (!selectedMatchId) return null;
        // Ensure type matching (both should be numbers)
        const match = allMatches.find(m => {
            const matchId = typeof m.id === 'string' ? Number(m.id) : m.id;
            const selectedId = typeof selectedMatchId === 'string' ? Number(selectedMatchId) : selectedMatchId;
            return matchId === selectedId;
        });
        console.log('MatchSidebar - selectedMatchId:', selectedMatchId, 'type:', typeof selectedMatchId, 'found match:', match, 'allMatches count:', allMatches.length, 'allMatchIds:', allMatches.map(m => ({ id: m.id, type: typeof m.id })));
        return match || null;
    }, [selectedMatchId, allMatches]);

    const handleMatchClick = (matchId: number) => {
        setSelectedMatchId(matchId);
    };

    const handleBack = () => {
        setSelectedMatchId(null);
    };

    // Close filter dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target as Node)) {
                setIsFilterOpen(false);
            }
        };

        if (isFilterOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isFilterOpen]);

    const handleLocationToggle = (location: string) => {
        setSelectedLocations(prev => {
            const newSet = new Set(prev);
            if (newSet.has(location)) {
                newSet.delete(location);
            } else {
                newSet.add(location);
            }
            return newSet;
        });
    };

    const handleStateToggle = (state: string) => {
        setSelectedStates(prev => {
            const newSet = new Set(prev);
            if (newSet.has(state)) {
                newSet.delete(state);
            } else {
                newSet.add(state);
            }
            return newSet;
        });
    };

    const clearAllFilters = () => {
        setSelectedLocations(new Set());
        setSelectedStates(new Set());
    };

    const hasActiveFilters = selectedLocations.size > 0 || selectedStates.size > 0;

    // When collapsed, show expand button (handled by parent layout)
    if (isSidebarCollapsed) {
        return null;
    }

    return (
        <div className="w-full lg:w-80 border-l border-theme bg-brand-surface/90 backdrop-blur-xl flex flex-col h-full shadow-theme-md rounded-r-lg">
            {/* Header */}
            <div className="p-4 border-b border-theme bg-brand-surface-soft/60">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold uppercase tracking-wide text-brand-text-main">
                        Danh sách trận đấu
                    </h3>
                    <button
                        onClick={() => setIsSidebarCollapsed(true)}
                        className="p-1.5 rounded-theme hover:bg-brand-surface-soft transition-colors"
                    >
                        <FaChevronRight className="w-3.5 h-3.5 text-brand-text-muted" />
                    </button>
                </div>

                {/* Search and Filter */}
                {!selectedMatch && (
                    <div className="flex items-center gap-2">
                        {/* Search Box */}
                        <div className="relative flex-1">
                            <FaSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-brand-text-muted" />
                            <input
                                type="text"
                                placeholder="Tìm theo tên đội..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-8 pr-8 py-2 input-theme text-sm"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-theme hover:bg-brand-surface-soft"
                                >
                                    <FaTimes className="w-3 h-3 text-brand-text-muted" />
                                </button>
                            )}
                        </div>

                        {/* Filter Button */}
                        <div className="relative" ref={filterDropdownRef}>
                            <button
                                onClick={() => setIsFilterOpen(!isFilterOpen)}
                                className={clsx(
                                    "p-2 rounded-theme border-theme transition-all flex items-center justify-center",
                                    hasActiveFilters
                                        ? "bg-brand-accent/20 border-brand-accent/50 text-brand-accent"
                                        : "bg-brand-surface-soft/50 hover:bg-brand-surface-soft text-brand-text-muted"
                                )}
                            >
                                <FaFilter className="w-4 h-4" />
                                {hasActiveFilters && (
                                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-brand-accent rounded-full" />
                                )}
                            </button>

                            {/* Filter Dropdown */}
                            {isFilterOpen && (
                                <div className="absolute right-0 top-full mt-2 w-64 bg-brand-surface border-theme rounded-theme shadow-theme-md z-50 p-3 space-y-3">
                                    {/* Header */}
                                    <div className="flex items-center justify-between pb-2 border-b border-brand-border-subtle">
                                        <h4 className="text-xs font-bold uppercase text-brand-text-main">Bộ lọc</h4>
                                        {hasActiveFilters && (
                                            <button
                                                onClick={clearAllFilters}
                                                className="text-[10px] text-brand-accent hover:text-brand-text-main transition-colors"
                                            >
                                                Xóa tất cả
                                            </button>
                                        )}
                                    </div>

                                    {/* Location Filter */}
                                    <div>
                                        <h5 className="text-[10px] font-bold uppercase text-brand-text-muted mb-2 flex items-center gap-1.5">
                                            <FaMapMarkerAlt className="w-3 h-3" />
                                            Địa điểm
                                        </h5>
                                        <div className="space-y-1.5 max-h-32 overflow-y-auto match-sidebar-scrollbar">
                                            {locations.length === 0 ? (
                                                <p className="text-[10px] text-brand-text-muted italic">Không có địa điểm</p>
                                            ) : (
                                                locations.map(location => (
                                                    <label
                                                        key={location}
                                                        className="flex items-center gap-2 cursor-pointer hover:bg-brand-surface-soft/50 p-1.5 rounded-theme transition-colors"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedLocations.has(location)}
                                                            onChange={() => handleLocationToggle(location)}
                                                            className="w-3.5 h-3.5 rounded border-theme text-brand-accent focus:ring-brand-accent focus:ring-offset-0 cursor-pointer"
                                                            style={{
                                                                accentColor: 'var(--color-brand-accent)',
                                                            }}
                                                        />
                                                        <span className="text-xs text-brand-text-main flex-1">{location}</span>
                                                    </label>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    {/* State Filter */}
                                    <div>
                                        <h5 className="text-[10px] font-bold uppercase text-brand-text-muted mb-2 flex items-center gap-1.5">
                                            <FaTrophy className="w-3 h-3" />
                                            Trạng thái
                                        </h5>
                                        <div className="space-y-1.5">
                                            {[
                                                { value: 'running', label: 'Đang thi đấu', color: 'text-red-500' },
                                                { value: 'pending', label: 'Sắp diễn ra', color: 'text-blue-500' },
                                                { value: 'finished', label: 'Đã kết thúc', color: 'text-green-500' },
                                            ].map(stateOption => (
                                                <label
                                                    key={stateOption.value}
                                                    className="flex items-center gap-2 cursor-pointer hover:bg-brand-surface-soft/50 p-1.5 rounded-theme transition-colors"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedStates.has(stateOption.value)}
                                                        onChange={() => handleStateToggle(stateOption.value)}
                                                        className="w-3.5 h-3.5 rounded border-theme text-brand-accent focus:ring-brand-accent focus:ring-offset-0 cursor-pointer"
                                                        style={{
                                                            accentColor: 'var(--color-brand-accent)',
                                                        }}
                                                    />
                                                    <span className={clsx("text-xs flex-1", stateOption.color)}>{stateOption.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto match-sidebar-scrollbar">
                {selectedMatch ? (
                    // Match Detail View
                    <MatchDetailView match={selectedMatch} onBack={handleBack} totalRounds={tree?.totalRounds} />
                ) : (
                    // Match List View
                    <div className="p-2 space-y-1.5">
                        {filteredMatches.length === 0 ? (
                            <div className="text-center py-8 text-brand-text-muted text-sm">
                                Không tìm thấy trận đấu
                            </div>
                        ) : (
                            filteredMatches.map(match => (
                                <MatchListItem
                                    key={match.id}
                                    match={match}
                                    onClick={() => handleMatchClick(match.id)}
                                    onHover={(hovered) => setHoveredMatchId(hovered ? match.id : null)}
                                    isSelected={selectedMatchId === match.id}
                                    totalRounds={tree?.totalRounds}
                                />
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// Match List Item Component
const MatchListItem: React.FC<{
    match: MatchInfo;
    onClick: () => void;
    onHover?: (hovered: boolean) => void;
    isSelected?: boolean;
    totalRounds?: number;
}> = ({ match, onClick, onHover, isSelected = false, totalRounds }) => {
    const effectiveState = match.liveState?.state ?? match.state;
    const effectiveScoreA = match.liveState?.scoreA ?? match.scoreA;
    const effectiveScoreB = match.liveState?.scoreB ?? match.scoreB;
    const isLive = effectiveState === 'running';
    const isFinished = effectiveState === 'finished';

    // Get round label (e.g., "Chung kết", "Bán kết", "Tứ kết", etc.)
    const roundLabel = getRoundLabel(match.roundNumber, totalRounds || 0);
    const isChungKet = match.roundNumber === 1; // Round 1 is Chung kết

    const getStatusBadge = () => {
        if (isLive) {
            return (
                <span className="px-1.5 py-0.5 rounded-theme bg-red-500 text-white text-[9px] font-bold uppercase flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                    LIVE
                </span>
            );
        }
        if (isFinished) {
            return (
                <span className="px-1.5 py-0.5 rounded-theme bg-green-500 text-white text-[9px] font-bold uppercase">
                    KẾT THÚC
                </span>
            );
        }
        return (
            <span className="px-1.5 py-0.5 rounded-theme bg-blue-500 text-white text-[9px] font-bold uppercase">
                SẮP DIỄN RA
            </span>
        );
    };

    return (
        <button
            onClick={onClick}
            onMouseEnter={() => onHover?.(true)}
            onMouseLeave={() => onHover?.(false)}
            className={clsx(
                "w-full p-3 rounded-theme border-theme transition-all text-left group",
                isSelected
                    ? "bg-brand-accent/20 border-brand-accent/50"
                    : "bg-brand-surface-soft/50 hover:bg-brand-surface-soft"
            )}
        >
            <div className="flex items-start justify-between gap-2 mb-2">
                {isChungKet ? (
                    // Badge style for Chung kết
                    <span className="px-2.5 py-1 rounded-theme bg-gradient-to-r from-amber-500/90 to-yellow-500/90 text-white text-[10px] font-bold uppercase flex items-center gap-1.5 shadow-lg shadow-amber-500/30">
                        <FaTrophy className="w-2.5 h-2.5" />
                        {roundLabel}
                    </span>
                ) : (
                    // Regular text for other rounds
                    <span className="text-[10px] font-bold uppercase text-brand-text-muted">
                        {roundLabel}
                    </span>
                )}
                {getStatusBadge()}
            </div>

            <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                    <div className={`flex items-center gap-1.5 flex-1 min-w-0 ${isFinished && match.winnerId && match.winnerId !== match.teamA?.id ? 'opacity-60' : ''
                        }`}>
                        {isFinished && match.winnerId === match.teamA?.id && (
                            <FaTrophy className="w-3 h-3 text-yellow-400 flex-shrink-0" />
                        )}
                        <span className={`text-xs font-semibold truncate ${isFinished && match.winnerId === match.teamA?.id
                            ? 'text-yellow-400 font-bold'
                            : 'text-brand-text-main'
                            }`}>
                            {match.teamA?.name || 'TBD'}
                        </span>
                    </div>
                    {(isLive || isFinished) && effectiveScoreA !== null && (
                        <span className={`text-xs font-bold ml-2 ${isLive
                            ? 'text-red-400'
                            : isFinished && match.winnerId === match.teamA?.id
                                ? 'text-yellow-400'
                                : 'text-brand-text-muted'
                            } ${isFinished && match.winnerId && match.winnerId !== match.teamA?.id ? 'opacity-60' : ''}`}>
                            {effectiveScoreA}
                        </span>
                    )}
                </div>
                <div className="flex items-center justify-between">
                    <div className={`flex items-center gap-1.5 flex-1 min-w-0 ${isFinished && match.winnerId && match.winnerId !== match.teamB?.id ? 'opacity-60' : ''
                        }`}>
                        {isFinished && match.winnerId === match.teamB?.id && (
                            <FaTrophy className="w-3 h-3 text-yellow-400 flex-shrink-0" />
                        )}
                        <span className={`text-xs font-semibold truncate ${isFinished && match.winnerId === match.teamB?.id
                            ? 'text-yellow-400 font-bold'
                            : 'text-brand-text-main'
                            }`}>
                            {match.teamB?.name || 'TBD'}
                        </span>
                    </div>
                    {(isLive || isFinished) && effectiveScoreB !== null && (
                        <span className={`text-xs font-bold ml-2 ${isLive
                            ? 'text-red-400'
                            : isFinished && match.winnerId === match.teamB?.id
                                ? 'text-yellow-400'
                                : 'text-brand-text-muted'
                            } ${isFinished && match.winnerId && match.winnerId !== match.teamB?.id ? 'opacity-60' : ''}`}>
                            {effectiveScoreB}
                        </span>
                    )}
                </div>
            </div>

            {match.schedule && (match.schedule.date || match.schedule.location) && (
                <div className="mt-2 pt-2 border-t border-brand-border-subtle/40 flex items-center gap-1.5 text-[10px] text-brand-text-muted">
                    {match.schedule.date && (
                        <span className="flex items-center gap-1">
                            <FaClock className="w-3 h-3" />
                            {new Date(match.schedule.date).toLocaleDateString('vi-VN')}
                        </span>
                    )}
                    {match.schedule.location && (
                        <span className="flex items-center gap-1 truncate">
                            <FaMapMarkerAlt className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">{match.schedule.location}</span>
                        </span>
                    )}
                </div>
            )}
        </button>
    );
};

// Match Detail View Component
const MatchDetailView: React.FC<{ match: MatchInfo; onBack: () => void; totalRounds?: number }> = ({ match, onBack, totalRounds }) => {
    const effectiveState = match.liveState?.state ?? match.state;
    const effectiveScoreA = match.liveState?.scoreA ?? match.scoreA;
    const effectiveScoreB = match.liveState?.scoreB ?? match.scoreB;
    const isLive = effectiveState === 'running';
    const isFinished = effectiveState === 'finished';

    // Get round label (e.g., "Chung kết", "Bán kết", "Tứ kết", etc.)
    const roundLabel = getRoundLabel(match.roundNumber, totalRounds || 0);
    const isChungKet = match.roundNumber === 1; // Round 1 is Chung kết

    return (
        <div className="p-4 space-y-4">
            {/* Back Button */}
            <button
                onClick={onBack}
                className="flex items-center gap-2 text-sm text-brand-accent hover:text-brand-text-main transition-colors"
            >
                <FaChevronLeft className="w-3.5 h-3.5" />
                <span>Quay lại danh sách</span>
            </button>

            {/* Match Header */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    {isChungKet ? (
                        // Badge style for Chung kết
                        <span className="px-3 py-1.5 rounded-theme bg-gradient-to-r from-amber-500/90 to-yellow-500/90 text-white text-xs font-bold uppercase flex items-center gap-2 shadow-lg shadow-amber-500/30">
                            <FaTrophy className="w-3 h-3" />
                            {roundLabel}
                        </span>
                    ) : (
                        // Regular text for other rounds
                        <span className="text-xs font-bold uppercase text-brand-text-muted">
                            {roundLabel}
                        </span>
                    )}
                    {isLive && (
                        <span className="px-2 py-1 rounded-theme bg-red-500 text-white text-[10px] font-bold uppercase flex items-center gap-1.5">
                            <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                            ĐANG THI ĐẤU
                        </span>
                    )}
                    {isFinished && (
                        <span className="px-2 py-1 rounded-theme bg-green-500 text-white text-[10px] font-bold uppercase">
                            ĐÃ KẾT THÚC
                        </span>
                    )}
                </div>

                {/* Teams */}
                <div className="space-y-3">
                    <div className={`p-3 rounded-theme border-theme ${isFinished && match.winnerId === match.teamA?.id ? 'bg-yellow-500/15 border-yellow-500/40' : 'bg-brand-surface-soft/50'} ${isFinished && match.winnerId && match.winnerId !== match.teamA?.id ? 'opacity-40' : ''
                        }`}>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                {isFinished && match.winnerId === match.teamA?.id && (
                                    <FaTrophy className="w-4 h-4 text-yellow-400" />
                                )}
                                {match.teamA?.logoUrl && (
                                    <img src={match.teamA.logoUrl} alt={match.teamA.name} className={`w-8 h-8 rounded-full object-cover border ${isFinished && match.winnerId === match.teamA?.id ? 'border-yellow-400 shadow-lg shadow-yellow-500/30' : 'border-brand-border-subtle'}`} />
                                )}
                                <span className={`text-sm font-bold truncate ${isFinished && match.winnerId === match.teamA?.id
                                    ? 'text-yellow-400'
                                    : 'text-brand-text-main'
                                    }`}>
                                    {match.teamA?.name || 'TBD'}
                                </span>
                            </div>
                            {(isLive || isFinished) && effectiveScoreA !== null && (
                                <span className={`text-lg font-bold ml-3 ${isLive
                                    ? 'text-red-400'
                                    : isFinished && match.winnerId === match.teamA?.id
                                        ? 'text-yellow-400'
                                        : 'text-brand-text-muted'
                                    }`}>
                                    {effectiveScoreA}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="text-center text-xs text-brand-text-muted font-bold">VS</div>

                    <div className={`p-3 rounded-theme border-theme ${isFinished && match.winnerId === match.teamB?.id ? 'bg-yellow-500/15 border-yellow-500/40' : 'bg-brand-surface-soft/50'} ${isFinished && match.winnerId && match.winnerId !== match.teamB?.id ? 'opacity-40' : ''
                        }`}>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                {isFinished && match.winnerId === match.teamB?.id && (
                                    <FaTrophy className="w-4 h-4 text-yellow-400" />
                                )}
                                {match.teamB?.logoUrl && (
                                    <img src={match.teamB.logoUrl} alt={match.teamB.name} className={`w-8 h-8 rounded-full object-cover border ${isFinished && match.winnerId === match.teamB?.id ? 'border-yellow-400 shadow-lg shadow-yellow-500/30' : 'border-brand-border-subtle'}`} />
                                )}
                                <span className={`text-sm font-bold truncate ${isFinished && match.winnerId === match.teamB?.id
                                    ? 'text-yellow-400'
                                    : 'text-brand-text-main'
                                    }`}>
                                    {match.teamB?.name || 'TBD'}
                                </span>
                            </div>
                            {(isLive || isFinished) && effectiveScoreB !== null && (
                                <span className={`text-lg font-bold ml-3 ${isLive
                                    ? 'text-red-400'
                                    : isFinished && match.winnerId === match.teamB?.id
                                        ? 'text-yellow-400'
                                        : 'text-brand-text-muted'
                                    }`}>
                                    {effectiveScoreB}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Schedule Info */}
            {match.schedule && (
                <div className="p-3 rounded-theme border-theme bg-brand-surface-soft/50 space-y-2">
                    <h4 className="text-xs font-bold uppercase text-brand-text-muted mb-2">Thông tin lịch đấu</h4>
                    {match.schedule.date && (
                        <div className="flex items-center gap-2 text-sm text-brand-text-main">
                            <FaClock className="w-3.5 h-3.5 text-brand-text-muted flex-shrink-0" />
                            <span>{new Date(match.schedule.date).toLocaleDateString('vi-VN', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                            })}</span>
                            {match.schedule.time && (
                                <span className="ml-2">{match.schedule.time}</span>
                            )}
                        </div>
                    )}
                    {match.schedule.location && (
                        <div className="flex items-center gap-2 text-sm text-brand-text-main">
                            <FaMapMarkerAlt className="w-3.5 h-3.5 text-brand-text-muted flex-shrink-0" />
                            <span>{match.schedule.location}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default MatchSidebar;
