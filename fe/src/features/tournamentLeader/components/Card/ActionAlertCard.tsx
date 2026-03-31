import React from "react";
import { FiAlertTriangle } from "react-icons/fi";
import { useNavigate } from "react-router-dom";

interface ActionAlert {
    tournamentId: number;
    tournamentTitle: string;
    alerts: string[];
    hasBracket: boolean;
    hasMatches: boolean;
    pendingTeamsCount: number;
    totalTeamsCount: number;
}

interface ActionAlertCardProps {
    alert: ActionAlert;
    onView?: (tournamentId: number) => void;
}

const ActionAlertCard: React.FC<ActionAlertCardProps> = ({ alert, onView }) => {
    const navigate = useNavigate();

    const handleClick = () => {
        if (onView) {
            onView(alert.tournamentId);
        } else {
            navigate(`/tournaments/detail/${alert.tournamentId}`);
        }
    };

    return (
        <div 
            onClick={handleClick}
            className="relative bg-red-50 rounded p-1 shadow-sm hover:shadow-lg transition-all flex flex-col min-h-[70px] border-2 border-red-400 cursor-pointer hover:scale-105 animate-pulse"
            style={{
                boxShadow: '0 0 5px 2px rgba(239, 68, 68, 0.8), 0 0 10px 4px rgba(239, 68, 68, 0.4)'
            }}
        >
            <div className="relative z-10 flex items-start gap-1 mb-0.5">
                <FiAlertTriangle className="w-3.5 h-3.5 text-red-600 flex-shrink-0 mt-0.5" />
                <h3 className="font-bold text-red-900 text-xs leading-tight flex-grow line-clamp-1">
                    {alert.tournamentTitle}
                </h3>
            </div>
            
            <ul className="space-y-0.5 flex-grow relative z-10">
                {alert.alerts.slice(0, 2).map((message, index) => (
                    <li key={index} className="text-red-800 text-[10px] flex items-start gap-0.5">
                        <span className="text-red-600 font-bold">•</span>
                        <span className="leading-tight line-clamp-1">{message}</span>
                    </li>
                ))}
                {alert.alerts.length > 2 && (
                    <li className="text-red-700 text-[9px] italic">+{alert.alerts.length - 2} khác</li>
                )}
            </ul>
        </div>
    );
};

export default ActionAlertCard;
