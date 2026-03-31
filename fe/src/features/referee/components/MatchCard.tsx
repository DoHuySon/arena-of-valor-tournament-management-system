import { RefereeMatch, startMatch } from "../../../api/refereeAPI";
import EventIcon from "@mui/icons-material/Event";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { getStatusColor, translateMatchStatus, formatDate, formatTime } from "../utils/formatters";
import { toast } from "react-toastify";
import { useState, useEffect } from "react";

interface MatchCardProps {
  match: RefereeMatch;
  onClick: () => void;
  onMatchStarted?: () => void;
  onViewTeam?: (registrationId: number, matchId: number, teamName: string) => void;
  isHighlighted?: boolean;
}

export const MatchCard: React.FC<MatchCardProps> = ({ match, onClick, onMatchStarted, onViewTeam, isHighlighted }) => {
  const [starting, setStarting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [countdown, setCountdown] = useState<string>("");

  const statusLower = match.matchStatus?.toLowerCase();
  const isCompleted = statusLower === "completed" || statusLower === "finished";
  const isPending = statusLower === "pending" || statusLower === "waiting";
  const bothTeamsCheckedIn = match.teamACheckedIn && match.teamBCheckedIn;
  const canStart = isPending && bothTeamsCheckedIn && !match.isBye;

  // Only allow showing check-in buttons on or after the match date (by date, ignore time)
  const isOnOrAfterMatchDate = (() => {
    if (!match.matchDate) return true;

    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const matchDate = new Date(match.matchDate);
      matchDate.setHours(0, 0, 0, 0);

      // Example: today = 24, matchDate = 25  -> false (không cho check-in)
      //          today = 26, matchDate = 25  -> true  (vẫn cho check-in)
      return today.getTime() >= matchDate.getTime();
    } catch {
      // Nếu parse lỗi thì không chặn nút (tránh phá UX)
      return true;
    }
  })();

  // Calculate countdown and check if warning should be shown
  useEffect(() => {
    if (!isPending || !match.matchDate || !match.startTime) {
      setCountdown("");
      return;
    }

    const updateCountdown = () => {
      try {
        const matchDateTime = new Date(`${match.matchDate}T${match.startTime}`);
        const now = new Date();
        const diffMs = matchDateTime.getTime() - now.getTime();
        const diffMinutes = diffMs / (1000 * 60);

        // Only show countdown if within 10 minutes and match hasn't started
        if (diffMinutes <= 10 && diffMinutes > 0) {
          const minutes = Math.floor(diffMinutes);
          const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
          setCountdown(`${minutes}:${seconds.toString().padStart(2, '0')}`);
        } else {
          setCountdown("");
        }
      } catch (error) {
        setCountdown("");
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [isPending, match.matchDate, match.startTime, match.matchStatus]);

  // Check if match is starting soon (within 10 minutes) but not checked in
  const isStartingSoon = () => {
    if (!isPending || !match.matchDate || !match.startTime) return false;

    // Check if at least one team is not TBD
    const hasAtLeastOneRealTeam = match.teamAName !== 'TBD' || match.teamBName !== 'TBD';
    if (!hasAtLeastOneRealTeam) return false;

    try {
      const matchDateTime = new Date(`${match.matchDate}T${match.startTime}`);
      const now = new Date();
      const diffMinutes = (matchDateTime.getTime() - now.getTime()) / (1000 * 60);

      // Return true if within 10 minutes, hasn't passed start time, and not both teams checked in
      return diffMinutes <= 10 && diffMinutes > 0 && !bothTeamsCheckedIn;
    } catch (error) {
      return false;
    }
  };

  const showWarning = isStartingSoon();
  const teamANeedsCheckIn = showWarning && !match.teamACheckedIn;
  const teamBNeedsCheckIn = showWarning && !match.teamBCheckedIn;

  // Debug log
  console.log('MatchCard:', {
    matchId: match.matchId,
    status: match.matchStatus,
    teamACheckedIn: match.teamACheckedIn,
    teamBCheckedIn: match.teamBCheckedIn,
    bothTeamsCheckedIn,
    canStart
  });

  const handleClick = () => {
    if (!isCompleted) {
      onClick();
    }
  };

  const handleStartMatch = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (!bothTeamsCheckedIn) {
      toast.error("Cả hai đội phải check-in trước khi bắt đầu trận đấu");
      return;
    }

    setShowConfirm(true);
  };

  const confirmStartMatch = async () => {
    try {
      setStarting(true);
      await startMatch(match.matchId);
      toast.success("Đã bắt đầu trận đấu");
      setShowConfirm(false);
      if (onMatchStarted) {
        await onMatchStarted();
      }
    } catch (error: any) {
      console.error("Failed to start match:", error);
      toast.error(error?.response?.data?.message || "Không thể bắt đầu trận đấu");
    } finally {
      setStarting(false);
    }
  };

  return (
    <>
      {/* Add keyframe animation in style tag */}
      <style>
        {`
          @keyframes borderBlink {
            0%, 100% { border-color: rgb(239, 68, 68); }
            50% { border-color: transparent; }
          }
          .border-blink {
            animation: borderBlink 1s ease-in-out infinite;
          }
          @keyframes highlightPulse {
            0%, 100% { 
              border-color: rgb(250, 204, 21);
              background-color: rgba(250, 204, 21, 0.2);
              box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.8), 0 0 20px rgba(250, 204, 21, 0.5);
              transform: scale(1);
            }
            50% { 
              border-color: rgb(251, 146, 60);
              background-color: rgba(251, 146, 60, 0.3);
              box-shadow: 0 0 0 8px rgba(251, 146, 60, 0), 0 0 30px rgba(251, 146, 60, 0.8);
              transform: scale(1.02);
            }
          }
          .highlight-pulse {
            animation: highlightPulse 0.8s ease-in-out infinite;
          }
        `}
      </style>

      <div
        onClick={isCompleted ? undefined : handleClick}
        className={`rounded p-1 border-2 transition-all relative ${
          isHighlighted
            ? "bg-yellow-50 dark:bg-yellow-900/30 border-yellow-400 highlight-pulse cursor-pointer z-10"
            : isCompleted
            ? "!bg-gray-300 dark:!bg-gray-700 !border-gray-500 dark:!border-gray-600 !opacity-70 cursor-not-allowed"
            : showWarning
            ? "bg-white dark:bg-gray-800 border-red-500 border-blink hover:shadow-lg cursor-pointer"
            : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-purple-500 hover:shadow-lg cursor-pointer"
        }`}
      >
      {/* Status Badge - Góc trên phải */}
      <div className="absolute top-0.5 right-0.5 flex items-center gap-0.5">
        <span
          className={`inline-block px-1 py-0 rounded-full text-white text-[7px] font-semibold ${getStatusColor(
            match.matchStatus
          )} ${
            match.matchStatus === "RUNNING" || match.matchStatus === "IN_PROGRESS"
              ? "animate-pulse"
              : ""
          }`}
        >
          {translateMatchStatus(match.matchStatus)}
        </span>
      </div>
      {/* Tournament Title */}
      <div className="mb-0.5">
        <p className="text-gray-600 dark:text-gray-400 text-[10px] font-semibold">
          Trận #{match.matchId}
        </p>

        {/* Warning message for teams that need to check in */}
        {showWarning && countdown && (
          <div className="mt-1 px-1.5 py-0.5 bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-700 rounded text-[8px] text-red-700 dark:text-red-300 font-medium animate-pulse">
            ⚠️ Còn <span className="font-bold text-red-900 dark:text-red-100">{countdown}</span> - Cần check-in:{" "}
            {teamANeedsCheckIn && teamBNeedsCheckIn ? (
              <>
                <span className="font-bold">{match.teamAName}</span> và{" "}
                <span className="font-bold">{match.teamBName}</span>
              </>
            ) : teamANeedsCheckIn ? (
              <span className="font-bold">{match.teamAName}</span>
            ) : (
              <span className="font-bold">{match.teamBName}</span>
            )}
          </div>
        )}
      </div>

      {/* Teams */}
      <div className="mb-0.5 space-y-0.5">
        {/* Team A */}
        <div className="flex items-center gap-0.5 bg-gray-50 dark:bg-gray-700 rounded p-0.5 relative">
          {match.teamALogo && match.teamAName !== 'TBD' && (
            <img
              src={match.teamALogo}
              alt={match.teamAName}
              className="w-3.5 h-3.5 rounded-full object-cover border border-blue-500"
            />
          )}
          <span className="text-gray-900 dark:text-white font-medium flex-1 text-[9px] truncate">
            {match.teamAName === 'TBD' ? 'Đang chờ đội' : match.teamAName}
          </span>
          {match.matchStatus?.toUpperCase() === 'PENDING' &&
            isOnOrAfterMatchDate &&
            match.teamARegistrationId &&
            onViewTeam &&
            !match.teamACheckedIn &&
            match.teamACheckInStatus !== 'DISQUALIFIED' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onViewTeam(match.teamARegistrationId!, match.matchId, match.teamAName);
              }}
              className="p-0.5 hover:bg-blue-600 rounded-full transition-colors"
              title="Check-in"
            >
              <CheckCircleIcon className="text-green-400" sx={{ fontSize: 12 }} />
            </button>
          )}
          {match.scoreA !== null && match.scoreA !== undefined && (
            <span className="text-blue-600 dark:text-blue-400 font-bold text-[10px] ml-auto">
              {match.scoreA}
            </span>
          )}
        </div>

        {/* VS */}
        <div className="text-center text-gray-600 dark:text-gray-400 font-bold text-[7px] leading-none relative h-3 flex items-center justify-center gap-1">
          <span>VS</span>
          {canStart && (
            <button
              onClick={handleStartMatch}
              disabled={starting}
              className="w-4 h-4 flex items-center justify-center bg-green-600 hover:bg-green-700 text-white rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              title="Bắt đầu trận đấu"
            >
              <PlayArrowIcon sx={{ fontSize: 12 }} />
            </button>
          )}
        </div>

        {/* Team B */}
        <div className="flex items-center gap-0.5 bg-gray-50 dark:bg-gray-700 rounded p-0.5 relative">
          {match.teamBLogo && match.teamBName !== 'TBD' && (
            <img
              src={match.teamBLogo}
              alt={match.teamBName}
              className="w-3.5 h-3.5 rounded-full object-cover border border-red-500"
            />
          )}
          <span className="text-gray-900 dark:text-white font-medium flex-1 text-[9px] truncate">
            {match.teamBName === 'TBD' ? 'Đang chờ đội' : match.teamBName}
          </span>
          {match.matchStatus?.toUpperCase() === 'PENDING' &&
            isOnOrAfterMatchDate &&
            match.teamBRegistrationId &&
            onViewTeam &&
            !match.teamBCheckedIn &&
            match.teamBCheckInStatus !== 'DISQUALIFIED' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onViewTeam(match.teamBRegistrationId!, match.matchId, match.teamBName);
              }}
              className="p-0.5 hover:bg-red-600 rounded-full transition-colors"
              title="Check-in"
            >
              <CheckCircleIcon className="text-green-400" sx={{ fontSize: 12 }} />
            </button>
          )}
          {match.scoreB !== null && match.scoreB !== undefined && (
            <span className="text-red-600 dark:text-red-400 font-bold text-[10px] ml-auto">
              {match.scoreB}
            </span>
          )}
        </div>
      </div>

      {/* Match Details */}
      <div className="space-y-0 text-[8px] leading-tight">
        <div className="flex items-center gap-0.5 text-gray-600 dark:text-gray-300">
          <EventIcon sx={{ fontSize: 9 }} className="text-purple-400" />
          <span>{formatDate(match.matchDate)}</span>
          <span className="mx-0.5">•</span>
          <AccessTimeIcon sx={{ fontSize: 9 }} className="text-purple-400" />
          <span>
            {formatTime(match.startTime)} - {formatTime(match.endTime)}
          </span>
        </div>
        {match.venueName && (
          <div className="flex items-center gap-0.5 text-gray-600 dark:text-gray-300">
            <LocationOnIcon sx={{ fontSize: 9 }} className="text-purple-400" />
            <span className="truncate">{match.venueName}</span>
          </div>
        )}
      </div>

      {/* Confirm Modal */}
      {showConfirm && (
        <>
          <div className="fixed inset-0 bg-black/50 z-[100]" onClick={(e) => {
            e.stopPropagation();
            setShowConfirm(false);
          }} />
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-md w-full">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                Xác nhận bắt đầu trận đấu
              </h3>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Bạn có chắc muốn bắt đầu trận đấu giữa <strong>{match.teamAName}</strong> và <strong>{match.teamBName}</strong>?
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowConfirm(false);
                  }}
                  disabled={starting}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    confirmStartMatch();
                  }}
                  disabled={starting}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {starting && (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  )}
                  Bắt đầu
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
    </>
  );
};
