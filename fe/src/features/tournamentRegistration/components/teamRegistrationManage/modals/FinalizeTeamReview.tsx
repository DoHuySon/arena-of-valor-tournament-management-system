import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import service from "../../../services/tournamentRegistrationService";
import { RestResponse } from "../../../../../types/registration";
import axiosInstance from "../../../../../api/axios";
import PayOSEmbeddedButton from "../../../../payment/components/PayOSEmbeddedButton";
import { createPortal } from 'react-dom';
import IneligibleMembersWarning from "../../IneligibleMembersWarning";

interface FinalizeTeamReviewProps {
  tournamentId: number;
  teamId: number;
  registrationId: number;
  teamName: string;
  onBack: () => void;
  onPaymentCreated: (payUrl: string) => void;
  onClose: () => void;
  isEmbedded?: boolean;
}

interface DisplayMember {
  userId: number;
  name: string;
  avatar?: string;
  role: string;
  isEligible: boolean;
  ineligibleReason?: string;
}

export default function FinalizeTeamReview({
  tournamentId,
  teamId,
  registrationId,
  onBack,
  onClose,
  isEmbedded = false,
}: FinalizeTeamReviewProps) {
  const [members, setMembers] = useState<DisplayMember[]>([]);
  const [teamName, setTeamName] = useState<string>("");
  const [registrationFee, setRegistrationFee] = useState<number>(0);
  const [canProceed, setCanProceed] = useState<boolean>(false);
  const [warningMessage, setWarningMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lockTimeout, setLockTimeout] = useState<number | null>(null); // Thời gian còn lại để thử lại (ms)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showIneligibleWarning, setShowIneligibleWarning] = useState(false);
  const [lastClickTime, setLastClickTime] = useState<number>(0); // Debounce state

  useEffect(() => {
    fetchTeamEligibility();
  }, [teamId, tournamentId]);

  // Đếm ngược 60 giây khi gặp lỗi lock
  useEffect(() => {
    if (lockTimeout !== null && lockTimeout > 0) {
      const timer = setInterval(() => {
        setLockTimeout((prev) => (prev !== null ? prev - 1000 : null));
      }, 1000);
      return () => clearInterval(timer);
    } else if (lockTimeout === 0) {
      setLockTimeout(null);
    }
  }, [lockTimeout]);

  const fetchTeamEligibility = async () => {
    setIsLoading(true);
    try {
      const response = await service.checkTeamEligibilityForReview(teamId, tournamentId);

      console.log("Full response:", response);

      if (response.code === 200 && response.data) {
        const eligibilityData = response.data;
        
        console.log(" Eligibility data:", eligibilityData);
        console.log(" Eligible members:", eligibilityData.eligibleMembers);
        console.log(" Ineligible members:", eligibilityData.ineligibleMembers);
        
        setTeamName(eligibilityData.teamName || "Team");
        setRegistrationFee(eligibilityData.registrationFee || 0);
        setCanProceed(eligibilityData.canProceed || false);
        setWarningMessage(eligibilityData.warningMessage || "");

        const mappedEligible: DisplayMember[] = (eligibilityData.eligibleMembers || []).map(
          (member: any) => ({
            userId: member.userId,
            name: member.name,
            avatar: member.avatar,
            role: member.role,
            isEligible: true,
            ineligibleReason: undefined,
          })
        );

        const mappedIneligible: DisplayMember[] = (eligibilityData.ineligibleMembers || []).map(
          (member: any) => ({
            userId: member.userId,
            name: member.name,
            avatar: member.avatar,
            role: member.role,
            isEligible: false,
            ineligibleReason: member.ineligibleReason,
          })
        );

        const allMembers = [...mappedEligible, ...mappedIneligible];
        console.log(" Final mapped members:", allMembers);
        setMembers(allMembers);
      } else {
        toast.error("Không thể kiểm tra đội hình");
        onBack();
        return;
      }
    } catch (error: any) {
      console.error(" Failed to fetch team eligibility:", error);
      const errorMessage =
        error?.response?.data?.message || "Có lỗi xảy ra khi kiểm tra đội hình";
      toast.error(errorMessage);
      onBack();
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelRegistration = async () => {
    setShowCancelConfirm(false);
    setIsProcessing(true);
    try {
      const response = await axiosInstance.put<RestResponse<void>>(
        `/api/tournament-registrations/${registrationId}/cancel`
      );

      if (response.data.code === 200) {
        toast.success("Đã hủy đăng ký thành công");
        onClose();
        setTimeout(() => {
          window.location.reload();
        }, 500);
      } else {
        toast.error(response.data.message || "Không thể hủy đăng ký");
      }
    } catch (error: any) {
      console.error("Failed to cancel registration:", error);
      const errorMessage =
        error?.response?.data?.message || "Có lỗi xảy ra khi hủy đăng ký";
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinalizeFree = async () => {
    // Comprehensive validation before proceeding
    if (!canProceed) {
      toast.error("Đội hình chưa đủ điều kiện");
      return;
    }

    if (isProcessing) {
      console.warn("Already processing, ignoring duplicate request");
      return;
    }

    if (lockTimeout !== null) {
      const remainingSeconds = Math.ceil(lockTimeout / 1000);
      toast.warning(`Vui lòng đợi ${remainingSeconds}s trước khi thử lại`);
      return;
    }

    setIsProcessing(true);
    try {
      console.log("Finalizing free tournament registration");

      const response = await axiosInstance.post<RestResponse<string>>(
        `/api/tournament-roster/finalize-free`,
        {
          tournamentId,
          teamId
        }
      );

      if (response.data.code === 200) {
        toast.success("Đăng ký thành công!");
        onClose();
        
        // Reload page after successful free registration
        setTimeout(() => {
          window.location.reload();
        }, 500);
      } else {
        toast.error(response.data.message || "Không thể hoàn tất đăng ký");
        if (response.data.message.includes("60 giây")) {
          setLockTimeout(60000);
        }
      }
    } catch (error: any) {
      console.error("Failed to finalize:", error);

      let errorMessage = "Có lỗi xảy ra khi hoàn tất đăng ký";

      if (error?.response?.data) {
        const responseData = error.response.data;
        errorMessage =
          responseData.message || responseData.error || errorMessage;
      } else if (error?.message) {
        errorMessage = error.message;
      }

      console.log("Extracted error message:", errorMessage);
      toast.error(errorMessage);

      if (errorMessage && errorMessage.toLowerCase().includes("60 giây")) {
        console.log("Setting lock timeout to 60 seconds");
        setLockTimeout(60000);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBeforePayment = async (): Promise<boolean> => {
    if (!canProceed) {
      toast.error("Đội hình chưa đủ điều kiện để đăng ký");
      return false;
    }

    setIsProcessing(true);
    return true;
  };

  const handlePaymentSuccess = () => {
    setIsProcessing(false);
    toast.success("Thanh toán thành công! Đội hình đã được chốt.", {
      autoClose: 3000,
    });
    onClose();
    
    setTimeout(() => {
      window.location.reload();
    }, 3000);
  };

  const handlePaymentCancel = () => {
    setIsProcessing(false);
  };

  const handlePaymentError = (errorMessage: string) => {
    setIsProcessing(false);
    
    // Parse error message để hiển thị thông báo phù hợp
    if (errorMessage.includes("hết slot") || errorMessage.includes("no remaining slots")) {
      toast.error(" Giải đấu đã đủ đội đăng ký.Lần sau hãy đăng ký sớm hơn nhé cảm ơn đội đã quan tâm giải đấu", {
        autoClose: 5000,
      });
    } else if (errorMessage.includes("đang chờ xử lý") || errorMessage.includes("active reservation")) {
      toast.warning("Bạn đang có một yêu cầu thanh toán chưa hoàn tất. Vui lòng hoàn tất hoặc đợi hết hạn.", {
        autoClose: 5000,
      });
      setLockTimeout(60000); // Set countdown 60s
    } else if (errorMessage.includes("nhiều người") || errorMessage.includes("lock")) {
      toast.error("Có nhiều người đang đăng ký cùng lúc. Vui lòng thử lại sau vài giây.", {
        autoClose: 4000,
      });
    } else {
      toast.error(errorMessage || "Có lỗi xảy ra khi tạo thanh toán", {
        autoClose: 5000,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-t-transparent rounded-full animate-spin border-purple-500"></div>
          <p className="text-gray-400">Đang kiểm tra đội hình...</p>
        </div>
      </div>
    );
  }

  const isFree = registrationFee === 0;

  const handlePaidFlow = async () => {
      const can = await handleBeforePayment();
      if (can) {
          document.getElementById('hidden-payos-button')?.click();
      }
  };

  const executeFinalize = () => {
      // Double-check conditions before execution
      if (isProcessing) {
          console.warn("Already processing, aborting");
          return;
      }

      if (lockTimeout !== null) {
          const remainingSeconds = Math.ceil(lockTimeout / 1000);
          toast.warning(`Vui lòng đợi ${remainingSeconds}s trước khi thử lại`);
          return;
      }

      if (!canProceed) {
          toast.error("Đội hình chưa đủ điều kiện để đăng ký");
          return;
      }

      if (isFree) {
          handleFinalizeFree();
      } else {
          handlePaidFlow();
      }
  };

  const handleConfirmClick = () => {
      // Debounce: prevent clicks within 500ms
      const now = Date.now();
      if (now - lastClickTime < 500) {
          console.warn("Button clicked too quickly, ignoring");
          return;
      }
      setLastClickTime(now);

      // Additional validation
      if (isProcessing) {
          console.warn("Already processing");
          return;
      }

      if (lockTimeout !== null) {
          const remainingSeconds = Math.ceil(lockTimeout / 1000);
          toast.warning(`Vui lòng đợi ${remainingSeconds}s trước khi thử lại`);
          return;
      }

      if (!canProceed) {
          toast.error("Đội hình chưa đủ điều kiện");
          return;
      }

      const hasIneligible = members.some(m => !m.isEligible);
      if (hasIneligible) {
          setShowIneligibleWarning(true);
      } else {
          executeFinalize();
      }
  };

  const sortedMembers = [...members].sort((a, b) => {
      if (a.role === 'LEADER') return -1;
      if (b.role === 'LEADER') return 1;
      return 0;
  });

  const content = (
      <div className={`
        ${isEmbedded ? 'flex-1 flex flex-col animate-fade-in h-full min-h-0 relative z-0' : 'bg-gray-900/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/10 w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden'}
      `}>
        {/* New Layout Content */}
        <div className={`relative z-10 ${isEmbedded ? 'p-4 sm:p-8 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden' : 'p-8 flex flex-col h-full overflow-hidden'} animate-fade-in`}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full min-h-0">
                {/* Left: Roster Confirmation (Read Only) */}
                <div className="lg:col-span-8 flex flex-col relative h-full min-h-0">
                    {/* Small Team Badge */}
                    <div className="absolute top-0 right-0 z-20 flex items-center gap-2 bg-[#1e2328] border border-[#c8aa6e]/30 px-3 py-1.5 rounded-full shadow-lg animate-fade-in">
                        <div className="w-6 h-6 rounded-full bg-[#09101f] border border-[#c8aa6e] flex items-center justify-center">
                            <svg className="w-3 h-3 text-[#c8aa6e]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                        </div>
                        <span className="text-[10px] font-bold text-[#f0e6d2] uppercase tracking-wide">{teamName}</span>
                    </div>

                    <div className="mb-4 flex items-center justify-between flex-shrink-0">
                        <div>
                            <h3 className="text-base font-semibold text-white mb-1 flex items-center gap-2">
                                Xác nhận đội hình đăng ký
                            </h3>
                            <p className="text-[10px] text-slate-400">Vui lòng kiểm tra lại danh sách thành viên trước khi thanh toán.</p>
                        </div>
                    </div>

                    {/* Warning Message */}
                    {warningMessage && (
                      <div className={`mb-4 p-3 rounded-lg border flex-shrink-0 ${canProceed ? "bg-blue-900/20 border-blue-600" : "bg-red-900/20 border-red-600"}`}>
                        <div className="flex items-start gap-3">
                           <div className={canProceed ? "text-blue-400" : "text-red-400"}>
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {canProceed ? (
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                ) : (
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                )}
                              </svg>
                           </div>
                           <p className={`text-xs font-medium whitespace-pre-line ${canProceed ? "text-blue-200" : "text-red-200"}`}>{warningMessage}</p>
                        </div>
                      </div>
                    )}

                    {/* Member List */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2 min-h-0">
                         {sortedMembers.map((member) => (
                          <div
                            key={member.userId}
                            className={`p-3 rounded-xl transition-all ${
                              member.isEligible
                                ? "bg-white/5 hover:bg-white/10"
                                : "bg-red-900/20 border border-red-600"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              {/* Avatar */}
                              <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-700 text-white flex items-center justify-center flex-shrink-0">
                                {member.avatar ? (
                                  <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-sm font-semibold">{member.name[0]?.toUpperCase()}</span>
                                )}
                              </div>

                              {/* Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <h4 className="text-sm font-semibold text-white truncate" title={member.name}>{member.name}</h4>
                                  <span className={`text-[10px] px-1.5 py-0.5 rounded flex-shrink-0 ${
                                      member.role === "LEADER" ? "bg-yellow-600/20 text-yellow-300 border border-yellow-600/50" :
                                      member.role === "OFFICIAL" ? "bg-blue-600/20 text-blue-300 border border-blue-600/50" :
                                      "bg-gray-600/20 text-gray-300 border border-gray-600/50"
                                    }`}>
                                    {member.role === "LEADER" ? "Đội trưởng" : member.role === "OFFICIAL" ? "Chính thức" : "Dự bị"}
                                  </span>
                                </div>
                                {!member.isEligible && member.ineligibleReason && (
                                  <p className="text-[10px] text-red-300 mt-0.5">{member.ineligibleReason}</p>
                                )}
                              </div>
                              
                              {/* Status Icon */}
                              <div className="flex-shrink-0">
                                  {member.isEligible ? (
                                      <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                  ) : (
                                      <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                  )}
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                    
                     {/* DESTUCTIVE CANCEL BUTTON (Bottom Left) */}
                    <div className="mt-4 pt-4 border-t border-white/5 flex-shrink-0">
                         <button onClick={() => setShowCancelConfirm(true)} disabled={isProcessing} className="px-6 py-2.5 border border-red-900/50 text-red-400 hover:bg-red-900/10 hover:border-red-500 text-[10px] font-bold uppercase rounded transition-all flex items-center gap-2 disabled:opacity-50">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                            Hủy Đơn Đăng Ký
                        </button>
                    </div>
                </div>

                {/* Right: Summary */}
                <div className="lg:col-span-4 flex flex-col gap-4 h-full min-h-0 overflow-y-auto custom-scrollbar">
                     {!isFree && (
                        <div className="bg-[#131c2e] border border-[#c8aa6e]/30 rounded-xl p-6 shadow-lg flex-shrink-0">
                            <h3 className="text-[10px] font-bold text-[#c8aa6e] uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Tổng kết phí</h3>
                            <div className="space-y-3 mb-6">
                                <div className="flex justify-between text-[10px] text-slate-300"><span>Phí đăng ký đội:</span><span>{registrationFee?.toLocaleString()} đ</span></div>
                                <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-white/5"><span>Tổng cộng:</span><span className="text-yellow-500">{registrationFee?.toLocaleString()} đ</span></div>
                            </div>
                            <div className="p-3 bg-black/20 rounded border border-white/5">
                                <p className="text-[9px] text-slate-400 mb-2 uppercase font-bold">Phương thức thanh toán</p>
                                <div className="flex items-center gap-2 text-[10px] font-medium text-white">
                                    <svg className="w-3 h-3 text-[#c8aa6e]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4h0-4v-4" /></svg>
                                    QR Code / Chuyển khoản
                                </div>
                            </div>
                        </div>
                     )}
                     
                     {isFree && (
                        <div className="bg-green-900/10 border border-green-600/30 rounded-xl p-6 shadow-lg flex-shrink-0">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                                    <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <h3 className="text-sm font-bold text-green-300">Giải đấu miễn phí</h3>
                            </div>
                            <p className="text-xs text-slate-300">Đây là giải đấu không thu phí. Bạn chỉ cần xác nhận đội hình để hoàn tất đăng ký.</p>
                        </div>
                     )}
                     
                     {/* PAYMENT BUTTON (Bottom Right) */}
                     <div className="mt-auto flex justify-end flex-shrink-0 pt-4">
                        {isFree ? (
                             <button
                                onClick={handleConfirmClick}
                                disabled={isProcessing || !canProceed || lockTimeout !== null}
                                className="w-full py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white text-[10px] font-bold uppercase rounded shadow-lg shadow-green-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isProcessing ? (
                                  <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>Đang xử lý...</span>
                                  </div>
                                ) : (
                                  <>
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                    Xác nhận đăng ký
                                  </>
                                )}
                              </button>
                        ) : (
                            <button 
                                onClick={handleConfirmClick} 
                                disabled={!canProceed} 
                                className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-[10px] font-bold uppercase rounded shadow-lg shadow-purple-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                                Thanh Toán Ngay
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>

        {/* Hidden PayOS button - chỉ trigger khi validation pass */}
        {!isFree && (
          <div className="hidden">
            <PayOSEmbeddedButton
              tournamentId={tournamentId}
              teamId={teamId}
              onSuccess={handlePaymentSuccess}
              onCancel={handlePaymentCancel}
              onError={handlePaymentError}
              className="hidden"
            >
              <span id="hidden-payos-button">Hidden</span>
            </PayOSEmbeddedButton>
          </div>
        )}

        {/* Cancel Registration Confirmation Dialog */}
        {showCancelConfirm && (
            <div className="fixed inset-0 flex items-center justify-center p-4 z-[100000] animate-fadeIn">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/80 backdrop-blur-xs" onClick={() => setShowCancelConfirm(false)}></div>

            {/* Modal Content */}
            <div className="relative bg-gray-900 border border-white/20 rounded-2xl shadow-xl w-full max-w-md p-6 transform transition-all duration-300 ease-out animate-slideUp">
                <div className="flex items-center gap-3 mb-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center">
                    <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
                <div>
                    <h3 className="text-lg font-semibold text-white">Xác nhận hủy đăng ký</h3>
                </div>
                </div>

                <p className="text-white/80 mb-6">
                Bạn có chắc chắn muốn hủy đăng ký giải đấu này? Hành động này không thể hoàn tác.
                </p>

                <div className="flex gap-3 justify-end">
                <button
                    onClick={() => setShowCancelConfirm(false)}
                    disabled={isProcessing}
                    className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                    Đóng
                </button>
                <button
                    onClick={handleCancelRegistration}
                    disabled={isProcessing}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isProcessing ? (
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Đang hủy...</span>
                    </div>
                    ) : (
                    "Xác nhận hủy"
                    )}
                </button>
                </div>
            </div>
            </div>
        )}

        {showIneligibleWarning && (
            <IneligibleMembersWarning
            teamName={teamName}
            ineligibleMembers={members.filter(m => !m.isEligible).map(m => ({
                userId: m.userId,
                name: m.name,
                avatar: m.avatar,
                isEligible: false,
                ineligibleReason: m.ineligibleReason
            }))}
            onBack={() => setShowIneligibleWarning(false)}
            onConfirm={async () => {
                setShowIneligibleWarning(false);
                
                // Re-validate eligibility before final submit (data might have changed)
                console.log("Re-validating team eligibility before proceeding with ineligible members...");
                await fetchTeamEligibility();
                
                // executeFinalize will check canProceed again
                executeFinalize();
            }}
            />
        )}
      </div>
  );

  if (isEmbedded) {
      return content;
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8 bg-black/80 backdrop-blur-xs">
        {content}
    </div>,
    document.getElementById('modals-root')!
  );
}