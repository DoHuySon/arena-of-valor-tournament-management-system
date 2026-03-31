import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import teamInviteService from "../../../../services/teamService";
import teamInteractionService from "../../../../services/teamInteractionService";
import { SentInvitationDTO, InteractionHistoryDTO } from "../../../../../../types/registration";

interface Props {
  teamId: number;
  tournamentId: number;
  onRefresh?: () => void;
  members?: any[];
}

// Extended DTO để bao gồm cả data từ InteractionHistory
type ExtendedInvitationDTO = SentInvitationDTO & {
 playerId?: number;
};

export default function SentInvitationList({
  teamId,
  tournamentId,
  onRefresh,
  members = [],
}: Props) {
  const [invites, setInvites] = useState<ExtendedInvitationDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());

  // Helper to parse date safely
  const parseDate = (dateVal: string | number[] | undefined): number => {
    if (!dateVal) return 0;
    if (Array.isArray(dateVal)) {
      const [year, month, day, hour, minute, second] = dateVal;
      return new Date(year, month - 1, day, hour || 0, minute || 0, second || 0).getTime();
    }
    return new Date(dateVal).getTime();
  };

  const fetchData = async () => {
    console.log("🔵 SentInvitationList fetchData called:", {
      teamId,
      tournamentId,
    });
    setIsLoading(true);
    try {
      // Fetch PENDING invites
      console.log("🔵 Calling getSentInvites...");
      const pendingResponse = await teamInviteService.getSentInvites(
        teamId,
        tournamentId
      );
      console.log("✅ SentInvites response:", pendingResponse);
      const pendingInvites = pendingResponse.data.data || [];

      // Fetch finished invites from history
      console.log("🔵 Calling getInteractionHistory...");
      const historyResponse = await teamInteractionService.getHistory(
        teamId,
        tournamentId
      );
      console.log("✅ InteractionHistory response:", historyResponse);
      const history = historyResponse.data.data || [];

      // Filter and map finished invites
      const finishedInvites: ExtendedInvitationDTO[] = history
        .filter((h: InteractionHistoryDTO) => h.interactionType === "SENT_INVITE")
        .map((h: InteractionHistoryDTO) => ({
          id: 0, // History doesn't have invite ID
          email: "", // Will show playerName instead
          userName: h.playerName,
          avatarUrl: h.playerAvatar,
          status: h.outcome as any, // DECLINED, CANCELLED, EXPIRED
          createdAt: h.date || "",
          expiredAt: "",
          playerId: h.playerId,
        }));

      // Create ACCEPTED invites from current members (excluding LEADER)
      const acceptedInvites: ExtendedInvitationDTO[] = members
        .filter((m: any) => m.role !== 'LEADER')
        .map((m: any) => ({
          id: 0,
          email: "",
          userName: m.userName || m.name,
          avatarUrl: m.userAvatar,
          status: 'ACCEPTED',
          createdAt: "", // We don't have join date easily, put at end or top?
          expiredAt: "",
          playerId: m.userId || m.id,
        }));

      // Merge and sort: Newest first regardless of status
      const allInvites = [...acceptedInvites, ...pendingInvites, ...finishedInvites].sort((a, b) => {
        return parseDate(b.createdAt) - parseDate(a.createdAt);
      });

      const displayInvites = allInvites;

      console.log("✅ Merged invites:", displayInvites);
      setInvites(displayInvites);
    } catch (error: any) {
      console.error("❌ SentInvites error:", error);
      console.error("❌ Error response:", error?.response);
      toast.error(
        error?.response?.data?.message ||
          "Không thể tải danh sách lời mời đã gửi."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [teamId, tournamentId]);

  const handleCancel = async (inviteId: number) => {
    try {
      await teamInviteService.cancelInvite(inviteId);
      toast.success("Đã hủy lời mời.");
      fetchData();
      onRefresh?.();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Hủy lời mời thất bại.");
    }
  };

  const handleReInvite = async (playerId?: number, _userName?: string) => {
    if (!playerId || processingIds.has(playerId)) return;

    setProcessingIds(prev => new Set(prev).add(playerId));
    try {
      await teamInviteService.inviteMemberToTournament(teamId, tournamentId, playerId);
      toast.success("Đã gửi lời mời lại.");
      fetchData();
      onRefresh?.();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Mời lại thất bại.");
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(playerId);
        return next;
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-300 border border-yellow-500/40 rounded text-[10px] font-medium">Đang chờ</span>;
      case 'DECLINED':
        return <span className="px-2 py-0.5 bg-red-500/20 text-red-300 border border-red-500/40 rounded text-[10px] font-medium">Đã từ chối</span>;
      case 'CANCELLED':
        return <span className="px-2 py-0.5 bg-gray-500/20 text-gray-300 border border-gray-500/40 rounded text-[10px] font-medium">Đã hủy</span>;
      case 'EXPIRED':
        return <span className="px-2 py-0.5 bg-gray-500/20 text-gray-300 border border-gray-500/40 rounded text-[10px] font-medium">Hết hạn</span>;
      case 'ACCEPTED':
        return <span className="px-2 py-0.5 bg-green-500/20 text-green-300 border border-green-500/40 rounded text-[10px] font-medium">Đã chấp nhận</span>;
      default:
        return <span className="px-2 py-0.5 bg-gray-500/20 text-gray-300 border border-gray-500/40 rounded text-[10px] font-medium">{status}</span>;
    }
  };

  const filteredInvites = invites.filter(inv => {
    if (filterStatus === "ALL") return true;
    return inv.status === filterStatus;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white whitespace-nowrap">
          Lời mời đã gửi ({filteredInvites.length})
        </h3>

        <div className="flex items-center gap-2">
          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-[#0b1426] border border-white/10 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
            style={{ colorScheme: 'dark' }}
          >
            <option value="ALL">Tất cả</option>
            <option value="PENDING">Đang chờ</option>
            <option value="ACCEPTED">Đã chấp nhận</option>
            <option value="DECLINED">Đã từ chối</option>
            <option value="CANCELLED">Đã hủy</option>
            <option value="EXPIRED">Hết hạn</option>
          </select>

          <button
            onClick={() => fetchData()}
            className="p-1.5 rounded-lg bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10 hover:text-white transition-colors"
            title="Làm mới"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.3"/></svg>
          </button>
        </div>
      </div>

      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        {filteredInvites.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Không có lời mời nào
          </div>
        ) : (
          filteredInvites.map((invite) => (
            <div
              key={invite.id}
              className="bg-[#0b1426]/40 border border-white/10 rounded-xl p-4 hover:bg-[#1e282d] transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={
                      invite.avatarUrl ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        invite.userName ?? invite.email
                      )}`
                    }
                    alt={invite.userName}
                    className="w-10 h-10 rounded-full bg-[#010a13] border border-white/10"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-200">
                      {invite.userName}
                    </div>
                    <div className="text-xs text-gray-500">
                      {invite.email}
                    </div>
                    <div className="text-[10px] text-gray-500 mt-0.5">
                      {invite.status === 'ACCEPTED' ? 'Thành viên hiện tại' : `Gửi lúc: ${parseDate(invite.createdAt) ? new Date(parseDate(invite.createdAt)).toLocaleDateString('vi-VN') : ''}`}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {getStatusBadge(invite.status)}

                  {invite.status === "PENDING" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleCancel(invite.id)}
                        className="px-2.5 py-1 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-600/30 rounded-md text-[10px] font-medium transition-colors"
                      >
                        Hủy
                      </button>
                    </div>
                  )}
                  {(invite.status === 'DECLINED' || invite.status === 'CANCELLED' || invite.status === 'EXPIRED') && invite.playerId && (
                    <button
                      onClick={() => handleReInvite(invite.playerId, invite.userName)}
                      disabled={processingIds.has(invite.playerId)}
                      className={`px-2.5 py-1 rounded-md font-medium text-[10px] transition-colors ${
                        processingIds.has(invite.playerId)
                          ? "bg-gray-700 text-gray-500 cursor-not-allowed border border-gray-600"
                          : "bg-blue-600/20 text-blue-300 border border-blue-500/30 hover:bg-blue-600/40 hover:text-blue-200"
                      }`}
                    >
                      {processingIds.has(invite.playerId) ? "Đang gửi..." : "Gửi lại"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
