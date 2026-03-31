import { BsArrowRight, BsTrash, BsPeople, BsPerson, BsHourglassSplit, BsMoon, BsAirplane, BsBroadcast, BsCalendar3, BsGeoAlt, BsTrophy } from "react-icons/bs";
import { FaCrown } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

// Icon shortcuts for cleaner code
const Icons = {
  Broadcast: BsBroadcast,
  Trophy: BsTrophy,
  Calendar: BsCalendar3,
  Location: BsGeoAlt,
};

export interface TeamExtraData {
  upcomingMatch: any;
  pendingRequestsCount: number;
  currentTournament: any;
  recommendedTournament: any;
}


interface TeamListItemProps {
  team: any;
  type: "leader" | "member" | "pending";
  extraData?: TeamExtraData;
  onViewDetails?: (team: any) => void;
  onLeave?: (teamId: number) => void;
  onDisband?: (teamId: number) => void;
  onCancelRequest?: (requestId: number) => void;
}

export default function TeamListItem({
  team,
  type,
  extraData,
  onViewDetails,
  onLeave,
  onDisband,
  onCancelRequest,
}: TeamListItemProps) {
  const navigate = useNavigate();
const getHoverBorderColor = () => {
    const colors = [
      'hover:border-orange-500 hover:shadow-[0_10px_40px_-10px_rgba(234,88,12,0.6)]',
      'hover:border-yellow-500 hover:shadow-[0_10px_40px_-10px_rgba(234,179,8,0.6)]',
      'hover:border-red-500 hover:shadow-[0_10px_40px_-10px_rgba(239,68,68,0.6)]',
      'hover:border-blue-500 hover:shadow-[0_10px_40px_-10px_rgba(59,130,246,0.6)]',
      'hover:border-purple-500 hover:shadow-[0_10px_40px_-10px_rgba(168,85,247,0.6)]',
      'hover:border-pink-500 hover:shadow-[0_10px_40px_-10px_rgba(236,72,153,0.6)]',
    ];
    const index = team.id ? team.id % colors.length : 0;
    return colors[index];
  };
  const getStatusBadge = () => {
    if (type === "pending") {
      return (
        <div className="flex items-center gap-2 justify-center px-3 py-1.5 rounded-theme bg-warning-500/15 text-warning-300 border border-warning-500/20 text-xs font-bold">
          <BsHourglassSplit /> Đang chờ duyệt
        </div>
      );
    }

    // Check for important activities that should be displayed instead of suggestions
    const hasUpcomingMatch = extraData?.upcomingMatch; // Use extraData
    const hasPendingRequests = extraData?.pendingRequestsCount && extraData.pendingRequestsCount > 0; // Use extraData
    const isInTournament = extraData?.currentTournament; // Use extraData

    // Priority 1: Show upcoming match
    if (hasUpcomingMatch) {
      const match = extraData.upcomingMatch;
      const matchDate = match.matchTime ? new Date(match.matchTime) : null;

      return (
        <div
          className="bg-brand-surface-soft rounded-theme p-2.5 border border-error-500/20 cursor-pointer transition-colors hover:bg-brand-surface hover:border-error-500/40"
          onClick={(e) => {
            e.stopPropagation();
            if (match.tournamentId && match.matchId) {
              navigate(`/tournaments/${match.tournamentId}/results`);
            }
          }}
        >
          {/* Badge */}
          <div className="flex items-center gap-1.5 text-error-400 text-[10px] font-bold uppercase mb-1.5">
            <BsBroadcast /> Trận đấu sắp diễn ra
          </div>

          {/* Versus */}
          <div className="text-sm font-bold text-brand-text-main mb-2">
            <span className="text-error-500 italic">vs</span>{" "}
            <span className="truncate inline-block max-w-[180px] align-bottom">
              {match.opponentName || "TBD"}
            </span>
          </div>

          {/* Match Info */}
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div>
              <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                <Icons.Calendar className="text-[9px]" />
              </div>
              {matchDate ? (
                <div className="text-brand-text-main font-bold">
                  {matchDate.toLocaleDateString('vi-VN')}
                  <div className="text-error-400">{matchDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</div>
                </div>
              ) : (
                <div className="text-brand-text-muted">Chưa có lịch</div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                <Icons.Location className="text-[9px]" />
              </div>
              <div className="text-brand-text-main font-bold line-clamp-2">{match.matchLocation || "Thi đấu Online"}</div>
            </div>
          </div>

          {/* Tournament Name */}
          <div className="text-[9px] text-brand-text-muted mt-2 flex flex-col gap-0.5">
            <span className="truncate">• {match.tournamentName}</span>
            <span className="text-error-400 font-semibold text-right">Xem chi tiết →</span>
          </div>
        </div>
      );
    }

    // Priority 2: Show pending join requests (for leaders)
    if (type === "leader" && hasPendingRequests) {
      return (
        <div className="bg-brand-surface-soft rounded-theme p-2.5 border border-brand-accent/20 cursor-pointer transition-colors hover:bg-brand-surface hover:border-brand-accent/40">
          {/* Badge */}
          <div className="flex items-center gap-1.5 text-brand-accent text-[10px] font-bold uppercase mb-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse"></div>
            <span>Yêu cầu tham gia</span>
          </div>

          {/* Count */}
          <div className="text-sm font-bold text-brand-text-main mb-2">
            <span className="text-brand-accent text-2xl">{extraData.pendingRequestsCount}</span> thành viên mới
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div>
              <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                <BsPeople className="text-[9px]" />
              </div>
              <div className="text-brand-text-main font-bold">Cần duyệt</div>
            </div>

            <div>
              <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                <BsHourglassSplit className="text-[9px]" />
              </div>
              <div className="text-brand-text-main font-bold">Đang chờ</div>
            </div>
          </div>

          {/* Action hint */}
          <div className="text-[9px] text-brand-text-muted mt-2 truncate flex items-center justify-between">
            <span>• Nhấn "Vào quản lý"</span>
            <span className="text-brand-accent font-semibold">Xem chi tiết →</span>
          </div>
        </div>
      );
    }

    // Priority 3: Show tournament status (only for REGISTRATION_OPEN)
    if (isInTournament) {
      const tournament = extraData.currentTournament;
      const isPending = tournament.registrationStatus === 'PENDING';
      const isRegistrationOpen = tournament.tournamentStatus === 'REGISTRATION_OPEN';

      // Only show if tournament is still in registration phase, otherwise fall through to default
      if (isRegistrationOpen) {
      return (
        <div
          className={`bg-brand-surface-soft rounded-theme p-2.5 border cursor-pointer transition-colors hover:bg-brand-surface ${
            isPending
              ? 'border-warning-500/20 hover:border-warning-500/40'
              : 'border-success-500/20 hover:border-success-500/40'
          }`}
          onClick={(e) => {
             e.stopPropagation();
             navigate(`/tournaments/${tournament.tournamentId}`);
          }}
        >
          {/* Badge */}
          <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase mb-1.5 ${
            isPending ? 'text-warning-400' : 'text-success-400'
          }`}>
            <BsTrophy /> {isPending ? 'Cần hoàn thiện đơn đăng ký' : 'Đã đăng ký'}
          </div>

          {/* Tournament Name */}
          <div className="text-sm font-bold text-brand-text-main mb-2">
            <span className="truncate inline-block max-w-[200px] align-bottom">
              {tournament.tournamentTitle}
            </span>
          </div>

          {/* Tournament Info */}
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div>
              <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                <BsCalendar3 className="text-[9px]" />
              </div>
              <div className="text-brand-text-main font-bold">
                {tournament.startDate ? new Date(tournament.startDate).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : 'Chưa xác định'}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                <BsPeople className="text-[9px]" />
              </div>
              <div className={`font-bold ${isPending ? 'text-warning-400' : 'text-success-400'}`}>
                {isPending ? 'Chờ thanh toán' : 'Đã xác nhận'}
              </div>
            </div>
          </div>

          {/* Action hint */}
          <div className="text-[9px] text-brand-text-muted mt-2 truncate flex items-center justify-between">
            <span className={`font-semibold ${isPending ? 'text-warning-400' : 'text-success-400'}`}>Xem chi tiết →</span>
          </div>
        </div>
      );
      }
    }

    // Only show suggestions if no important activities
    if (type === "leader") {
      const currentMembers = team.totalMembers || team.memberCount || 1;
      const maxMembers = team.maxMembers || 7;
      const isIncomplete = currentMembers < maxMembers;

      if (isIncomplete) {
        // Team needs members - suggest tournaments with many solo players
        return (
          <div className="bg-brand-surface-soft rounded-theme p-2.5 border border-brand-accent/20 cursor-pointer transition-colors hover:bg-brand-surface hover:border-brand-accent/40">
            {/* Badge */}
            <div className="flex items-center gap-1.5 text-brand-accent text-[10px] font-bold uppercase mb-1.5">
              <BsPeople /> Tuyển thành viên
            </div>

            {/* Message */}
            <div className="text-sm font-bold text-brand-text-main mb-2">
              <span className="truncate inline-block max-w-[200px] align-bottom">
                Cần thêm thành viên
              </span>
            </div>

            {/* Team Info */}
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div>
                <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                  <BsPerson className="text-[9px]" />
                </div>
                <div className="text-brand-text-main font-bold">
                  {currentMembers}/{maxMembers} thành viên
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                  <BsHourglassSplit className="text-[9px]" />
                </div>
                <div className="text-brand-accent font-bold">
                  Còn {maxMembers - currentMembers} vị trí
                </div>
              </div>
            </div>


          </div>
        );
      } else if (extraData?.recommendedTournament) {
        // Team is complete - suggest tournaments from API
        const suggestion = extraData.recommendedTournament;
        const tournamentId = suggestion.id || suggestion.tournamentId;
        const isFull = suggestion.registeredTeams >= suggestion.numberOfTeam;
        const isRegistrationOpen = suggestion.status === 'REGISTRATION_OPEN';

        // Don't show if tournament is full
        if (isFull) {
          return (
            <div className="status-badge bg-brand-surface-soft text-brand-text-muted border border-theme w-full justify-center py-2 rounded-theme">
                <BsMoon /> Chưa có hoạt động
            </div>
          );
        }

        return (
          <div
            className="bg-brand-surface-soft rounded-theme p-2.5 border border-warning-500/20 cursor-pointer transition-colors hover:bg-brand-surface hover:border-warning-500/40"
            onClick={(e) => {
              e.stopPropagation();
              if (tournamentId) {
                navigate(`/tournaments/${tournamentId}`);
              }
            }}
          >
            {/* Badge */}
            <div className="flex items-center gap-1.5 text-warning-400 text-[10px] font-bold uppercase mb-1.5">
              <BsTrophy /> Đề xuất giải đấu
            </div>

            {/* Tournament Name */}
            <div className="text-sm font-bold text-brand-text-main mb-2">
              <span className="truncate inline-block max-w-[200px] align-bottom">
                {suggestion.title}
              </span>
            </div>

            {/* Tournament Info */}
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div>
                <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                  <Icons.Calendar className="text-[9px]" />
                </div>
                <div className="text-brand-text-main font-bold">
                  {isRegistrationOpen ? 'Đang mở' : 'Sắp mở'}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1 text-brand-text-muted mb-0.5">
                  <BsPeople className="text-[9px]" />
                </div>
                <div className="text-warning-400 font-bold">
                  {suggestion.registeredTeams || 0}/{suggestion.numberOfTeam || '?'} đội
                </div>
              </div>
            </div>

            {/* Action hint */}
            <div className="text-[9px] text-brand-text-muted mt-2 truncate flex items-center justify-between">
              <span>• Phù hợp với đội</span>
              <span className="text-warning-400 font-semibold">Xem chi tiết →</span>
            </div>
          </div>
        );
      } else {
         // Fallback if no recommendation
         return (
            <div className="status-badge bg-brand-surface-soft text-brand-text-muted border border-theme w-full justify-center py-2 rounded-theme">
                <BsMoon /> Chưa có hoạt động
            </div>
         );
      }
    }

    // Default for member teams
    return (
      <div className="status-badge bg-brand-surface-soft text-brand-text-muted border border-theme w-full justify-center py-2 rounded-theme">
        <BsMoon /> Chưa có hoạt động
      </div>
    );
  };

  if (type === "pending") {
    return (
      <div className="flex flex-col h-full bg-brand-surface-soft border border-theme border-dashed hover:border-brand-accent/50 rounded-2xl overflow-hidden transition-all group opacity-75 hover:opacity-100">
        <div className="p-5 flex-1 flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 bg-brand-surface rounded-full flex items-center justify-center mb-3 group-hover:bg-brand-surface-hover transition-colors">
            <BsAirplane className="text-2xl text-brand-text-muted group-hover:text-brand-text-main" />
          </div>
          <h3 className="font-header text-lg text-brand-text-main truncate mb-1">{team.teamName}</h3>
          {getStatusBadge()}
          <p className="text-[10px] text-brand-text-muted mt-auto">
            Đã gửi yêu cầu: {new Date(team.createdAt || Date.now()).toLocaleDateString()}
          </p>
        </div>
        <div className="px-5 py-3 bg-brand-surface flex justify-center items-center border-t border-theme">
          <button
            onClick={() => onCancelRequest && onCancelRequest(team.id)}
            className="text-xs font-bold text-brand-text-muted hover:text-brand-text-main flex items-center gap-1 transition-colors"
          >
            Hủy yêu cầu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-full bg-brand-surface-soft border border-theme rounded-2xl overflow-hidden transition-all hover:-translate-y-1 group relative ${getHoverBorderColor()}`}>
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-4 relative z-10">
          <img
            src={team.teamLogo || `https://ui-avatars.com/api/?name=${encodeURIComponent(team.teamName)}&background=random&rounded=true`}
            className="w-12 h-12 rounded-xl shadow-theme border border-theme"
            alt={team.teamName}
          />
          <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-theme border flex items-center gap-1 ${
            type === 'leader'
              ? 'bg-warning-500/10 text-warning-400 border-warning-500/20'
              : 'bg-brand-accent-soft text-brand-accent border-brand-accent/20'
          }`}>
            {type === 'leader' ? <><FaCrown /> Đội trưởng</> : <><BsPerson /> Member</>}
          </span>
        </div>

        <h3 className="font-header text-lg text-brand-text-main truncate mb-1">{team.teamName}</h3>

        <div className="flex items-center gap-3 text-xs text-brand-text-muted mb-4 font-mono border-b border-theme pb-3">
          <span className="text-brand-accent font-bold">
            [{team.teamShortName || team.teamName.substring(0, 3).toUpperCase()}]
          </span>
          <span>•</span>
          <span className="flex items-center gap-1"><BsPeople /> {team.totalMembers || team.memberCount || 1}/{team.maxMembers || 7}</span>
        </div>

        <div className="bg-transparent rounded-theme p-0 pt-1 mt-auto">
          {getStatusBadge()}
        </div>
      </div>

      <div className="px-5 py-3 bg-brand-surface flex justify-between items-center border-t border-theme">
        <button
          onClick={() => onViewDetails && onViewDetails(team)}
          className="text-xs font-bold text-brand-text-muted hover:text-brand-text-main flex items-center gap-1 transition-colors"
        >
          {type === 'leader' ? 'Vào quản lý' : 'Xem chi tiết'} <BsArrowRight />
        </button>
        {type === 'leader' ? (
          <button
            onClick={() => onDisband && onDisband(team.id)}
            className="text-brand-text-muted hover:text-error-500 transition-colors"
            title="Giải tán đội"
          >
            <BsTrash />
          </button>
        ) : (
          <button
            onClick={() => onLeave && onLeave(team.id)}
            className="text-brand-text-muted hover:text-error-500 transition-colors"
            title="Rời đội"
          >
            <BsTrash />
          </button>
        )}
      </div>
    </div>
  );
}
