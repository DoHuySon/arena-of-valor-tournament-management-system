import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { FiCalendar, FiUsers, FiAlertCircle, FiChevronRight, FiExternalLink, FiFileText, FiClock, FiPlay } from "react-icons/fi";
import { GiTrophy } from "react-icons/gi";
import axiosInstance from "../../../api/axios";
import { useAuth } from "../../../context/AuthContext";
import { countPendingReportsForTournamentLeader } from "../../../api/reportAPI";
import type { Tournament, TournamentStatus, Season } from "../types/index";

// Status colors
const STATUS_COLORS: Record<TournamentStatus | string, string> = {
    PLANNING: "#6366f1",
    UPCOMING: "#8b5cf6",
    REGISTRATION_OPEN: "#22c55e",
    REGISTRATION_CLOSE: "#f59e0b",
    ONGOING: "#3b82f6",
    FINISHED: "#64748b",
    CANCELLED: "#ef4444",
};

const STATUS_LABELS: Record<TournamentStatus | string, string> = {
    PLANNING: "Lên kế hoạch",
    UPCOMING: "Sắp diễn ra",
    REGISTRATION_OPEN: "Mở đăng ký",
    REGISTRATION_CLOSE: "Đóng đăng ký",
    ONGOING: "Đang diễn ra",
    FINISHED: "Hoàn thành",
    CANCELLED: "Đã hủy",
};

interface GlobalMatch {
    matchId: number;
    scheduledTime: string;
    status: string;
    tournamentId: number;
    tournamentName: string;
    teamA?: { teamName: string };
    teamB?: { teamName: string };
    roundName?: string;
}

// Calculate days until a date
const getDaysUntil = (dateString: string): number => {
    const now = new Date();
    const target = new Date(dateString);
    const diff = target.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

// Calculate season status based on dates
const getSeasonStatus = (startDate: string, endDate: string): 'ACTIVE' | 'UPCOMING' | 'ENDED' => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (now < start) return 'UPCOMING';
    if (now > end) return 'ENDED';
    return 'ACTIVE';
};

// Get day name in Vietnamese
const getDayName = (date: Date): string => {
    const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    return days[date.getDay()];
};

const TournamentDashboard: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [allTournaments, setAllTournaments] = useState<Tournament[]>([]);
    const [seasons, setSeasons] = useState<Season[]>([]);
    const [upcomingMatches, setUpcomingMatches] = useState<GlobalMatch[]>([]);
    const [pendingReportsCount, setPendingReportsCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandedSeasons, setExpandedSeasons] = useState<Set<number>>(new Set());

    useEffect(() => {
        fetchData();
    }, [user?.id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            setError(null);

            // Fetch tournaments
            const tournamentsResponse = await axiosInstance.get('/api/tournaments/all');
            const tournamentsData = tournamentsResponse.data?.data || tournamentsResponse.data || [];
            setAllTournaments(Array.isArray(tournamentsData) ? tournamentsData : []);

            // Fetch seasons
            try {
                const seasonsResponse = await axiosInstance.get('/api/seasons');
                const seasonsData = seasonsResponse.data?.data || seasonsResponse.data || [];
                const sortedSeasons = Array.isArray(seasonsData)
                    ? seasonsData.sort((a: Season, b: Season) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
                    : [];
                setSeasons(sortedSeasons);
                // Auto-expand active seasons
                const activeSeasonIds = sortedSeasons
                    .filter((s: Season) => getSeasonStatus(s.startDate, s.endDate) === 'ACTIVE')
                    .map((s: Season) => s.id);
                if (activeSeasonIds.length > 0) {
                    setExpandedSeasons(new Set(activeSeasonIds));
                } else if (sortedSeasons.length > 0) {
                    setExpandedSeasons(new Set([sortedSeasons[0].id]));
                }
            } catch {
                setSeasons([]);
            }

            // Fetch upcoming matches - get all pending/running matches
            try {
                const matchesResponse = await axiosInstance.get('/api/matches/global', {
                    params: { status: 'pending,running,waiting' }
                });
                const matchesData = matchesResponse.data?.data || [];
                console.log('Global matches fetched:', matchesData.length);

                // Filter matches within next 7 days
                const now = new Date();
                const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
                const filtered = matchesData
                    .filter((m: GlobalMatch) => {
                        // Include matches with or without scheduledTime
                        if (!m.scheduledTime) return true; // Include unscheduled matches too
                        const matchDate = new Date(m.scheduledTime);
                        return matchDate >= now && matchDate <= weekLater;
                    })
                    .sort((a: GlobalMatch, b: GlobalMatch) => {
                        const timeA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : Infinity;
                        const timeB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : Infinity;
                        return timeA - timeB;
                    });
                console.log('Filtered upcoming matches:', filtered.length);
                setUpcomingMatches(filtered);
            } catch (err) {
                console.error('Error fetching matches:', err);
                setUpcomingMatches([]);
            }

            // Fetch pending reports count
            try {
                const reportsCount = await countPendingReportsForTournamentLeader();
                setPendingReportsCount(reportsCount || 0);
            } catch {
                setPendingReportsCount(0);
            }
        } catch (err: any) {
            console.error("Error fetching data:", err);
            setError("Không thể tải dữ liệu.");
        } finally {
            setLoading(false);
        }
    };

    // Filter by current user
    const myTournaments = useMemo(() => {
        if (!user?.id) return allTournaments;
        return allTournaments.filter(t =>
            t.createdByUserId === Number(user.id) || !t.createdByUserId
        );
    }, [allTournaments, user?.id]);

    // Group tournaments by season
    const tournamentsBySeason = useMemo(() => {
        const map = new Map<number, Tournament[]>();
        myTournaments.forEach(t => {
            const seasonId = t.seasonId || 0;
            if (!map.has(seasonId)) {
                map.set(seasonId, []);
            }
            map.get(seasonId)!.push(t);
        });
        const statusOrder: Record<string, number> = {
            ONGOING: 1, REGISTRATION_OPEN: 2, REGISTRATION_CLOSE: 3,
            PLANNING: 4, UPCOMING: 5, FINISHED: 6, CANCELLED: 7,
        };
        map.forEach((tournaments) => {
            tournaments.sort((a, b) => (statusOrder[a.status] || 10) - (statusOrder[b.status] || 10));
        });
        return map;
    }, [myTournaments]);

    // Filter matches for my tournaments
    const myUpcomingMatches = useMemo(() => {
        const myTournamentIds = myTournaments.map(t => t.id);
        return upcomingMatches.filter(m => myTournamentIds.includes(m.tournamentId));
    }, [upcomingMatches, myTournaments]);

    // Weekly matches chart data
    const weeklyMatchesData = useMemo(() => {
        const data: { day: string; date: string; matches: number; fullDate: Date }[] = [];
        const now = new Date();

        for (let i = 0; i < 7; i++) {
            const date = new Date(now);
            date.setDate(now.getDate() + i);
            const dateStr = date.toISOString().split('T')[0];

            const matchCount = myUpcomingMatches.filter(m => {
                if (!m.scheduledTime) return i === 0; // Unscheduled matches count as today
                const matchDate = new Date(m.scheduledTime).toISOString().split('T')[0];
                return matchDate === dateStr;
            }).length;

            data.push({
                day: i === 0 ? 'Hôm nay' : getDayName(date),
                date: `${date.getDate()}/${date.getMonth() + 1}`,
                matches: matchCount,
                fullDate: date
            });
        }
        return data;
    }, [myUpcomingMatches]);

    // Statistics
    const stats = useMemo(() => ({
        totalTournaments: myTournaments.length,
        registrationOpen: myTournaments.filter(t => t.status === 'REGISTRATION_OPEN').length,
        registrationClose: myTournaments.filter(t => t.status === 'REGISTRATION_CLOSE').length,
        ongoing: myTournaments.filter(t => t.status === 'ONGOING').length,
        finished: myTournaments.filter(t => t.status === 'FINISHED').length,
        totalTeams: myTournaments.reduce((sum, t) => sum + (t.registeredTeamsCount || 0), 0),
    }), [myTournaments]);

    // Pie chart data
    const statusDistribution = useMemo(() => {
        const counts: Record<string, number> = {};
        myTournaments.forEach(t => {
            counts[t.status] = (counts[t.status] || 0) + 1;
        });
        return Object.entries(counts)
            .filter(([_, count]) => count > 0)
            .map(([status, count]) => ({
                name: STATUS_LABELS[status] || status,
                value: count,
                color: STATUS_COLORS[status] || "#64748b",
            }));
    }, [myTournaments]);

    // Ongoing tournaments
    const ongoingTournaments = useMemo(() => {
        return myTournaments.filter(t => t.status === 'ONGOING');
    }, [myTournaments]);

    // Tournaments closing registration soon
    const closingSoonTournaments = useMemo(() => {
        return myTournaments
            .filter(t => {
                if (t.status !== 'REGISTRATION_OPEN') return false;
                if (!t.registrationCloseDate) return false;
                const daysLeft = getDaysUntil(t.registrationCloseDate);
                return daysLeft >= 0 && daysLeft <= 7;
            })
            .sort((a, b) => getDaysUntil(a.registrationCloseDate || '') - getDaysUntil(b.registrationCloseDate || ''));
    }, [myTournaments]);

    // Active season info
    const activeSeason = useMemo(() => {
        return seasons.find(s => getSeasonStatus(s.startDate, s.endDate) === 'ACTIVE');
    }, [seasons]);

    const toggleSeason = (seasonId: number) => {
        setExpandedSeasons(prev => {
            const newSet = new Set(prev);
            if (newSet.has(seasonId)) {
                newSet.delete(seasonId);
            } else {
                newSet.add(seasonId);
            }
            return newSet;
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-4 border-brand-accent border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-brand-text-muted text-sm">Đang tải...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-0 px-2 pb-2">
            <div className="mx-auto space-y-5 max-w-full">
                {/* Header */}
                <div>
                    <h1 className="text-xl md:text-2xl font-bold text-brand-text-main flex items-center gap-2">
                        <GiTrophy className="text-brand-accent" />
                        Bảng điều khiển
                    </h1>
                    <p className="text-brand-text-muted text-sm mt-0.5">
                        Xin chào, <span className="text-brand-accent font-medium">{user?.name || 'Tournament Leader'}</span>
                    </p>
                </div>

                {error && (
                    <div className="bg-error-500/10 border border-error-500/30 rounded-theme p-3 flex items-center gap-3">
                        <FiAlertCircle className="text-error-400" />
                        <p className="text-error-300 text-sm flex-1">{error}</p>
                        <button onClick={fetchData} className="text-error-300 hover:text-error-200 text-sm underline">Thử lại</button>
                    </div>
                )}

                {/* Stats Grid */}
                <div className="bg-brand-surface rounded-lg border border-theme shadow-theme p-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div className="bg-brand-surface-soft border border-theme rounded-theme p-4 text-center">
                            <p className="text-2xl font-bold text-brand-accent">{stats.totalTournaments}</p>
                            <p className="text-xs text-brand-text-muted mt-1">Giải của tôi</p>
                        </div>
                        <div className="bg-brand-surface-soft border border-theme rounded-theme p-4 text-center cursor-pointer hover:border-success-500/50 transition-colors" onClick={() => navigate('/tournament')}>
                            <p className="text-2xl font-bold text-success-400">{stats.registrationOpen}</p>
                            <p className="text-xs text-brand-text-muted mt-1">Mở đăng ký</p>
                        </div>
                        <div className="bg-brand-surface-soft border border-theme rounded-theme p-4 text-center cursor-pointer hover:border-warning-500/50 transition-colors" onClick={() => navigate('/tournament')}>
                            <p className="text-2xl font-bold text-warning-400">{stats.registrationClose}</p>
                            <p className="text-xs text-brand-text-muted mt-1">Đóng đăng ký</p>
                        </div>
                        <div className="bg-brand-surface-soft border border-theme rounded-theme p-4 text-center cursor-pointer hover:border-brand-accent/50 transition-colors" onClick={() => navigate('/tournament')}>
                            <p className="text-2xl font-bold text-brand-accent">{stats.ongoing}</p>
                            <p className="text-xs text-brand-text-muted mt-1">Đang thi đấu</p>
                        </div>
                        <div className="bg-brand-surface-soft border border-theme rounded-theme p-4 text-center">
                            <p className="text-2xl font-bold text-brand-text-muted">{stats.finished}</p>
                            <p className="text-xs text-brand-text-muted mt-1">Hoàn thành</p>
                        </div>
                        <div className="bg-brand-surface-soft border border-theme rounded-theme p-4 text-center">
                            <p className="text-2xl font-bold text-brand-accent">{stats.totalTeams}</p>
                            <p className="text-xs text-brand-text-muted mt-1">Tổng đội</p>
                        </div>
                    </div>
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Weekly Matches Bar Chart */}
                    <div className="bg-brand-surface border border-theme rounded-theme shadow-theme p-4">
                        <h3 className="text-sm font-semibold text-brand-text-main mb-3 flex items-center gap-2">
                            <FiCalendar className="text-brand-accent" />
                            Trận đấu 7 ngày tới ({myUpcomingMatches.length} trận)
                        </h3>
                        <ResponsiveContainer width="100%" height={160}>
                            <BarChart data={weeklyMatchesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-brand-border)" />
                                <XAxis
                                    dataKey="day"
                                    tick={{ fontSize: 11, fill: 'var(--color-brand-text-muted)' }}
                                    axisLine={{ stroke: 'var(--color-brand-border)' }}
                                />
                                <YAxis
                                    tick={{ fontSize: 11, fill: 'var(--color-brand-text-muted)' }}
                                    axisLine={{ stroke: 'var(--color-brand-border)' }}
                                    allowDecimals={false}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: 'var(--color-brand-surface)',
                                        border: '1px solid var(--color-brand-border)',
                                        borderRadius: '8px',
                                        fontSize: '11px'
                                    }}
                                    formatter={(value) => [`${value ?? 0} trận`, 'Số trận']}
                                    labelFormatter={(label) => `Ngày: ${label}`}
                                />
                                <Bar dataKey="matches" fill="var(--color-brand-accent)" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Status Distribution Pie Chart */}
                    <div className="bg-brand-surface border border-theme rounded-theme shadow-theme p-4">
                        <h3 className="text-sm font-semibold text-brand-text-main mb-3">Phân bố trạng thái</h3>
                        {statusDistribution.length > 0 ? (
                            <ResponsiveContainer width="100%" height={160}>
                                <PieChart>
                                    <Pie data={statusDistribution} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                                        {statusDistribution.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: 'var(--color-brand-surface)',
                                            border: '1px solid var(--color-brand-border)',
                                            borderRadius: '8px',
                                            fontSize: '11px'
                                        }}
                                    />
                                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <p className="text-brand-text-muted text-sm text-center py-8">Chưa có dữ liệu</p>
                        )}
                    </div>
                </div>

                {/* Current Season Overview */}
                {activeSeason && (
                    <div className="bg-brand-accent-soft border border-brand-accent/30 rounded-theme shadow-theme p-4">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold text-brand-text-main flex items-center gap-2">
                                <span className="w-2 h-2 bg-success-400 rounded-full animate-pulse"></span>
                                Mùa giải hiện tại: {activeSeason.name}
                            </h3>
                            <button onClick={() => navigate("/season-management")} className="text-brand-accent text-xs hover:underline flex items-center gap-1">
                                Chi tiết <FiExternalLink />
                            </button>
                        </div>

                        {/* Season Progress */}
                        {(() => {
                            const start = new Date(activeSeason.startDate).getTime();
                            const end = new Date(activeSeason.endDate).getTime();
                            const now = Date.now();
                            const progress = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
                            const daysLeft = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
                            const seasonTournaments = tournamentsBySeason.get(activeSeason.id) || [];
                            const seasonTeams = seasonTournaments.reduce((sum, t) => sum + (t.registeredTeamsCount || 0), 0);
                            const ongoingInSeason = seasonTournaments.filter(t => t.status === 'ONGOING').length;

                            return (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-4 text-sm">
                                        <span className="text-brand-text-muted">{seasonTournaments.length} giải</span>
                                        <span className="text-brand-text-muted">•</span>
                                        <span className="text-brand-text-muted">{seasonTeams} đội</span>
                                        <span className="text-brand-text-muted">•</span>
                                        <span className="text-brand-accent">{ongoingInSeason} đang thi đấu</span>
                                        <span className="text-brand-text-muted">•</span>
                                        <span className="text-warning-400">Còn {daysLeft} ngày</span>
                                    </div>
                                    <div className="w-full bg-brand-surface-soft rounded-full h-2">
                                        <div
                                            className="bg-gradient-to-r from-brand-accent to-brand-primary h-2 rounded-full transition-all"
                                            style={{ width: `${progress}%` }}
                                        ></div>
                                    </div>
                                    <div className="flex justify-between text-xs text-brand-text-muted">
                                        <span>{new Date(activeSeason.startDate).toLocaleDateString('vi-VN')}</span>
                                        <span>{Math.round(progress)}% đã qua</span>
                                        <span>{new Date(activeSeason.endDate).toLocaleDateString('vi-VN')}</span>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                )}

                {/* Quick Links */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div onClick={() => navigate("/tournament")} className="bg-brand-surface border border-theme rounded-theme shadow-theme p-3 cursor-pointer hover:bg-brand-accent/5 hover:border-brand-accent/50 transition-all group">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-theme bg-brand-accent/10 flex items-center justify-center text-brand-accent">
                                <GiTrophy className="text-base" />
                            </div>
                            <div className="flex-1">
                                <h4 className="text-brand-text-main font-medium text-sm">Quản lý giải đấu</h4>
                            </div>
                            <FiExternalLink className="text-brand-text-muted group-hover:text-brand-accent" />
                        </div>
                    </div>
                    <div onClick={() => navigate("/season-management")} className="bg-brand-surface border border-theme rounded-theme shadow-theme p-3 cursor-pointer hover:bg-brand-accent/5 hover:border-brand-accent/50 transition-all group">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-theme bg-brand-accent/10 flex items-center justify-center text-brand-accent">
                                <FiCalendar className="text-base" />
                            </div>
                            <div className="flex-1">
                                <h4 className="text-brand-text-main font-medium text-sm">Quản lý mùa giải</h4>
                            </div>
                            <FiExternalLink className="text-brand-text-muted group-hover:text-brand-accent" />
                        </div>
                    </div>
                    <div onClick={() => navigate("/tournament-leader/reports")} className="bg-brand-surface border border-theme rounded-theme shadow-theme p-3 cursor-pointer hover:bg-brand-accent/5 hover:border-brand-accent/50 transition-all group relative">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-theme bg-brand-accent/10 flex items-center justify-center text-brand-accent">
                                <FiFileText className="text-base" />
                            </div>
                            <div className="flex-1">
                                <h4 className="text-brand-text-main font-medium text-sm">Báo cáo vi phạm</h4>
                            </div>
                            {pendingReportsCount > 0 && (
                                <span className="px-2 py-0.5 bg-error-500 text-white text-xs font-bold rounded-full">{pendingReportsCount}</span>
                            )}
                            <FiExternalLink className="text-brand-text-muted group-hover:text-brand-accent" />
                        </div>
                    </div>
                </div>

                {/* Sắp đóng đăng ký & Đang thi đấu */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* Sắp đóng đăng ký */}
                    <div className="bg-brand-surface border border-theme rounded-theme shadow-theme p-4">
                        <h3 className="text-sm font-semibold text-brand-text-main mb-3 flex items-center gap-2">
                            <FiClock className="text-warning-400" />
                            Sắp đóng đăng ký ({closingSoonTournaments.length})
                        </h3>
                        {closingSoonTournaments.length > 0 ? (
                            <div className="space-y-2">
                                {closingSoonTournaments.slice(0, 4).map(t => {
                                    const daysLeft = getDaysUntil(t.registrationCloseDate || '');
                                    const isUrgent = daysLeft <= 2;
                                    return (
                                        <div key={t.id} onClick={() => navigate(`/tournament/${t.id}/detail`)} className={`flex items-center justify-between p-3 rounded-theme cursor-pointer transition-colors ${isUrgent ? 'bg-error-500/10 border border-error-500/30 hover:bg-error-500/20' : 'bg-warning-500/10 border border-warning-500/30 hover:bg-warning-500/20'}`}>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-brand-text-main truncate">{t.title}</p>
                                                <p className="text-xs text-brand-text-muted">{t.registeredTeamsCount || 0}/{t.numberOfTeam || '?'} đội</p>
                                            </div>
                                            <span className={`px-2 py-1 text-xs rounded-theme font-bold ${isUrgent ? 'bg-error-500/20 text-error-300 animate-pulse' : 'bg-warning-500/20 text-warning-300'}`}>
                                                {daysLeft === 0 ? 'Hôm nay' : `${daysLeft} ngày`}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-brand-text-muted text-sm text-center py-4">Không có giải sắp đóng đăng ký</p>
                        )}
                    </div>

                    {/* Giải đang thi đấu */}
                    <div className="bg-brand-surface border border-theme rounded-theme shadow-theme p-4">
                        <h3 className="text-sm font-semibold text-brand-text-main mb-3 flex items-center gap-2">
                            <FiPlay className="text-brand-accent" />
                            Đang thi đấu ({ongoingTournaments.length})
                        </h3>
                        {ongoingTournaments.length > 0 ? (
                            <div className="space-y-2">
                                {ongoingTournaments.map(t => (
                                    <div key={t.id} onClick={() => navigate(`/tournament/${t.id}/detail`)} className="flex items-center justify-between p-3 bg-brand-accent-soft border border-brand-accent/30 rounded-theme cursor-pointer hover:bg-brand-accent/20 transition-colors">
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-brand-text-main truncate">{t.title}</p>
                                            <p className="text-xs text-brand-text-muted">{t.registeredTeamsCount || 0} đội</p>
                                        </div>
                                        <FiChevronRight className="text-brand-accent" />
                                    </div>
                                ))}
                                {pendingReportsCount > 0 && (
                                    <div onClick={() => navigate("/tournament-leader/reports")} className="flex items-center justify-between p-3 bg-error-500/10 border border-error-500/30 rounded-theme cursor-pointer hover:bg-error-500/20 mt-2">
                                        <div className="flex items-center gap-2">
                                            <FiFileText className="text-error-400" />
                                            <span className="text-sm text-brand-text-main">{pendingReportsCount} báo cáo cần xử lý</span>
                                        </div>
                                        <FiChevronRight className="text-error-400" />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-brand-text-muted text-sm text-center py-4">Không có giải đang thi đấu</p>
                        )}
                    </div>
                </div>

                {/* All Seasons */}
                <div className="bg-brand-surface border border-theme rounded-theme shadow-theme overflow-hidden">
                    <div className="px-4 py-3 border-b border-theme flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-brand-text-main">Tất cả mùa giải</h3>
                        <button onClick={() => navigate("/season-management")} className="text-brand-accent text-xs hover:underline">
                            Quản lý
                        </button>
                    </div>

                    {seasons.length > 0 ? (
                        <div className="divide-y divide-theme">
                            {seasons.map(s => {
                                const seasonTournaments = tournamentsBySeason.get(s.id) || [];
                                const isExpanded = expandedSeasons.has(s.id);
                                const seasonStatus = getSeasonStatus(s.startDate, s.endDate);
                                const totalTeams = seasonTournaments.reduce((sum, t) => sum + (t.registeredTeamsCount || 0), 0);

                                return (
                                    <div key={s.id}>
                                        <div
                                            onClick={() => toggleSeason(s.id)}
                                            className="px-4 py-3 cursor-pointer hover:bg-brand-surface-soft transition-colors flex items-center justify-between"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className={`transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}>
                                                    <FiChevronRight className="text-brand-text-muted" />
                                                </span>
                                                <div>
                                                    <h4 className="font-medium text-brand-text-main text-sm">{s.name}</h4>
                                                    <p className="text-xs text-brand-text-muted">
                                                        {seasonTournaments.length} giải • {totalTeams} đội
                                                    </p>
                                                </div>
                                            </div>
                                            <span className={`px-2 py-0.5 text-xs rounded-theme font-medium ${seasonStatus === 'ACTIVE' ? 'bg-success-500/20 text-success-300 border border-success-500/30' :
                                                seasonStatus === 'UPCOMING' ? 'bg-brand-accent-soft text-brand-accent border border-brand-accent/30' :
                                                    'bg-brand-surface-soft text-brand-text-muted border border-theme'
                                                }`}>
                                                {seasonStatus === 'ACTIVE' ? 'Đang diễn ra' : seasonStatus === 'UPCOMING' ? 'Sắp tới' : 'Đã kết thúc'}
                                            </span>
                                        </div>

                                        {isExpanded && (
                                            <div className="px-4 pb-4 pt-2 bg-brand-surface-soft">
                                                {seasonTournaments.length > 0 ? (
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                                        {seasonTournaments.map(t => (
                                                            <div
                                                                key={t.id}
                                                                onClick={() => navigate(`/tournament/${t.id}/detail`)}
                                                                className="flex items-center justify-between p-3 bg-brand-surface-soft border border-theme rounded-theme cursor-pointer hover:border-brand-accent/50 transition-colors"
                                                            >
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="text-sm font-medium text-brand-text-main truncate">{t.title}</p>
                                                                    <div className="flex items-center gap-2 mt-1">
                                                                        <span
                                                                            className="px-1.5 py-0.5 text-xs rounded"
                                                                            style={{ backgroundColor: `${STATUS_COLORS[t.status]}20`, color: STATUS_COLORS[t.status] }}
                                                                        >
                                                                            {STATUS_LABELS[t.status]}
                                                                        </span>
                                                                        <span className="text-xs text-brand-text-muted flex items-center gap-1">
                                                                            <FiUsers className="text-xs" />
                                                                            {t.registeredTeamsCount || 0}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                                <FiChevronRight className="text-brand-text-muted flex-shrink-0" />
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-brand-text-muted text-sm text-center py-2">Chưa có giải đấu</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-6 text-center">
                            <p className="text-brand-text-muted text-sm">Chưa có mùa giải</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TournamentDashboard;
