import { useState, useEffect } from "react";
import { FiAlertTriangle, FiCheckCircle, FiX } from "react-icons/fi";
import tournamentRegistrationService from "../services/tournamentRegistrationService";

interface Props {
  isOpen: boolean;
  tournamentId: number;
  originalTeamName: string;
  teamLogo?: string;
  onConfirm: (newTeamName: string) => void;
  onCancel: () => void;
}

export default function ChangeTeamNameModal({
  isOpen,
  tournamentId,
  originalTeamName,
  teamLogo,
  onConfirm,
  onCancel,
}: Props) {
  const [newTeamName, setNewTeamName] = useState(originalTeamName);
  const [nameError, setNameError] = useState<string>("");
  const [isCheckingName, setIsCheckingName] = useState(false);
  const [isValid, setIsValid] = useState(false);

  // Realtime validation với debounce
  useEffect(() => {
    // Reset states
    setIsValid(false);
    setNameError("");

    if (!newTeamName.trim()) {
      setNameError("empty");
      return;
    }

    if (newTeamName.trim().toLowerCase() === originalTeamName.trim().toLowerCase()) {
      setNameError("same");
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingName(true);
      
      try {
        const response = await tournamentRegistrationService.checkTeamNameInTournament(
          tournamentId,
          newTeamName.trim()
        );
        
        if (response.code === 200) {
          const isAvailable = response.data;
          if (!isAvailable) {
            setNameError("exists");
          } else {
            setIsValid(true);
          }
        }
      } catch (error: any) {
        console.error("Error checking team name:", error);
        setNameError("error");
      } finally {
        setIsCheckingName(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [newTeamName, tournamentId, originalTeamName]);

  const handleConfirm = () => {
    if (isValid && !isCheckingName) {
      onConfirm(newTeamName.trim());
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020617]/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0b101b] border border-[#c8aa6e]/30 rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#c8aa6e]/30 bg-[#0b1426]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-500/20 border border-yellow-500/50 rounded flex items-center justify-center">
              <FiAlertTriangle className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#f0e6d2] uppercase tracking-wide">Tên đội đã tồn tại</h3>
              <p className="text-[10px] text-slate-400">Vui lòng đặt tên mới cho đội này</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="text-slate-400 hover:text-white transition-colors p-1"
          >
            <FiX className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 bg-[#010a13]/50">
          {/* Team Info */}
          <div className="flex items-center gap-3 p-3 bg-[#1e2328] rounded-lg border border-[#c8aa6e]/20">
            <div
              className="w-12 h-12 rounded-lg flex-shrink-0 flex items-center justify-center text-white font-bold text-lg shadow-lg bg-[#0b1426] border border-white/10"
              style={{
                backgroundImage: teamLogo ? `url(${teamLogo})` : undefined,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            >
              {!teamLogo && originalTeamName.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-slate-400 mb-0.5 uppercase tracking-wide">Tên gốc:</p>
              <p className="text-[#f0e6d2] font-semibold truncate" title={originalTeamName}>
                {originalTeamName}
              </p>
            </div>
          </div>

          {/* Input New Name */}
          <div>
            <label className="block text-xs font-bold text-[#f0e6d2] mb-2 uppercase tracking-wide">
              Tên mới <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="Nhập tên đội mới..."
              className={`w-full bg-[#1e2328] text-white rounded-lg px-4 py-2.5 border ${
                nameError
                  ? "border-red-500 focus:border-red-500"
                  : isValid
                  ? "border-green-500 focus:border-green-500"
                  : "border-[#c8aa6e]/20 focus:border-[#c8aa6e]"
              } focus:outline-none transition-colors placeholder-slate-500`}
              autoFocus
            />
            
            {/* Validation Feedback */}
            <div className="mt-3 min-h-[52px]">
              {isCheckingName && (
                <div className="flex items-center gap-2 p-3 bg-[#1e2328] rounded-lg border border-[#c8aa6e]/20">
                  <div className="w-4 h-4 border-2 border-[#c8aa6e] border-t-transparent rounded-full animate-spin flex-shrink-0" />
                  <p className="text-xs text-slate-300">Đang kiểm tra tên đội...</p>
                </div>
              )}
              
              {!isCheckingName && nameError === "empty" && (
                <div className="flex items-start gap-2 p-3 bg-red-500/10 rounded-lg border border-red-500/30">
                  <FiAlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-red-400">Tên đội không được để trống</p>
                    <p className="text-[10px] text-red-300/80 mt-0.5">Vui lòng nhập tên đội</p>
                  </div>
                </div>
              )}

              {!isCheckingName && nameError === "same" && (
                <div className="flex items-start gap-2 p-3 bg-red-500/10 rounded-lg border border-red-500/30">
                  <FiAlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-red-400">Tên mới phải khác tên gốc</p>
                    <p className="text-[10px] text-red-300/80 mt-0.5">Vui lòng đặt tên khác</p>
                  </div>
                </div>
              )}

              {!isCheckingName && nameError === "exists" && (
                <div className="flex items-start gap-2 p-3 bg-red-500/10 rounded-lg border border-red-500/30">
                  <FiAlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-red-400">Tên đội đã tồn tại trong giải đấu</p>
                    <p className="text-[10px] text-red-300/80 mt-0.5">Vui lòng chọn tên khác để tiếp tục</p>
                  </div>
                </div>
              )}

              {!isCheckingName && nameError === "error" && (
                <div className="flex items-start gap-2 p-3 bg-red-500/10 rounded-lg border border-red-500/30">
                  <FiAlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-red-400">Không thể kiểm tra tên đội</p>
                    <p className="text-[10px] text-red-300/80 mt-0.5">Vui lòng thử lại sau</p>
                  </div>
                </div>
              )}
              
              {!isCheckingName && isValid && (
                <div className="flex items-start gap-2 p-3 bg-green-500/10 rounded-lg border border-green-500/30">
                  <FiCheckCircle className="w-4 h-4 text-green-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-green-400">Tên đội hợp lệ</p>
                    <p className="text-[10px] text-green-300/80 mt-0.5">Bạn có thể sử dụng tên này cho đội</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Note */}
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <p className="text-[10px] text-blue-200 leading-relaxed">
              💡 <strong>Lưu ý:</strong> Tên mới chỉ áp dụng cho đợt đăng ký này.
              Tên gốc của team không thay đổi.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#0b1426] border-t border-[#c8aa6e]/20 flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
          >
            Hủy
          </button>
          <button
            onClick={handleConfirm}
            disabled={!isValid || isCheckingName}
            className="px-5 py-2 text-xs font-bold bg-[#c8aa6e] hover:bg-[#d4b978] disabled:bg-slate-600 disabled:cursor-not-allowed text-[#0b101b] rounded-lg transition-all shadow-lg shadow-[#c8aa6e]/20 disabled:shadow-none"
          >
            {isCheckingName ? "Đang kiểm tra..." : "Xác nhận"}
          </button>
        </div>
      </div>
    </div>
  );
}
