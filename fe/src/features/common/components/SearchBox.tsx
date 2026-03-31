import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router";
import { discoverAPI, DiscoverLocation, RecommendedTournament } from "../../../api/discoverAPI";
import { useAuth } from "../../../context/AuthContext";

const SearchBox: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeTab, setActiveTab] = useState<"category" | "location">("category");
    const [locations, setLocations] = useState<DiscoverLocation[]>([]);
    const [recommendations, setRecommendations] = useState<RecommendedTournament[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const searchRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const navigate = useNavigate();
    const { user } = useAuth();

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setIsExpanded(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Load data when dropdown opens
    useEffect(() => {
        const loadDiscoverData = async () => {
            if (!isOpen) return;
            
            setIsLoading(true);
            try {
                console.log("Loading discover data, user:", user);
                
                // Load locations (không phụ thuộc vào user)
                const locationsData = await discoverAPI.getLocations();
                console.log("Locations loaded:", locationsData);
                setLocations(locationsData);

                // Load recommendations
                // Nếu đã đăng nhập: gợi ý dựa trên profile (userId = number)
                // Nếu chưa đăng nhập: hiển thị tất cả giải đấu phổ biến (userId = undefined)
                const userId = user?.id ? Number(user.id) : undefined;
                console.log("Fetching recommendations with userId:", userId);
                const recommendationsData = await discoverAPI.getRecommendations(userId, 20);
                console.log("Recommendations loaded:", recommendationsData);
                setRecommendations(recommendationsData);
            } catch (error) {
                console.error("Error loading discover data:", error);
                // Set empty arrays on error để không bị stuck ở loading
                setLocations([]);
                setRecommendations([]);
            } finally {
                setIsLoading(false);
            }
        };

        loadDiscoverData();
    }, [isOpen, user]); // Thêm lại user để reload khi login/logout

    const handleFocus = () => {
        setIsOpen(true);
    };

    const handleExpand = () => {
        setIsExpanded(true);
        setIsOpen(true);
        // focus after expand
        requestAnimationFrame(() => inputRef.current?.focus());
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
            setIsOpen(false);
            setIsExpanded(false);
        }
    };

    const handleLocationClick = (location: string) => {
        navigate(`/tournaments?location=${encodeURIComponent(location)}`);
        setIsOpen(false);
        setIsExpanded(false);
    };

    const handleTournamentClick = (tournamentId: number) => {
        navigate(`/tournaments/${tournamentId}`);
        setIsOpen(false);
        setIsExpanded(false);
    };

    // Filter recommendations based on search query
    const filteredRecommendations = recommendations.filter(tournament => {
        const query = searchQuery.toLowerCase().trim();
        if (!query) return true;
        return (
            tournament.title.toLowerCase().includes(query) ||
            (tournament.competitionLocation && tournament.competitionLocation.toLowerCase().includes(query))
        );
    });

    // Filter locations based on search query
    const filteredLocations = locations.filter(location => {
        const query = searchQuery.toLowerCase().trim();
        if (!query) return true;
        return location.location.toLowerCase().includes(query);
    });

    return (
        <div ref={searchRef} className={`relative ${isExpanded ? "w-full max-w-2xl" : "w-auto"}`}>
            {!isExpanded && (
                <button
                    type="button"
                    onClick={handleExpand}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-theme border-theme border-brand-border-subtle bg-brand-surface-soft/70 text-sm text-brand-text-main hover:border-brand-accent/60 transition-all"
                >
                    <svg
                        className="w-4 h-4 text-brand-text-muted"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                    </svg>
                    <span className="hidden sm:inline">Tìm kiếm</span>
                </button>
            )}

            {isExpanded && (
                <form onSubmit={handleSearch} className="relative">
                    <input
                        ref={inputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onFocus={handleFocus}
                        placeholder="Tìm kiếm giải đấu, địa điểm tổ chức..."
                        className="input-theme w-full px-4 py-2.5 pl-10 pr-4 text-sm placeholder:text-brand-text-muted backdrop-blur-sm"
                    />
                    <svg
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-text-muted"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                    </svg>
                </form>
            )}

            {/* Dropdown */}
            {isOpen && isExpanded && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-brand-surface rounded-theme shadow-theme-xl border-theme border-brand-border-subtle overflow-hidden z-50">
                    {/* Tabs */}
                    <div className="flex border-b border-white/10">
                        <button
                            onClick={() => setActiveTab("category")}
                            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                                activeTab === "category"
                                    ? "text-white bg-white/5 border-b-2 border-purple-500"
                                    : "text-white/60 hover:text-white/80 hover:bg-white/5"
                            }`}
                        >
                            Gợi ý giải đấu dành cho bạn
                        </button>
                        <button
                            onClick={() => setActiveTab("location")}
                            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                                activeTab === "location"
                                    ? "text-white bg-white/5 border-b-2 border-purple-500"
                                    : "text-white/60 hover:text-white/80 hover:bg-white/5"
                            }`}
                        >
                            Giải đấu phân theo địa điểm tổ chức
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-4">
                        {isLoading ? (
                            <div className="flex items-center justify-center py-8">
                                <div className="w-8 h-8 animate-spin rounded-full border-2 border-white/20 border-t-purple-500"></div>
                            </div>
                        ) : activeTab === "category" ? (
                            <>
                                {/* Recommendations - Gợi ý dành cho bạn */}
                                <div>
                                    {filteredRecommendations.length === 0 ? (
                                        <p className="text-white/50 text-sm text-center py-4">
                                            {searchQuery.trim() ? "Không tìm thấy giải đấu phù hợp" : "Chưa có giải đấu phù hợp"}
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-2 max-h-[280px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/30 scrollbar-track-white/5 hover:scrollbar-thumb-white/50">
                                            {filteredRecommendations.map((tournament) => (
                                                <button
                                                    key={tournament.id}
                                                    onClick={() => handleTournamentClick(tournament.id)}
                                                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-white/5 transition-colors text-left"
                                                >
                                                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex-shrink-0 overflow-hidden">
                                                        {tournament.bannerUrl ? (
                                                            <img
                                                                src={tournament.bannerUrl}
                                                                alt={tournament.title}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-2xl">
                                                                🏆
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-white text-xs font-medium truncate">
                                                            {tournament.title}
                                                        </p>
                                                        <p className="text-white/50 text-[10px] truncate">
                                                            {tournament.competitionLocation || "Online"}
                                                        </p>
                                                        <p className={`text-[10px] truncate ${
                                                            tournament.status === "UPCOMING" 
                                                                ? "text-blue-400" 
                                                                : tournament.status === "REGISTRATION_OPEN"
                                                                ? "text-green-400"
                                                                : tournament.status === "ONGOING"
                                                                ? "text-yellow-400"
                                                                : tournament.status === "COMPLETED"
                                                                ? "text-gray-400"
                                                                : "text-red-400"
                                                        }`}>
                                                            {tournament.status === "UPCOMING" && "Sắp mở đăng ký"}
                                                            {tournament.status === "REGISTRATION_OPEN" && "Đang mở đăng ký"}
                                                            {tournament.status === "ONGOING" && "Đang thi đấu"}
                                                            {tournament.status === "COMPLETED" && "Đã kết thúc"}
                                                            {tournament.status === "CANCELLED" && "Đã hủy"}
                                                        </p>
                                                        {tournament.matchReasons.length > 0 && (
                                                            <p className="text-green-400 text-[10px] mt-0.5">
                                                                {tournament.matchReasons.includes("matches_gender") && "Phù hợp giới tính "}
                                                                {tournament.matchReasons.includes("suitable_age") && "Phù hợp tuổi"}
                                                            </p>
                                                        )}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <>
                                {/* Locations */}
                                <div>
                                    {filteredLocations.length === 0 ? (
                                        <p className="text-white/50 text-sm text-center py-4">
                                            {searchQuery.trim() ? "Không tìm thấy địa điểm phù hợp" : "Chưa có địa điểm nào"}
                                        </p>
                                    ) : (
                                        <div className="space-y-2 max-h-[260px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/30 scrollbar-track-white/5 hover:scrollbar-thumb-white/50">
                                            {filteredLocations.map((location, index) => (
                                                <button
                                                    key={index}
                                                    onClick={() => handleLocationClick(location.location)}
                                                    className="w-full flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-white/5 transition-colors text-left"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <svg
                                                            className="w-4 h-4 text-purple-400 flex-shrink-0"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                                            />
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                                            />
                                                        </svg>
                                                        <span className="text-white text-sm">{location.location}</span>
                                                    </div>
                                                    <span className="text-white/50 text-xs">
                                                        {location.tournamentCount} giải
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SearchBox;
