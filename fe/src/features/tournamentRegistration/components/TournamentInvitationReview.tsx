import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  FiCheck,
  FiX,
  FiRefreshCw,
  FiSend,
  FiCheckCircle,
  FiInfo,
  FiUsers,
  FiArrowLeft,
} from "react-icons/fi";
import userService from "../../user/services/userService";
import tournamentRegistrationService from "../services/tournamentRegistrationService";
import ChangeTeamNameModal from "./ChangeTeamNameModal";
import { createPortal } from "react-dom";

interface TeamMember {
  userId: number;
  name: string;
  avatar?: string;
  role: string;
  isEligible: boolean;
  invitationStatus?: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | null;
}

interface TournamentInvitationReviewProps {
  tournamentId: number;
  teamId: number;
  teamName: string;
  tournamentName: string;
  eligibleMembers: TeamMember[];
  onBack: () => void;
  onComplete: (registrationId: number) => void;
  onClose: () => void;
}

export default function TournamentInvitationReview({
  tournamentId,
  teamId,
  teamName,
  tournamentName,
  eligibleMembers: initialMembers,
  onBack,
  onComplete,
  onClose,
}: TournamentInvitationReviewProps) {
  const [members, setMembers] = useState<TeamMember[]>(initialMembers);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [showChangeNameModal, setShowChangeNameModal] = useState(false);
  const [customTeamName, setCustomTeamName] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    // Include all members including leader
    setMembers(initialMembers);
    loadInvitationStatus();
  }, []);

  const loadInvitationStatus = async () => {
    setIsLoading(true);
    try {
      const response = await userService.getTournamentInvitations(
        teamId,
        tournamentId
      );
      const invitations = response.data.data || [];

      setMembers((prevMembers) =>
        prevMembers.map((member) => {
          const invitation = invitations.find(
            (inv: any) => inv.userId === member.userId
          );
          return {
            ...member,
            invitationStatus: invitation?.status || null,
          };
        })
      );
    } catch (error) {
      console.error("Failed to load invitation status:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  const handleSendInvitationToAll = async () => {
    setIsSending(true);
    try {
      const membersToInvite = members.filter(
        (m) =>
          !m.invitationStatus ||
          m.invitationStatus === "REJECTED" ||
          m.invitationStatus === "EXPIRED"
      );

      await Promise.all(
        membersToInvite.map((member) =>
          userService.createTournamentInvitation(
            teamId,
            member.userId,
            tournamentId
          )
        )
      );

      toast.success(`Đã gửi lời mời cho ${membersToInvite.length} thành viên!`);
      await loadInvitationStatus();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          "Không thể gửi lời mời. Vui lòng thử lại."
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleResendInvitation = async (member: TeamMember) => {
    try {
      await userService.createTournamentInvitation(
        teamId,
        member.userId,
        tournamentId
      );

      toast.success(`Đã gửi lại lời mời cho ${member.name}!`);
      await loadInvitationStatus();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          "Không thể gửi lời mời. Vui lòng thử lại."
      );
    }
  };

  const handleRegisterTournament = async () => {
    try {
      // Check if team name already exists in tournament registrations with PENDING or CONFIRMED status
      const checkResponse =
        await tournamentRegistrationService.checkTeamNameInTournament(
          tournamentId,
          customTeamName || teamName
        );

      const isNameAvailable = checkResponse.data;

      // If name is taken, show change name modal
      if (!isNameAvailable) {
        setShowChangeNameModal(true);
        return;
      }

      // If name is available, proceed with registration
      await proceedWithRegistration(customTeamName || teamName);
    } catch (error: any) {
      console.error("Error checking team name:", error);
      toast.error("Không thể kiểm tra tên đội. Vui lòng thử lại.");
    }
  };

  const proceedWithRegistration = async (finalTeamName: string) => {
    setIsRegistering(true);
    try {
      const response = await tournamentRegistrationService.registerForTeam({
        tournamentId,
        teamId,
        customTeamName: finalTeamName,
      });

      // Response should contain registration data with ID
      const registrationData = response.data?.data || response.data;
      const registrationId =
        registrationData?.id || registrationData?.registrationId;

      if (!registrationId) {
        toast.error("Không thể lấy thông tin đăng ký. Vui lòng thử lại.");
        return;
      }

      toast.success(
        "Tạo đơn đăng ký thành công! Đang chuyển đến bước tiếp theo..."
      );

      // Call onComplete with registrationId to navigate to FinalizeTeamReview
      onComplete(registrationId);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Đăng ký thất bại. Vui lòng thử lại."
      );
    } finally {
      setIsRegistering(false);
    }
  };

  const handleConfirmNewName = async (newTeamName: string) => {
    setCustomTeamName(newTeamName);
    setShowChangeNameModal(false);
    // Proceed with registration using new name
    await proceedWithRegistration(newTeamName);
  };

  /* Utility function for invitation status badges (currently unused but kept for future use)
  const getInvitationStatusBadge = (
    status?: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | null
  ) => {
    if (!status) {
      return (
        <span className="px-3 py-1.5 rounded-full bg-gray-700/60 text-gray-300 text-sm font-medium">
          Chưa gửi
        </span>
      );
    }

    const statusMap: Record<string, { bg: string; text: string; label: string }> = {
      PENDING: {
        bg: "bg-yellow-500/20",
        text: "text-yellow-300",
        label: "Đang chờ",
      },
      ACCEPTED: {
        bg: "bg-green-500/20",
        text: "text-green-300",
        label: "Đã xác nhận",
      },
      REJECTED: {
        bg: "bg-red-500/20",
        text: "text-red-300",
        label: "Đã từ chối",
      },
      EXPIRED: {
        bg: "bg-gray-500/20",
        text: "text-gray-300",
        label: "Hết hạn",
      },
    };

    const config = statusMap[status];
    return (
      <span
        className={`px-3 py-1.5 rounded-full ${config.bg} ${config.text} text-sm font-medium`}
      >
        {config.label}
      </span>
    );
  };
  */

  const getRoleDisplay = (role: string) => {
    const roleMap: Record<string, { text: string; color: string }> = {
      LEADER: { text: "Đội trưởng", color: "bg-purple-500/80 text-purple-100" },
      OFFICIAL: { text: "Chính thức", color: "bg-blue-500/80 text-blue-100" },
      RESERVE: { text: "Dự bị", color: "bg-gray-500/80 text-gray-100" },
    };
    return roleMap[role] || roleMap.OFFICIAL;
  };

  const acceptedCount = members.filter(
    (m) => m.invitationStatus === "ACCEPTED"
  ).length;
  const pendingCount = members.filter(
    (m) => m.invitationStatus === "PENDING"
  ).length;
  const notSentCount = members.filter((m) => !m.invitationStatus).length;
  const rejectedOrExpiredCount = members.filter(
    (m) => m.invitationStatus === "REJECTED" || m.invitationStatus === "EXPIRED"
  ).length;

  const allInvitationsResponded = pendingCount === 0 && notSentCount === 0;
  const canRegister = acceptedCount >= 4 && allInvitationsResponded;
  const hasNotSentOrRejected = notSentCount > 0 || rejectedOrExpiredCount > 0;

  const totalMembers = members.length;
  const progressPercentage =
    totalMembers > 0 ? (acceptedCount / totalMembers) * 100 : 0;

  return createPortal(
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center z-[80] p-4 tournament-invitation-modal">
      <div className="bg-gray-900/95 backdrop-blur-sm rounded-2xl shadow-2xl max-w-4xl w-full border border-white/10 max-h-[90vh] flex flex-col">
        {/* Fixed Header */}
        <div className="flex-shrink-0 p-6 pb-4">
          {/* Layer 1: Nút Back và nút Close ở 2 góc */}
          <div className="flex justify-between items-center mb-4">
            {/* Nút Back */}
            <button
              onClick={onBack}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white transition-all duration-200"
            >
              <FiArrowLeft className="w-5 h-5" />
            </button>

            {/* Nút Close - đóng toàn bộ modal */}
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white transition-all duration-200"
            >
              <FiX className="w-6 h-6" />
            </button>
          </div>

          {/* Layer 2: Nội dung tiêu đề */}
          <div className="flex flex-col">
            <h2 className="text-2xl font-bold text-white mb-2">
              Gửi Xác Nhận Thành Viên Tham Gia
            </h2>
            <div className="space-y-1 text-gray-400">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-gray-500">Giải đấu:</span>
                <span className="text-purple-300 font-medium">
                  {tournamentName}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <FiUsers className="w-4 h-4" />
                  <span className="text-sm">Đội: {teamName}</span>
                </div>
              </div>
            </div>
          </div>
          {/* Progress Bar */}
          <div className="mb-6 flex-shrink-0">
            <div className="flex justify-between text-sm text-gray-400 mb-2">
              <span>Tiến độ xác nhận</span>
              <span>
                {acceptedCount}/{totalMembers} thành viên đã xác nhận tham gia
              </span>
            </div>
            <div className="w-full bg-gray-700/50 rounded-full h-2.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-500 to-green-400 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progressPercentage}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">


          {/* Important Notice */}
          <div className="mb-4 p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex-shrink-0">
            <div className="flex items-start gap-3">
              <FiInfo className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h4 className="font-semibold text-blue-300 mb-2">
                  Thông tin quan trọng
                </h4>
                <ul className="space-y-1.5 text-sm text-blue-200">
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>
                      Lời mời sẽ được gửi cho <strong>tất cả thành viên</strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>
                      Đội trưởng sẽ <strong>tự động chấp nhận</strong> vì là
                      người tạo đơn
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>
                      Cần <strong>ít nhất 4 thành viên khác</strong> chấp nhận
                      để đăng ký
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span>•</span>
                    <span>
                      Lời mời đang chờ sẽ <strong>tự động hủy</strong> khi đăng
                      ký
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Members List - Scrollable Area */}
          <div className="flex-1 min-h-0 mb-6 overflow-hidden">
            <div className="h-full overflow-y-auto pr-2 -mr-2">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-4"></div>
                  <p className="text-gray-400 text-sm">
                    Đang tải trạng thái thành viên...
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {members.map((member) => (
                    <div
                      key={member.userId}
                      className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-200"
                    >
                      <div className="flex items-center gap-4">
                        {/* Avatar */}
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-700 flex-shrink-0">
                          {member.avatar ? (
                            <img
                              src={member.avatar}
                              alt={member.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white font-bold">
                              {member.name[0]?.toUpperCase()}
                            </div>
                          )}
                        </div>

                        {/* Info - vertically centered and aligned */}
                        <div className="flex-1 min-w-0 flex flex-col justify-center gap-1.5">
                          <h4 className="text-base font-semibold text-white truncate">
                            {member.name}
                          </h4>
                          <span
                            className={`text-xs px-2.5 py-1 rounded-full ${
                              getRoleDisplay(member.role).color
                            } self-start`}
                          >
                            {getRoleDisplay(member.role).text}
                          </span>
                        </div>

                        {/* Action Button - only status/action on right */}
                        <div className="flex-shrink-0">
                          {member.invitationStatus === "ACCEPTED" ? (
                            <div className="flex items-center gap-2 text-green-400 bg-green-500/10 px-4 py-2.5 rounded-xl">
                              <FiCheckCircle className="w-4 h-4" />
                              <span className="text-sm font-medium">
                                Đã xác nhận
                              </span>
                            </div>
                          ) : member.invitationStatus === "PENDING" ? (
                            <div className="text-yellow-400 text-sm font-medium bg-yellow-500/10 px-4 py-2.5 rounded-xl">
                              Đang chờ...
                            </div>
                          ) : member.invitationStatus === "REJECTED" ? (
                            <button
                              onClick={() => handleResendInvitation(member)}
                              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white text-sm font-medium transition-all duration-200 flex items-center gap-2"
                            >
                              <FiRefreshCw className="w-4 h-4" />
                              Gửi lại
                            </button>
                          ) : member.invitationStatus === "EXPIRED" ? (
                            <button
                              onClick={() => handleResendInvitation(member)}
                              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white text-sm font-medium transition-all duration-200 flex items-center gap-2"
                            >
                              <FiRefreshCw className="w-4 h-4" />
                              Gửi lại
                            </button>
                          ) : (
                            <button
                              onClick={() => handleResendInvitation(member)}
                              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white text-sm font-medium transition-all duration-200 flex items-center gap-2"
                            >
                              <FiSend className="w-4 h-4" />
                              Gửi mời
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Fixed Footer - Action Buttons */}
        <div className="flex-shrink-0 px-6 pb-6 pt-4 border-t border-white/10">
          <div className="flex items-center justify-end gap-3">
            {hasNotSentOrRejected && (
              <button
                onClick={handleSendInvitationToAll}
                disabled={isSending}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium transition-all duration-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiSend className="w-4 h-4" />
                {isSending
                  ? "Đang gửi..."
                  : `Gửi tất cả (${notSentCount + rejectedOrExpiredCount})`}
              </button>
            )}

            <button
              onClick={handleRegisterTournament}
              disabled={!canRegister || isRegistering}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <FiCheck className="w-4 h-4" />
              {isRegistering
                ? "Đang đăng ký..."
                : `Tạo đơn đăng ký (${acceptedCount} thành viên)`}
            </button>
          </div>
        </div>

        {/* Change Team Name Modal */}
        {showChangeNameModal && (
          <ChangeTeamNameModal
            isOpen={showChangeNameModal}
            tournamentId={tournamentId}
            originalTeamName={customTeamName || teamName}
            onConfirm={handleConfirmNewName}
            onCancel={() => setShowChangeNameModal(false)}
          />
        )}
      </div>
    </div>,
    document.getElementById("modals-root")!
  );
}
