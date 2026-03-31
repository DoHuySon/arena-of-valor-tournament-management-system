import React from "react";
import { FaClock } from "react-icons/fa";
import { Link } from "react-router-dom";

export interface MatchCardProps {
    match: {
        matchId: number;
        teamA?: { registrationId: number; teamName: string; logoUrl?: string };
        teamB?: { registrationId: number; teamName: string; logoUrl?: string };
        scoreA?: number;
        scoreB?: number;
        roundName?: string;
        roundNumber?: number;
        status: string;
        scheduledTime?: string;
        winnerId?: number;
        format?: string;
        tournamentId?: number;
    };
    linkTo?: string;
}

const MatchCard: React.FC<MatchCardProps> = ({ match, linkTo }) => {
    const formatDate = (dateString?: string) => {
        if (!dateString) return "—";
        const date = new Date(dateString);
        return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')} ${date.getDate()}/${date.getMonth() + 1}`;
    };

    const cardContent = (
        <div className="border border-white/10 bg-white/5 rounded p-1.5 hover:bg-white/10 transition-all duration-300">
            {/* Header: Round & Time/Live */}
            <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] text-gray-300 bg-white/10 px-1 rounded">
                    {match.roundName || `Vòng ${match.roundNumber}`}
                </span>
                {match.status === 'running' ? (
                    <div className="flex items-center gap-1 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20">
                        <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500"></span>
                        </span>
                        <span className="text-[8px] font-bold text-red-400">LIVE</span>
                    </div>
                ) : match.status === 'finished' ? (
                    <div className="flex items-center gap-1 text-[9px] text-gray-400">
                        <span className="text-[8px] font-bold bg-green-600 px-1 rounded text-gray-300">END</span>
                        <span>{match.scheduledTime ? `${new Date(match.scheduledTime).getDate()}/${new Date(match.scheduledTime).getMonth() + 1}` : ""}</span>
                    </div>
                ) : (
                    <div className="flex items-center gap-1 text-[9px] text-gray-400">
                        <FaClock className="text-[8px]" />
                        <span>{formatDate(match.scheduledTime)}</span>
                    </div>
                )}
            </div>
            {/* Teams & Score */}
            <div className="flex items-center gap-1.5">
                {/* Team A */}
                <div className={`flex items-center justify-end gap-1 flex-1 min-w-0 ${match.status === 'finished' && match.winnerId === match.teamA?.registrationId ? "opacity-100" : match.status === 'finished' && match.winnerId ? "opacity-50" : ""}`}>
                    <span className="text-white text-[10px] font-medium truncate text-right">
                        {match.teamA?.teamName || "TBA"}
                    </span>
                    {match.teamA?.logoUrl ? (
                        <img src={match.teamA.logoUrl} alt="" className="w-4 h-4 rounded-full object-cover flex-shrink-0" />
                    ) : (
                        <div className="w-4 h-4 rounded-full bg-brand-600 flex items-center justify-center text-white text-[8px] font-bold flex-shrink-0">
                            {match.teamA?.teamName?.charAt(0) || "?"}
                        </div>
                    )}
                </div>
                {/* Score */}
                <div className="flex items-center gap-1 px-1 bg-black/20 rounded">
                    <span className={`text-xs font-bold ${match.status === 'finished' && match.winnerId === match.teamA?.registrationId ? "text-green-400" : "text-white"}`}>
                        {match.status === 'running' ? (match.scoreA ?? 0) : match.status === 'pending' ? '-' : match.scoreA}
                    </span>
                    <span className="text-gray-500 text-[9px]">:</span>
                    <span className={`text-xs font-bold ${match.status === 'finished' && match.winnerId === match.teamB?.registrationId ? "text-green-400" : "text-white"}`}>
                        {match.status === 'running' ? (match.scoreB ?? 0) : match.status === 'pending' ? '-' : match.scoreB}
                    </span>
                </div>
                {/* Team B */}
                <div className={`flex items-center justify-start gap-1 flex-1 min-w-0 ${match.status === 'finished' && match.winnerId === match.teamB?.registrationId ? "opacity-100" : match.status === 'finished' && match.winnerId ? "opacity-50" : ""}`}>
                    {match.teamB?.logoUrl ? (
                        <img src={match.teamB.logoUrl} alt="" className="w-4 h-4 rounded-full object-cover flex-shrink-0" />
                    ) : (
                        <div className="w-4 h-4 rounded-full bg-purple-600 flex items-center justify-center text-white text-[8px] font-bold flex-shrink-0">
                            {match.teamB?.teamName?.charAt(0) || "?"}
                        </div>
                    )}
                    <span className="text-white text-[10px] font-medium truncate text-left">
                        {match.teamB?.teamName || "TBA"}
                    </span>
                </div>
            </div>
            {/* Format Display - Bottom Center */}
            {match.format && (
                <div className="mt-1 flex justify-center">
                    <span className="text-[8px] text-gray-400 bg-white/5 px-1 rounded border border-white/5">
                        {match.format}
                    </span>
                </div>
            )}
        </div>
    );

    return linkTo ? (
        <Link to={linkTo} className="block mb-1.5 last:mb-0">{cardContent}</Link>
    ) : cardContent;
};

export default MatchCard;
