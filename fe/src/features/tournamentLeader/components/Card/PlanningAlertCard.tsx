import React, { useState, useEffect } from "react";
import { FiAlertTriangle } from "react-icons/fi";
import { useNavigate } from "react-router-dom";

interface PlanningAlertCardProps {
    tournament: any;
    calculateDaysUntilStart: (tournament: any) => { daysUntilStart: number; totalMilliseconds: number } | null;
    onView?: (tournamentId: number) => void;
}

const PlanningAlertCard: React.FC<PlanningAlertCardProps> = ({ tournament, calculateDaysUntilStart, onView }) => {
    const navigate = useNavigate();
    const timeUntilStart = calculateDaysUntilStart(tournament);
    const [countdown, setCountdown] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);
    
    // Chỉ hiển thị cảnh báo khi còn 3 ngày hoặc ít hơn
    if (!timeUntilStart || timeUntilStart.daysUntilStart < 0 || timeUntilStart.daysUntilStart > 3) return null;

    useEffect(() => {
        const updateCountdown = () => {
            if (!tournament.registrationOpenDate) return;
            
            const now = new Date().getTime();
            const openDate = new Date(tournament.registrationOpenDate).getTime();
            const diff = openDate - now;
            
            if (diff <= 0) {
                setCountdown(null);
                return;
            }
            
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);
            
            setCountdown({ days, hours, minutes, seconds });
        };
        
        updateCountdown();
        const interval = setInterval(updateCountdown, 1000);
        
        return () => clearInterval(interval);
    }, [tournament.registrationOpenDate]);

    const handleClick = () => {
        if (onView) {
            onView(tournament.id);
        } else {
            navigate(`/tournaments/detail/${tournament.id}`);
        }
    };

    return (
        <div 
            onClick={handleClick}
            className="relative bg-yellow-50 rounded p-1 shadow-sm hover:shadow-lg transition-all flex flex-col min-h-[70px] border-2 border-yellow-400 cursor-pointer hover:scale-105 animate-pulse"
            style={{
                boxShadow: '0 0 5px 2px rgba(234, 179, 8, 0.8), 0 0 10px 4px rgba(234, 179, 8, 0.4)'
            }}
        >
            <div className="relative z-10 flex items-start gap-1 mb-0.5">
                <FiAlertTriangle className="w-3.5 h-3.5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <h3 className="font-bold text-yellow-900 text-xs leading-tight flex-grow line-clamp-1">
                    {tournament.title}
                </h3>
            </div>
            
            <div className="text-yellow-800 text-[10px] flex-grow relative z-10">
                {countdown && countdown.days >= 0 ? (
                    <div className="space-y-0.5">
                        <p className="font-bold">
                            ⏰ Còn {countdown.days > 0 && (
                                <span className="text-xs">{countdown.days} ngày </span>
                            )}
                            <span className="text-xs">{countdown.hours.toString().padStart(2, '0')}:{countdown.minutes.toString().padStart(2, '0')}:{countdown.seconds.toString().padStart(2, '0')}</span> nữa mở Đăng ký !
                        </p>
                        <p className="text-yellow-700 text-[9px]">
                            {new Date(tournament.registrationOpenDate).toLocaleDateString('vi-VN', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            })}
                        </p>
                    </div>
                ) : (
                    <div className="font-bold">
                        <p className="text-red-700 text-xs">🚨 Hôm nay mở đăng ký!</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PlanningAlertCard;
