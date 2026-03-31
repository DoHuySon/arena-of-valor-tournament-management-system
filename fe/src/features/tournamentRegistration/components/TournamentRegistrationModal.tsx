import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "../../../context/AuthContext";
import { ReceivedInvitesModal } from "../../teamFinder/components/ReceivedInvitesModal";
import { TeamFinderModal } from "../../teamFinder/components/TeamFinderModal";
import tournamentRegistrationService from "../services/tournamentRegistrationService";
import PersonalRegistrationConfirm from "./PersonalRegistrationConfirm";
import RegistrationTypeSelection from "./RegistrationTypeSelection";
import TeamSelection from "./TeamSelection";
import RegistrationManagementModal from "./teamRegistrationManage/modals/RegistrationManagementModal";

interface TournamentRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournamentId: number;
}

type RegistrationStep =
  | "type-selection" // Chọn cá nhân/đội
  | "personal-confirm" // Confirm cá nhân
  | "team-selection";

export default function TournamentRegistrationModal({
  isOpen,
  onClose,
  tournamentId,
}: TournamentRegistrationModalProps) {
  const [step, setStep] = useState<RegistrationStep | null>(null);
  const [_selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [user, setUser] = useState<any | null>(null);
  const [_registrationType, setRegistrationType] = useState<
    "personal" | "team" | null
  >(null);
  const [showRegistrationManagement, setShowRegistrationManagement] = useState(false);
  const [selectedTeamIdForManagement, setSelectedTeamIdForManagement] = useState<number | null>(null);
  const [isReceivedInvitesOpen, setIsReceivedInvitesOpen] = useState(false);
  const [isTeamFinderOpen, setIsTeamFinderOpen] = useState(false);
  const [shouldShowRegistration, setShouldShowRegistration] = useState(true);
  const [isCheckingEligibility, setIsCheckingEligibility] = useState(false);
  const [_showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [_finalizeTeamId, setFinalizeTeamId] = useState<number | null>(null);
  const [_finalizeRegistrationId, setFinalizeRegistrationId] = useState<
    number | null
  >(null);
  const { fetchMe } = useAuth();

  useEffect(() => {
    if (!isOpen || !tournamentId || tournamentId === 0) return;
    fetchUserAndCheckEligibility();
  }, [isOpen, tournamentId]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  const fetchUserAndCheckEligibility = async () => {
    setIsCheckingEligibility(true);
    try {
      // Fetch user first
      const userData = await fetchMe(localStorage.getItem("accessToken") || "");
      if (!userData) {
        toast.error("Vui lòng đăng nhập để tham gia giải đấu !");
        onClose();
        return;
      }

      setUser(userData as any);

      // Then check eligibility with user data
      const payload = { userId: (userData as any).id, tournamentId };
      const response = await tournamentRegistrationService.checkEligibility(
        payload
      );
      console.log(response);

      if (!response.eligible) {
        if (response.ineligibleReason === "ALREADY_JOINED_AS_INDIVIDUAL") {
          // Ẩn modal đăng ký và mở ReceivedInvitesModal
          setShouldShowRegistration(false);
          setIsReceivedInvitesOpen(true);
        } else if (response.ineligibleReason === "ALREADY_IN_A_TEAM") {
          // Mở modal hoàn tất đăng ký
          const teaminfo =
            await tournamentRegistrationService.getRegistrationInfo(
              (userData as any).id,
              tournamentId
            );

          if (teaminfo.leaderId === (userData as any).id) {
            // User là team leader, mở FinalizeTeamReview để hoàn tất đăng ký
            setShouldShowRegistration(false);
            setFinalizeTeamId(teaminfo.teamId || null);
            setFinalizeRegistrationId(teaminfo.registrationId || null);
            setShowFinalizeModal(true);
          } else {
            // User không phải leader, hiển thị popup thông báo và đóng modal
            toast.info(
              "Team leader của bạn đã đăng ký tham gia giải đấu này rồi. Vui lòng liên hệ team leader để hoàn tất đăng ký."
            );
            onClose(); // Đóng modal đăng ký
            return; // Không set step
          }
        } else {
          // Xử lý các trường hợp không đủ điều kiện khác
          toast.error(
            response.detailMessage ||
            "Bạn không đủ điều kiện tham gia giải đấu này."
          );
          onClose(); // Đóng modal ngay
          return; // Không set step
        }
      } else {
        // Mở luôn TypeSelection thay vì chọn loại
        setStep("type-selection");
      }
    } catch (error: any) {
      console.error("Lỗi kiểm tra điều kiện đăng ký:", error);
      // Hiển thị lỗi và đóng modal
      toast.error(
        error?.response?.data?.message ||
        "Không thể kiểm tra điều kiện đăng ký. Vui lòng thử lại sau."
      );
      onClose();
    } finally {
      setIsCheckingEligibility(false);
    }
  };

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }

    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleClose = () => {
    setStep(null);
    setSelectedTeamId(null);
    setShouldShowRegistration(true);
    setIsReceivedInvitesOpen(false);
    setIsCheckingEligibility(false);
    setShowFinalizeModal(false);
    setFinalizeTeamId(null);
    setFinalizeRegistrationId(null);
    setFinalizeRegistrationId(null);
    setShowRegistrationManagement(false);
    setSelectedTeamIdForManagement(null);
    onClose();
  };

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const handleTypeSelect = (type: "personal" | "team") => {
    setRegistrationType(type);
    if (type === "personal") {
      setStep("personal-confirm");
    } else {
      // Thay vì mở TeamSelection cũ, mở RegistrationManagementModal
      // setStep("team-selection");

      // Mặc định là tạo mới hoặc chọn đội.
      // User request: "Chọn Đội Có Sẵn" -> Mở Modal danh sách đội của tôi -> Chọn 1 đội.
      // Nhưng ở bước này là chọn loại đăng ký "Đăng ký theo đội".
      // Nên ta mở RegistrationManagementModal với mode NEW (mặc định)
      // Trong modal đó sẽ có nút "Chọn đội có sẵn".
      setShowRegistrationManagement(true);
      setSelectedTeamIdForManagement(null);
      setShouldShowRegistration(false); // Hide main modal
    }
  };

  const handleTeamSelect = async (teamId: number, customTeamName?: string) => {
    try {
      // Tạo đăng ký team (có thể có custom name)
      const payload: any = {
        tournamentId,
        teamId,
      };

      // Nếu có customTeamName (từ modal đổi tên), gửi kèm
      if (customTeamName) {
        payload.customTeamName = customTeamName;
      }

      await tournamentRegistrationService.registerForTeam(payload);

      // Lấy thông tin registration vừa tạo
      const registrationInfo =
        await tournamentRegistrationService.getRegistrationInfo(
          user?.id,
          tournamentId
        );

      // Đóng modal đăng ký và mở FinalizeTeamReview
      setShouldShowRegistration(false);
      setFinalizeTeamId(teamId);
      setFinalizeRegistrationId(registrationInfo.registrationId || null);
      setShowFinalizeModal(true);
    } catch (error: any) {
      console.error("Lỗi đăng ký team:", error);
      toast.error(error.response?.data?.message || "Đăng ký team thất bại");
    }
  };

  const handleBackToTypeSelection = () => {
    setStep("type-selection");
    setRegistrationType(null);
  };

  /* Function kept for potential future use
  const handleBackToTeamSelection = () => {
    setStep("team-selection");
  };
  */

  const handleRegistrationComplete = () => {
    handleClose();
    toast.success("Đăng ký thành công!");
    // Reload trang để cập nhật trạng thái nút đăng ký trên header
    window.location.reload();
  };

  return (
    <>
      {isOpen && shouldShowRegistration && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={handleBackdropClick}
        >
          {/* Backdrop with blur effect */}
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xs" />

          {/* Modal content */}
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-4xl">
            {isCheckingEligibility ? (
              <div className="flex flex-col items-center justify-center py-12 bg-[#1a1f2e] rounded-2xl">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white/60 mb-4"></div>
              </div>
            ) : step ? (
              <>
                {step === "type-selection" && (
                  <RegistrationTypeSelection
                    onSelect={handleTypeSelect}
                    onClose={handleClose}
                  />
                )}

                {step === "personal-confirm" && (
                  <PersonalRegistrationConfirm
                    tournamentId={tournamentId}
                    onBack={handleBackToTypeSelection}
                    onConfirm={handleRegistrationComplete}
                    onClose={handleClose}
                    userId={user?.id}
                  />
                )}

                {step === "team-selection" && (
                  <TeamSelection
                    tournamentId={tournamentId}
                    onSelectTeam={handleTeamSelect}
                    onBack={handleBackToTypeSelection}
                    onClose={handleClose}
                  />
                )}
              </>
            ) : (
              // Fallback: If step is null but not checking eligibility, show type selection
              <RegistrationTypeSelection
                onSelect={handleTypeSelect}
                onClose={handleClose}
              />
            )}
          </div>
        </div>
      )}

      {/* ReceivedInvites Modal - có thể switch sang TeamFinder */}
      {isReceivedInvitesOpen && user && (
        <ReceivedInvitesModal
          tournamentId={tournamentId}
          userId={user.id}
          isOpen={isReceivedInvitesOpen}
          onClose={() => {
            setIsReceivedInvitesOpen(false);
            setShouldShowRegistration(true);
            onClose();
          }}
          onSwitchToFinder={() => {
            setIsReceivedInvitesOpen(false);
            setIsTeamFinderOpen(true);
          }}
        />
      )}

      {/* TeamFinder Modal - có thể switch về ReceivedInvites */}
      {isTeamFinderOpen && user && (
        <TeamFinderModal
          tournamentId={tournamentId}
          userId={user.id}
          isOpen={isTeamFinderOpen}
          onClose={() => {
            setIsTeamFinderOpen(false);
            setShouldShowRegistration(true);
            onClose();
          }}
          onSwitchToInvites={() => {
            setIsTeamFinderOpen(false);
            setIsReceivedInvitesOpen(true);
          }}
        />
      )}
      {/* New Registration Management Modal */}
      {showRegistrationManagement && (
        <RegistrationManagementModal
          isOpen={showRegistrationManagement}
          onClose={() => {
            setShowRegistrationManagement(false);
            setShouldShowRegistration(true); // Show main modal again when closing management
          }}
          onCloseAll={handleClose}
          teamId={selectedTeamIdForManagement}
          registrationId={null}
          tournamentId={tournamentId}
        />
      )}
    </>
  );
}
