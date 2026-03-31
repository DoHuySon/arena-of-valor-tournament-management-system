import { useState, useEffect } from "react";
import { TeamRosterMember } from "../../api/refereeAPI";
import { createReport, CreateReportRequest } from "../../api/reportAPI";
import { toast } from "react-toastify";
import PersonOffIcon from "@mui/icons-material/PersonOff";
import CloseIcon from "@mui/icons-material/Close";
import { translatePosition, translateRole } from "./utils/formatters";

interface TeamRosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  teamName: string;
  roster: TeamRosterMember[];
  tournamentRegistrationId: number;
  matchId: number;
  onReportSuccess: () => void;
}

const TeamRosterModal: React.FC<TeamRosterModalProps> = ({
  isOpen,
  onClose,
  teamName,
  roster,
  tournamentRegistrationId,
  matchId,
  onReportSuccess,
}) => {
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportType, setReportType] = useState<"CHECK_IN" | "IN_MATCH">("IN_MATCH");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  // Debug: Log roster data to check ban info
  useEffect(() => {
    if (isOpen && roster.length > 0) {
      console.log("TeamRosterModal - Roster data:", roster);
      roster.forEach(member => {
        if (member.isBanned) {
          console.log(`Banned member: ${member.realName}`, {
            banReason: member.banReason,
            banDuration: member.banDuration,
            banStartDate: member.banStartDate,
            banEndDate: member.banEndDate
          });
        }
      });
    }
  }, [isOpen, roster]);

  const handleReport = async () => {
    if (!selectedUser) {
      toast.error("Vui lòng chọn người chơi cần báo cáo");
      return;
    }

    if (!reportReason.trim()) {
      toast.error("Vui lòng nhập lý do báo cáo");
      return;
    }

    try {
      setSubmitting(true);
      
      const request: CreateReportRequest = {
        userId: selectedUser,
        tournamentRegistrationId,
        matchId,
        type: reportType,
        reason: reportReason.trim(),
      };

      await createReport(request);

      toast.success("Đã gửi báo cáo vi phạm. Tournament Leader sẽ xem xét.");
      setSelectedUser(null);
      setReportReason("");
      setReportType("IN_MATCH");
      onReportSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to create report:", error);
      toast.error("Không thể gửi báo cáo");
    } finally {
      setSubmitting(false);
    }
  };

  const getPositionText = translatePosition;

  const getRoleText = translateRole;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-brand-surface rounded-xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto border border-brand-border">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-pink-600 p-6 flex items-center justify-between border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold text-white mb-1">
              Danh sách thành viên
            </h2>
            <p className="text-gray-200">{teamName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 rounded-lg p-2 transition-all"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Roster List */}
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {roster.map((member) => (
              <div
                key={member.rosterId}
                className={`bg-white/5 rounded-lg p-4 border-2 transition-all relative ${
                  member.isBanned
                    ? "border-red-500 opacity-60 grayscale cursor-not-allowed"
                    : selectedUser === member.userId
                    ? "border-red-500 bg-red-500/10 cursor-pointer"
                    : "border-white/10 hover:border-purple-500/50 cursor-pointer"
                }`}
                onClick={() =>
                  !member.isBanned && setSelectedUser(member.userId)
                }
              >
                {/* Overlay X khi bị cấm */}
                {member.isBanned && (
                  <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                    <svg className="w-20 h-20 text-red-500 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                )}

                <div className="flex items-start gap-3 relative z-0">
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    {member.userAvatar ? (
                      <img
                        src={member.userAvatar}
                        alt={member.realName}
                        className="w-12 h-12 rounded-full object-cover border-2 border-purple-500"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-purple-500 flex items-center justify-center text-white font-bold">
                        {member.realName.charAt(0)}
                      </div>
                    )}
                    {member.isBanned && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <PersonOffIcon className="text-red-600 text-3xl drop-shadow-lg" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1">
                    <h3 className="text-white font-bold">{member.realName}</h3>
                    <p className="text-gray-400 text-sm">{member.inGameName}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs bg-purple-500/30 text-purple-300 px-2 py-0.5 rounded">
                        {getPositionText(member.position)}
                      </span>
                      <span className="text-xs bg-blue-500/30 text-blue-300 px-2 py-0.5 rounded">
                        {getRoleText(member.role)}
                      </span>
                    </div>
                    {member.isBanned && (
                      <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded mt-1 inline-block">
                        Đã bị cấm
                      </span>
                    )}
                  </div>

                  {/* Select indicator */}
                  {selectedUser === member.userId && !member.isBanned && (
                    <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs"></span>
                    </div>
                  )}
                </div>

                {/* Ban Info */}
                {member.isBanned && (
                  <div className="mt-3 bg-red-500/20 border border-red-500 rounded-lg p-2.5">
                    <p className="text-red-300 font-bold flex items-center gap-1 text-xs mb-1.5">
                      <PersonOffIcon style={{ fontSize: '14px' }} />
                      Thông tin cấm
                    </p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {member.banReason && (
                        <div className="text-xs">
                          <span className="text-red-200 font-semibold">Lý do: </span>
                          <span className="text-white">{member.banReason}</span>
                        </div>
                      )}
                      {member.banDuration && (
                        <div className="text-xs">
                          <span className="text-red-200 font-semibold">Thời hạn: </span>
                          <span className="text-white">{member.banDuration}</span>
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-1.5">
                        {member.banStartDate && (
                          <div className="text-xs">
                            <span className="text-red-200 font-semibold">Từ: </span>
                            <span className="text-white">{new Date(member.banStartDate).toLocaleDateString('vi-VN')}</span>
                          </div>
                        )}
                        {member.banEndDate && (
                          <div className="text-xs">
                            <span className="text-red-200 font-semibold">Đến: </span>
                            <span className="text-yellow-300 font-bold">{new Date(member.banEndDate).toLocaleDateString('vi-VN')}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Report Form */}
          {selectedUser && (
            <div className="bg-yellow-500/10 border-2 border-yellow-500 rounded-lg p-6">
              <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                <PersonOffIcon className="text-yellow-500" />
                Báo cáo vi phạm
              </h3>

              <div className="space-y-4">
                {/* Report Type */}
                <div>
                  <label className="text-white font-semibold mb-2 block">
                    Loại vi phạm
                  </label>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-white">
                      <input
                        type="radio"
                        checked={reportType === "IN_MATCH"}
                        onChange={() => setReportType("IN_MATCH")}
                        className="w-4 h-4"
                      />
                      <span>Vi phạm trong trận</span>
                    </label>
                    <label className="flex items-center gap-2 text-white">
                      <input
                        type="radio"
                        checked={reportType === "CHECK_IN"}
                        onChange={() => setReportType("CHECK_IN")}
                        className="w-4 h-4"
                      />
                      <span>Vi phạm check-in</span>
                    </label>
                  </div>
                </div>

                {/* Report Reason */}
                <div>
                  <label className="text-white font-semibold mb-2 block">
                    Lý do báo cáo *
                  </label>
                  <textarea
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Mô tả chi tiết hành vi vi phạm..."
                    rows={4}
                    className="w-full px-4 py-2 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-none"
                  />
                </div>

                <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                  <p className="text-blue-300 text-sm">
                    ℹ️ Báo cáo sẽ được gửi đến Tournament Leader để xem xét và quyết định xử lý
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setSelectedUser(null);
                      setReportReason("");
                      setReportType("IN_MATCH");
                    }}
                    className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-all"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleReport}
                    disabled={submitting}
                    className="flex-1 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed font-bold"
                  >
                    {submitting ? "Đang gửi..." : "Gửi báo cáo"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamRosterModal;
