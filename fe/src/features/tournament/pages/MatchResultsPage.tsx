import { useEffect, useState } from "react";
import { FaCheckCircle, FaClock, FaMedal, FaSpinner, FaTrophy } from "react-icons/fa";
import { Link, useParams } from "react-router-dom";
import { subscribeMatchUpdates } from "../../../utils/websocket";
import tournamentService from "../../common/services/tournamentService";
import { Tournament } from "../../tournamentLeader/types";
import MatchCard from "../components/MatchCard";
import matchResultService, { MatchResult } from "../services/matchResultService";

export default function MatchResultsPage() {
    const { tournamentId } = useParams<{ tournamentId: string }>();
    const [matches, setMatches] = useState<MatchResult[]>([]);
    const [tournament, setTournament] = useState<Tournament | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedStatus, setSelectedStatus] = useState<"pending" | "finished">("pending");

    useEffect(() => {
        const fetchData = async () => {
            if (!tournamentId) return;

            setLoading(true);
            try {
                const tournamentResponse = await tournamentService.getTournamentById(Number(tournamentId));
                const tournamentData = tournamentResponse.data?.data || null;
                setTournament(tournamentData);

                const matchesData = await matchResultService.getTournamentMatches(Number(tournamentId));
                setMatches(matchesData);
            } catch (error) {
                console.error("Failed to fetch matches:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();

        // Subscribe to WebSocket match updates
        const unsubscribe = subscribeMatchUpdates(tournamentId!, (updatedMatch) => {
            setMatches((prevMatches) => {
                const index = prevMatches.findIndex((m) => m.matchId === updatedMatch.matchId);
                if (index >= 0) {
                    // Update existing match
                    const newMatches = [...prevMatches];
                    newMatches[index] = updatedMatch;
                    return newMatches;
                } else {
                    // Add new match
                    return [...prevMatches, updatedMatch];
                }
            });
        });

        // Cleanup on unmount
        return () => {
            unsubscribe();
        };
    }, [tournamentId]);

    const isTournamentFinished = tournament?.status === "FINISHED";

    // Calculate rankings based on roundNumber
    // Champion & Runner-up (From Round 1 - Final)
    const championMatch = matches.find(
        (match) => match.roundNumber === 1 && match.status === "finished"
    );

    const champion = championMatch?.winnerId === championMatch?.teamA?.registrationId
        ? championMatch?.teamA
        : championMatch?.winnerId === championMatch?.teamB?.registrationId
            ? championMatch?.teamB
            : null;

    const runnerUp = championMatch?.winnerId === championMatch?.teamA?.registrationId
        ? championMatch?.teamB
        : championMatch?.winnerId === championMatch?.teamB?.registrationId
            ? championMatch?.teamA
            : null;

    // 2. Top 3-4 (Losers of Round 2 - Semi-finals)
    const semiFinalMatches = matches.filter(
        (match) => match.roundNumber === 2 && match.status === "finished"
    );
    const top3_4 = semiFinalMatches.map(match => {
        return match.winnerId === match.teamA?.registrationId ? match.teamB : match.teamA;
    }).filter(Boolean);

    // 3. Top 5-8 (Losers of Round 3 - Quarter-finals)
    const quarterFinalMatches = matches.filter(
        (match) => match.roundNumber === 3 && match.status === "finished"
    );
    const top5_8 = quarterFinalMatches.map(match => {
        return match.winnerId === match.teamA?.registrationId ? match.teamB : match.teamA;
    }).filter(Boolean);

    // Filter matches by status
    const filteredMatches = matches.filter((match) => {
        // Only show matches with both teams present (exclude TBA matches)
        if (!match.teamA || !match.teamB) return false;

        // If tournament is finished, show all matches
        if (isTournamentFinished) return true;

        if (selectedStatus === "pending") return match.status === "pending" || match.status === "running";
        if (selectedStatus === "finished") return match.status === "finished";
        return true;
    }).sort((a, b) => {
        // Prioritize 'running' matches at the top
        if (a.status === 'running' && b.status !== 'running') return -1;
        if (b.status === 'running' && a.status !== 'running') return 1;

        // If tournament is finished, sort by newest first
        if (isTournamentFinished) {
            const timeA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
            const timeB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
            return timeB - timeA; // Descending order (newest first)
        }

        // Otherwise, sort by scheduled time - closest to current time first
        const timeA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
        const timeB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
        const now = new Date().getTime();

        // Calculate absolute difference from current time
        const diffA = Math.abs(timeA - now);
        const diffB = Math.abs(timeB - now);

        return diffA - diffB;
    });


    // Count matches by status
    const upcomingAndLiveCount = matches.filter(m => m.status === "pending" || m.status === "running").length;
    const finishedCount = matches.filter(m => m.status === "finished").length;

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <FaSpinner className="text-4xl text-brand-500 animate-spin mx-auto mb-3" />
                    <p className="text-white text-sm">Đang tải kết quả trận đấu...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen px-2 sm:px-3">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-4">
                    {tournament && (
                        <Link
                            to={`/tournaments/${tournamentId}`}
                            className="inline-flex items-center gap-2 text-sm text-gray-300 hover:text-brand-400 transition-colors group mb-1"
                        >
                            <FaTrophy className="text-xs group-hover:text-brand-400 transition-colors" />
                            <span className="underline">{tournament.title}</span>
                        </Link>
                    )}
                    <p className="text-gray-300 text-xs">Xem kết quả và lịch sử các trận đấu trong giải</p>
                </div>

                {/* Status Tabs - Only show if tournament is not finished */}
                {!isTournamentFinished && (
                    <div className="mb-4">
                        <div className="flex gap-2 flex-wrap">
                            <button
                                onClick={() => setSelectedStatus("finished")}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${selectedStatus === "finished"
                                    ? "bg-green-500 text-white shadow-lg shadow-green-500/50"
                                    : "bg-white/10 text-gray-300 hover:bg-white/20 border border-white/20"
                                    }`}
                            >
                                <div className="flex items-center gap-1.5">
                                    <FaCheckCircle className="text-[10px]" />
                                    Đã kết thúc ({finishedCount})
                                </div>
                            </button>
                            <button
                                onClick={() => setSelectedStatus("pending")}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${selectedStatus === "pending"
                                    ? "bg-brand-500 text-white shadow-lg shadow-brand-500/50"
                                    : "bg-white/10 text-gray-300 hover:bg-white/20 border border-white/20"
                                    }`}
                            >
                                <div className="flex items-center gap-1.5">
                                    <FaClock className="text-[10px]" />
                                    Sắp tới ({upcomingAndLiveCount})
                                </div>
                            </button>
                        </div>
                    </div>
                )}

                {/* Tournament Results Section - Show when tournament is finished */}
                {isTournamentFinished && champion && (
                    <div className="mb-6">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
                            {/* Runner-up (2nd place) - Left Side */}
                            {runnerUp && (
                                <div className="md:col-span-1 order-2 md:order-1 flex flex-col">
                                    <div className="h-full bg-gradient-to-b from-gray-500/10 via-gray-400/10 to-gray-500/5 border border-gray-400/40 rounded-lg p-3 backdrop-blur-xl relative overflow-hidden flex flex-col justify-center items-center text-center group hover:bg-gray-400/20 transition-all">
                                        <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                            <FaMedal className="text-5xl text-gray-300" />
                                        </div>
                                        <div className="relative z-10">
                                            <div className="inline-flex items-center gap-1 mb-2 bg-gray-400/20 px-2 py-0.5 rounded-full border border-gray-400/30">
                                                <FaMedal className="text-gray-300 text-xs" />
                                                <span className="text-[10px] font-bold text-gray-300 uppercase tracking-wider">
                                                    Á Quân
                                                </span>
                                            </div>
                                            <div className="mb-2">
                                                {runnerUp.logoUrl ? (
                                                    <img
                                                        src={runnerUp.logoUrl}
                                                        alt={runnerUp.teamName}
                                                        className="w-14 h-14 rounded-full object-cover border-2 border-gray-400 shadow-lg shadow-gray-500/30 mx-auto"
                                                    />
                                                ) : (
                                                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center text-white text-lg font-bold border-2 border-gray-400 shadow-lg shadow-gray-500/30 mx-auto">
                                                        {runnerUp.teamName?.charAt(0) || "?"}
                                                    </div>
                                                )}
                                            </div>
                                            <h3 className="text-sm font-bold text-white leading-tight">{runnerUp.teamName}</h3>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Champion (1st place) - Center, Larger */}
                            <div className="md:col-span-2 order-1 md:order-2">
                                <div className="h-full bg-gradient-to-b from-yellow-500/20 via-yellow-400/20 to-yellow-500/10 border-2 border-yellow-400 rounded-lg p-4 backdrop-blur-xl shadow-xl shadow-yellow-500/20 relative overflow-hidden flex flex-col justify-center items-center text-center group hover:bg-yellow-500/30 transition-all">
                                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                                        <FaTrophy className="text-7xl text-yellow-400" />
                                    </div>
                                    <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-yellow-400/20 blur-3xl rounded-full"></div>
                                    <div className="absolute -top-10 -right-10 w-32 h-32 bg-yellow-400/20 blur-3xl rounded-full"></div>

                                    <div className="relative z-10 transform group-hover:scale-105 transition-transform duration-300">
                                        <div className="flex items-center justify-center gap-1.5 mb-3">
                                            <FaTrophy className="text-yellow-400 text-xl animate-bounce" />
                                            <span className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-200 uppercase tracking-widest drop-shadow-sm">
                                                VÔ ĐỊCH
                                            </span>
                                            <FaTrophy className="text-yellow-400 text-xl animate-bounce" />
                                        </div>
                                        <div className="mb-3 relative">
                                            <div className="absolute inset-0 bg-yellow-400/30 blur-xl rounded-full animate-pulse"></div>
                                            {champion.logoUrl ? (
                                                <img
                                                    src={champion.logoUrl}
                                                    alt={champion.teamName}
                                                    className="relative w-20 h-20 rounded-full object-cover border-4 border-yellow-400 shadow-2xl shadow-yellow-500/50 mx-auto"
                                                />
                                            ) : (
                                                <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center text-white text-3xl font-bold border-4 border-yellow-400 shadow-2xl shadow-yellow-500/50 mx-auto">
                                                    {champion.teamName?.charAt(0) || "?"}
                                                </div>
                                            )}
                                        </div>
                                        <h3 className="text-2xl font-black text-white drop-shadow-lg mb-1">{champion.teamName}</h3>
                                    </div>
                                </div>
                            </div>

                            {/* Top 3-4 (3rd place) - Right Side, Stacked */}
                            <div className="md:col-span-1 order-3 md:order-3 flex flex-col gap-2">
                                {top3_4.map((team, idx) => (
                                    <div key={idx} className="flex-1 bg-gradient-to-r from-orange-500/10 via-orange-400/10 to-orange-500/5 border border-orange-400/40 rounded-lg p-2 backdrop-blur-xl relative overflow-hidden flex flex-row items-center gap-2 group hover:bg-orange-400/20 transition-all">
                                        <div className="absolute top-0 right-0 p-1 opacity-10 group-hover:opacity-20 transition-opacity">
                                            <FaMedal className="text-3xl text-orange-300" />
                                        </div>

                                        <div className="flex-shrink-0">
                                            {team?.logoUrl ? (
                                                <img src={team.logoUrl} alt={team.teamName} className="w-10 h-10 rounded-full object-cover border border-orange-400" />
                                            ) : (
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-sm font-bold border border-orange-400">
                                                    {team?.teamName?.charAt(0)}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-1 mb-0.5">
                                                <FaMedal className="text-orange-400 text-[10px]" />
                                                <span className="text-[10px] font-bold text-orange-300 uppercase">Hạng 3 - 4</span>
                                            </div>
                                            <h3 className="text-xs font-bold text-white truncate">{team?.teamName}</h3>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Top 5-8 Grid */}
                        {top5_8.length > 0 && (
                            <div className="mt-3">
                                <div className="bg-white/5 border border-white/10 rounded-lg p-3 backdrop-blur-sm">
                                    <h4 className="text-blue-300 font-bold mb-2 flex items-center gap-1.5 text-[sm]">
                                        <FaMedal className="text-blue-400" /> Hạng 5-8
                                    </h4>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        {top5_8.map((team, idx) => (
                                            <div key={idx} className="flex items-center gap-2 bg-white/5 p-1.5 rounded-md border border-blue-400/20 hover:bg-white/10 transition-colors">
                                                {team?.logoUrl ? (
                                                    <img src={team.logoUrl} alt={team.teamName} className="w-6 h-6 rounded-full object-cover" />
                                                ) : (
                                                    <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-300 font-bold text-[10px] border border-blue-400/30">
                                                        {team?.teamName?.charAt(0)}
                                                    </div>
                                                )}
                                                <span className="text-gray-200 text-xs font-medium truncate">{team?.teamName}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Matches Grid */}
                {filteredMatches.length === 0 ? (
                    <div className="text-center py-6 border border-white/20 bg-white/5 backdrop-blur-xl rounded-lg">
                        <p className="text-gray-400 text-xs">Chưa có trận đấu nào</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                        {filteredMatches.map((match) => (
                            <MatchCard key={match.matchId} match={match} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
