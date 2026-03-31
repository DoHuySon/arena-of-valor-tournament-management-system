import { useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import ReportIcon from "@mui/icons-material/Report";
import ImageIcon from "@mui/icons-material/Image";
import WarningIcon from "@mui/icons-material/Warning";
import { checkInTeam, disqualifyTeam } from "../../../api/refereeAPI";
import { toast } from "react-toastify";

interface TeamMember {
  rosterId: number;
  userId: number;
  realName: string;
  inGameName: string;
  gameId: string;
  position: string;
  role: string;
  userAvatar?: string;
  isBanned: boolean;
  banStatus?: string;
  banReason?: string;
  banStartDate?: string;
  banEndDate?: string;
  banDuration?: string;
  identityCard?: string;
  identityCardIssueDate?: string;
  identityCardIssuePlace?: string;
  identityCardFrontImage?: string;
  identityCardBackImage?: string;
  studentCardImage?: string;
}

interface TeamCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  registrationId: number;
  teamName: string;
  members: TeamMember[];
  loading: boolean;
  onSuccess?: () => void;
  onReportPlayer?: (userId: number, userName: string) => void;
  checkInStatus?: string;
  checkInBy?: string;
  checkInTime?: string;
}

export const TeamCheckInModal: React.FC<TeamCheckInModalProps> = ({
  isOpen,
  onClose,
  registrationId,
  teamName,
  members,
  loading,
  onSuccess,
  onReportPlayer,
  checkInStatus,
  checkInBy,
  checkInTime,
}) => {
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [action, setAction] = useState<"checkin" | "disqualify">("checkin");
  const [disqualifyReason, setDisqualifyReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [selectedImageTitle, setSelectedImageTitle] = useState<string>("");

  // Debug: Log members data to see what we receive
  console.log("TeamCheckInModal - Members data:", members);

  if (!isOpen) return null;

  const handleOpenConfirm = (actionType: "checkin" | "disqualify") => {
    setAction(actionType);
    setShowConfirmModal(true);
  };

  const handleConfirm = async () => {
    try {
      setSubmitting(true);

      if (action === "checkin") {
        await checkInTeam({ registrationId });
        toast.success("Check-in thành công!");
      } else {
        if (!disqualifyReason.trim()) {
          toast.error("Vui lòng nhập lý do bỏ giải");
          return;
        }
        await disqualifyTeam({ registrationId, reason: disqualifyReason });
        toast.success("Đã đánh dấu đội bỏ giải");
      }

      setShowConfirmModal(false);
      setDisqualifyReason("");

      if (onSuccess) {
        await onSuccess();
      }

      // Delay closing modal to allow toast to be visible
      setTimeout(() => {
        onClose();
      }, 500);
    } catch (error: any) {
      console.error("Error:", error);
      toast.error(error?.response?.data?.message || `Không thể ${action === "checkin" ? "check-in" : "đánh dấu bỏ giải"}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Main Modal */}
      <div className="fixed inset-0 bg-black/80 z-[60]" onClick={onClose} />
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
        <div className="bg-brand-surface rounded-xl max-w-3xl w-full max-h-[85vh] overflow-hidden shadow-2xl border border-brand-border flex flex-col">
          {/* Header */}
          <div className="bg-brand-surface-dark/95 backdrop-blur-sm border-b border-brand-border p-4 flex items-center justify-between flex-shrink-0">
            <h3 className="text-xl font-bold text-white">Check-in - {teamName}</h3>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <CloseIcon className="text-white" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-4">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : members.length === 0 ? (
                <p className="text-gray-400 text-center py-8">Không có thành viên nào</p>
              ) : (
                <div className="space-y-3">
                  {members.map((member) => (
                    <div
                      key={member.rosterId}
                      className="bg-white/5 backdrop-blur-sm rounded-lg p-4 border border-white/20"
                    >
                      <div className="flex items-start gap-4">
                        {member.userAvatar ? (
                          <img
                            src={member.userAvatar}
                            alt={member.realName}
                            className="w-16 h-16 rounded-full object-cover border-2 border-purple-500"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-full bg-purple-500 flex items-center justify-center text-white font-bold text-lg">
                            {member.realName.charAt(0)}
                          </div>
                        )}

                        <div className="flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="text-white font-bold text-lg">{member.realName}</h4>
                              <p className="text-gray-500 text-sm -xs mt-1 font-semibold"> Ingame: {member.inGameName}</p>
                              <p className="text-gray-500 text-xs mt-1 inline-flex gap-2 flex-wrap">
                                <span>
                                  <span className="font-semibold">Số CCCD:</span>{' '}
                                  {member.identityCard || 'Chưa cập nhật'}
                                </span>

                                <span>
                                  <span className="font-semibold">Ngày cấp:</span>{' '}
                                  {member.identityCardIssueDate
                                    ? new Date(member.identityCardIssueDate).toLocaleDateString('vi-VN')
                                    : 'Chưa cập nhật'}
                                </span>

                                <span>
                                  <span className="font-semibold">Nơi cấp:</span>{' '}
                                  {member.identityCardIssuePlace || 'Chưa cập nhật'}
                                </span>
                              </p>

                              <p className="text-gray-500 text-xs">
                                <span className="font-semibold">Game ID:</span> {member.gameId}
                              </p>
                            </div>

                            {/* Report Button */}
                            {onReportPlayer && !checkInStatus && (
                              <button
                                onClick={() => onReportPlayer(member.userId, member.realName)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg text-xs font-semibold transition-colors"
                              >
                                <ReportIcon sx={{ fontSize: 14 }} />
                                Báo cáo
                              </button>
                            )}
                          </div>

                          {/* Ban Status Badge */}
                          {member.banStatus === 'ACTIVE' && (
                            <div className="mt-3 p-3 bg-red-500/20 border border-red-500 rounded-lg">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="px-2 py-1 bg-red-600 text-white rounded font-semibold text-xs">
                                  Đang cấm
                                </div>
                              </div>
                              {member.banReason && (
                                <p className="text-gray-300 text-sm">
                                  <span className="font-semibold text-red-300">Lý do:</span> {member.banReason}
                                </p>
                              )}
                              {member.banStartDate && (
                                <p className="text-gray-400 text-xs mt-1">
                                  <span className="font-semibold">Từ:</span> {new Date(member.banStartDate).toLocaleDateString('vi-VN')}
                                </p>
                              )}
                              {member.banEndDate && (
                                <p className="text-gray-400 text-xs">
                                  <span className="font-semibold">Đến:</span> {new Date(member.banEndDate).toLocaleDateString('vi-VN')}
                                </p>
                              )}
                              {member.banDuration && (
                                <p className="text-gray-400 text-xs">
                                  <span className="font-semibold">Thời gian:</span> {member.banDuration}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Images Section - CCCD & Student Card */}
                          <div className="mt-3 grid grid-cols-3 gap-2">
                            {/* CCCD Front */}
                            <div>
                              <p className="text-gray-400 text-[10px] font-semibold mb-1 flex items-center gap-1">
                                CCCD mặt trước
                                {!member.identityCardFrontImage && (
                                  <WarningIcon className="text-yellow-500" style={{ fontSize: '10px' }} />
                                )}
                              </p>
                              {member.identityCardFrontImage ? (
                                <img
                                  src={member.identityCardFrontImage}
                                  alt="CCCD mặt trước"
                                  className="w-full h-16 object-cover rounded border border-purple-500/50 cursor-pointer hover:border-purple-500 transition-colors"
                                  onClick={() => {
                                    setSelectedImageUrl(member.identityCardFrontImage!);
                                    setSelectedImageTitle(`${member.realName} - CCCD mặt trước`);
                                  }}
                                />
                              ) : (
                                <div className="w-full h-16 bg-gray-800 rounded border border-dashed border-yellow-500/30 flex flex-col items-center justify-center">
                                  <ImageIcon style={{ fontSize: '12px' }} className="text-gray-600" />
                                  <p className="text-gray-600 text-[8px]">Chưa có</p>
                                </div>
                              )}
                            </div>

                            {/* CCCD Back */}
                            <div>
                              <p className="text-gray-400 text-[10px] font-semibold mb-1 flex items-center gap-1">
                                CCCD mặt sau
                                {!member.identityCardBackImage && (
                                  <WarningIcon className="text-yellow-500" style={{ fontSize: '10px' }} />
                                )}
                              </p>
                              {member.identityCardBackImage ? (
                                <img
                                  src={member.identityCardBackImage}
                                  alt="CCCD mặt sau"
                                  className="w-full h-16 object-cover rounded border border-purple-500/50 cursor-pointer hover:border-purple-500 transition-colors"
                                  onClick={() => {
                                    setSelectedImageUrl(member.identityCardBackImage!);
                                    setSelectedImageTitle(`${member.realName} - CCCD mặt sau`);
                                  }}
                                />
                              ) : (
                                <div className="w-full h-16 bg-gray-800 rounded border border-dashed border-yellow-500/30 flex flex-col items-center justify-center">
                                  <ImageIcon style={{ fontSize: '12px' }} className="text-gray-600" />
                                  <p className="text-gray-600 text-[8px]">Chưa có</p>
                                </div>
                              )}
                            </div>

                            {/* Student Card */}
                            <div>
                              <p className="text-gray-400 text-[10px] font-semibold mb-1 flex items-center gap-1">
                                Thẻ SV
                                {!member.studentCardImage && (
                                  <WarningIcon className="text-yellow-500" style={{ fontSize: '10px' }} />
                                )}
                              </p>
                              {member.studentCardImage ? (
                                <img
                                  src={member.studentCardImage}
                                  alt="Thẻ sinh viên"
                                  className="w-full h-16 object-cover rounded border border-purple-500/50 cursor-pointer hover:border-purple-500 transition-colors"
                                  onClick={() => {
                                    setSelectedImageUrl(member.studentCardImage!);
                                    setSelectedImageTitle(`${member.realName} - Thẻ sinh viên`);
                                  }}
                                />
                              ) : (
                                <div className="w-full h-16 bg-gray-800 rounded border border-dashed border-yellow-500/30 flex flex-col items-center justify-center">
                                  <ImageIcon style={{ fontSize: '12px' }} className="text-gray-600" />
                                  <p className="text-gray-600 text-[8px]">Chưa có</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons or Status */}
          <div className="bg-brand-surface-dark/95 backdrop-blur-sm border-t border-brand-border p-4 flex gap-3 justify-end flex-shrink-0">
            {loading ? (
              <div className="w-full flex items-center justify-center py-2">
                <div className="w-6 h-6 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : checkInStatus === "CHECKED_IN" ? (
              <div className="w-full">
                <div className="bg-green-500/20 border border-green-500 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircleIcon className="text-green-400" />
                    <div className="text-green-300">
                      <p className="font-semibold">Đã check-in</p>
                      {checkInBy && checkInTime && (
                        <p className="text-xs text-green-400">
                          Bởi {checkInBy} vào lúc {new Date(checkInTime).toLocaleString('vi-VN')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : checkInStatus === "DISQUALIFIED" ? (
              <div className="w-full">
                <div className="bg-red-500/20 border border-red-500 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <CancelIcon className="text-red-400" />
                    <div className="text-red-300">
                      <p className="font-semibold">Đã bỏ giải</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <button
                  onClick={() => handleOpenConfirm("checkin")}
                  className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold shadow-md"
                >
                  <CheckCircleIcon />
                  Xác nhận Check-in
                </button>
                <button
                  onClick={() => handleOpenConfirm("disqualify")}
                  className="flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold shadow-md"
                >
                  <CancelIcon />
                  Bỏ giải
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Confirm Modal */}
      {showConfirmModal && (
        <>
          <div className="fixed inset-0 bg-black/90 z-[80]" onClick={() => setShowConfirmModal(false)} />
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <div className="bg-brand-surface rounded-xl max-w-md w-full shadow-2xl border border-brand-border">
              <div className="p-6">
                <h3 className="text-xl font-bold text-white mb-4">
                  {action === "checkin" ? "Xác nhận Check-in" : "Xác nhận Bỏ giải"}
                </h3>
                <p className="text-gray-300 mb-4">
                  {action === "checkin"
                    ? `Bạn có chắc chắn muốn check-in cho đội "${teamName}"?`
                    : `Bạn có chắc chắn muốn đánh dấu đội "${teamName}" bỏ giải?`
                  }
                </p>

                {action === "disqualify" && (
                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-white mb-2">
                      Lý do bỏ giải <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={disqualifyReason}
                      onChange={(e) => setDisqualifyReason(e.target.value)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
                      rows={3}
                      placeholder="Nhập lý do bỏ giải..."
                    />
                  </div>
                )}

                <div className="flex gap-3 justify-end">
                  <button
                    onClick={() => {
                      setShowConfirmModal(false);
                      setDisqualifyReason("");
                    }}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                    disabled={submitting}
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleConfirm}
                    disabled={submitting}
                    className={`px-4 py-2 rounded-lg text-white font-semibold transition-colors disabled:opacity-50 ${action === "checkin"
                        ? "bg-green-600 hover:bg-green-700"
                        : "bg-red-600 hover:bg-red-700"
                      }`}
                  >
                    {submitting ? "Đang xử lý..." : "Xác nhận"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Image Preview Modal */}
      {selectedImageUrl && (
        <>
          <div className="fixed inset-0 bg-black/95 z-[100]" onClick={() => setSelectedImageUrl(null)} />
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <div className="relative max-w-4xl w-full">
              <button
                onClick={() => setSelectedImageUrl(null)}
                className="absolute -top-12 right-0 p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
              >
                <CloseIcon className="text-white" />
              </button>
              {selectedImageTitle && (
                <p className="absolute -top-12 left-0 text-white font-semibold text-lg">
                  {selectedImageTitle}
                </p>
              )}
              <img
                src={selectedImageUrl}
                alt="Preview"
                className="w-full h-auto max-h-[85vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </>
      )}
    </>
  );
};
