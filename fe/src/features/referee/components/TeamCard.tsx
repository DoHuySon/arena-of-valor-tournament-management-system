import { TeamCheckIn } from "../../../api/refereeAPI";
import PeopleIcon from "@mui/icons-material/People";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";

interface TeamCardProps {
  team: TeamCheckIn;
  onClick: (team: TeamCheckIn) => void;
}

export const TeamCard: React.FC<TeamCardProps> = ({ team, onClick }) => {
  const getCardBorderColor = () => {
    switch (team.checkInStatus) {
      case "CHECKED_IN":
        return "border-green-500 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/10";
      case "DISQUALIFIED":
        return "border-red-500 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/10";
      default:
        return "border-brand-border bg-gradient-to-br from-brand-surface to-brand-surface-soft";
    }
  };

  const getStatusBadge = () => {
    switch (team.checkInStatus) {
      case "CHECKED_IN":
        return (
          <div className="flex items-center gap-1 px-2 py-0.5 bg-green-100 dark:bg-green-800/30 border border-green-500 rounded">
            <CheckCircleIcon sx={{ fontSize: 14 }} className="text-green-600" />
            <span className="text-green-700 dark:text-green-300 text-[11px] font-medium">Đã check-in</span>
          </div>
        );
      case "DISQUALIFIED":
        return (
          <div className="flex items-center gap-1 px-2 py-0.5 bg-red-100 dark:bg-red-800/30 border border-red-500 rounded">
            <CancelIcon sx={{ fontSize: 14 }} className="text-red-600" />
            <span className="text-red-700 dark:text-red-300 text-[11px] font-medium">Bỏ giải</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-1 px-2 py-0.5 bg-yellow-100 dark:bg-yellow-800/30 border border-yellow-500 rounded">
            <HourglassEmptyIcon sx={{ fontSize: 14 }} className="text-yellow-600" />
            <span className="text-yellow-700 dark:text-yellow-300 text-[11px] font-medium">Đang chờ</span>
          </div>
        );
    }
  };

  return (
    <div
      onClick={() => onClick(team)}
      className={`rounded-theme p-5 border-2 ${getCardBorderColor()} hover:border-brand-accent hover:shadow-theme-xl transition-all cursor-pointer transform hover:scale-105 relative`}
    >
      {/* Check-in Status Badge - Góc trên phải */}
      <div className="absolute top-3 right-3 z-10">
        {getStatusBadge()}
      </div>

      <div className="flex items-center gap-4 mb-3">
        {team.teamLogo ? (
          <img
            src={team.teamLogo}
            alt={team.teamName}
            className="w-20 h-20 rounded-full object-cover border-4 border-brand-accent shadow-theme-lg ring-2 ring-brand-accent/20"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand-accent to-purple-600 flex items-center justify-center text-white font-bold text-2xl shadow-theme-lg">
            {team.teamName.charAt(0)}
          </div>
        )}
        <div className="flex-1 pr-24">
          <h3 className="text-brand-text-main font-bold text-xl">{team.teamName}</h3>
          <p className="text-brand-text-muted text-sm mt-1">{team.tournamentTitle}</p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-brand-border">
        <div className="flex items-center gap-2 text-brand-text-muted">
          <PeopleIcon className="text-brand-accent" />
          <span className="font-semibold">{team.memberCount} thành viên</span>
        </div>
        {(team.bannedCount ?? 0) > 0 && (
          <div className="flex items-center gap-1 px-3 py-1.5 bg-red-500/20 border-2 border-red-500 rounded-theme">
            <BlockIcon className="text-red-500 text-sm" />
            <span className="text-red-500 text-xs font-bold">{team.bannedCount} bị báo cáo</span>
          </div>
        )}
      </div>
    </div>
  );
};
