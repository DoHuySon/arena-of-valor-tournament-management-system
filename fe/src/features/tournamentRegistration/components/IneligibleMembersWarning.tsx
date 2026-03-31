import { FiAlertTriangle } from "react-icons/fi";

interface TeamMember {
  userId: number;
  name: string;
  avatar?: string;
  role?: string;
  isEligible: boolean;
  ineligibleReason?: string;
}

interface IneligibleMembersWarningProps {
  teamName: string;
  ineligibleMembers: TeamMember[];
  onBack: () => void;
  onConfirm: () => void;
}

export default function IneligibleMembersWarning({
  teamName,
  ineligibleMembers,
  onBack,
  onConfirm,
}: IneligibleMembersWarningProps) {
  return (
    <div className="fixed inset-0 bg-[#020617]/80 backdrop-blur-md flex items-center justify-center z-[60] p-4 animate-fade-in">
      <div className="bg-[#0b101b] border border-[#c8aa6e]/30 rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center gap-3 p-5 border-b border-[#c8aa6e]/30 bg-[#0b1426]">
          <div className="w-10 h-10 rounded-lg bg-yellow-500/20 border border-yellow-500/50 flex items-center justify-center">
            <FiAlertTriangle className="w-5 h-5 text-yellow-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#f0e6d2] uppercase tracking-wide">
              Cảnh báo thành viên không hợp lệ
            </h3>
            <p className="text-[10px] text-slate-400">Một số thành viên sẽ không được tham gia</p>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 bg-[#010a13]/50">
          <p className="text-xs text-slate-300 leading-relaxed">
            Team <span className="font-bold text-[#f0e6d2]">{teamName}</span> có{" "}
            <span className="font-bold text-yellow-400">
              {ineligibleMembers.length} thành viên không hợp lệ
            </span>
            .
          </p>

          {/* List of Ineligible Members */}
          <div className="bg-[#1e2328] rounded-lg p-4 border border-[#c8aa6e]/10">
            <p className="text-[10px] font-bold text-slate-400 mb-3 uppercase tracking-wide">
              Các thành viên sẽ không được tham gia cùng đội trong giải đấu:
            </p>
            <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
              {ineligibleMembers.map((member) => (
                <div
                  key={member.userId}
                  className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-lg p-2"
                >
                  <img
                    src={member.avatar || "/images/user/default-avatar.png"}
                    alt={member.name}
                    className="w-8 h-8 rounded-full object-cover border border-red-500/30"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {member.name}
                    </p>
                    <p className="text-[10px] text-red-400 truncate">
                      {member.ineligibleReason}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[10px] text-slate-400 leading-relaxed">
            Nếu tiếp tục, các thành viên không hợp lệ sẽ không được tham gia vào đội hình thi đấu
          </p>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-[#c8aa6e]/20 bg-[#0b1426] flex gap-3">
          <button
            onClick={onBack}
            className="flex-1 px-4 py-2.5 text-xs font-bold text-slate-400 hover:text-white hover:bg-white/5 border border-white/10 rounded-lg transition-colors"
          >
            Quay lại
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 bg-[#c8aa6e] hover:bg-[#d4b978] text-[#0b101b] text-xs font-bold rounded-lg transition-all shadow-lg shadow-[#c8aa6e]/20"
          >
            Tiếp tục
          </button>
        </div>
      </div>
    </div>
  );
}
