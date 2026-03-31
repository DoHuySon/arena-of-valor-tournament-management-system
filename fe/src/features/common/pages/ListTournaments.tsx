import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router";
import { discoverAPI, RecommendedTournament } from "../../../api/discoverAPI";
import PageMeta from "../../../components/common/PageMeta";

const ListTournaments = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const location = searchParams.get("location") || "";
    const [tournaments, setTournaments] = useState<RecommendedTournament[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const fetchTournaments = async () => {
            setIsLoading(true);
            try {
                if (location) {
                    const data = await discoverAPI.getTournamentsByLocation(location, 50);
                    setTournaments(data);
                } else {
                    // Nếu không có location, lấy recommendations chung
                    const data = await discoverAPI.getRecommendations(undefined, 50);
                    setTournaments(data);
                }
            } catch (error) {
                console.error("Error fetching tournaments:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchTournaments();
    }, [location]);

    return (
        <>
            <PageMeta
                title={location ? `Giải đấu tại ${location} - Arenium` : "Danh sách giải đấu - Arenium"}
                description={location ? `Khám phá các giải đấu tại ${location}` : "Danh sách tất cả giải đấu"}
            />
            <div className="min-h-screen py-8 px-4">
                <div className="max-w-6xl mx-auto">
                    <h1 className="text-3xl font-bold text-white mb-2">
                        {location ? `Giải đấu tại ${location}` : "Danh sách giải đấu"}
                    </h1>
                    <p className="text-white/70 mb-8">
                        {location 
                            ? `Tìm thấy ${tournaments.length} giải đấu` 
                            : `Tổng cộng ${tournaments.length} giải đấu`
                        }
                    </p>

                    {isLoading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="w-12 h-12 animate-spin rounded-full border-4 border-white/20 border-t-purple-500"></div>
                        </div>
                    ) : tournaments.length === 0 ? (
                        <div className="text-center py-20">
                            <svg
                                className="w-20 h-20 mx-auto mb-4 text-white/20"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                />
                            </svg>
                            <h2 className="text-xl font-semibold text-white/80 mb-2">
                                Không tìm thấy giải đấu
                            </h2>
                            <p className="text-white/60 mb-6">
                                {location 
                                    ? `Hiện chưa có giải đấu nào tại ${location}` 
                                    : "Chưa có giải đấu nào"
                                }
                            </p>
                            <button
                                onClick={() => navigate("/homepage")}
                                className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors"
                            >
                                Về trang chủ
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {tournaments.map((tournament) => {
                                const getStatusConfig = (status?: string) => {
                                    switch (status) {
                                        case 'UPCOMING':
                                            return { label: 'Sắp mở đăng ký', textColor: 'text-blue-400', dotColor: 'bg-blue-400' };
                                        case 'REGISTRATION_OPEN':
                                            return { label: 'Đang mở đăng ký', textColor: 'text-green-400', dotColor: 'bg-green-400' };
                                        case 'REGISTRATION_CLOSE':
                                            return { label: 'Đã đóng đăng ký', textColor: 'text-orange-400', dotColor: 'bg-orange-400' };
                                        case 'ONGOING':
                                            return { label: 'Đang thi đấu', textColor: 'text-yellow-400', dotColor: 'bg-yellow-400' };
                                        case 'FINISHED':
                                            return { label: 'Đã kết thúc', textColor: 'text-gray-400', dotColor: 'bg-gray-400' };
                                        default:
                                            return { label: 'Không xác định', textColor: 'text-gray-400', dotColor: 'bg-gray-400' };
                                    }
                                };

                                const statusConfig = getStatusConfig(tournament.status);

                                return (
                                    <div
                                        key={tournament.id}
                                        onClick={() => navigate(`/tournaments/${tournament.id}`)}
                                        className="bg-white/10 border border-white/20 rounded-2xl shadow-xl backdrop-blur-xl p-3 sm:p-4 lg:p-5 flex flex-col w-full cursor-pointer hover:bg-white/[0.15] transition-all relative"
                                    >
                                        {/* Free Badge - Top Left Corner of Card */}
                                        {tournament.registrationFee === 0 && (
                                            <div className="absolute -top-2 -left-2 z-30">
                                                <div className="relative">
                                                    {/* Animated Starburst background */}
                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                        <svg className="w-18 h-18 text-green-500 animate-[ping_1.5s_ease-in-out_infinite]" viewBox="0 0 100 100">
                                                            <path fill="currentColor" d="M50,10 L54,40 L80,35 L60,55 L85,70 L55,65 L50,90 L45,65 L15,70 L40,55 L20,35 L46,40 Z" />
                                                        </svg>
                                                    </div>
                                                    {/* Main starburst */}
                                                    <div className="relative flex items-center justify-center">
                                                        <svg className="w-18 h-18 text-green-600 animate-[pulse_1s_ease-in-out_infinite]" viewBox="0 0 100 100">
                                                            <path fill="currentColor" d="M50,10 L54,40 L80,35 L60,55 L85,70 L55,65 L50,90 L45,65 L15,70 L40,55 L20,35 L46,40 Z" />
                                                        </svg>
                                                    </div>
                                                    {/* FREE text */}
                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                        <span className="text-white font-black text-[11px] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] tracking-tight">FREE</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Banner Image */}
                                        <div className="w-full h-24 sm:h-28 md:h-32 lg:h-36 bg-gray-200 rounded-xl flex items-center justify-center mb-2 overflow-hidden">
                                            {tournament.bannerUrl ? (
                                                <img 
                                                    src={tournament.bannerUrl} 
                                                    alt={tournament.title} 
                                                    className="w-full h-full object-cover" 
                                                />
                                            ) : (
                                                <svg width="64" height="64" fill="none" viewBox="0 0 64 64">
                                                    <rect width="64" height="64" rx="16" fill="#e5e7eb" />
                                                    <circle cx="32" cy="32" r="14" fill="#cbd5e1" />
                                                    <circle cx="48" cy="20" r="6" fill="#cbd5e1" />
                                                </svg>
                                            )}
                                        </div>

                                        <div className="w-full text-left">
                                            {/* Title */}
                                            <h4 className="text-sm sm:text-base lg:text-lg font-semibold text-white mb-2 sm:mb-3 line-clamp-2">
                                                {tournament.title}
                                            </h4>

                                            {/* Location */}
                                            <div className="flex items-center text-xs sm:text-sm text-gray-300 mb-2">
                                                <svg className="w-4 h-4 mr-1 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                                <span className="truncate">{tournament.competitionLocation || "Online"}</span>
                                            </div>

                                            {/* Registration Fee */}
                                            <div className="flex items-center text-xs sm:text-sm text-gray-300 mb-2">
                                                <svg className="w-4 h-4 mr-1 sm:mr-2 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                                    <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                                                </svg>
                                                <span className="truncate">
                                                    {tournament.registrationFee === 0 
                                                        ? "Miễn phí" 
                                                        : `${tournament.registrationFee?.toLocaleString("vi-VN")} VNĐ`
                                                    }
                                                </span>
                                            </div>

                                            {/* Date Range */}
                                            <div className="flex items-center text-xs sm:text-sm text-gray-300 mb-2">
                                                <span className="mr-1 sm:mr-2">📅</span>
                                                <span className="truncate">
                                                    {new Date(tournament.registrationOpenDate).toLocaleDateString("vi-VN")} - {new Date(tournament.endDate).toLocaleDateString("vi-VN")}
                                                </span>
                                            </div>

                                            {/* Status with pulse animation */}
                                            <div className="flex items-center gap-2 mb-0 animate-pulse">
                                                <span className={`w-2 h-2 rounded-full ${statusConfig.dotColor}`}></span>
                                                <span className={`text-xs sm:text-sm font-medium ${statusConfig.textColor}`}>
                                                    {statusConfig.label}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default ListTournaments;
