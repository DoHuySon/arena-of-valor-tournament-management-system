import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { favoriteTournamentAPI, TournamentWishlistDTO } from "../../../api/favoriteTournamentAPI";
import { toast } from "react-toastify";
import FavoriteIcon from "@mui/icons-material/Favorite";
import HeartBrokenIcon from "@mui/icons-material/HeartBroken";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PeopleIcon from "@mui/icons-material/People";

export default function FavouriteTab() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [favorites, setFavorites] = useState<TournamentWishlistDTO[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [removingId, setRemovingId] = useState<number | null>(null);

    useEffect(() => {
        fetchFavorites();
    }, [user?.id]);

    const fetchFavorites = async () => {
        if (!user?.id) return;

        try {
            setIsLoading(true);
            const data = await favoriteTournamentAPI.getUserFavorites(Number(user.id));
            setFavorites(data);
        } catch (error: any) {
            console.error("Error fetching favorites:", error);
            toast.error("Không thể tải danh sách giải đấu quan tâm");
        } finally {
            setIsLoading(false);
        }
    };

    const handleRemoveFavorite = async (tournamentId: number) => {
        if (!user?.id) return;

        setRemovingId(tournamentId);
        try {
            await favoriteTournamentAPI.removeFavorite(Number(user.id), tournamentId);
            setFavorites(favorites.filter(f => f.tournamentId !== tournamentId));
            toast.success("Đã bỏ quan tâm giải đấu");
        } catch (error: any) {
            console.error("Error removing favorite:", error);
            toast.error("Không thể bỏ quan tâm");
        } finally {
            setRemovingId(null);
        }
    };

    const handleViewTournament = (tournamentId: number) => {
        navigate(`/tournaments/${tournamentId}`);
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };

    const formatCurrency = (amount?: number) => {
        if (!amount || amount === 0) return "Miễn phí";
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    const getStatusBadge = (status: string) => {
        const statusConfig = {
            'UPCOMING': { label: 'Sắp mở đăng ký', color: 'bg-brand-accent-soft text-brand-accent border-brand-accent' },
            'REGISTRATION_OPEN': { label: 'Đang mở đăng ký', color: 'bg-success-500/20 text-success-400 border-success-400' },
            'REGISTRATION_CLOSE': { label: 'Đóng đăng ký', color: 'bg-warning-500/20 text-warning-400 border-warning-400' },
            'ONGOING': { label: 'Đang thi đấu', color: 'bg-warning-500/20 text-warning-400 border-warning-400' },
            'FINISHED': { label: 'Đã kết thúc', color: 'bg-brand-surface-soft text-brand-text-muted border-theme' },
        };
        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.UPCOMING;
        return (
            <span className={`px-3 py-1 rounded-theme text-xs font-medium border ${config.color}`}>
                {config.label}
            </span>
        );
    };

    if (isLoading) {
        return (
            <div className="p-6 bg-brand-surface border border-theme rounded-theme shadow-theme-md">
                <h3 className="text-xl font-bold text-brand-text-main mb-6 flex items-center gap-2">
                    <FavoriteIcon className="text-red-500" />
                    Giải đấu quan tâm
                </h3>
                <div className="text-center py-12">
                    <div className="w-8 h-8 border-4 border-brand-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-brand-text-muted mt-4">Đang tải...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 bg-brand-surface border border-theme rounded-theme shadow-theme-md transition-shadow duration-300">
            <h3 className="text-xl font-bold text-brand-text-main mb-6 flex items-center gap-2">
                <FavoriteIcon className="text-red-500" />
                Giải đấu quan tâm ({favorites.length})
            </h3>

            {favorites.length === 0 ? (
                <div className="text-center py-12">
                    <FavoriteIcon className="text-brand-text-muted text-5xl mb-4" />
                    <p className="text-brand-text-muted mb-2">Chưa có giải đấu nào trong danh sách quan tâm</p>
                    <p className="text-brand-text-muted text-sm">Khám phá và thêm các giải đấu yêu thích của bạn</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {favorites.map((tournament) => (
                        <div
                            key={tournament.id}
                            className="bg-brand-surface-soft border border-theme rounded-theme p-3 hover:bg-brand-surface hover:border-brand-accent/50 transition-all group cursor-pointer"
                            onClick={() => handleViewTournament(tournament.tournamentId)}
                        >
                            <div className="flex flex-col gap-2">
                                {/* Banner Image */}
                                <div className="w-full h-32 rounded-theme overflow-hidden bg-brand-surface">
                                    {tournament.tournamentBannerUrl ? (
                                        <img
                                            src={tournament.tournamentBannerUrl}
                                            alt={tournament.tournamentTitle}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-brand-text-muted">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                    )}
                                </div>

                                {/* Tournament Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2 -mb-2">
                                        <h4 className="text-brand-text-main font-semibold text-base group-hover:text-brand-accent transition-colors line-clamp-2">
                                            {tournament.tournamentTitle}
                                        </h4>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleRemoveFavorite(tournament.tournamentId);
                                            }}
                                            disabled={removingId === tournament.tournamentId}
                                            className="p-1.5 text-error-400 hover:text-error-300 hover:bg-error-500/10 rounded-theme transition-colors disabled:opacity-50 flex-shrink-0"
                                            title="Bỏ quan tâm"
                                        >
                                            {removingId === tournament.tournamentId ? (
                                                <div className="w-4 h-4 border-2 border-error-400 border-t-transparent rounded-full animate-spin"></div>
                                            ) : (
                                                <HeartBrokenIcon sx={{ fontSize: 18 }} />
                                            )}
                                        </button>
                                    </div>
                                    
                                    <div className="mb-2">
                                        {getStatusBadge(tournament.status)}
                                    </div>

                                    <div className="space-y-1 text-sm text-brand-text-muted">
                                        <div className="flex items-center gap-2">
                                            <CalendarTodayIcon className="text-brand-accent" sx={{ fontSize: 16 }} />
                                            <span>{formatDate(tournament.registrationOpenDate)} - {formatDate(tournament.endDate)}</span>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <LocationOnIcon className="text-brand-accent" sx={{ fontSize: 16 }} />
                                            <span className="line-clamp-1">{tournament.competitionLocation || "Chưa xác định"}</span>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            <div className="flex items-center gap-2">
                                                <PeopleIcon className="text-brand-accent" sx={{ fontSize: 16 }} />
                                                <span>{tournament.registeredTeamsCount || 0}/{tournament.numberOfTeam} đội</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-success-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span className="font-medium text-success-400">{formatCurrency(tournament.registrationFee)}</span>
                                            </div>
                                        </div>

                                        {tournament.totalPrize && tournament.totalPrize > 0 && (
                                            <div className="text-warning-400 font-semibold">
                                                🏆 Tổng giải thưởng: {formatCurrency(tournament.totalPrize)}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}