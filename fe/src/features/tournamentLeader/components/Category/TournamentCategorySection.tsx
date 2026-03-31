import React from "react";
import { FiChevronDown } from "react-icons/fi";
import CompactTournamentCard from "../Card/CompactTournamentCard";
import CategoryPagination from "./CategoryPagination";
import { calculateRegistrationTimeLeft } from "../../utils/tournamentUtils";

interface StatusConfig {
    title: string;
    color: string;
    badgeColor: string;
    borderColor: string;
}

interface TournamentCategorySectionProps {
    status: string;
    tournaments: any[];
    config: StatusConfig;
    isCollapsed: boolean;
    currentPage: number;
    itemsPerPage: number;
    viewedTournaments?: Set<number>;
    onToggle: () => void;
    onPageChange: (page: number) => void;
    onDelete: (id: number) => void;
    onClone: (tournament: any) => void;
    onView: (tournament: any) => void;
    onEdit: (tournament: any) => void;
}

const TournamentCategorySection: React.FC<TournamentCategorySectionProps> = ({
    status,
    tournaments,
    config,
    isCollapsed,
    currentPage,
    itemsPerPage,
    viewedTournaments,
    onToggle,
    onPageChange,
    onDelete,
    onClone,
    onView,
    onEdit
}) => {
    if (tournaments.length === 0) return null;

    // Pagination logic
    const totalPages = Math.ceil(tournaments.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedTournaments = tournaments.slice(startIndex, endIndex);

    return (
        <div 
            id={`category-${status.toLowerCase().replace('_', '-')}`} 
            className={`border-l-2 ${config.borderColor} bg-brand-surface-soft rounded-r overflow-hidden`}
        >
            {/* Category Header */}
            <div
                className="flex justify-between items-center px-2 py-1.5 cursor-pointer hover:bg-brand-surface-hover transition-colors"
                onClick={onToggle}
            >
                <div className="flex items-center gap-1.5">
                    <h3 className={`text-sm font-bold ${config.color}`}>
                        {config.title}
                    </h3>
                    <span className="text-[10px] text-brand-text-muted bg-brand-surface px-1.5 py-0.5 rounded-full border border-theme">
                        {tournaments.length}
                    </span>
                </div>
                <FiChevronDown
                    className={`w-3 h-3 text-brand-text-muted transition-transform ${isCollapsed ? '' : 'rotate-180'}`}
                />
            </div>

            {/* Tournaments Grid */}
            {!isCollapsed && (
                <div className="bg-brand-surface p-1.5">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2">
                        {paginatedTournaments.map((tournament: any) => (
                            <CompactTournamentCard
                                key={tournament.id}
                                tournament={tournament}
                                status={status}
                                badgeColor={config.badgeColor}
                                isViewed={viewedTournaments?.has(tournament.id)}
                                onDelete={onDelete}
                                onClone={onClone}
                                onView={onView}
                                onEdit={onEdit}
                                calculateRegistrationTimeLeft={calculateRegistrationTimeLeft}
                            />
                        ))}
                    </div>

                    {/* Pagination */}
                    <CategoryPagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={onPageChange}
                    />
                </div>
            )}
        </div>
    );
};

export default TournamentCategorySection;
