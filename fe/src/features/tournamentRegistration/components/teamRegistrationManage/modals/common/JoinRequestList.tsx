import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import joinRequestService from "../../../../services/joinRequestService";
import teamInteractionService from "../../../../services/teamInteractionService";
import { JoinRequestDTO, InteractionHistoryDTO } from "../../../../../../types/registration";
import ConfirmModal from "../../../../../tournamentLeader/components/Common/ConfirmModal";

interface Props {
  teamId: number;
  tournamentId: number;
  onRefresh: () => void;
}

// Extended DTO to include history data
type ExtendedRequestDTO = JoinRequestDTO;

export default function JoinRequestList({ teamId, tournamentId, onRefresh }: Props) {
  const [requests, setRequests] = useState<ExtendedRequestDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  const [confirmModal, setConfirmModal] = useState<{
      isOpen: boolean;
      title: string;
      message: string;
      onConfirm: () => void;
      variant: 'danger' | 'warning' | 'info';
  }>({
      isOpen: false,
      title: '',
      message: '',
      onConfirm: () => {},
      variant: 'danger'
  });

  // Helper to parse date safely (handles string and array formats)
  const parseDate = (dateVal: string | number[] | undefined): number => {
    if (!dateVal) return 0;
    if (Array.isArray(dateVal)) {
      const [year, month, day, hour, minute, second] = dateVal;
      return new Date(year, month - 1, day, hour || 0, minute || 0, second || 0).getTime();
    }
    return new Date(dateVal).getTime();
  };

  // Calculate time remaining with smart formatting
  const getTimeRemaining = (expiredAt: string | number[] | undefined): { text: string; isUrgent: boolean } | null => {
    if (!expiredAt) return null;
    
    const now = new Date().getTime();
    const expiry = parseDate(expiredAt);
    const diffMs = expiry - now;
    
    if (diffMs <= 0) {
      return { text: "Đã hết hạn", isUrgent: true };
    }
    
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays >= 1) {
      return { text: `Yêu cầu hết hạn sau ${diffDays} ngày`, isUrgent: diffDays <= 1 };
    } else if (diffHours >= 1) {
      return { text: `Yêu cầu hết hạn sau ${diffHours} giờ`, isUrgent: true };
    } else {
      return { text: `Yêu cầu hết hạn sau ${diffMinutes} phút`, isUrgent: true };
    }
  }


  const fetchData = async () => {
    setIsLoading(true);
    try {
      
      const pendingResponse = await joinRequestService.getPendingRequests(teamId);
      const pendingRequests = pendingResponse.data?.data || [];
      
      const historyResponse = await teamInteractionService.getHistory(teamId, tournamentId);
      const history = historyResponse.data.data || [];

      const historyRequests: ExtendedRequestDTO[] = history
        .filter((h: InteractionHistoryDTO) => 
          h.interactionType === "RECEIVED_REQUEST" && 
          (h.outcome === "DECLINED" || h.outcome === "ACCEPTED" || h.outcome === "BLOCKED")
        )
        .map((h: InteractionHistoryDTO) => ({
          id: 0, // History doesn't have request ID
          requesterId: h.playerId,
          requesterName: h.playerName,
          requesterAvatar: h.playerAvatar,
          teamId: teamId,
          tournamentId: tournamentId,
          status: (h.outcome === "DECLINED" ? 'REJECTED' : h.outcome === "ACCEPTED" ? 'ACCEPTED' : 'BLOCKED') as any,
          createdAt: h.date || "",
          message: undefined,
        }));

      // Merge and sort: Newest first regardless of status
      const allRequests = [...pendingRequests, ...historyRequests].sort((a, b) => {
        return parseDate(b.createdAt) - parseDate(a.createdAt);
      });
      
      setRequests(Array.isArray(allRequests) ? allRequests : []);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Không thể tải danh sách yêu cầu."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [teamId, tournamentId]);

  const handleRespond = async (
    requestId: number,
    action: "ACCEPT" | "REJECT" | "BLOCK" | "UNBLOCK"
  ) => {
    if (action === "BLOCK") {
        setConfirmModal({
            isOpen: true,
            title: "Chặn yêu cầu",
            message: "Bạn có chắc muốn chặn yêu cầu này? Người chơi sẽ không thể gửi yêu cầu tham gia đội của bạn nữa.",
            variant: 'danger',
            onConfirm: async () => {
                await executeRespond(requestId, action);
                setConfirmModal(prev => ({ ...prev, isOpen: false }));
            }
        });
        return;
    }

    await executeRespond(requestId, action);
  };

  const executeRespond = async (
    requestId: number,
    action: "ACCEPT" | "REJECT" | "BLOCK" | "UNBLOCK"
  ) => {
    try {
      await joinRequestService.respondToRequest(requestId, action);
      
      let actionText = "";
      switch(action) {
          case "ACCEPT": actionText = "chấp nhận"; break;
          case "REJECT": actionText = "từ chối"; break;
          case "BLOCK": actionText = "chặn"; break;
          case "UNBLOCK": actionText = "bỏ chặn"; break;
      }
      
      toast.success(`Đã ${actionText} yêu cầu thành công.`);
      
      fetchData();
      onRefresh();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || `Thao tác thất bại.`
      );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <span className="px-3 py-1 bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 rounded-full text-xs font-medium">Đang chờ</span>;
      case 'REJECTED':
        return <span className="px-3 py-1 bg-red-500/20 text-red-300 border border-red-500/30 rounded-full text-xs font-medium">Đã từ chối</span>;
      case 'BLOCKED':
        return <span className="px-3 py-1 bg-red-700/20 text-red-400 border border-red-700/30 rounded-full text-xs font-medium">Đã chặn</span>;
      case 'ACCEPTED':
        return <span className="px-3 py-1 bg-green-500/20 text-green-300 border border-green-500/30 rounded-full text-xs font-medium">Đã chấp nhận</span>;
        default:
        return null;
    }
  };

  const filteredRequests = requests.filter(req => {
    if (filterStatus === "ALL") return true;
    return (req.status || 'PENDING') === filterStatus;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-3 animate-fade-in">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white whitespace-nowrap">
          Yêu cầu tham gia ({filteredRequests.length})
        </h3>
        
        <div className="flex items-center gap-2">
          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-gray-800 border border-white/10 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
            style={{ colorScheme: 'dark' }}
          >
            <option value="ALL" className="bg-gray-800 text-white">Tất cả</option>
            <option value="PENDING" className="bg-gray-800 text-white">Đang chờ</option>
            <option value="ACCEPTED" className="bg-gray-800 text-white">Đã chấp nhận</option>
            <option value="REJECTED" className="bg-gray-800 text-white">Đã từ chối</option>
            <option value="BLOCKED" className="bg-gray-800 text-white">Đã chặn</option>
          </select>

          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors bg-white/5 text-gray-400 border border-white/10 hover:bg-white/10 hover:text-white"
            title="Đồng bộ"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
          </button>
        </div>
      </div>
      {filteredRequests.length === 0 ? (
        <div className="bg-white/5 border border-dashed border-white/10 rounded-lg p-4 text-center">
          <p className="text-gray-400 text-xs">
            Không có yêu cầu tham gia nào.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredRequests.map((request, idx) => (
            <div
              key={request.id || `history-${idx}`}
              className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 hover:border-purple-500/50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex-shrink-0 flex items-center justify-center overflow-hidden">
                  {request.requesterAvatar ? (
                    <img
                      src={request.requesterAvatar}
                      alt={request.requesterName || "Player"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-bold text-sm">
                      {request.requesterName?.charAt(0)?.toUpperCase() || "?"}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-white truncate">
                      {request.requesterName || "Unknown Player"}
                    </p>
                    {getStatusBadge(request.status || 'PENDING')}
                  </div>
                  {request.message && (
                    <p className="text-[10px] text-gray-400 mt-0.5 italic truncate">
                      "{request.message}"
                    </p>
                  )}
                  {(request.status === 'PENDING' || !request.status) && request.expiredAt && (() => {
                    const timeRemaining = getTimeRemaining(request.expiredAt);
                    return timeRemaining ? (
                      <p className={`text-[9px] mt-0.5 flex items-center gap-1 ${timeRemaining.isUrgent ? 'text-red-400 font-semibold' : 'text-yellow-400'}`}>
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                        </svg>
                        {timeRemaining.text}
                      </p>
                    ) : null;
                  })()}
                </div>
              </div>

              <div className="flex gap-1.5 self-end sm:self-center flex-shrink-0">
                {(request.status === 'PENDING' || !request.status) && (
                  <>
                    <button
                      onClick={() => handleRespond(request.id, "ACCEPT")}
                      className="px-3 py-1 rounded-lg bg-green-500/20 hover:bg-green-500/30 text-green-300 border border-green-500/30 transition-all text-xs font-medium"
                    >
                      Chấp nhận
                    </button>
                    <button
                      onClick={() => handleRespond(request.id, "REJECT")}
                      className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 transition-all text-xs font-medium"
                    >
                      Từ chối
                    </button>
                    <button
                      onClick={() => handleRespond(request.id, "BLOCK")}
                      className="px-3 py-1 rounded-lg bg-gray-700/50 hover:bg-gray-700/70 text-gray-300 border border-gray-600/50 transition-all text-xs font-medium"
                    >
                      Chặn
                    </button>
                  </>
                )}
                {request.status === 'BLOCKED' && (
                  <button
                    onClick={() => handleRespond(request.id, "UNBLOCK")}
                    className="px-3 py-1 rounded-lg bg-gray-500/20 hover:bg-gray-500/30 text-gray-300 border border-gray-500/30 transition-all text-xs font-medium"
                  >
                    Bỏ chặn
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        variant={confirmModal.variant}
        confirmLabel="Đồng ý"
        cancelLabel="Hủy"
      />
    </div>
  );
}
