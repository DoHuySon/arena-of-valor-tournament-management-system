import React from "react";
import CompactTournamentCard from "../Card/CompactTournamentCard";
import CategoryPagination from "../Category/CategoryPagination";
import { statusConfig, calculateRegistrationTimeLeft, usePagination } from "../..";

interface CategoryTournamentsSplitViewProps {
    category: string;
    tournaments: any[];
    onDelete: (id: number) => void;
    onClone: (tournament: any) => void;
    onView: (tournament: any) => void;
    onEdit: (tournament: any) => void;
}

const CategoryTournamentsSplitView: React.FC<CategoryTournamentsSplitViewProps> = ({
    category,
    tournaments,
    onDelete,
    onClone,
    onView,
    onEdit
}) => {
    // Use pagination hook
    const { 
        currentPage, 
        totalPages, 
        paginatedItems: paginatedTournaments,
        goToPage 
    } = usePagination(tournaments, { itemsPerPage: 6 });
    
    const config = statusConfig[category as keyof typeof statusConfig];

    if (!config) {
        return (
            <div className="flex items-center justify-center h-full p-6">
                <div className="text-center">
                    <div className="text-gray-400 mb-2">
                        <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <p className="text-gray-500 text-lg">Trạng thái không hợp lệ</p>
                </div>
            </div>
        );
    }

    if (tournaments.length === 0) {
        return (
            <div className="flex items-center justify-center h-full p-6">
                <div className="text-center">
                    <div className="text-gray-400 mb-2">
                        <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                        </svg>
                    </div>
                    <p className="text-gray-500 text-lg font-medium">Không có giải đấu nào</p>
                    <p className="text-gray-400 text-sm mt-1">Chưa có giải đấu trong danh mục này</p>
                </div>
            </div>
        );
    }

    return (
        <div>
            {/* Header with strong category color */}
            <div className={`px-6 py-5 border-b-2 ${config.borderColor} ${getCategoryBackground(category)}`}>
                <div className="flex items-center gap-3 mb-2">
                    <div className={`w-2 h-12 rounded-full ${config.borderColor.replace('border-l-', 'bg-')}`}></div>
                    <div className="flex-1">
                        <h2 className={`text-2xl font-bold ${config.color}`}>
                            {config.title}
                        </h2>
                        <p className={`text-sm mt-0.5 ${getCategoryTextColor(category)}`}>
                            Danh sách các giải đấu đang ở trạng thái {config.title.toLowerCase()}
                        </p>
                    </div>
                    <div className={`px-5 py-2.5 ${config.badgeColor} rounded-full border-2 ${getCategoryBorderColor(category)}`}>
                        <span className="text-xl font-bold">{tournaments.length}</span>
                        <span className="text-sm ml-1 font-semibold">giải đấu</span>
                    </div>
                </div>
            </div>

            {/* Tournaments Grid with gradient background */}
            <div className={`p-6 ${getCategoryGradient(category)}`}>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {paginatedTournaments.map((tournament: any) => (
                        <div key={tournament.id} className="transform transition-all duration-200 hover:scale-[1.02]">
                            <CompactTournamentCard
                                tournament={tournament}
                                status={category}
                                badgeColor={config.badgeColor}
                                onDelete={onDelete}
                                onClone={onClone}
                                onView={onView}
                                onEdit={onEdit}
                                calculateRegistrationTimeLeft={calculateRegistrationTimeLeft}
                            />
                        </div>
                    ))}
                </div>

                {/* Pagination */}
                <CategoryPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={goToPage}
                    size="md"
                />
            </div>

            {/* Custom scrollbar styles */}
            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: rgba(255, 255, 255, 0.5);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(0, 0, 0, 0.2);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(0, 0, 0, 0.3);
                }
            `}</style>
        </div>
    );
};

// Helper functions for category-specific colors
const getCategoryBackground = (category: string): string => {
    const backgrounds: { [key: string]: string } = {
        'PLANNING': 'bg-gradient-to-r from-yellow-100 to-yellow-50',
        'UPCOMING': 'bg-gradient-to-r from-blue-100 to-blue-50',
        'REGISTRATION_OPEN': 'bg-gradient-to-r from-green-100 to-green-50',
        'REGISTRATION_CLOSE': 'bg-gradient-to-r from-orange-100 to-orange-50',
        'ONGOING': 'bg-gradient-to-r from-purple-100 to-purple-50',
        'FINISHED': 'bg-gradient-to-r from-gray-100 to-gray-50',
        'CANCELLED': 'bg-gradient-to-r from-red-100 to-red-50'
    };
    return backgrounds[category] || 'bg-gray-50';
};

const getCategoryGradient = (category: string): string => {
    const gradients: { [key: string]: string } = {
        'PLANNING': 'bg-gradient-to-br from-yellow-50 via-yellow-25 to-white',
        'UPCOMING': 'bg-gradient-to-br from-blue-50 via-blue-25 to-white',
        'REGISTRATION_OPEN': 'bg-gradient-to-br from-green-50 via-green-25 to-white',
        'REGISTRATION_CLOSE': 'bg-gradient-to-br from-orange-50 via-orange-25 to-white',
        'ONGOING': 'bg-gradient-to-br from-purple-50 via-purple-25 to-white',
        'FINISHED': 'bg-gradient-to-br from-gray-50 via-gray-25 to-white',
        'CANCELLED': 'bg-gradient-to-br from-red-50 via-red-25 to-white'
    };
    return gradients[category] || 'bg-gray-50';
};

const getCategoryTextColor = (category: string): string => {
    const colors: { [key: string]: string } = {
        'PLANNING': 'text-yellow-700',
        'UPCOMING': 'text-blue-700',
        'REGISTRATION_OPEN': 'text-green-700',
        'REGISTRATION_CLOSE': 'text-orange-700',
        'ONGOING': 'text-purple-700',
        'FINISHED': 'text-gray-700',
        'CANCELLED': 'text-red-700'
    };
    return colors[category] || 'text-gray-600';
};

const getCategoryBorderColor = (category: string): string => {
    const borders: { [key: string]: string } = {
        'PLANNING': 'border-yellow-300',
        'UPCOMING': 'border-blue-300',
        'REGISTRATION_OPEN': 'border-green-300',
        'REGISTRATION_CLOSE': 'border-orange-300',
        'ONGOING': 'border-purple-300',
        'FINISHED': 'border-gray-300',
        'CANCELLED': 'border-red-300'
    };
    return borders[category] || 'border-gray-300';
};

export default CategoryTournamentsSplitView;
