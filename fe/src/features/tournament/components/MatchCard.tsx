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
        return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')} ${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
    };

    // Convert roundNumber to round name (Round 1 = Chung kết, Round 2 = Bán kết, etc.)
    const getRoundName = (roundNumber?: number): string => {
        if (!roundNumber) return 'Vòng ?';

        // Special names for common rounds
        if (roundNumber === 1) return 'Chung kết';
        if (roundNumber === 2) return 'Bán kết';
        if (roundNumber === 3) return 'Tứ kết';

        // For larger rounds (round 4, 5, 6...), calculate team count dynamically
        // Round 4 = 2^4 = 16 đội, Round 5 = 2^5 = 32 đội, etc.
        const teams = Math.pow(2, roundNumber);
        return `Vòng ${teams} đội`;
    };

    const cardContent = (
        <div className="border border-theme bg-brand-surface-soft rounded-theme p-1.5 hover:bg-brand-surface transition-all duration-300">
            {/* Header: Round & Time/Live */}
            <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] text-brand-text-main bg-brand-surface px-1 rounded-theme">
                    {getRoundName(match.roundNumber)}
                </span>
                {match.status === 'running' ? (
                    <div className="flex items-center gap-1 bg-error-500/10 px-1.5 py-0.5 rounded-theme border border-error-500/20">
                        <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-error-500"></span>
                        </span>
                        <span className="text-[8px] font-bold text-error-400">LIVE</span>
                    </div>
                ) : match.status === 'finished' ? (
                    <div className="flex items-center gap-1 text-[9px] text-brand-text-muted">
                        <span className="text-[8px] font-bold bg-success-600 px-1 rounded-theme text-brand-text-main">Kết Thúc</span>
                        <span>{match.scheduledTime ? `${new Date(match.scheduledTime).getDate()}/${new Date(match.scheduledTime).getMonth() + 1}/${new Date(match.scheduledTime).getFullYear()}` : ""}</span>
                    </div>
                ) : (
                    <div className="flex items-center gap-1 text-[9px] text-brand-text-muted">
                        <FaClock className="text-[8px]" />
                        <span>{formatDate(match.scheduledTime)}</span>
                    </div>
                )}
            </div>
            {/* Teams & Score */}
            <div className="flex items-center gap-1.5">
                {/* Team A */}
                <div className={`flex items-center justify-end gap-1 flex-1 min-w-0 ${match.status === 'finished' && match.winnerId === match.teamA?.registrationId ? "opacity-100" : match.status === 'finished' && match.winnerId ? "opacity-50" : ""}`}>
                    <span className="text-brand-text-main text-[10px] font-medium truncate text-right">
                        {match.teamA?.teamName || "TBA"}
                    </span>
                    {match.teamA?.logoUrl ? (
                        <img src={match.teamA.logoUrl} alt="" className="w-4 h-4 rounded-full object-cover flex-shrink-0" />
                    ) : (
                        <div className="w-4 h-4 rounded-full bg-brand-accent flex items-center justify-center text-brand-text-main text-[8px] font-bold flex-shrink-0">
                            {match.teamA?.teamName?.charAt(0) || "?"}
                        </div>
                    )}
                </div>
                {/* Score */}
                <div className="flex items-center gap-1 px-1 bg-brand-surface rounded-theme">
                    <span className={`text-xs font-bold ${match.status === 'finished' && match.winnerId === match.teamA?.registrationId ? "text-success-500" : "text-brand-text-main"}`}>
                        {match.status === 'running' ? (match.scoreA ?? 0) : match.status === 'pending' ? '-' : match.scoreA}
                    </span>
                    <span className="text-brand-text-muted text-[9px]">:</span>
                    <span className={`text-xs font-bold ${match.status === 'finished' && match.winnerId === match.teamB?.registrationId ? "text-success-500" : "text-brand-text-main"}`}>
                        {match.status === 'running' ? (match.scoreB ?? 0) : match.status === 'pending' ? '-' : match.scoreB}
                    </span>
                </div>
                {/* Team B */}
                <div className={`flex items-center justify-start gap-1 flex-1 min-w-0 ${match.status === 'finished' && match.winnerId === match.teamB?.registrationId ? "opacity-100" : match.status === 'finished' && match.winnerId ? "opacity-50" : ""}`}>
                    {match.teamB?.logoUrl ? (
                        <img src={match.teamB.logoUrl} alt="" className="w-4 h-4 rounded-full object-cover flex-shrink-0" />
                    ) : (
                        <div className="w-4 h-4 rounded-full bg-brand-primary flex items-center justify-center text-brand-text-main text-[8px] font-bold flex-shrink-0">
                            {match.teamB?.teamName?.charAt(0) || "?"}
                        </div>
                    )}
                    <span className="text-brand-text-main text-[10px] font-medium truncate text-left">
                        {match.teamB?.teamName || "TBA"}
                    </span>
                </div>
            </div>
            {/* Format Display - Bottom Center */}
            {match.format && (
                <div className="mt-1 flex justify-center">
                    <span className="text-[8px] text-brand-text-muted bg-brand-surface px-1 rounded-theme border border-theme">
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
