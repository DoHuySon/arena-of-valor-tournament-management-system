import React, { useEffect, useMemo, useState } from 'react';
import { MEMBER_FILTER_OPTIONS } from '../services/mockData';
import { RecruitingTeam } from '../types/teamFinder.types';
import { TeamCard } from './TeamCard';

// Position icons mapping
const POSITIONS = [
    { key: 'TOP', label: 'Đường trên', icon: '/positions/Top.png' },
    { key: 'JUNGLE', label: 'Rừng', icon: '/positions/Jungle.png' },
    { key: 'MID', label: 'Đường giữa', icon: '/positions/Mid.png' },
    { key: 'ADC', label: 'Xạ thủ', icon: '/positions/AD.png' },
    { key: 'SUPPORT', label: 'Hỗ trợ', icon: '/positions/Support.png' },
];

interface TeamListTabProps {
    teams: RecruitingTeam[];
    isLoading: boolean;
    memberFilter: string;
    onMemberFilterChange: (filter: string) => void;
    onRefresh: () => void;
    onJoinRequest: (teamId: number) => Promise<void>;
}

export const TeamListTab: React.FC<TeamListTabProps> = ({
    teams,
    isLoading,
    memberFilter,
    onMemberFilterChange,
    onRefresh,
    onJoinRequest
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedPositions, setSelectedPositions] = useState<string[]>([]);

    // Debounce search term - chỉ filter sau 300ms ngừng gõ
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Toggle position selection
    const togglePosition = (posKey: string) => {
        setSelectedPositions(prev =>
            prev.includes(posKey)
                ? prev.filter(p => p !== posKey)
                : [...prev, posKey]
        );
    };

    // Select all positions
    const selectAllPositions = () => {
        const allKeys = POSITIONS.map(p => p.key);
        setSelectedPositions(prev =>
            prev.length === allKeys.length ? [] : allKeys
        );
    };

    const filteredTeams = useMemo(() => {
        let filtered = teams.filter(team => {
            // Search filter - sử dụng debouncedSearch
            if (debouncedSearch.trim()) {
                const searchLower = debouncedSearch.toLowerCase().trim();
                const matchesName = team.name.toLowerCase().includes(searchLower);
                const matchesCaptain = team.captain?.name?.toLowerCase().includes(searchLower);
                const matchesDescription = team.description?.toLowerCase().includes(searchLower);
                if (!matchesName && !matchesCaptain && !matchesDescription) {
                    return false;
                }
            }

            // Position filter - team phải đang tuyển ít nhất 1 trong các vị trí đã chọn
            if (selectedPositions.length > 0) {
                const teamPositions = team.positionsNeeded || [];
                const hasMatchingPosition = selectedPositions.some(pos =>
                    teamPositions.includes(pos) || teamPositions.includes('ALL')
                );
                if (!hasMatchingPosition) return false;
            }

            // Member filter
            if (memberFilter === 'ALL') return true;
            if (memberFilter === 'FULL') return team.members >= 6;
            if (memberFilter === 'READY') return team.members === 5;
            if (memberFilter === 'NEARLY_READY') return team.members >= 3 && team.members <= 4;
            if (memberFilter === 'NEED_MORE') return team.members >= 1 && team.members <= 2;
            return true;
        });

        // Sort: Team user đang là member lên đầu, còn lại theo id giảm dần
        return filtered.sort((a, b) => {
            const aIsMember = a.requestStatus === 'ALREADY_MEMBER';
            const bIsMember = b.requestStatus === 'ALREADY_MEMBER';
            if (aIsMember === bIsMember) return b.id - a.id;
            return aIsMember ? -1 : 1;
        });
    }, [teams, memberFilter, debouncedSearch, selectedPositions]);

    // Đếm số lượng teams theo từng filter
    const getTeamCount = (filter: string) => {
        if (filter === 'ALL') return teams.length;
        return teams.filter(team => {
            if (filter === 'FULL') return team.members >= 6;
            if (filter === 'READY') return team.members === 5;
            if (filter === 'NEARLY_READY') return team.members >= 3 && team.members <= 4;
            if (filter === 'NEED_MORE') return team.members >= 1 && team.members <= 2;
            return false;
        }).length;
    };

    return (
        <div className="space-y-4 pb-6">
            {/* Header with refresh button */}
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                    Danh sách đội tuyển đang tuyển thành viên
                </h3>
                <button
                    onClick={onRefresh}
                    disabled={isLoading}
                    className="flex items-center space-x-2 px-3 py-2 bg-white/10 hover:bg-white/20
                        rounded-lg text-xs text-gray-300 hover:text-white transition-all duration-200
                        disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <svg
                        className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span>Làm mới</span>
                </button>
            </div>

            {/* Search and Filter section - Unified container */}
            <div className="p-3 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
                <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                    {/* Search Input */}
                    <div className="flex-1 relative">
                        <svg
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Tìm kiếm đội theo tên, đội trưởng..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-8 py-2 bg-white/5 border border-white/10 rounded-lg
                                text-sm text-white placeholder-gray-500
                                focus:outline-none focus:border-[var(--color-brand-accent)]"
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>

                    {/* Divider */}
                    <div className="hidden sm:block w-px bg-white/10"></div>

                    {/* Member Filter Dropdown */}
                    <div className="flex items-center gap-2 sm:flex-shrink-0">
                        <span className="text-xs text-gray-400 whitespace-nowrap">Thành viên:</span>
                        <select
                            value={memberFilter}
                            onChange={(e) => onMemberFilterChange(e.target.value)}
                            className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg
                                text-xs text-gray-300 focus:outline-none focus:border-[var(--color-brand-accent)]
                                cursor-pointer"
                        >
                            {MEMBER_FILTER_OPTIONS.map(option => (
                                <option key={option.value} value={option.value} className="bg-gray-800 text-white">
                                    {option.label} ({getTeamCount(option.value)})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Position Filter */}
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5">
                    <span className="text-xs text-gray-400 whitespace-nowrap">Vị trí:</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Select All Button */}
                        <button
                            onClick={selectAllPositions}
                            title="Chọn tất cả"
                            className={`w-8 h-8 rounded border flex items-center justify-center
                                ${selectedPositions.length === POSITIONS.length
                                    ? 'border-[#c8aa6e] bg-[#c8aa6e]/20 shadow-[0_0_6px_rgba(200,170,110,0.3)]'
                                    : 'border-white/20 bg-[#010a13] opacity-50 hover:opacity-100'
                                }`}
                        >
                            <img src="/positions/All.png" alt="Tất cả" className="w-5 h-5 object-contain" />
                        </button>

                        {/* Divider */}
                        <div className="w-px h-6 bg-white/10 mx-0.5"></div>

                        {POSITIONS.map(pos => {
                            const isSelected = selectedPositions.includes(pos.key);
                            return (
                                <button
                                    key={pos.key}
                                    onClick={() => togglePosition(pos.key)}
                                    title={pos.label}
                                    className={`w-8 h-8 rounded border flex items-center justify-center
                                        ${isSelected
                                            ? 'border-[#c8aa6e] bg-[#c8aa6e]/20 shadow-[0_0_6px_rgba(200,170,110,0.3)]'
                                            : 'border-white/20 bg-[#010a13] opacity-50 hover:opacity-100'
                                        }`}
                                >
                                    <img src={pos.icon} alt={pos.label} className="w-5 h-5 object-contain" />
                                </button>
                            );
                        })}
                        {selectedPositions.length > 0 && (
                            <button
                                onClick={() => setSelectedPositions([])}
                                className="text-[10px] text-gray-400 hover:text-white ml-1"
                            >
                                Xóa lọc
                            </button>
                        )}
                    </div>
                </div>

                {/* Result count */}
                <div className="text-xs text-gray-400 mt-2 pt-2 border-t border-white/5">
                    Tìm thấy <span className="text-white font-medium">{filteredTeams.length}</span> đội
                    {searchTerm && <span> với từ khóa "{searchTerm}"</span>}
                    {selectedPositions.length > 0 && <span> • Lọc theo {selectedPositions.length} vị trí</span>}
                </div>
            </div>

            {/* Teams List */}
            <div className="space-y-3">
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin border-[var(--color-brand-accent)]"></div>
                    </div>
                ) : filteredTeams.length > 0 ? (
                    filteredTeams.map((team) => (
                        <TeamCard
                            key={team.id}
                            team={team}
                            onJoinRequest={() => onJoinRequest(team.id)}
                        />
                    ))
                ) : (
                    <div className="text-center py-12 text-gray-400">
                        <div className="text-4xl mb-2">🔍</div>
                        <div className="text-lg font-medium mb-1">Không tìm thấy đội tuyển nào</div>
                        <div className="text-sm">
                            {searchTerm ? 'Thử tìm với từ khóa khác' : 'Thử thay đổi bộ lọc hoặc quay lại sau'}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
