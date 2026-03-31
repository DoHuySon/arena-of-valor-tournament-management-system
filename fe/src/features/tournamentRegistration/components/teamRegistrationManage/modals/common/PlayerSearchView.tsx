import { useState } from "react";
import { toast } from "react-toastify";
import userSearchService, {
  UserSearchDTO,
} from "../../../../services/userSearchService";
import PlayerCard from "./PlayerCard";
import { Position, WaitingListPlayer } from "../../../../../../types/registration";

interface Props {
  teamId: number;
  tournamentId: number;
  onInviteSent: () => void;
  roleKey?: string;
}

const ROLE_MAP: Record<string, Position> = {
  'top': 'TOP',
  'jungle': 'JUNGLE',
  'mid': 'MID',
  'ad': 'ADC',
  'sp': 'SUPPORT',
  'reserve': 'MID' // Default for reserve
};

export default function PlayerSearchView({
  teamId,
  tournamentId,
  onInviteSent,
  roleKey
}: Props) {
  // --- LOGIC GIỮ NGUYÊN ---
  const [searchKeyword, setSearchKeyword] = useState("");
  const [players, setPlayers] = useState<UserSearchDTO[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [invitedPlayerIds, setInvitedPlayerIds] = useState<Set<number>>(
    new Set()
  );

  const handleSearch = async () => {
    if (!searchKeyword.trim()) {
      toast.warn("Vui lòng nhập từ khóa tìm kiếm.");
      return;
    }

    setIsSearching(true);
    try {
      const response = await userSearchService.searchUsersSimple(
        searchKeyword,
        tournamentId
      );
      setPlayers(response.data.data);
      if (response.data.data.length === 0) {
        toast.info("Không tìm thấy người chơi nào.");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Tìm kiếm thất bại.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleInviteSuccess = (playerId: number) => {
      setInvitedPlayerIds((prev) => new Set(prev).add(playerId));
      onInviteSent();
  };

  // --- LAYOUT COMPACT ---
  return (
    <div className="space-y-3 h-full flex flex-col">
      {/* Search Bar - Compact */}
      <div className="relative flex-shrink-0">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <input
          type="text"
          placeholder="Tìm theo tên hoặc email..."
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleSearch()}
          className="w-full pl-9 pr-3 py-2 text-sm bg-gray-800/60 border border-gray-700/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#c8aa6e] focus:border-[#c8aa6e] transition-colors"
        />
      </div>

      {/* Results - Compact */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
        {isSearching ? (
          <div className="flex items-center justify-center py-6">
            <div className="w-6 h-6 border-4 border-t-transparent rounded-full animate-spin border-[#c8aa6e]"></div>
          </div>
        ) : players.length > 0 ? (
          <div className="grid grid-cols-1 gap-3">
            {players.map((player) => {
              const isInvited = invitedPlayerIds.has(player.id);
              // Map UserSearchDTO to WaitingListPlayer
              const mappedPlayer: WaitingListPlayer = {
                  id: player.id,
                  userId: player.id,
                  userName: player.name,
                  userAvatar: player.avatarUrl,
                  mainPosition: roleKey ? (ROLE_MAP[roleKey] || 'MID') : 'MID', // Default or mapped
                  subPosition: undefined,
                  description: player.rank ? `Rank: ${player.rank}` : player.email,
                  createdDate: new Date().toISOString()
              };

              return (
                <PlayerCard
                    key={player.id}
                    player={mappedPlayer}
                    teamId={teamId}
                    tournamentId={tournamentId}
                    onInviteSent={handleInviteSuccess}
                    isInviteSent={isInvited}
                />
              );
            })}
          </div>
        ) : (
            <div className="text-center py-6 text-gray-500 text-sm">
                <p>Nhập từ khoá để tìm kiếm người chơi trong hệ thống.</p>
            </div>
        )}
      </div>
    </div>
  );
}
