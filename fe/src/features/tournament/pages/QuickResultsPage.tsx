import { useEffect, useMemo, useRef, useState } from "react";
import { FaCalendarAlt, FaChevronDown, FaChevronUp, FaClock, FaFire, FaHistory, FaSearch, FaSpinner, FaTrophy } from "react-icons/fa";
import { Link } from "react-router-dom";
import { connectNotificationSocket, disconnectNotificationSocket, subscribeMatchUpdatesGlobal } from "../../../utils/websocket";
import MatchCard from "../components/MatchCard";
import matchResultService, { GlobalMatchResult } from "../services/matchResultService";

interface TournamentGroup {
    tournamentId: number;
    tournamentName: string;
    matches: GlobalMatchResult[];
}

export default function QuickResultsPage() {
    const [loading, setLoading] = useState(true);
    const [liveMatches, setLiveMatches] = useState<GlobalMatchResult[]>([]);
    const [upcomingMatches, setUpcomingMatches] = useState<GlobalMatchResult[]>([]);
    const [finishedMatches, setFinishedMatches] = useState<GlobalMatchResult[]>([]);
    const [searchQuery, setSearchQuery] = useState("");

    // View More States
    const [showAllUpcoming, setShowAllUpcoming] = useState(false);

    // Store tournaments for WebSocket callbacks (tournament ID -> info)
    const tournamentsRef = useRef<Map<number, { title: string; status: string }>>(new Map());

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                // 🚀 OPTIMIZED: Single API call to get all matches with tournament info
                const allMatches = await matchResultService.getGlobalMatches();

                // Build tournament map from matches
                allMatches.forEach(m => {
                    if (m.tournamentId && !tournamentsRef.current.has(m.tournamentId)) {
                        tournamentsRef.current.set(m.tournamentId, {
                            title: m.tournamentName,
                            status: m.tournamentStatus
                        });
                    }
                });

                // Filter and Sort
                const live = allMatches
                    .filter(m => m.status === "running");

                const upcoming = allMatches
                    .filter(m => m.status === "pending")
                    .sort((a, b) => {
                        const timeA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
                        const timeB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
                        return timeA - timeB; // Closest first
                    });

                const finished = allMatches
                    .filter(m => m.status === "finished")
                    .sort((a, b) => {
                        const timeA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
                        const timeB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
                        return timeB - timeA; // Newest first
                    });

                setLiveMatches(live);
                setUpcomingMatches(upcoming);
                setFinishedMatches(finished);

                console.log("🔌 Setting up WebSocket connection...");
                // Setup WebSocket for real-time updates
                connectNotificationSocket("user");

                console.log("📡 Subscribing to global match updates...");
                // Subscribe to global match updates
                const unsubscribe = subscribeMatchUpdatesGlobal((updatedMatch) => {
                    console.log("🎯 handleMatchUpdate called with:", updatedMatch);
                    handleMatchUpdate(updatedMatch);
                });

                console.log("✅ WebSocket setup complete");
                // Store unsubscribe function for cleanup
                return unsubscribe;

            } catch (error) {
                console.error("Failed to load global match data", error);
            } finally {
                setLoading(false);
            }
        };

        const unsubscribe = loadData();

        return () => {
            // Cleanup WebSocket subscription
            if (unsubscribe) {
                unsubscribe.then(unsub => unsub?.());
            }
            disconnectNotificationSocket();
        };
    }, []);

    const handleMatchUpdate = (updatedMatch: GlobalMatchResult) => {
        console.log("📩 Received global match update:", updatedMatch);
        console.log("📊 Tournament info - ID:", updatedMatch.tournamentId, "Name:", updatedMatch.tournamentName, "Status:", updatedMatch.tournamentStatus);

        // Validate that we have tournament info
        if (!updatedMatch.tournamentId || !updatedMatch.tournamentName) {
            console.warn("⚠️ Match update missing tournament info:", {
                tournamentId: updatedMatch.tournamentId,
                tournamentName: updatedMatch.tournamentName,
                tournamentStatus: updatedMatch.tournamentStatus,
                fullObject: updatedMatch
            });
            return;
        }

        // Update tournament ref cache if needed
        if (!tournamentsRef.current.has(updatedMatch.tournamentId)) {
            tournamentsRef.current.set(updatedMatch.tournamentId, {
                title: updatedMatch.tournamentName,
                status: updatedMatch.tournamentStatus
            });
        }

        // Update live matches
        setLiveMatches(prev => {
            const filtered = prev.filter(m => m.matchId !== updatedMatch.matchId);
            if (updatedMatch.status === "running") {
                return [...filtered, updatedMatch];
            }
            return filtered;
        });

        // Update upcoming matches
        setUpcomingMatches(prev => {
            const filtered = prev.filter(m => m.matchId !== updatedMatch.matchId);
            if (updatedMatch.status === "pending") {
                const newMatches = [...filtered, updatedMatch];
                return newMatches.sort((a, b) => {
                    const timeA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
                    const timeB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
                    return timeA - timeB;
                });
            }
            return filtered;
        });

        // Update finished matches
        setFinishedMatches(prev => {
            const filtered = prev.filter(m => m.matchId !== updatedMatch.matchId);
            if (updatedMatch.status === "finished") {
                const newMatches = [...filtered, updatedMatch];
                return newMatches.sort((a, b) => {
                    const timeA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
                    const timeB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
                    return timeB - timeA;
                });
            }
            return filtered;
        });
    };

    // Helper to group matches by tournament and sort tournament groups by earliest match time
    const groupMatchesByTournament = (matches: GlobalMatchResult[], sortByEarliestMatch = false): TournamentGroup[] => {
        const groups: { [key: number]: TournamentGroup } = {};

        matches.forEach(match => {
            if (!groups[match.tournamentId]) {
                groups[match.tournamentId] = {
                    tournamentId: match.tournamentId,
                    tournamentName: match.tournamentName,
                    matches: []
                };
            }
            groups[match.tournamentId].matches.push(match);
        });

        const groupsArray = Object.values(groups);

        // Sort tournament groups by earliest match time if requested
        if (sortByEarliestMatch) {
            return groupsArray.sort((groupA, groupB) => {
                // Find earliest match in each group
                const earliestA = groupA.matches.reduce((earliest, match) => {
                    const matchTime = match.scheduledTime ? new Date(match.scheduledTime).getTime() : Infinity;
                    const earliestTime = earliest.scheduledTime ? new Date(earliest.scheduledTime).getTime() : Infinity;
                    return matchTime < earliestTime ? match : earliest;
                }, groupA.matches[0]);

                const earliestB = groupB.matches.reduce((earliest, match) => {
                    const matchTime = match.scheduledTime ? new Date(match.scheduledTime).getTime() : Infinity;
                    const earliestTime = earliest.scheduledTime ? new Date(earliest.scheduledTime).getTime() : Infinity;
                    return matchTime < earliestTime ? match : earliest;
                }, groupB.matches[0]);

                const timeA = earliestA.scheduledTime ? new Date(earliestA.scheduledTime).getTime() : Infinity;
                const timeB = earliestB.scheduledTime ? new Date(earliestB.scheduledTime).getTime() : Infinity;

                return timeA - timeB; // Earliest tournament first
            });
        }

        return groupsArray;
    };

    // Filter by search query
    const filterMatches = (matches: GlobalMatchResult[]) => {
        if (!searchQuery) return matches;
        const query = searchQuery.toLowerCase();
        return matches.filter(m =>
            m.teamA?.teamName.toLowerCase().includes(query) ||
            m.teamB?.teamName.toLowerCase().includes(query) ||
            m.tournamentName.toLowerCase().includes(query)
        );
    };

    const displayLive = useMemo(() => groupMatchesByTournament(filterMatches(liveMatches), false), [liveMatches, searchQuery]);
    const displayUpcoming = useMemo(() => groupMatchesByTournament(filterMatches(upcomingMatches), true), [upcomingMatches, searchQuery]);
    const displayFinished = useMemo(() => groupMatchesByTournament(filterMatches(finishedMatches), false), [finishedMatches, searchQuery]);

    // Limit logic for sidebar
    const visibleUpcoming = showAllUpcoming ? displayUpcoming : displayUpcoming.slice(0, 2);

    const CompactMatchCard = ({ match }: { match: GlobalMatchResult }) => (
        <MatchCard match={match} linkTo={`/tournaments/${match.tournamentId}/results`} />
    );

    const TournamentCard = ({ group, isLive = false }: { group: TournamentGroup, isLive?: boolean }) => {
        // Hard limit: 2 matches per tournament for sidebar
        const MATCH_LIMIT = 2;
        const matchesToShow = group.matches.slice(0, MATCH_LIMIT);
        const hiddenCount = group.matches.length - MATCH_LIMIT;

        return (
            <div className={`bg-brand-surface-soft border ${isLive ? 'border-warning-500/30 shadow-theme-lg shadow-warning-500/10' : 'border-theme'} rounded-theme overflow-hidden mb-3`}>
                {/* Tournament Header */}
                <div className={`px-3 py-2 flex items-center justify-between ${isLive ? 'bg-gradient-to-r from-warning-500/10 to-transparent' : 'bg-brand-surface border-b border-theme'}`}>
                    <Link to={`/tournaments/${group.tournamentId}`} className="group flex items-center gap-2 max-w-[85%] transition-transform hover:translate-x-1 duration-200">
                        <FaTrophy className={`text-xs transition-colors ${isLive ? "text-warning-500 group-hover:text-warning-400" : "text-brand-text-muted group-hover:text-brand-accent"}`} />
                        <h3 className={`text-xs font-bold underline truncate transition-all ${isLive ? 'text-warning-300 group-hover:text-warning-400' : 'text-brand-text-main group-hover:text-brand-accent'}`}>
                            {group.tournamentName}
                        </h3>
                    </Link>
                    <span className="text-[9px] bg-brand-surface px-1.5 py-0.5 rounded-theme text-brand-text-muted border border-theme">
                        {group.matches.length}
                    </span>
                </div>

                {/* Matches List */}
                <div className="p-2">
                    {matchesToShow.map(match => (
                        <CompactMatchCard key={match.matchId} match={match} />
                    ))}
                    {hiddenCount > 0 && (
                        <Link
                            to={`/tournaments/${group.tournamentId}/results`}
                            className="block text-center text-[9px] underline text-brand-text-muted hover:text-brand-accent pt-1.5 italic transition-colors border-t border-theme mt-1"
                        >
                            Xem thêm {hiddenCount} trận tại trang giải đấu...
                        </Link>
                    )}
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-brand-background">
                <FaSpinner className="text-3xl text-brand-accent animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen px-2 pb-8 bg-brand-background">
            <div className="max-w-[1400px] mx-auto">
                {/* Header & Search */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-2">
                    <h1 className="text-lg font-bold text-brand-text-main flex items-center gap-2">
                        <FaFire className="text-brand-accent" />
                        Trung tâm kết quả
                    </h1>
                    <div className="relative w-full sm:w-64">
                        <FaSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-brand-text-muted text-[10px]" />
                        <input
                            type="text"
                            placeholder="Tìm giải đấu, đội tuyển..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="input-theme w-full pl-7 pr-2 py-1 text-[10px]"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                    {/* MAIN COLUMN (Left - 66%): Live Matches */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="relative flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error-500 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-error-600"></span>
                            </span>
                            <h2 className="text-sm font-bold text-brand-text-main uppercase tracking-wider">Đang thi đấu</h2>
                        </div>

                        {displayLive.length === 0 ? (
                            <div className="bg-brand-surface-soft border border-theme rounded-theme p-8 text-center">
                                <FaClock className="text-4xl text-brand-text-muted mx-auto mb-3" />
                                <p className="text-sm text-brand-text-muted">Hiện không có trận đấu nào đang thi đấu</p>
                                <p className="text-xs text-brand-text-muted mt-1">Hãy xem lịch thi đấu sắp tới bên cạnh</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {displayLive.map(group => (
                                    <TournamentCard key={group.tournamentId} group={group} isLive={true} />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* SIDEBAR COLUMN (Right - 33%): Recent & Upcoming */}
                    <div className="lg:col-span-1 space-y-6">

                        {/* Section 1: Recent Results (Top) */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <h2 className="text-sm font-bold text-success-500 flex items-center gap-1.5">
                                    <FaHistory />
                                    Kết quả mới nhất
                                </h2>
                            </div>

                            {displayFinished.length === 0 ? (
                                <div className="text-center py-4 bg-brand-surface-soft rounded-theme border border-theme">
                                    <p className="text-[10px] text-brand-text-muted">Chưa có kết quả nào</p>
                                </div>
                            ) : displayFinished[0].matches.length > 0 ? (
                                <div className="bg-brand-surface-soft border border-theme rounded-theme overflow-hidden">
                                    {/* Tournament Header */}
                                    <div className="px-3 py-2 bg-brand-surface border-b border-theme flex items-center justify-between">
                                        <Link to={`/tournaments/${displayFinished[0].tournamentId}`} className="group flex items-center gap-2 max-w-[85%] transition-transform hover:translate-x-1 duration-200">
                                            <FaTrophy className="text-xs text-brand-text-muted group-hover:text-brand-accent transition-colors" />
                                            <h3 className="text-xs font-bold underline truncate text-brand-text-main group-hover:text-brand-accent transition-all">
                                                {displayFinished[0].tournamentName}
                                            </h3>
                                        </Link>
                                    </div>
                                    {/* Match Card */}
                                    <div className="p-2">
                                        <CompactMatchCard match={displayFinished[0].matches[0]} />
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        {/* Section 2: Upcoming (Bottom) */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <h2 className="text-sm font-bold text-info-500 flex items-center gap-1.5">
                                    <FaCalendarAlt />
                                    Sắp diễn ra
                                </h2>
                            </div>

                            {visibleUpcoming.length === 0 ? (
                                <div className="text-center py-4 bg-brand-surface-soft rounded-theme border border-theme">
                                    <p className="text-[10px] text-brand-text-muted">Không có trận đấu sắp tới</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {visibleUpcoming.map(group => (
                                        <TournamentCard
                                            key={group.tournamentId}
                                            group={group}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Show button if we have more tournaments than visible */}
                            {displayUpcoming.length > 2 && (
                                <button
                                    onClick={() => setShowAllUpcoming(!showAllUpcoming)}
                                    className="btn-outline-theme w-full mt-2 py-1.5 text-[10px] flex items-center justify-center gap-1"
                                >
                                    {showAllUpcoming ? (
                                        <>Thu gọn <FaChevronUp /></>
                                    ) : (
                                        <>Xem thêm {displayUpcoming.length - 2} giải đấu <FaChevronDown /></>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
