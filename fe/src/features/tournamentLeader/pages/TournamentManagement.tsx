import React, { useEffect, useMemo, useState } from "react";
import { FiPlus } from "react-icons/fi";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import PageMeta from "../../../components/common/PageMeta";
import axiosInstance from "../../../api/axios";
import { Spinner } from "../../../components/ui/loading/Spinner";
import { useAuth } from "../../../context/AuthContext";
import { useTournamentContext } from "../../../context/TournamentContext";

// Import extracted components
import TournamentAlertsSection from "../components/Alert/TournamentAlertsSection";
import TournamentCategorySection from "../components/Category/TournamentCategorySection";
import TournamentFilters from "../components/Filter/TournamentFilters";
import DeleteConfirmationModal from "../components/Modal/DeleteConfirmationModal";
import CategoryTournamentsSplitView from "../components/SplitView/CategoryTournamentsSplitView";
import CloneTournamentSplitView from "../components/SplitView/CloneTournamentSplitView";
import TournamentDetailSplitView from "../components/SplitView/TournamentDetailSplitView";
import TournamentSplitView from "../components/SplitView/TournamentSplitView";
import UpdateTournamentSplitView from "../components/SplitView/UpdateTournamentSplitView";

// Import hooks
import { useFilter, useConfirmDialog, useTournamentActions, useTournamentHandlers } from "..";

// Import utils
import {
    removeVietnameseTones,
    statusConfig
} from "../utils/tournamentUtils";interface ActionAlert {
    tournamentId: number;
    tournamentTitle: string;
    alerts: string[];
    hasBracket: boolean;
    hasMatches: boolean;
    pendingTeamsCount: number;
    totalTeamsCount: number;
}

const TournamentManagement: React.FC = () => {
    const { tournaments: allTournaments, seasons, isLoading, error, refetchTournaments } = useTournamentContext();
    const navigate = useNavigate();
    const { id: routeTournamentId } = useParams<{ id: string }>();
    const { user } = useAuth();

    // Force update title on mount
    useEffect(() => {
        document.title = "Quản lý giải đấu - Arenium";
    }, []);

    // Filter seasons to show only current year based on startDate
    const currentYearSeasons = useMemo(() => {
        const currentYear = new Date().getFullYear();
        return seasons.filter(season => {
            const startDate = new Date(season.startDate);
            return startDate.getFullYear() === currentYear;
        });
    }, [seasons]);

    // Calculate default season (latest season from current year)
    // const defaultSeasonId = useMemo(() => {
    //     if (currentYearSeasons.length === 0) return undefined;
    //     const latestSeason = currentYearSeasons.reduce((prev, current) =>
    //         prev.id > current.id ? prev : current
    //     );
    //     return latestSeason.id;
    // }, [currentYearSeasons]);

    // Use custom hooks
    const {
        selectedSeasons,
        selectedStatuses,
        search,
        isSeasonDropdownOpen,
        isStatusDropdownOpen,
        setSearch,
        // setSelectedSeasons,
        toggleSeason,
        toggleStatus,
        selectAllSeasons,
        selectAllStatuses,
        setIsSeasonDropdownOpen,
        setIsStatusDropdownOpen
    } = useFilter({
        initialSeasons: [],
        initialStatuses: ['ONGOING', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSE', 'PLANNING']
    });

    // Không auto-select season nữa - để hiển thị tất cả tournaments
    // useEffect(() => {
    //     if (defaultSeasonId && selectedSeasons.length === 0) {
    //         setSelectedSeasons([defaultSeasonId]);
    //     }
    // }, [defaultSeasonId, selectedSeasons.length, setSelectedSeasons]);

    const { isOpen: isDeleteModalOpen, data: deleteData, openConfirm: openDeleteConfirm, closeConfirm: closeDeleteConfirm, confirmAction: confirmDeleteAction } = useConfirmDialog<{ id: number; title: string }>();
    const { isDeleting, deleteTournament } = useTournamentActions({ onSuccess: refetchTournaments });

    // Split view states
    const [splitViewMode, setSplitViewMode] = useState<'detail' | 'edit' | 'clone' | 'category' | 'referee' | null>(null);
    const [selectedTournament, setSelectedTournament] = useState<any | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    // Tournament handlers
    const {
        handleDeleteClick,
        handleClone,
        handleViewDetail,
        handleViewDetailById,
        handleEdit,
        closeSplitView
    } = useTournamentHandlers({
        allTournaments,
        user,
        openDeleteConfirm,
        setSplitViewMode,
        setSelectedTournament,
        refetchTournaments,
        setSelectedCategory
    });

    const [actionAlerts, setActionAlerts] = useState<ActionAlert[]>([]);
    const [collapsedCategories, setCollapsedCategories] = useState<{ [key: string]: boolean }>({
        PLANNING: false,
        UPCOMING: true,
        REGISTRATION_OPEN: false,
        REGISTRATION_CLOSE: false,
        ONGOING: false,
        FINISHED: true,
        CANCELLED: true
    });

    // Pagination states for each category
    const [categoryPages, setCategoryPages] = useState<{ [key: string]: number }>({
        PLANNING: 1,
        UPCOMING: 1,
        REGISTRATION_OPEN: 1,
        REGISTRATION_CLOSE: 1,
        ONGOING: 1,
        FINISHED: 1,
        CANCELLED: 1
    });

    const ITEMS_PER_PAGE = 6;

    const [isAlertsExpanded, setIsAlertsExpanded] = useState(true);
    const [viewedTournaments] = useState<Set<number>>(new Set());

    // Handle URL-based tournament view (detail or edit mode)
    useEffect(() => {
        if (routeTournamentId) {
            const tournamentId = parseInt(routeTournamentId);
            const tournament = allTournaments.find(t => t.id === tournamentId);

            if (tournament) {
                setSelectedTournament(tournament);

                // Determine mode based on URL path
                const path = window.location.pathname;
                if (path.includes('/edit')) {
                    setSplitViewMode('edit');
                } else if (path.includes('/detail')) {
                    setSplitViewMode('detail');
                } else if (path.includes('/clone')) {
                    setSplitViewMode('clone');
                }
            } else if (!isLoading) {
                // Tournament not found and loading is complete
                toast.error("Không tìm thấy giải đấu");
                navigate('/tournament');
            }
        } else {
            // No tournament ID in URL, close split view
            if (splitViewMode === 'detail' || splitViewMode === 'edit') {
                setSplitViewMode(null);
                setSelectedTournament(null);
            }
        }
    }, [routeTournamentId, allTournaments, isLoading, navigate]);

    // Fetch action alerts
    useEffect(() => {
        const fetchActionAlerts = async () => {
            try {
                const response = await axiosInstance.get('/api/tournaments/action-alerts');
                console.log('Action Alerts API Response:', response.data);
                if (response.data && response.data.data) {
                    console.log('Raw Action Alerts:', response.data.data);
                    // Chỉ Tournament Leader xem alerts của giải đấu mình tạo
                    const alerts = response.data.data.filter((alert: ActionAlert) => {
                        const tournament = allTournaments.find(t => t.id === alert.tournamentId);
                        return tournament && (
                            tournament.createdByUserId === Number(user?.id) ||
                            !tournament.createdByUserId  // Include legacy tournaments
                        );
                    });
                    console.log('Filtered Action Alerts:', alerts);
                    setActionAlerts(alerts);
                }
            } catch (error) {
                console.error('Error fetching action alerts:', error);
            }
        };

        if (user?.id) {
            fetchActionAlerts();
        }
    }, [allTournaments, user?.id, user?.role]); // Re-fetch when tournaments, user, or role changes

    // Filter and search tournaments
    const filteredTournaments = useMemo(() => {
        // Chờ user data sẵn sàng để tránh filter sai
        if (!user?.id) {
            return [];
        }

        let filtered = [...allTournaments];

        // Filter by current user - chỉ hiển thị giải đấu của Tournament Leader
        filtered = filtered.filter(t =>
            t.createdByUserId === Number(user.id) ||
            !t.createdByUserId  // Include legacy tournaments
        );

        // Filter by seasons (chỉ khi user đã chọn season)
        if (selectedSeasons.length > 0) {
            filtered = filtered.filter(t => selectedSeasons.includes(t.seasonId));
        }

        // Filter by search
        if (search) {
            filtered = filtered.filter(tournament => {
                const title = removeVietnameseTones(tournament.title.toLowerCase());
                const orgUnit = removeVietnameseTones(tournament.organizationUnit?.toLowerCase() || "");
                const keyword = removeVietnameseTones(search.toLowerCase());
                return title.includes(keyword) || orgUnit.includes(keyword);
            });
        }

        // Sort tournaments: prioritize tournaments ready to start (REGISTRATION_CLOSE with no alerts)
        filtered.sort((a, b) => {
            const aIsRegistrationClose = a.status === 'REGISTRATION_CLOSE';
            const bIsRegistrationClose = b.status === 'REGISTRATION_CLOSE';
            
            const aHasAlerts = actionAlerts.some(alert => alert.tournamentId === a.id);
            const bHasAlerts = actionAlerts.some(alert => alert.tournamentId === b.id);
            
            const aCanStart = aIsRegistrationClose && !aHasAlerts;
            const bCanStart = bIsRegistrationClose && !bHasAlerts;
            
            // Tournaments that can start come first
            if (aCanStart && !bCanStart) return -1;
            if (!aCanStart && bCanStart) return 1;
            
            // Otherwise sort by registration open date (newest first)
            return new Date(b.registrationOpenDate).getTime() - new Date(a.registrationOpenDate).getTime();
        });

        return filtered;
    }, [allTournaments, selectedSeasons, search, user?.id, actionAlerts]);

    // Group tournaments by status
    const groupedTournaments = useMemo(() => {
        const groups: { [key: string]: any[] } = {
            PLANNING: [],
            UPCOMING: [],
            REGISTRATION_OPEN: [],
            REGISTRATION_CLOSE: [],
            ONGOING: [],
            FINISHED: [],
            CANCELLED: []
        };

        filteredTournaments.forEach(tournament => {
            if (groups[tournament.status]) {
                groups[tournament.status].push(tournament);
            }
        });

        return groups;
    }, [filteredTournaments]);



    const toggleCategory = (category: string) => {
        setCollapsedCategories(prev => ({
            ...prev,
            [category]: !prev[category]
        }));
    };

    const executeDelete = async () => {
        if (deleteData) {
            await deleteTournament(deleteData.id);
        }
    };

    // Filter handlers
    const handleSeasonToggle = (seasonId: number) => {
        toggleSeason(seasonId);
    };

    const handleSelectAllSeasons = () => {
        selectAllSeasons(currentYearSeasons.map(s => s.id));
    };

    const handleStatusToggle = (status: string) => {
        toggleStatus(status);
        if (!selectedStatuses.includes(status)) {
            setCollapsedCategories(prev => ({
                ...prev,
                [status]: false
            }));
        }
    };

    const handleSelectAllStatuses = () => {
        const allStatuses = Object.keys(statusConfig);
        selectAllStatuses(allStatuses);
        if (selectedStatuses.length < allStatuses.length) {
            setCollapsedCategories(prev => {
                const newCollapsed = { ...prev };
                allStatuses.forEach(status => {
                    newCollapsed[status] = false;
                });
                return newCollapsed;
            });
        }
    };

    if (isLoading && (!allTournaments || allTournaments.length === 0)) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Spinner />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col justify-center items-center h-screen gap-4">
                <p className="text-red-600 dark:text-red-400">{error}</p>
                <button
                    onClick={refetchTournaments}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                    Thử lại
                </button>
            </div>
        );
    }

    return (
        <>
            <PageMeta
                title="Quản lý giải đấu - Arenium"
                description="Quản lý các giải đấu Liên Quân Mobile của bạn - Tạo, chỉnh sửa và theo dõi giải đấu."
            />
            <div className="pt-0 px-2 pb-2 bg-brand-surface-secondary min-h-screen max-w-full">
                {/* Header */}
                <div className="mb-2">
                <h1 className="text-2xl font-extrabold tracking-tight drop-shadow-sm">
                    <span className="text-brand-accent">QUẢN LÝ</span>{' '}
                    <span className="text-brand-primary">GIẢI ĐẤU</span>
                </h1>
            </div>

            {/* Notifications & Alerts */}
            <TournamentAlertsSection
                actionAlerts={actionAlerts}
                planningTournaments={groupedTournaments.PLANNING || []}
                isExpanded={isAlertsExpanded}
                onToggleExpand={() => setIsAlertsExpanded(!isAlertsExpanded)}
                onViewDetail={handleViewDetailById}
            />

            {/* Main Layout: Tournaments List */}
            <div>
                <div className="bg-brand-surface rounded-lg border border-theme shadow-theme p-3">
                    <div className="flex justify-between items-center mb-3">
                        <h2 className="text-sm font-bold text-brand-text-main flex items-center gap-1.5">
                            <svg className="w-4 h-4 text-brand-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                            Danh sách giải đấu
                        </h2>
                        <button
                            onClick={() => navigate('/tournament/create-tournament')}
                            className="bg-brand-accent hover:bg-brand-accent-hover text-white font-semibold py-1.5 px-3 rounded-lg flex items-center gap-1.5 text-sm transition-colors"
                        >
                            <FiPlus className="w-4 h-4" />
                            Tạo giải đấu mới
                        </button>
                    </div>

                    {/* Search & Filters */}
                    <TournamentFilters
                        search={search}
                        setSearch={setSearch}
                        selectedSeasons={selectedSeasons}
                        seasons={currentYearSeasons}
                        isSeasonDropdownOpen={isSeasonDropdownOpen}
                        setIsSeasonDropdownOpen={setIsSeasonDropdownOpen}
                        handleSeasonToggle={handleSeasonToggle}
                        handleSelectAllSeasons={handleSelectAllSeasons}
                        selectedStatuses={selectedStatuses}
                        isStatusDropdownOpen={isStatusDropdownOpen}
                        setIsStatusDropdownOpen={setIsStatusDropdownOpen}
                        handleStatusToggle={handleStatusToggle}
                        handleSelectAllStatuses={handleSelectAllStatuses}
                        groupedTournaments={groupedTournaments}
                    />

                    <div id="tournaments-list-container" className="space-y-2">
                        {(Object.keys(statusConfig) as Array<keyof typeof statusConfig>).map((status) => {
                            const tournaments = groupedTournaments[status] || [];
                            const config = statusConfig[status];
                            const isCollapsed = collapsedCategories[status];
                            const currentPage = categoryPages[status] || 1;

                            // Skip if status filter is active and this status is not selected
                            if (selectedStatuses.length > 0 && !selectedStatuses.includes(status)) {
                                return null;
                            }

                            return (
                                <TournamentCategorySection
                                    key={status}
                                    status={status}
                                    tournaments={tournaments}
                                    config={config}
                                    isCollapsed={isCollapsed}
                                    currentPage={currentPage}
                                    itemsPerPage={ITEMS_PER_PAGE}
                                    viewedTournaments={viewedTournaments}
                                    onToggle={() => toggleCategory(status)}
                                    onPageChange={(newPage) => {
                                        setCategoryPages(prev => ({
                                            ...prev,
                                            [status]: newPage
                                        }));
                                    }}
                                    onDelete={handleDeleteClick}
                                    onClone={handleClone}
                                    onView={handleViewDetail}
                                    onEdit={handleEdit}
                                />
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            <DeleteConfirmationModal
                isOpen={isDeleteModalOpen}
                tournamentTitle={deleteData?.title || ''}
                onConfirm={() => confirmDeleteAction(executeDelete)}
                onCancel={closeDeleteConfirm}
                isDeleting={isDeleting}
            />

            {/* Split View Panel */}
            <TournamentSplitView
                isOpen={splitViewMode !== null}
                onClose={closeSplitView}
                title={
                    splitViewMode === 'detail' ? 'Chi tiết giải đấu' :
                        splitViewMode === 'edit' ? 'Sửa giải đấu' :
                            splitViewMode === 'clone' ? 'Nhân bản giải đấu' :
                                splitViewMode === 'category' && selectedCategory ?
                                    statusConfig[selectedCategory as keyof typeof statusConfig]?.title || 'Danh sách giải đấu'
                                    : ''
                }
                actions={
                    splitViewMode === 'detail' && selectedTournament &&
                    (selectedTournament.status === 'PLANNING' || selectedTournament.status === 'UPCOMING') ? (
                        <button
                            onClick={() => handleEdit(selectedTournament)}
                            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-brand-primary to-brand-accent text-white text-base font-bold rounded-lg hover:shadow-theme hover:scale-105 transition-all duration-200 shadow-lg animate-pulse-subtle"
                            title="Chỉnh sửa giải đấu"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Chỉnh sửa
                        </button>
                    ) : null
                }
            >
                {splitViewMode === 'detail' && selectedTournament && (
                    <TournamentDetailSplitView
                        tournamentId={selectedTournament.id}
                    />
                )}
                {splitViewMode === 'edit' && selectedTournament && (
                    <UpdateTournamentSplitView
                        tournamentId={selectedTournament.id}
                        onSuccess={closeSplitView}
                        onCancel={closeSplitView}
                    />
                )}
                {splitViewMode === 'clone' && selectedTournament && (
                    <CloneTournamentSplitView
                        tournament={selectedTournament}
                        onSuccess={closeSplitView}
                        onCancel={closeSplitView}
                    />
                )}
                {splitViewMode === 'category' && selectedCategory && (
                    <CategoryTournamentsSplitView
                        category={selectedCategory as string}
                        tournaments={filteredTournaments.filter(t => t.status === selectedCategory)}
                        onDelete={handleDeleteClick}
                        onClone={handleClone}
                        onView={handleViewDetail}
                        onEdit={handleEdit}
                    />
                )}
            </TournamentSplitView>
            </div>
        </>
    );
};

export default TournamentManagement;
