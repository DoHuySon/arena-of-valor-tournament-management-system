import React, { useEffect, useState } from "react";
import BusinessIcon from "@mui/icons-material/Business";
import { useAuth } from "../../../context/AuthContext";
import tournamentRegistrationService from "../../tournamentRegistration/services/tournamentRegistrationService";

type CardTournamentProps = {
  id: number;
  image?: string;
  name: string;
  current: number;
  max: number;
  organizationUnit: string;
  timeLeft: string;
  dateRange: string;
  totalPrize: number;
  status?: 'UPCOMING' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSE' | 'ONGOING' | 'FINISHED';
  onView?: (id: number) => void;
  onRegister?: (id: number) => void;
};

const CardTournament: React.FC<CardTournamentProps> = ({
  id,
  image,
  name,
  current,
  max,
  organizationUnit,
  timeLeft,
  dateRange,
  totalPrize,
  status,
  onView,
  onRegister,
}) => {
  const { user } = useAuth();
  const [isRegistered, setIsRegistered] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  useEffect(() => {
    const checkRegistrationStatus = async () => {
      if (!user?.id || !id) return;

      setIsCheckingStatus(true);
      try {
        const status =
          await tournamentRegistrationService.checkRegistrationStatus(
            Number(user.id),
            id
          );
        setIsRegistered(status.isRegistered);
      } catch (error) {
        console.error("Error checking registration status:", error);
        setIsRegistered(false);
      } finally {
        setIsCheckingStatus(false);
      }
    };

    checkRegistrationStatus();
  }, [user?.id, id]);

  return (
    <div
      className="bg-white/10 border border-white/20 rounded-2xl shadow-xl
        backdrop-blur-xl p-3 sm:p-4 lg:p-5 flex flex-col items-center w-full"
    >
      <div className="w-full h-24 sm:h-28 md:h-32 lg:h-36 bg-gray-200 rounded-xl flex items-center justify-center mb-2 overflow-hidden">
        {image ? (
          <img src={image} alt={name} className="w-full h-full object-cover" />
        ) : (
          <svg width="64" height="64" fill="none" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="16" fill="#e5e7eb" />
            <circle cx="32" cy="32" r="14" fill="#cbd5e1" />
            <circle cx="48" cy="20" r="6" fill="#cbd5e1" />
          </svg>
        )}
      </div>
      <div className="w-full text-left">
        <h4 className="text-sm sm:text-base lg:text-lg font-semibold text-white mb-2 sm:mb-3 line-clamp-2">
          {name}
        </h4>
        <div className="flex justify-between items-center text-xs sm:text-sm text-gray-300 mb-1">
          <span>Số lượng</span>
          <span>
            {current}/{max}
          </span>
        </div>
        <div className="w-full h-1 bg-gray-300 dark:bg-gray-700 rounded mb-2">
          <div
            className="h-1 bg-purple-500 rounded"
            style={{ width: `${(current / max) * 100}%` }}
          ></div>
        </div>
        <div className="flex items-center text-sm sm:text-base lg:text-lg font-semibold text-purple-300 mb-1">
          <span className="mr-1 sm:mr-2 text-xs sm:text-sm lg:text-base">
            <BusinessIcon fontSize="small" />
          </span>{" "}
          <span className="text-xs sm:text-sm lg:text-base truncate">
            {organizationUnit}
          </span>
        </div>
        <div className="flex items-center text-xs sm:text-sm text-gray-300 mb-2">
          <span className="mr-1 sm:mr-2">💰</span>
          <span className="truncate">
            {Number(totalPrize).toLocaleString("vi-VN")} VNĐ
          </span>
        </div>
        <div className="text-xs sm:text-sm text-gray-300 mb-1">
          <span>⏳ {timeLeft}</span>
        </div>
        <div className="flex items-center text-xs sm:text-sm text-gray-300 mb-1">
          <span className="mr-1 sm:mr-2">📅</span>
          <span className="truncate">{dateRange}</span>
        </div>
        <div className="flex gap-1 sm:gap-2 mt-2">
          <button
            className="flex-1 py-1.5 sm:py-2 px-2 sm:px-4 bg-white/10 backdrop-blur-xl border-white/20 text-gray-300 hover:bg-white/[0.03] hover:text-gray-50
                                    transition-colors rounded-lg border text-xs sm:text-sm"
            onClick={(e) => {
              e.preventDefault();
              if (onView) onView(id);
            }}
          >
            Xem
          </button>
          {onRegister && (
            <button
              className={`flex-1 py-1.5 sm:py-2 px-2 sm:px-4 backdrop-blur-xl border text-xs sm:text-sm rounded-lg
            transition-colors ${
              status === 'REGISTRATION_CLOSE' || status === 'ONGOING'
                ? "bg-orange-500/40 border-orange-500/60 text-orange-200 cursor-not-allowed"
                : current >= max
                  ? "bg-red-600/40 border-red-500/60 text-red-200 cursor-not-allowed"
                  : isRegistered
                    ? "bg-green-500/40 border-green-500/60 text-green-200 shadow-lg shadow-green-500/30 cursor-default"
                    : "bg-white/10 border-white/20 text-gray-300 hover:bg-white/[0.03] hover:text-gray-50"
            }`}
              onClick={() => !isRegistered && current < max && status === 'REGISTRATION_OPEN' && onRegister(id)}
              disabled={isCheckingStatus || isRegistered || current >= max || status !== 'REGISTRATION_OPEN'}
            >
              {isCheckingStatus ? (
                <span className="flex items-center justify-center gap-1">
                  <span className="w-3 h-3 border-2 border-t-transparent rounded-full animate-spin"></span>
                  <span>...</span>
                </span>
              ) : status === 'REGISTRATION_CLOSE' ? (
                <span className="flex items-center justify-center gap-1">
                  <span>🔒</span> Đã đóng đăng ký
                </span>
              ) : status === 'ONGOING' ? (
                <span className="flex items-center justify-center gap-1">
                  <span></span> Đang diễn ra
                </span>
              ) : status === 'FINISHED' ? (
                <span className="flex items-center justify-center gap-1">
                  <span>🏁</span> Đã kết thúc
                </span>
              ) : current >= max ? (
                <span className="flex items-center justify-center gap-1">
                  <span>🚫</span> Đã đủ đội
                </span>
              ) : isRegistered ? (
                <span className="flex items-center justify-center gap-1">
                  <span></span> Đã tham gia
                </span>
              ) : (
                "Tham gia"
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CardTournament;
