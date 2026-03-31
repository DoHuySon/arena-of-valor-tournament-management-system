import { useState } from "react";
import { toast } from "react-toastify";
import { createReport, CreateReportRequest } from "../../../api/reportAPI";
import { BanModalState } from "../types";

interface UseReportModalParams {
  tournamentRegistrationId?: number;
  matchId?: number;
  onSuccess?: () => void;
}

export const useBanModal = ({ tournamentRegistrationId, matchId, onSuccess }: UseReportModalParams = {}) => {
  const [banModal, setBanModal] = useState<BanModalState>({
    isOpen: false,
    memberId: null,
    memberName: "",
    reason: "",
    evidenceFile: null,
    submitting: false,
  });

  const openBanModal = (memberId: number, memberName: string) => {
    setBanModal({
      isOpen: true,
      memberId,
      memberName,
      reason: "",
      evidenceFile: null,
      submitting: false,
    });
  };

  const closeBanModal = () => {
    setBanModal({
      isOpen: false,
      memberId: null,
      memberName: "",
      reason: "",
      evidenceFile: null,
      submitting: false,
    });
  };

  const handleBanReasonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setBanModal({ ...banModal, reason: e.target.value });
  };

  const handleEvidenceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setBanModal({ ...banModal, evidenceFile: e.target.files[0] });
    }
  };

  const handleBanSubmit = async () => {
    if (!banModal.memberId) return;
    if (!banModal.reason.trim()) {
      toast.error("Vui lòng nhập lý do báo cáo!");
      return;
    }
    if (!banModal.evidenceFile) {
      toast.error("Vui lòng tải lên bằng chứng!");
      return;
    }

    // Validate required params for report
    if (!tournamentRegistrationId) {
      toast.error("Thiếu thông tin giải đấu!");
      return;
    }

    setBanModal({ ...banModal, submitting: true });

    try {
      const request: CreateReportRequest = {
        userId: banModal.memberId,
        tournamentRegistrationId: tournamentRegistrationId!,
        matchId: matchId || 0,
        type: matchId ? "IN_MATCH" : "CHECK_IN",
        reason: banModal.reason.trim(),
      };

      await createReport(request, banModal.evidenceFile);
      toast.success(`Đã gửi báo cáo vi phạm ${banModal.memberName}. Tournament Leader sẽ xem xét.`);
      closeBanModal();
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error("Failed to create report:", error);
      const errorMsg = error?.response?.data?.message || error?.message || "Không thể gửi báo cáo";
      toast.error(errorMsg);
      setBanModal({ ...banModal, submitting: false });
    }
  };

  return {
    banModal,
    openBanModal,
    closeBanModal,
    handleBanReasonChange,
    handleEvidenceFileChange,
    handleBanSubmit,
  };
};
