import { useEffect, useState, useMemo } from "react";
import PageMeta from "../../../components/common/PageMeta";
import TournamentRegistrationModal from "../../tournamentRegistration/components/TournamentRegistrationModal";
import { BannerCarousel } from "../components/BannerSlider";
import { TournamentSection } from "../components/Section/TournamentSection";
import { FilterDropdown } from "../components/FilterDropdown";
import { DatePickerFilter } from "../components/DatePickerFilter";
import { LocationFilter } from "../components/LocationFilter";
import { useBannerCarousel } from "../hooks/useBannerCarousel";
import { useHomepageTournaments } from "../hooks/useHomepageTournaments";
import { useTournamentRegistration } from "../hooks/useTournamentRegistration";
import axiosInstance from "../../../api/axios";

interface Season {
    id: number;
    name: string;
    startDate?: string;
    endDate?: string;
}

const Homepage = () => {
    // Force update title on mount
    useEffect(() => {
        document.title = "Trang chủ - Arenium";
    }, []);

    // Season filter state
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [selectedSeasonId, setSelectedSeasonId] = useState<number | null>(null);

    // Filter states
    const [dateFilter, setDateFilter] = useState<{ start: Date | null; end: Date | null }>({
        start: null,
        end: null
    });
    const [_filterLabel, setFilterLabel] = useState("Chọn thời gian");
    const [locationFilter, setLocationFilter] = useState<{
        locations: string[];
        isFree: boolean | null;
        statuses: string[];
    }>({
        locations: [],
        isFree: null,
        statuses: []
    });

    // Fetch seasons on mount (không cần đăng nhập)
    useEffect(() => {
        const fetchSeasons = async () => {
            try {
                const response = await axiosInstance.get('/api/seasons');
                if (response.data.code === 200 && response.data.data) {
                    const allSeasons = response.data.data as Season[];

                    // Filter seasons by current year based on startDate
                    const currentYear = new Date().getFullYear();
                    const currentYearSeasons = allSeasons.filter(season => {
                        if (season.startDate) {
                            const seasonYear = new Date(season.startDate).getFullYear();
                            return seasonYear === currentYear;
                        }
                        return false;
                    });

                    // If no seasons in current year, show all seasons instead
                    const seasonsToShow = currentYearSeasons.length > 0
                        ? currentYearSeasons
                        : allSeasons;

                    setSeasons(seasonsToShow);
                }
            } catch (error: any) {
                // Keep seasons array even on error - API might require auth
                console.error('Error fetching seasons:', error);
            }
        };
        fetchSeasons();
    }, []);
    const {
        ongoingTournaments,
        upcomingTournaments,
        finishedTournaments,
        banners,
        isLoading,
        error
    } = useHomepageTournaments();

    // Filter tournaments based on all filters
    const filterTournaments = (tournaments: any[]) => {
        return tournaments.filter(tournament => {
            // Season filter
            if (selectedSeasonId !== null && tournament.seasonId !== selectedSeasonId) {
                return false;
            }

            // Date filter
            if (dateFilter.start || dateFilter.end) {
                const tournamentStart = new Date(tournament.registrationOpenDate);
                const tournamentEnd = new Date(tournament.endDate);
                tournamentStart.setHours(0, 0, 0, 0);
                tournamentEnd.setHours(0, 0, 0, 0);

                // If only start date is selected (single day selection)
                if (dateFilter.start && !dateFilter.end) {
                    const selectedDate = new Date(dateFilter.start);
                    selectedDate.setHours(0, 0, 0, 0);

                    // Check if selected date is within tournament's date range
                    if (!(selectedDate >= tournamentStart && selectedDate <= tournamentEnd)) {
                        return false;
                    }
                }

                // If date range is selected
                if (dateFilter.start && dateFilter.end) {
                    const filterStart = new Date(dateFilter.start);
                    const filterEnd = new Date(dateFilter.end);
                    filterStart.setHours(0, 0, 0, 0);
                    filterEnd.setHours(0, 0, 0, 0);

                    // Check if tournament's date range overlaps with filter range
                    if (!(tournamentStart <= filterEnd && tournamentEnd >= filterStart)) {
                        return false;
                    }
                }
            }

            // Location filter
            if (locationFilter.locations.length > 0) {
                const tournamentLocation = tournament.competitionLocation || "";
                if (!locationFilter.locations.some(loc =>
                    tournamentLocation.toLowerCase().includes(loc.toLowerCase())
                )) {
                    return false;
                }
            }

            // Fee filter
            if (locationFilter.isFree !== null) {
                const tournamentFee = tournament.registrationFee || 0;
                const isTournamentFree = tournamentFee === 0;
                if (locationFilter.isFree !== isTournamentFree) {
                    return false;
                }
            }

            // Status filter
            if (locationFilter.statuses.length > 0) {
                if (!locationFilter.statuses.includes(tournament.status)) {
                    return false;
                }
            }

            return true;
        });
    };

    // Apply filters to tournaments
    const filteredOngoingTournaments = useMemo(
        () => filterTournaments(ongoingTournaments),
        [ongoingTournaments, dateFilter, locationFilter, selectedSeasonId]
    );

    const filteredUpcomingTournaments = useMemo(
        () => filterTournaments(upcomingTournaments),
        [upcomingTournaments, dateFilter, locationFilter, selectedSeasonId]
    );

    // Finished tournaments always show all, not affected by filters
    const filteredFinishedTournaments = useMemo(
        () => finishedTournaments,
        [finishedTournaments]
    );

    // Handle date filter change
    const handleDateFilterChange = (dateRange: { start: Date | null; end: Date | null }) => {
        setDateFilter(dateRange);

        // Update label based on selection
        if (!dateRange.start && !dateRange.end) {
            setFilterLabel("Chọn thời gian");
        } else if (dateRange.start && dateRange.end) {
            if (dateRange.start.getTime() === dateRange.end.getTime()) {
                // Single day - always show date format
                setFilterLabel(dateRange.start.toLocaleDateString('vi-VN'));
            } else {
                // Date range - show both dates
                setFilterLabel(`${dateRange.start.toLocaleDateString('vi-VN')} - ${dateRange.end.toLocaleDateString('vi-VN')}`);
            }
        } else if (dateRange.start) {
            setFilterLabel(dateRange.start.toLocaleDateString('vi-VN'));
        }
    };

    const {
        currentIndex,
        goToNext,
        goToPrevious,
        goToIndex
    } = useBannerCarousel(banners.length);

    const {
        isOpen,
        selectedTournamentId,
        closeRegistration,
        handleView,
        handleRegister
    } = useTournamentRegistration();

    return (
        <>
            <PageMeta
                title="Trang chủ - Arenium"
                description="Hệ thống quản lý giải đấu Liên Quân Mobile - Arenium. Khám phá và tham gia các giải đấu hấp dẫn."
            />
            <div className="min-h-screen flex flex-col items-center -mt-5 px-2">
                <div className="w-full max-w-[1920px] mx-auto">
                    {/* Banner Carousel */}
                    {false && banners.length > 0 && (
                        <BannerCarousel
                            banners={banners}
                            currentIndex={currentIndex}
                            onNext={goToNext}
                            onPrevious={goToPrevious}
                            onIndexChange={goToIndex}
                        />
                    )}

                    {/* Filters Section */}
                    <div className="w-full flex justify-end mb-6 sm:mb-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <FilterDropdown
                                icon={
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                }
                                label=""
                            >
                                <DatePickerFilter onDateChange={handleDateFilterChange} />
                            </FilterDropdown>

                            <FilterDropdown
                                icon={
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                                    </svg>
                                }
                                label=""
                            >
                                <LocationFilter
                                    seasons={seasons}
                                    onFilterChange={(filters) => {
                                        setLocationFilter({
                                            locations: filters.locations,
                                            isFree: filters.isFree,
                                            statuses: filters.statuses
                                        });
                                        setSelectedSeasonId(filters.seasonId);
                                        console.log('Filters applied:', filters);
                                    }}
                                />
                            </FilterDropdown>
                        </div>
                    </div>

                    {/* Ongoing Tournaments Section */}
                    <TournamentSection
                        title="Giải đấu đang diễn ra"
                        tournaments={filteredOngoingTournaments}
                        isLoading={isLoading}
                        error={error}
                        emptyMessage={dateFilter.start || dateFilter.end
                            ? "Không có giải đấu nào trong khoảng thời gian này"
                            : "Hiện chưa có giải đấu nào đang diễn ra"}
                        onView={handleView}
                        onRegister={handleRegister}
                    />

                    {/* Upcoming Tournaments Section */}
                    <TournamentSection
                        title="Giải đấu sắp mở đăng ký"
                        tournaments={filteredUpcomingTournaments}
                        isLoading={isLoading}
                        error={error}
                        emptyMessage={dateFilter.start || dateFilter.end
                            ? "Không có giải đấu nào trong khoảng thời gian này"
                            : "Hiện chưa có giải đấu nào sắp mở đăng ký"}
                        onView={handleView}
                        onRegister={handleRegister}
                    />

                    {/* Finished Tournaments Section */}
                    <TournamentSection
                        title="Giải đấu đã kết thúc"
                        tournaments={filteredFinishedTournaments}
                        isLoading={isLoading}
                        error={error}
                        emptyMessage={dateFilter.start || dateFilter.end
                            ? "Không có giải đấu nào trong khoảng thời gian này"
                            : "Chưa có giải đấu nào đã kết thúc"}
                        onView={handleView}
                    />

                    {/* Registration Modal */}
                    <TournamentRegistrationModal
                        isOpen={isOpen}
                        onClose={closeRegistration}
                        tournamentId={selectedTournamentId ?? 0}
                    />
                </div>
            </div>
        </>
    );
};

export default Homepage;
