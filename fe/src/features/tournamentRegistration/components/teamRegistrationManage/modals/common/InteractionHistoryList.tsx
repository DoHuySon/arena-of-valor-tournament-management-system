import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { InteractionHistoryDTO } from "../../../../../../types/registration";
import teamInteractionService from "../../../../services/teamInteractionService";
import teamService from "../../../../services/teamService";

interface Props {
  teamId: number;
  tournamentId: number | null;
}

export default function InteractionHistoryList({ teamId, tournamentId }: Props) {
  // --- LOGIC GIỮ NGUYÊN ---
  const [history, setHistory] = useState<InteractionHistoryDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    if (!tournamentId) return;
    setIsLoading(true);
    try {
      const response = await teamInteractionService.getHistory(
        teamId,
        tournamentId
      );
      setHistory(response.data.data);
    } catch (error) {
      toast.error("Không thể tải lịch sử tương tác.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [teamId, tournamentId]);

  const handleReInvite = async (playerId: number, playerName: string) => {
    if (!tournamentId) {
      toast.error("Không tìm thấy thông tin giải đấu để gửi lại lời mời.");
      return;
    }
    const result = await Swal.fire({
      title: 'Gửi lại lời mời?',
      text: `Bạn có muốn gửi lại lời mời cho ${playerName}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#8b5cf6',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Gửi lời mời',
      cancelButtonText: 'Hủy',
      background: '#1f2937',
      color: '#fff',
    });
    if (!result.isConfirmed) return;
    try {
      await teamService.sendInvite({
        email: playerName,
        targetUserId: playerId,
        tournamentId: tournamentId,
      });
      toast.success(`Đã gửi lại lời mời đến ${playerName}.`);
      fetchData();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Gửi lại lời mời thất bại."
      );
    }
  };

  // --- LAYOUT ĐÃ CẬP NHẬT ---

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin border-purple-500"></div>
      </div>
    );
  }

  const getOutcomeStyle = (outcome: string) => {
    switch (outcome?.toUpperCase()) {
      case 'REJECTED':
      case 'DECLINED':
        return { text: 'Đã từ chối', className: 'text-red-400' };
      case 'CANCELLED':
        return { text: 'Đã hủy', className: 'text-yellow-400' };
      case 'EXPIRED':
        return { text: 'Hết hạn', className: 'text-gray-500' };
      default:
        return { text: outcome, className: 'text-gray-400' };
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <h3 className="text-lg font-semibold text-white">Lịch sử tương tác</h3>
      {history.length === 0 ? (
        <div className="bg-white/5 border border-dashed border-white/10 rounded-xl p-8 text-center">
          <p className="text-gray-400">Chưa có tương tác nào trong lịch sử.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => {
            const outcomeStyle = getOutcomeStyle(item.outcome);
            return (
              <div
                // ✅ FIX 2: Giả định key là 'id'. Vui lòng điều chỉnh nếu tên thuộc tính khác.
                key={(item as any).id || `${item.playerId}-${item.outcome}`}
                className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4 flex items-center justify-between transition-all"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.playerAvatar || `https://placehold.co/48x48/1a1033/FFF?text=${item.playerName.charAt(0)}`}
                    alt={item.playerName}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <p className="font-semibold text-white">{item.playerName}</p>
                    <p className="text-sm text-gray-400">
                      {item.interactionType === 'SENT_INVITE' ? 'Bạn đã mời' : 'Đã nhận yêu cầu'} -{' '}
                      <span className={`font-semibold ${outcomeStyle.className}`}>{outcomeStyle.text}</span>
                    </p>
                  </div>
                </div>
                {item.interactionType === 'SENT_INVITE' && (
                  <button
                    onClick={() => handleReInvite(item.playerId, item.playerName)}
                    className="px-4 py-2 bg-purple-600/50 text-purple-200 border border-purple-600 rounded-lg text-sm font-semibold hover:bg-purple-600 hover:text-white transition-colors"
                  >
                    Mời lại
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}


