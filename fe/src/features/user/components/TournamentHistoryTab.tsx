import { useEffect, useState } from "react";
import { BsArrowRight, BsAward, BsCalendar3, BsChevronDown, BsChevronUp, BsClockHistory, BsCurrencyDollar, BsEnvelope, BsPeople, BsTrophy } from "react-icons/bs";
import { FaCheckCircle, FaCrown, FaGamepad, FaHourglassHalf, FaTimesCircle, FaUser } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import userService from "../services/userService";

interface TournamentParticipation {
    registrationId: number;
    tournamentId: number;
    tournamentTitle: string;
    tournamentBanner: string | null;
    tournamentStartDate: string;
    tournamentEndDate: string;
    tournamentStatus: string;
    teamName: string;
    teamLogoUrl: string | null;
    teamId: number;
    registrationDate: string;
    registrationStatus: string;
    registrationFee: number;
    rosterCount: number;
    achievement: string | null; // Ranking for finished tournaments
}

interface RosterMember {
    id: number;
    userId: number;
    userName: string;
    userEmail: string;
    userAvatar: string | null;
    realName: string;
    gameId: string;
    position: string;
    role: string; // LEADER or MEMBER
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
    REGISTRATION_OPEN: { label: "Mở đăng ký", color: "text-green-400", icon: <FaCheckCircle className="w-3 h-3" /> },
    REGISTRATION_CLOSE: { label: "Đóng đăng ký", color: "text-yellow-400", icon: <FaHourglassHalf className="w-3 h-3" /> },
    ONGOING: { label: "Đang thi đấu", color: "text-blue-400", icon: <FaGamepad className="w-3 h-3" /> },
    FINISHED: { label: "Kết thúc", color: "text-slate-400", icon: <FaCheckCircle className="w-3 h-3" /> },
    CANCELLED: { label: "Đã hủy", color: "text-red-400", icon: <FaTimesCircle className="w-3 h-3" /> },
};

export default function TournamentHistoryTab() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [tournaments, setTournaments] = useState<TournamentParticipation[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<"ongoing" | "finished">("ongoing");
    const [expandedId, setExpandedId] = useState<number | null>(null);
    const [rosterData, setRosterData] = useState<Record<number, RosterMember[]>>({});
    const [loadingRoster, setLoadingRoster] = useState<number | null>(null);

    useEffect(() => {
        fetchTournaments();
    }, [user]);

    const fetchTournaments = async () => {
        if (!user?.id) return;
        setLoading(true);
        try {
            const res = await userService.getUserTournamentParticipations(Number(user.id));
            if (res?.data) {
                setTournaments(res.data);
            }
        } catch (error) {
            console.error("Error fetching tournament participations:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchRoster = async (registrationId: number) => {
        if (rosterData[registrationId]) return; // Already loaded
        setLoadingRoster(registrationId);
        try {
            const res = await userService.getRosterByRegistration(registrationId);
            if (res?.data?.data) {
                setRosterData(prev => ({ ...prev, [registrationId]: res.data.data }));
            }
        } catch (error) {
            console.error("Error fetching roster:", error);
        } finally {
            setLoadingRoster(null);
        }
    };

    const handleToggleExpand = (e: React.MouseEvent, registrationId: number) => {
        e.stopPropagation();
        if (expandedId === registrationId) {
            setExpandedId(null);
        } else {
            setExpandedId(registrationId);
            fetchRoster(registrationId);
        }
    };

    // Split tournaments into ongoing and finished
    const ongoingTournaments = tournaments.filter(t =>
        ["REGISTRATION_OPEN", "REGISTRATION_CLOSE", "ONGOING"].includes(t.tournamentStatus)
    );
    const finishedTournaments = tournaments.filter(t =>
        ["FINISHED", "CANCELLED"].includes(t.tournamentStatus)
    );

    const currentList = activeTab === "ongoing" ? ongoingTournaments : finishedTournaments;

    const formatDate = (dateStr: string) => {
        if (!dateStr) return "";
        const date = new Date(dateStr);
        return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
    };

    const formatMoney = (amount: number | null) => {
        if (!amount) return "Miễn phí";
        return amount.toLocaleString("vi-VN") + "đ";
    };

    const handleViewTournament = (tournamentId: number) => {
        navigate(`/tournaments/${tournamentId}`);
    };

    return (
        <div className="flex-1 bg-brand-surface border border-theme rounded-theme flex flex-col overflow-hidden shadow-theme-lg">
            {/* Header */}
            <header className="h-16 shrink-0 border-b border-theme flex items-center justify-between px-6 bg-brand-surface-soft">
                <h1 className="font-header text-xl text-brand-text-main tracking-wide uppercase flex items-center gap-2">
                    <BsTrophy className="text-brand-accent" /> Giải đấu tham gia
                </h1>

                {/* Tabs inline */}
                <div className="flex items-center gap-1 p-1 rounded-lg bg-brand-surface border border-theme">
                    <button
                        onClick={() => setActiveTab("ongoing")}
                        className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === "ongoing"
                            ? "bg-brand-accent text-brand-text-main"
                            : "text-brand-text-muted hover:text-brand-text-main"
                            }`}
                    >
                        <FaGamepad className="w-3 h-3" /> Đang tham gia
                        <span className="bg-brand-bg-main/30 px-1 rounded text-[10px]">{ongoingTournaments.length}</span>
                    </button>
                    <button
                        onClick={() => setActiveTab("finished")}
                        className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${activeTab === "finished"
                            ? "bg-brand-accent text-brand-text-main"
                            : "text-brand-text-muted hover:text-brand-text-main"
                            }`}
                    >
                        <BsClockHistory className="w-3 h-3" /> Đã kết thúc
                        <span className="bg-brand-bg-main/30 px-1 rounded text-[10px]">{finishedTournaments.length}</span>
                    </button>
                </div>
            </header>

            {/* Content */}
            <div className="flex-1 overflow-y-auto custom-scroll p-4">
                {loading ? (
                    <div className="flex items-center justify-center h-40">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-accent" />
                    </div>
                ) : currentList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-center">
                        <BsTrophy className="w-10 h-10 text-brand-text-muted/30 mb-2" />
                        <p className="text-brand-text-muted text-sm">
                            {activeTab === "ongoing"
                                ? "Bạn chưa tham gia giải đấu nào"
                                : "Chưa có giải đấu đã hoàn thành"}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {currentList.map((tournament) => {
                            const statusConfig = STATUS_CONFIG[tournament.tournamentStatus] || STATUS_CONFIG.ONGOING;
                            const isExpanded = expandedId === tournament.registrationId;
                            const roster = rosterData[tournament.registrationId] || [];

                            return (
                                <div key={tournament.registrationId} className="bg-brand-surface-soft border border-theme hover:border-brand-accent/50 rounded-xl transition-all overflow-hidden">
                                    {/* Main Row */}
                                    <div
                                        onClick={() => handleViewTournament(tournament.tournamentId)}
                                        className="group flex items-center gap-4 p-3 cursor-pointer hover:bg-brand-surface transition-colors"
                                    >
                                        {/* Team Logo */}
                                        <div className="shrink-0">
                                            {tournament.teamLogoUrl ? (
                                                <img
                                                    src={tournament.teamLogoUrl}
                                                    alt={tournament.teamName}
                                                    className="w-10 h-10 rounded-lg object-cover border border-theme"
                                                />
                                            ) : (
                                                <div className="w-10 h-10 rounded-lg bg-brand-accent/20 flex items-center justify-center border border-theme">
                                                    <BsPeople className="w-5 h-5 text-brand-accent" />
                                                </div>
                                            )}
                                        </div>

                                        {/* Main Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="font-bold text-brand-text-main text-sm truncate group-hover:text-brand-accent transition-colors">
                                                    {tournament.tournamentTitle}
                                                </h3>
                                                <span className={`shrink-0 flex items-center gap-1 text-[10px] font-medium ${statusConfig.color}`}>
                                                    {statusConfig.icon} {statusConfig.label}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3 text-xs text-brand-text-muted">
                                                <span className="flex items-center gap-1">
                                                    <BsPeople className="w-3 h-3" /> {tournament.teamName}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <BsCalendar3 className="w-3 h-3" />
                                                    {formatDate(tournament.tournamentStartDate)} - {formatDate(tournament.tournamentEndDate)}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <BsCurrencyDollar className="w-3 h-3" /> {formatMoney(tournament.registrationFee)}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Achievement Badge (for finished tournaments) */}
                                        {tournament.achievement && (
                                            <div className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-yellow-500/20 to-amber-500/20 border border-yellow-500/30">
                                                <BsAward className="w-4 h-4 text-yellow-400" />
                                                <span className="text-xs font-bold text-yellow-400">
                                                    {tournament.achievement}
                                                </span>
                                            </div>
                                        )}

                                        {/* Expand Button */}
                                        <button
                                            onClick={(e) => handleToggleExpand(e, tournament.registrationId)}
                                            className="shrink-0 p-2 rounded-lg hover:bg-brand-surface transition-colors text-brand-text-muted hover:text-brand-accent"
                                            title="Xem thành viên"
                                        >
                                            {loadingRoster === tournament.registrationId ? (
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-brand-accent" />
                                            ) : isExpanded ? (
                                                <BsChevronUp className="w-4 h-4" />
                                            ) : (
                                                <BsChevronDown className="w-4 h-4" />
                                            )}
                                        </button>

                                        {/* Arrow */}
                                        <BsArrowRight className="shrink-0 w-4 h-4 text-brand-text-muted group-hover:text-brand-accent group-hover:translate-x-1 transition-all" />
                                    </div>

                                    {/* Expanded Roster Members */}
                                    {isExpanded && (
                                        <div className="border-t border-theme bg-brand-surface/50 p-3">
                                            <div className="text-xs font-bold text-brand-text-muted mb-2 flex items-center gap-1">
                                                <BsPeople className="w-3 h-3" /> Thành viên ({roster.length})
                                            </div>
                                            {roster.length === 0 ? (
                                                <div className="text-xs text-brand-text-muted text-center py-2">
                                                    Đang tải...
                                                </div>
                                            ) : (
                                                <div className="grid gap-2">
                                                    {roster.map((member) => (
                                                        <div
                                                            key={member.id}
                                                            className="flex items-center gap-3 p-2 rounded-lg bg-brand-surface-soft"
                                                        >
                                                            {/* Avatar */}
                                                            {member.userAvatar ? (
                                                                <img
                                                                    src={member.userAvatar}
                                                                    alt={member.userName}
                                                                    className="w-8 h-8 rounded-full object-cover border border-theme"
                                                                />
                                                            ) : (
                                                                <div className="w-8 h-8 rounded-full bg-brand-accent/20 flex items-center justify-center">
                                                                    <FaUser className="w-3 h-3 text-brand-accent" />
                                                                </div>
                                                            )}

                                                            {/* Member Info */}
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-sm font-medium text-brand-text-main truncate">
                                                                        {member.realName || member.userName}
                                                                    </span>
                                                                    {member.role === "LEADER" && (
                                                                        <span className="shrink-0 flex items-center gap-1 text-[10px] font-bold text-yellow-400 bg-yellow-500/10 px-1.5 py-0.5 rounded">
                                                                            <FaCrown className="w-2.5 h-2.5" /> Leader
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="flex items-center gap-2 text-[11px] text-brand-text-muted">
                                                                    <span className="flex items-center gap-1">
                                                                        <BsEnvelope className="w-3 h-3" /> {member.userEmail}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
