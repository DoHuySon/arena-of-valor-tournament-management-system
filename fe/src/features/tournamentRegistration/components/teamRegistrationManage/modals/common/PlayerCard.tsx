import { useState } from "react";
import { toast } from "react-toastify";
import { WaitingListPlayer } from "../../../../../../types/registration";
import teamService from "../../../../services/teamService";

interface Props {
  player: WaitingListPlayer;
  teamId: number;
  tournamentId: number;
  onInviteSent: (playerId: number) => void;
  isInviteSent: boolean;
}

export default function PlayerCard({
  player,
  teamId,
  tournamentId,
  onInviteSent,
  isInviteSent,
}: Props) {
  const [isInviting, setIsInviting] = useState(false);

  const handleInvite = async () => {
    setIsInviting(true);
    try {
      await teamService.inviteMemberToTournament(teamId, tournamentId, player.userId);
      toast.success(`Đã gửi lời mời đến ${player.userName}.`);
      onInviteSent(player.userId);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Gửi lời mời thất bại."
      );
    } finally {
      setIsInviting(false);
    }
  };

  // --- LAYOUT GAMER STYLE ---
  return (
    <div className="group flex items-center px-3 py-2.5 bg-[#0b1426]/40 hover:bg-[#1e282d] border border-white/5 hover:border-[#c8aa6e] hover:shadow-[0_0_15px_rgba(200,170,110,0.15)] transition-all duration-300 relative rounded-sm overflow-hidden">
      {/* Glow effect on hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#c8aa6e]/0 via-[#c8aa6e]/5 to-[#c8aa6e]/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none"></div>
      
      {/* Avatar & Position */}
      <div className="relative mr-3 flex-shrink-0">
        <div className="relative">
            <img
                src={player.userAvatar || `https://ui-avatars.com/api/?name=${player.userName}&background=random`}
                alt={player.userName}
                className="w-9 h-9 rounded-full border border-[#463714] group-hover:border-[#c8aa6e] transition-colors object-cover"
            />
            {/* Level/Rank indicator placeholder or decoration */}
            <div className="absolute -top-1 -left-1 w-full h-full rounded-full border border-white/10 scale-110 opacity-0 group-hover:opacity-100 transition-all duration-500"></div>
        </div>
        <div className="absolute -bottom-1 -right-1 bg-[#010a13] rounded-full p-[2px] border border-[#463714] group-hover:border-[#c8aa6e] transition-colors">
            <img 
                src={`/positions/${player.mainPosition === 'ADC' ? 'AD' : player.mainPosition.charAt(0) + player.mainPosition.slice(1).toLowerCase()}.png`}
                alt={player.mainPosition}
                className="w-3 h-3"
                onError={(e) => e.currentTarget.style.display = 'none'}
            />
        </div>
      </div>

      {/* Player Info */}
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
        <div className="flex items-center gap-2">
            <span className="text-[#f0e6d2] text-xs font-bold truncate group-hover:text-[#c8aa6e] transition-colors leading-none">
                {player.userName}
            </span>
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#010a13] border border-white/10">
                <span className="text-[#888] text-[9px] font-bold leading-none uppercase tracking-wider">{player.mainPosition}</span>
                {player.subPosition && <span className="text-[#555] text-[9px] leading-none">/ {player.subPosition}</span>}
            </div>
        </div>
        {player.description ? (
            <p className="text-[#888] text-[10px] truncate italic leading-tight group-hover:text-[#aaa] transition-colors">
                "{player.description}"
            </p>
        ) : (
             <p className="text-[#555] text-[10px] italic leading-tight">Chưa có mô tả</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center ml-3">
        <button
            onClick={handleInvite}
            disabled={isInviting || isInviteSent}
            className={`w-20 h-7 border text-[10px] font-bold uppercase flex items-center justify-center transition-all relative overflow-hidden group/btn ${
            isInviteSent
                ? "border-[#3c3c41] bg-[#1e2328] text-[#5c5b57] cursor-not-allowed"
                : isInviting
                ? "border-[#463714] bg-[#1e2328] text-[#cdbe91] cursor-wait"
                : "border-[#463714] bg-[#1e2328] text-[#cdbe91] hover:border-[#c8aa6e] hover:text-[#010a13] hover:bg-[#c8aa6e]"
            }`}
        >
            {isInviteSent ? (
                <span className="flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    Đã gửi
                </span>
            ) : isInviting ? (
                <div className="w-3.5 h-3.5 border-2 border-[#cdbe91]/30 border-t-[#cdbe91] rounded-full animate-spin" />
            ) : (
                <span className="relative z-10 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    Mời
                </span>
            )}
        </button>
      </div>
    </div>
  );
}
