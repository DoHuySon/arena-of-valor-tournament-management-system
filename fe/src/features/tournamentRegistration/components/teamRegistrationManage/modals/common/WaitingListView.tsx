import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { WaitingListPlayer, Position, SentInvitationDTO } from "../../../../../../types/registration";
import waitingListService from "../../../../services/waitingListService";
import teamService from "../../../../services/teamService";
import PlayerCard from "./PlayerCard";

// Custom hook để debounce, tránh gọi API liên tục khi gõ
function useDebounce(value: string, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
}

interface Props {
  teamId: number;
  tournamentId: number;
  onRefresh?: () => void;
}

type PositionKey = Position | "ALL";
const positions: { key: PositionKey; label: string; img?: string }[] = [
  { key: "ALL", label: "Tất cả", img: "/positions/All.png" },
  { key: "TOP", label: "Đường trên", img: "/positions/Top.png" },
  { key: "JUNGLE", label: "Rừng", img: "/positions/Jungle.png" },
  { key: "MID", label: "Đường giữa", img: "/positions/Mid.png" },
  { key: "ADC", label: "Xạ thủ", img: "/positions/AD.png" },
  { key: "SUPPORT", label: "Hỗ trợ", img: "/positions/Support.png" },
];
const ALL_POSITIONS_KEYS: Position[] = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];

export default function WaitingListView({ teamId, tournamentId, onRefresh }: Props) {
  // --- LOGIC GẦN NHƯ GIỮ NGUYÊN ---
  const [isLoading, setIsLoading] = useState(true);
  const [allPlayers, setAllPlayers] = useState<WaitingListPlayer[]>([]); // Store all from API
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 6;

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPositions, setSelectedPositions] = useState<Set<Position>>(new Set());
  const [sentInvitePlayerIds, setSentInvitePlayerIds] = useState<Set<number>>(new Set());


  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const fetchData = async () => {
    console.log('🔵 WaitingListView fetchData called:', { tournamentId, selectedPositions: Array.from(selectedPositions), searchTerm: debouncedSearchTerm });
    setIsLoading(true);
    try {
      // Fetch waiting list
      const params = {
        positions: Array.from(selectedPositions).join(','),
        searchTerm: debouncedSearchTerm,
        page: 0,
        size: 100,
      };
      const [listResponse, invitesResponse] = await Promise.all([
        waitingListService.getWaitingList(tournamentId, params),
        teamService.getSentInvites(teamId, tournamentId)
      ]);

      // Handle waiting list
      const pagedData = listResponse.data.data;
      const playersList = pagedData?.content || [];
      setAllPlayers(playersList);

      // Handle sent invites - populate sentInvitePlayerIds
      const sentInvites = invitesResponse.data.data || [];
      const invitedIds = new Set<number>();
      sentInvites.forEach((inv: SentInvitationDTO) => {
        if (inv.status === 'PENDING' && inv.playerId) {
          invitedIds.add(inv.playerId);
        }
      });
      setSentInvitePlayerIds(invitedIds);

      setCurrentPage(0);
    } catch (error: any) {
      console.error('❌ WaitingList error:', error);
      toast.error(error?.response?.data?.message || "Không thể tải danh sách chờ.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedPositions, debouncedSearchTerm, tournamentId, teamId]);

  const handleInviteSent = (playerId: number) => {
    setSentInvitePlayerIds(prev => new Set(prev).add(playerId));
    onRefresh?.(); // Refresh modal chính để cập nhật team data
  };

  // Client-side pagination
  const filteredPlayers = allPlayers;
  
  const totalPages = Math.ceil(filteredPlayers.length / itemsPerPage);
  const startIndex = currentPage * itemsPerPage;
  const displayedPlayers = filteredPlayers.slice(startIndex, startIndex + itemsPerPage);
    
  const isAllPositionsSelected = ALL_POSITIONS_KEYS.every(p => selectedPositions.has(p)) && ALL_POSITIONS_KEYS.length === selectedPositions.size;

  const togglePosition = (key: PositionKey) => {
    if (key === 'ALL') {
      // Toggle ALL: if all positions are selected, clear them; otherwise select all
      if (isAllPositionsSelected) {
        setSelectedPositions(new Set());
      } else {
        setSelectedPositions(new Set(ALL_POSITIONS_KEYS));
      }
    } else {
      // Toggle individual position
      setSelectedPositions(prev => {
        const newSet = new Set(prev);
        if (newSet.has(key as Position)) {
          newSet.delete(key as Position);
        } else {
          newSet.add(key as Position);
        }
        return newSet;
      });
    }
  };

  // --- LAYOUT ĐÃ ĐƯỢC TÁI CẤU TRÚC ---
  return (
    <div className="space-y-4">
      {/* Filter & Search Controls */}
      <div className="flex flex-col gap-3">
        {/* Search Bar & Pinned Filter */}
        <div className="flex gap-2 items-center">
          {/* Search Bar - Compact */}
          <div className="relative flex-1">
            <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            <input
              type="text"
              placeholder="Tìm kiếm..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 pl-8 pr-3 py-1.5 text-xs rounded-lg border border-white/10 text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:outline-none transition-all h-[30px]"
            />
          </div>
          


          {/* Sync Button */}
          <button
            onClick={() => { setCurrentPage(0); fetchData(); }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap h-[30px] bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10 hover:text-white"
            title="Đồng bộ danh sách"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
          </button>
        </div>

        {/* Position Filter - Image-based */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {positions.map(pos => {
              const isPositionSelected = pos.key === 'ALL' 
                ? isAllPositionsSelected 
                : selectedPositions.has(pos.key as Position);
              
              return (
                <div key={pos.key} className="flex flex-col items-center gap-1">
                  <button
                    onClick={() => togglePosition(pos.key)}
                    className={`relative group transition-all duration-200 rounded-lg overflow-hidden ${
                      isPositionSelected
                        ? 'ring-2 ring-purple-500 shadow-lg shadow-purple-500/30'
                        : 'ring-1 ring-white/10 hover:ring-white/30'
                    }`}
                    title={pos.label}
                  >
                    <div className={`w-12 h-12 flex items-center justify-center transition-all ${
                      isPositionSelected 
                        ? 'bg-purple-500/20' 
                        : 'bg-white/5 group-hover:bg-white/10'
                    }`}>
                      <img 
                        src={pos.img} 
                        alt={pos.label}
                        className={`w-8 h-8 object-contain transition-all ${
                          isPositionSelected ? 'brightness-110' : 'brightness-90 group-hover:brightness-100'
                        }`}
                      />
                    </div>
                    {isPositionSelected && (
                      <div className="absolute top-0 right-0 w-3 h-3 bg-purple-500 rounded-bl-lg flex items-center justify-center">
                        <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </button>
                  <span className={`text-[10px] font-medium transition-colors ${
                    isPositionSelected ? 'text-purple-300' : 'text-white/50'
                  }`}>
                    {pos.label}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-[10px] text-white/40">
            Nhấn vào vị trí để lọc người chơi. Chọn "Tất cả" để hiện toàn bộ.
          </p>
        </div>
      </div>

      {/* Player List - More Cards Per Row */}
      {isLoading ? (
        <div className="h-48 flex justify-center items-center"><div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin border-purple-400"></div></div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-[2px]">
            {displayedPlayers.length > 0 ? displayedPlayers.map(player => (
              <PlayerCard
                key={player.id}
                player={player}
                teamId={teamId}
                tournamentId={tournamentId}
                onInviteSent={handleInviteSent}
                isInviteSent={sentInvitePlayerIds.has(player.userId)}
              />
            )) : (
              <div className="col-span-full flex flex-col items-center justify-center text-center py-12 bg-white/5 rounded-xl">
                <svg className="w-12 h-12 text-gray-500 mb-3" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                <p className="text-base font-semibold text-gray-300">Không tìm thấy người chơi phù hợp</p>
                <p className="text-sm text-gray-400">Hãy thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.</p>
              </div>
            )}
          </div>

          {/* Pagination - Client side */}
          {filteredPlayers.length > 0 && (
            <div className="flex justify-center items-center gap-2 sm:gap-4 pt-4 border-t border-white/10">
              {totalPages > 1 && (
                <>
                  <button 
                    onClick={() => setCurrentPage(p => Math.max(0, p - 1))} 
                    disabled={currentPage === 0} 
                    className="px-4 py-2 rounded-md bg-white/5 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                  >
                    Trước
                  </button>
                  <span className="text-gray-300 font-semibold text-sm">
                    Trang {currentPage + 1} / {totalPages}
                  </span>
                  <button 
                    onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))} 
                    disabled={currentPage >= totalPages - 1} 
                    className="px-4 py-2 rounded-md bg-white/5 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                  >
                    Sau
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

