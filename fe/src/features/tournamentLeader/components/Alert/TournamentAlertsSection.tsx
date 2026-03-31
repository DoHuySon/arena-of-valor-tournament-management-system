import React from "react";
import { FiAlertTriangle } from "react-icons/fi";
import ActionAlertCard from "../Card/ActionAlertCard";
import PlanningAlertCard from "../Card/PlanningAlertCard";
import { calculateDaysUntilStart } from "../../utils/tournamentUtils";

interface ActionAlert {
    tournamentId: number;
    tournamentTitle: string;
    alerts: string[];
    hasBracket: boolean;
    hasMatches: boolean;
    pendingTeamsCount: number;
    totalTeamsCount: number;
}

interface TournamentAlertsSectionProps {
    actionAlerts: ActionAlert[];
    planningTournaments: any[];
    isExpanded: boolean;
    onToggleExpand: () => void;
    onViewDetail: (tournamentId: number) => void;
}

const TournamentAlertsSection: React.FC<TournamentAlertsSectionProps> = ({
    actionAlerts,
    planningTournaments,
    isExpanded,
    onToggleExpand,
    onViewDetail
}) => {
    const planningAlertsCount = planningTournaments.filter((t: any) => {
        const timeUntilStart = calculateDaysUntilStart(t);
        return timeUntilStart && timeUntilStart.daysUntilStart >= 0 && timeUntilStart.daysUntilStart <= 3;
    }).length;

    const totalAlertsCount = actionAlerts.length + planningAlertsCount;

    if (totalAlertsCount === 0) {
        return null;
    }

    return (
        <div className="mb-2">
            <div className="bg-brand-surface rounded-lg border border-theme shadow-theme p-2">
                <button
                    onClick={onToggleExpand}
                    className="w-full flex items-center justify-between mb-2"
                >
                    <h2 className="text-xs font-bold flex items-center gap-1">
                        <FiAlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 animate-blink" />
                        <span className="text-red-600 dark:text-red-400 animate-blink">Thông báo & Cảnh báo</span>
                        <span className="text-xs text-brand-text-muted ml-2">
                            ({totalAlertsCount} cảnh báo)
                        </span>
                    </h2>
                    <svg
                        className={`w-4 h-4 transition-transform text-brand-text-main ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                </button>

                {isExpanded && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-1.5">
                        {/* Action Alerts - Red Cards */}
                        {actionAlerts.map((alert) => (
                            <ActionAlertCard
                                key={alert.tournamentId}
                                alert={alert}
                                onView={onViewDetail}
                            />
                        ))}

                        {/* Planning Alerts - Yellow Cards */}
                        {planningTournaments.map((tournament: any) => (
                            <PlanningAlertCard
                                key={tournament.id}
                                tournament={tournament}
                                calculateDaysUntilStart={calculateDaysUntilStart}
                                onView={onViewDetail}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default TournamentAlertsSection;
