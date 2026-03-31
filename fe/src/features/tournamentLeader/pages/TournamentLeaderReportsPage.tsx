import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ComponentCard from "../../../components/common/ComponentCard";
import {
  getPendingReportsForTournamentLeader,
  getReviewedReportsForTournamentLeader,
  getBannedPlayersByTournamentLeader,
  approveReportByTournamentLeader,
  rejectReportByTournamentLeader,
  escalateReportToAdmin,
  revokeBan,
  searchUsersByEmail,
  manualBanUser,
  ReportDTO,
  BanDTO,
  ReviewReportRequest,
} from "../../../api/reportAPI";
import { toast } from "react-toastify";

const TournamentLeaderReportsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<"pending" | "reviewed" | "banned">(
    (searchParams.get('tab') as "pending" | "reviewed" | "banned") || "pending"
  );
  const [pendingReports, setPendingReports] = useState<ReportDTO[]>([]);
  const [reviewedReports, setReviewedReports] = useState<ReportDTO[]>([]);
  const [bannedPlayers, setBannedPlayers] = useState<BanDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ReportDTO | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject" | "escalate">("approve");
  const [_comment, setComment] = useState("");
  const [escalationReason, setEscalationReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [banDuration, setBanDuration] = useState<string>("30"); // days
  const [customDays, setCustomDays] = useState<string>("");
  const [banExpireDate, setBanExpireDate] = useState<string>("");
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [selectedEvidence, setSelectedEvidence] = useState<string | null>(null);

  // Detail modal for reviewed reports
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedReportDetail, setSelectedReportDetail] = useState<ReportDTO | null>(null);

  // Revoke ban modal
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [selectedBan, setSelectedBan] = useState<BanDTO | null>(null);
  const [revokeReason, setRevokeReason] = useState("");

  // Manual ban modal
  const [showManualBanModal, setShowManualBanModal] = useState(false);
  const [emailQuery, setEmailQuery] = useState("");
  const [emailSuggestions, setEmailSuggestions] = useState<{ id: number; email: string; name: string; avatarUrl?: string }[]>([]);
  const [selectedUser, setSelectedUser] = useState<{ id: number; email: string; name: string; avatarUrl?: string } | null>(null);
  const [manualBanReason, setManualBanReason] = useState("");
  const [manualBanDuration, setManualBanDuration] = useState<string>("30");
  const [manualCustomDays, setManualCustomDays] = useState<string>("");
  const [manualBanExpireDate, setManualBanExpireDate] = useState<string>("");
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [evidencePreviewUrls, setEvidencePreviewUrls] = useState<string[]>([]);
  const [searchingEmail, setSearchingEmail] = useState(false);

  // Pagination state
  const [reviewedPage, setReviewedPage] = useState(1);
  const [bannedPage, setBannedPage] = useState(1);
  const itemsPerPage = 8; // 4 cards per row x 2 rows

  // Calculate total pages
  const totalReviewedPages = Math.ceil(reviewedReports.length / itemsPerPage);
  const totalBannedPages = Math.ceil(bannedPlayers.length / itemsPerPage);

  // Group reports by teamReportGroupId for team reports
  const groupReportsByTeam = (reports: ReportDTO[]) => {
    const grouped: { [key: string]: ReportDTO[] } = {};
    const individual: ReportDTO[] = [];

    reports.forEach(report => {
      if (report.teamReportGroupId && report.isTeamReport) {
        if (!grouped[report.teamReportGroupId]) {
          grouped[report.teamReportGroupId] = [];
        }
        grouped[report.teamReportGroupId].push(report);
      } else {
        individual.push(report);
      }
    });

    return { grouped, individual };
  };

  // Calculate pending count (team reports count as 1 group, individual reports count as 1 each)
  const pendingCount = (() => {
    const { grouped, individual } = groupReportsByTeam(pendingReports);
    return Object.keys(grouped).length + individual.length;
  })();

  // Set default tab in URL if not present
  useEffect(() => {
    if (!searchParams.get('tab')) {
      setSearchParams({ tab: 'pending' }, { replace: true });
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [activeTab]);

  // Calculate ban expire date when duration changes
  useEffect(() => {
    if (banDuration === "custom") {
      if (!customDays || customDays.trim() === "") {
        setBanExpireDate("");
        return;
      }
      const days = parseInt(customDays);
      if (isNaN(days) || days <= 0) {
        setBanExpireDate("");
        return;
      }
      const expireDate = new Date();
      expireDate.setDate(expireDate.getDate() + days);
      setBanExpireDate(expireDate.toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }));
    } else if (banDuration && banDuration !== "permanent") {
      const days = parseInt(banDuration);
      const expireDate = new Date();
      expireDate.setDate(expireDate.getDate() + days);
      setBanExpireDate(expireDate.toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }));
    } else {
      setBanExpireDate("Vĩnh viễn");
    }
  }, [banDuration, customDays]);

  // Calculate manual ban expire date
  useEffect(() => {
    if (manualBanDuration === "custom") {
      if (!manualCustomDays || manualCustomDays.trim() === "") {
        setManualBanExpireDate("");
        return;
      }
      const days = parseInt(manualCustomDays);
      if (isNaN(days) || days <= 0) {
        setManualBanExpireDate("");
        return;
      }
      const expireDate = new Date();
      expireDate.setDate(expireDate.getDate() + days);
      setManualBanExpireDate(expireDate.toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }));
    } else if (manualBanDuration && manualBanDuration !== "permanent") {
      const days = parseInt(manualBanDuration);
      const expireDate = new Date();
      expireDate.setDate(expireDate.getDate() + days);
      setManualBanExpireDate(expireDate.toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }));
    } else {
      setManualBanExpireDate("Vĩnh viễn");
    }
  }, [manualBanDuration, manualCustomDays]);

  // Search users by email
  useEffect(() => {
    const searchEmails = async () => {
      if (emailQuery.trim().length < 2) {
        setEmailSuggestions([]);
        return;
      }

      console.log("Searching for email:", emailQuery.trim());
      setSearchingEmail(true);
      try {
        const users = await searchUsersByEmail(emailQuery.trim());
        console.log("Search results:", users);
        setEmailSuggestions(users);
      } catch (error) {
        console.error("Error searching emails:", error);
        setEmailSuggestions([]);
      } finally {
        setSearchingEmail(false);
      }
    };

    const debounce = setTimeout(searchEmails, 300);
    return () => clearTimeout(debounce);
  }, [emailQuery]);

  const loadReports = async () => {
    setLoading(true);
    try {
      if (activeTab === "pending") {
        const data = await getPendingReportsForTournamentLeader();
        setPendingReports(data);
      } else if (activeTab === "reviewed") {
        const data = await getReviewedReportsForTournamentLeader();
        setReviewedReports(data);
      } else {
        const data = await getBannedPlayersByTournamentLeader();
        setBannedPlayers(data);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: "pending" | "reviewed" | "banned") => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setReviewedPage(1);
    setBannedPage(1);
  };

  const handleOpenReviewModal = (
    report: ReportDTO,
    action: "approve" | "reject" | "escalate",
    _isTeamReport: boolean = false
  ) => {
    setSelectedReport(report);
    setReviewAction(action);
    setComment(""); // Reset to empty, will be sent as null
    setEscalationReason(""); // Reset to empty, will be sent as null
    setShowReviewModal(true);
  };

  // Handle approve all team reports at once
  const handleApproveTeamReports = async (reports: ReportDTO[]) => {
    if (!reports || reports.length === 0) return;

    setSubmitting(true);
    try {
      const request: ReviewReportRequest = {
        comment: null as any,
        banDurationDays: banDuration === "permanent"
          ? undefined
          : banDuration === "custom"
            ? parseInt(customDays) || 0
            : parseInt(banDuration),
      };

      // Approve all reports in the team group
      const promises = reports.map(report =>
        approveReportByTournamentLeader(report.id, request)
      );

      await Promise.all(promises);

      toast.success(`Đã cấm cả đội (${reports.length} thành viên) trong giải đấu`);
      setShowReviewModal(false);
      loadReports();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể cấm cả đội");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle escalate all team reports at once
  const handleEscalateTeamReports = async (reports: ReportDTO[]) => {
    if (!reports || reports.length === 0) return;

    setSubmitting(true);
    try {
      const request: ReviewReportRequest = {
        comment: null as any,
        escalationReason: escalationReason.trim() || null as any,
      };

      // Escalate all reports in the team group
      const promises = reports.map(report =>
        escalateReportToAdmin(report.id, request)
      );

      await Promise.all(promises);

      toast.success(`Đã chuyển cả đội (${reports.length} thành viên) lên Admin`);
      setShowReviewModal(false);
      loadReports();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể chuyển cả đội lên Admin");
    } finally {
      setSubmitting(false);
    }
  };

  // Handle reject all team reports at once
  const handleRejectTeamReports = async (reports: ReportDTO[]) => {
    if (!reports || reports.length === 0) return;

    setSubmitting(true);
    try {
      const request: ReviewReportRequest = {
        comment: null as any,
      };

      // Reject all reports in the team group
      const promises = reports.map(report =>
        rejectReportByTournamentLeader(report.id, request)
      );

      await Promise.all(promises);

      toast.success(`Đã từ chối báo cáo cả đội (${reports.length} thành viên)`);
      setShowReviewModal(false);
      loadReports();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể từ chối báo cáo cả đội");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeBan = async () => {
    if (!selectedBan) return;

    setSubmitting(true);
    try {
      await revokeBan(selectedBan.id, revokeReason.trim() || "Không có lý do");
      toast.success("Đã hủy cấm người chơi");
      setShowRevokeModal(false);
      setRevokeReason("");
      loadReports();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể hủy cấm");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenManualBanModal = () => {
    setShowManualBanModal(true);
  };

  const handleSelectUser = (user: { id: number; email: string; name: string; avatarUrl?: string }) => {
    setSelectedUser(user);
    setEmailQuery(user.email);
    setEmailSuggestions([]);
  };

  const handleEvidenceFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Validate file types
    const validFiles = files.filter(file => file.type.startsWith("image/"));
    if (validFiles.length !== files.length) {
      toast.warning("Chỉ chấp nhận file ảnh");
    }

    setEvidenceFiles(prev => [...prev, ...validFiles]);

    // Create preview URLs
    const newPreviewUrls = validFiles.map(file => URL.createObjectURL(file));
    setEvidencePreviewUrls(prev => [...prev, ...newPreviewUrls]);
  };

  const handleRemoveEvidence = (index: number) => {
    setEvidenceFiles(prev => prev.filter((_, i) => i !== index));
    
    // Revoke and remove preview URL
    URL.revokeObjectURL(evidencePreviewUrls[index]);
    setEvidencePreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitManualBan = async () => {
    // Validate email - allow both selected user or typed email
    const userEmail = selectedUser?.email || emailQuery.trim();
    if (!userEmail) {
      toast.error("Vui lòng nhập email người chơi");
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userEmail)) {
      toast.error("Email không hợp lệ");
      return;
    }

    if (!manualBanReason.trim()) {
      toast.error("Vui lòng nhập lý do cấm");
      return;
    }

    if (evidenceFiles.length === 0) {
      toast.error("Vui lòng tải lên ít nhất một bằng chứng");
      return;
    }

    if (manualBanDuration === "custom" && (!manualCustomDays || parseInt(manualCustomDays) <= 0)) {
      toast.error("Vui lòng nhập số ngày hợp lệ");
      return;
    }

    setSubmitting(true);
    try {
      await manualBanUser(
        {
          userEmail: userEmail,
          reason: manualBanReason.trim(),
          banDurationDays: manualBanDuration === "permanent" 
            ? undefined 
            : manualBanDuration === "custom" 
              ? parseInt(manualCustomDays) 
              : parseInt(manualBanDuration),
        },
        evidenceFiles
      );

      toast.success("Đã cấm người chơi thành công");
      
      // Reset form
      setShowManualBanModal(false);
      setEmailQuery("");
      setSelectedUser(null);
      setManualBanReason("");
      setManualBanDuration("30");
      setManualCustomDays("");
      setEvidenceFiles([]);
      setEvidencePreviewUrls([]);
      
      // Reload banned players
      loadReports();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể cấm người chơi");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!selectedReport) return;

    // If this is a team report, get all reports in the group
    if (selectedReport.isTeamReport && selectedReport.teamReportGroupId) {
      const allTeamReports = pendingReports.filter(
        r => r.teamReportGroupId === selectedReport.teamReportGroupId
      );

      if (reviewAction === "approve") {
        await handleApproveTeamReports(allTeamReports);
        return;
      } else if (reviewAction === "escalate") {
        await handleEscalateTeamReports(allTeamReports);
        return;
      } else {
        await handleRejectTeamReports(allTeamReports);
        return;
      }
    }

    setSubmitting(true);
    try {
      const request: ReviewReportRequest = {
        comment: null as any, // Send null instead of empty string
        escalationReason: reviewAction === "escalate" ? (escalationReason.trim() || null as any) : undefined,
        banDurationDays: reviewAction === "approve"
          ? (banDuration === "permanent" ? undefined : banDuration === "custom" ? parseInt(customDays) || 0 : parseInt(banDuration))
          : undefined,
      };

      if (reviewAction === "approve") {
        await approveReportByTournamentLeader(selectedReport.id, request);
        toast.success("Đã cấm người chơi trong giải đấu");
      } else if (reviewAction === "reject") {
        await rejectReportByTournamentLeader(selectedReport.id, request);
        toast.success("Đã từ chối báo cáo");
      } else {
        await escalateReportToAdmin(selectedReport.id, request);
        toast.success("Đã chuyển báo cáo lên Admin");
      }

      setShowReviewModal(false);
      loadReports();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể xử lý báo cáo");
    } finally {
      setSubmitting(false);
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "CHECK_IN":
        return "Vi phạm check-in";
      case "IN_MATCH":
        return "Vi phạm trong trận";
      default:
        return type;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">Chờ xử lý</span>;
      case "TOURNAMENT_LEADER_APPROVED":
        return <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">Đã cấm</span>;
      case "TOURNAMENT_LEADER_REJECTED":
        return <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">Đã từ chối</span>;
      case "ESCALATED":
        return <span className="px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">Chuyển lên Admin</span>;
      case "ADMIN_APPROVED":
        return <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">Admin đã duyệt</span>;
      case "ADMIN_REJECTED":
        return <span className="px-2 py-1 text-xs font-medium bg-orange-100 text-orange-800 rounded-full">Admin đã từ chối</span>;
      default:
        return <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">{status}</span>;
    }
  };

  const reports = activeTab === "pending" ? pendingReports : activeTab === "reviewed" ? reviewedReports : [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Quản lý báo cáo vi phạm
        </h1>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => handleTabChange("pending")}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === "pending"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Chờ xử lý ({pendingCount})
          </button>
          <button
            onClick={() => handleTabChange("reviewed")}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === "reviewed"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Đã xử lý ({reviewedReports.length})
          </button>
          <button
            onClick={() => handleTabChange("banned")}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === "banned"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Người chơi bị cấm ({bannedPlayers.length})
          </button>
        </nav>
      </div>

      {/* Reports List or Banned Players List */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : activeTab === "banned" ? (
        <>
          {/* Add Manual Ban Button */}
          <div className="flex justify-end mb-4">
            <button
              onClick={handleOpenManualBanModal}
              className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2 font-semibold shadow-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Thêm người chơi vi phạm
            </button>
          </div>

          {bannedPlayers.length === 0 ? (
            <ComponentCard title="Không có người chơi bị cấm" className="text-center">
              <p className="text-gray-500 dark:text-gray-400">
                Chưa có người chơi nào bị cấm trong các giải đấu của bạn
              </p>
            </ComponentCard>
          ) : (
            <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {bannedPlayers
              .sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime())
              .slice((bannedPage - 1) * itemsPerPage, bannedPage * itemsPerPage)
              .map((ban) => (
              <div key={ban.id} className="p-6 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {ban.userName}
                      </h3>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        ban.status === "ACTIVE"
                          ? "bg-red-100 text-red-800"
                          : ban.status === "EXPIRED"
                          ? "bg-gray-100 text-gray-800"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {ban.status === "ACTIVE" ? "Đang bị cấm" : ban.status === "EXPIRED" ? "Đã hết hạn" : "Đã thu hồi"}
                      </span>
                    </div>

                    <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                      <div>
                        <strong>Giải đấu:</strong> {ban.tournamentName}
                      </div>
                      <div>
                        <strong>Thời hạn cấm:</strong> {ban.banDurationText || "Không xác định"}
                      </div>
                      {ban.expireDate && (
                        <div>
                          <strong>Hết hạn:</strong> {new Date(ban.expireDate).toLocaleString("vi-VN")}
                        </div>
                      )}
                      <div>
                        <strong>Ngày cấm:</strong> {new Date(ban.createdDate).toLocaleString("vi-VN")}
                      </div>
                      <div>
                        <strong>Người cấm:</strong> {ban.createdBy}
                      </div>
                      {ban.revokedDate && (
                        <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                          <div><strong>Thu hồi bởi:</strong> {ban.revokedByName}</div>
                          <div><strong>Lý do:</strong> {ban.revokeReason}</div>
                          <div><strong>Ngày thu hồi:</strong> {new Date(ban.revokedDate).toLocaleString("vi-VN")}</div>
                        </div>
                      )}
                      {ban.status === "ACTIVE" && (
                        <div className="mt-3">
                          <button
                            onClick={() => {
                              setSelectedBan(ban);
                              setShowRevokeModal(true);
                            }}
                            className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm font-medium"
                          >
                            Hủy cấm
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination controls for banned players */}
          {totalBannedPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-6">
              <button
                onClick={() => setBannedPage(prev => Math.max(1, prev - 1))}
                disabled={bannedPage === 1}
                className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Trước
              </button>
              <span className="text-sm font-medium">
                Trang {bannedPage} / {totalBannedPages}
              </span>
              <button
                onClick={() => setBannedPage(prev => Math.min(totalBannedPages, prev + 1))}
                disabled={bannedPage === totalBannedPages}
                className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Sau
              </button>
            </div>
          )}
          </>
        )}
        </>
      ) : reports.length === 0 ? (
        <ComponentCard title="Không có báo cáo" className="text-center">
          <p className="text-gray-500 dark:text-gray-400">
            Không có báo cáo nào
          </p>
        </ComponentCard>
      ) : activeTab === "reviewed" ? (
        <>
          {/* Reviewed reports - simplified clickable view with pagination */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {reports
              .sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime())
              .slice((reviewedPage - 1) * itemsPerPage, reviewedPage * itemsPerPage)
              .map((report) => (
            <div
              key={report.id}
              className="p-6 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => {
                setSelectedReportDetail(report);
                setShowDetailModal(true);
              }}
            >
              <div className="flex items-center gap-3 mb-2">
                {getStatusBadge(report.status)}
                <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                  {getTypeLabel(report.type)}
                </span>
              </div>

              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <div>
                  <strong>Người chơi:</strong> {report.userName}
                </div>
                <div>
                  <strong>Đội:</strong> {report.teamName}
                </div>
                <div>
                  <strong>Trọng tài:</strong> {report.refereeName}
                </div>
                <div>
                  <strong>Lý do:</strong> {report.reason}
                </div>
                <div>
                  <strong>Ngày báo cáo:</strong>{" "}
                  {new Date(report.createdDate).toLocaleString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric"
                  })}
                </div>
              </div>
            </div>
            ))}
          </div>

          {/* Pagination controls for reviewed reports */}
          {totalReviewedPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-6">
              <button
                onClick={() => setReviewedPage(prev => Math.max(1, prev - 1))}
                disabled={reviewedPage === 1}
                className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Trước
              </button>
              <span className="text-sm font-medium">
                Trang {reviewedPage} / {totalReviewedPages}
              </span>
              <button
                onClick={() => setReviewedPage(prev => Math.min(totalReviewedPages, prev + 1))}
                disabled={reviewedPage === totalReviewedPages}
                className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Sau
              </button>
            </div>
          )}
        </>
      ) : (
        // Pending reports - full view with team grouping
        <div className="space-y-4">
          {(() => {
            const { grouped, individual } = groupReportsByTeam(reports);

            return (
              <>
                {/* Team Reports - Grouped */}
                {Object.entries(grouped).map(([groupId, teamReports]) => {
                  const firstReport = teamReports[0];
                  return (
                    <div key={groupId} className="p-6 rounded-2xl border-2 border-orange-300 bg-gradient-to-r from-orange-50 to-red-50 dark:border-orange-700 dark:from-orange-900/20 dark:to-red-900/20">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="px-3 py-1 bg-orange-600 text-white rounded-full text-sm font-bold flex items-center gap-2">
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                          </svg>
                          BÁO CÁO CẢ ĐỘI
                        </span>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                          {firstReport.tournamentTitle}
                        </h3>
                        {getStatusBadge(firstReport.status)}
                        <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                          {getTypeLabel(firstReport.type)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="space-y-2 text-sm">
                          <div className="font-semibold text-gray-900 dark:text-white">
                            <strong>Đội:</strong> {firstReport.teamName}
                          </div>
                          <div className="text-gray-600 dark:text-gray-400">
                            <strong>Trọng tài:</strong> {firstReport.refereeName}
                          </div>
                          {firstReport.matchId && (
                            <div className="text-gray-600 dark:text-gray-400">
                              <strong>Trận đấu:</strong> {firstReport.matchInfo}
                            </div>
                          )}
                          <div className="text-gray-600 dark:text-gray-400">
                            <strong>Ngày báo cáo:</strong>{" "}
                            {new Date(firstReport.createdDate).toLocaleString("vi-VN")}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="text-sm text-gray-900 dark:text-white">
                            <strong>Lý do vi phạm:</strong>
                          </div>
                          <div className="p-3 bg-white dark:bg-gray-800 rounded-lg text-sm text-gray-700 dark:text-gray-300">
                            {firstReport.reason}
                          </div>
                          {firstReport.evidenceUrl && (
                            <button
                              onClick={() => {
                                setSelectedEvidence(firstReport.evidenceUrl);
                                setShowEvidenceModal(true);
                              }}
                              className="text-blue-600 hover:underline cursor-pointer text-sm font-medium"
                            >
                              📸 Xem bằng chứng
                            </button>
                          )}
                        </div>
                      </div>

                      {/* List of team members */}
                      <div className="mb-4">
                        <div className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                          Danh sách thành viên bị báo cáo:
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                          {firstReport.teamMemberNames && firstReport.teamMemberNames.length > 0 ? (
                            firstReport.teamMemberNames.map((memberName, index) => (
                              <div key={index} className="p-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 text-center">
                                <div className="text-xs font-medium text-gray-900 dark:text-white">
                                  {memberName}
                                </div>
                              </div>
                            ))
                          ) : (
                            teamReports.map((report) => (
                              <div key={report.id} className="p-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 text-center">
                                <div className="text-xs font-medium text-gray-900 dark:text-white truncate">
                                  {report.userName}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {activeTab === "pending" && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleOpenReviewModal(firstReport, "approve")}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
                          >
                            Cấm cả đội
                          </button>
                          <button
                            onClick={() => handleOpenReviewModal(firstReport, "reject")}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium"
                          >
                            Từ chối
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Individual Reports */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {individual.map((report) => (
                    <div key={report.id} className="p-6 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {report.tournamentTitle}
                        </h3>
                        {getStatusBadge(report.status)}
                        <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                          {getTypeLabel(report.type)}
                        </span>
                      </div>

                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                        <div className="flex gap-4">
                          <span><strong>Người chơi:</strong> {report.userName}</span>
                          <span><strong>Đội:</strong> {report.teamName}</span>
                        </div>
                        <div className="flex gap-4">
                          <span><strong>Trọng tài:</strong> {report.refereeName}</span>
                          {report.matchId && (
                            <span><strong>Trận đấu:</strong> {report.matchInfo}</span>
                          )}
                        </div>
                        <div>
                          <strong>Lý do:</strong> {report.reason}
                        </div>
                        {report.evidenceUrl && (
                          <div>
                            <button
                              onClick={() => {
                                setSelectedEvidence(report.evidenceUrl);
                                setShowEvidenceModal(true);
                              }}
                              className="text-blue-600 hover:underline cursor-pointer"
                            >
                              Xem bằng chứng
                            </button>
                          </div>
                        )}
                        <div>
                          <strong>Ngày báo cáo:</strong>{" "}
                          {new Date(report.createdDate).toLocaleString("vi-VN")}
                        </div>

                        {activeTab === "pending" && (
                          <div className="flex gap-2 mt-3">
                            <button
                              onClick={() => handleOpenReviewModal(report, "approve")}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                            >
                              Cấm
                            </button>
                            <button
                              onClick={() => handleOpenReviewModal(report, "reject")}
                              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
                            >
                              Từ chối
                            </button>
                          </div>
                        )}

                        {report.tournamentLeaderComment && (
                          <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800 rounded">
                            <strong>Nhận xét:</strong> {report.tournamentLeaderComment}
                          </div>
                        )}

                        {report.escalationReason && (
                          <div className="mt-2 p-3 bg-purple-50 dark:bg-purple-900/20 rounded">
                            <strong>Lý do chuyển lên Admin:</strong> {report.escalationReason}
                          </div>
                        )}

                        {report.banId && (
                          <div className="mt-2 p-3 bg-red-50 dark:bg-red-900/20 rounded">
                            <strong>Phạm vi cấm:</strong>{" "}
                            {report.banScope === "TOURNAMENT_LEADER" ? "Giải đấu của bạn" : "Toàn hệ thống"}
                            {report.banExpireDate && (
                              <> | <strong>Hết hạn:</strong> {new Date(report.banExpireDate).toLocaleString("vi-VN")}</>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </div>
      )}
      {showReviewModal && selectedReport && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-lg w-full">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              {reviewAction === "approve" && (selectedReport.isTeamReport ? `Cấm cả đội (${selectedReport.teamReportCount} thành viên)` : "Cấm người chơi")}
              {reviewAction === "reject" && "Từ chối báo cáo"}
              {reviewAction === "escalate" && "Chuyển báo cáo lên Admin"}
            </h2>

            <div className="mb-4">
              {selectedReport.isTeamReport ? (
                <>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Đội: <strong>{selectedReport.teamName}</strong>
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Số thành viên: <strong>{selectedReport.teamReportCount}</strong>
                  </p>
                </>
              ) : (
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  Người chơi: <strong>{selectedReport.userName}</strong>
                </p>
              )}
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Lý do: {selectedReport.reason}
              </p>
            </div>

            <div className="space-y-4">
              {reviewAction === "approve" && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Thời gian cấm <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={banDuration}
                      onChange={(e) => setBanDuration(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                      <option value="7">7 ngày</option>
                      <option value="14">14 ngày</option>
                      <option value="30">30 ngày (1 tháng)</option>
                      <option value="90">90 ngày (3 tháng)</option>
                      <option value="180">180 ngày (6 tháng)</option>
                      <option value="365">365 ngày (1 năm)</option>
                      <option value="custom">Khác (tùy chỉnh)</option>
                      <option value="permanent">Vĩnh viễn</option>
                    </select>
                    {banDuration === "custom" && (
                      <input
                        type="number"
                        min="1"
                        max="3650"
                        value={customDays}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === "" || parseInt(value) >= 1) {
                            setCustomDays(value);
                          }
                        }}
                        placeholder="Nhập số ngày"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white mt-2"
                      />
                    )}
                    {banExpireDate && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                        Kết thúc: <strong>{banExpireDate}</strong>
                      </p>
                    )}
                  </div>
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      ⚠️ Người chơi sẽ bị xử phạt không được tham gia các giải đấu do bạn tổ chức
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowReviewModal(false)}
                disabled={submitting}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
              >
                Hủy
              </button>
              <button
                onClick={handleSubmitReview}
                disabled={submitting}
                className={`px-4 py-2 text-white rounded-lg flex items-center gap-2 ${
                  reviewAction === "approve"
                    ? "bg-green-600 hover:bg-green-700"
                    : reviewAction === "reject"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-purple-600 hover:bg-purple-700"
                } ${submitting ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {submitting && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evidence Image Modal */}
      {showEvidenceModal && selectedEvidence && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowEvidenceModal(false);
            setSelectedEvidence(null);
          }}
        >
          <div className="relative">
            <button
              onClick={() => {
                setShowEvidenceModal(false);
                setSelectedEvidence(null);
              }}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 text-3xl font-bold"
            >
              ✕
            </button>
            <img
              src={selectedEvidence}
              alt="Bằng chứng"
              className="max-w-2xl max-h-[80vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* Detail Modal for Reviewed Reports */}
      {showDetailModal && selectedReportDetail && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Chi tiết báo cáo vi phạm
              </h2>
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedReportDetail(null);
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {selectedReportDetail.tournamentTitle}
                </h3>
                {getStatusBadge(selectedReportDetail.status)}
                <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                  {getTypeLabel(selectedReportDetail.type)}
                </span>
              </div>

              {/* Basic Info */}
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <div>
                  <strong>Người chơi:</strong> {selectedReportDetail.userName}
                </div>
                <div>
                  <strong>Đội:</strong> {selectedReportDetail.teamName}
                </div>
                <div>
                  <strong>Trọng tài:</strong> {selectedReportDetail.refereeName}
                </div>
                {selectedReportDetail.matchId && (
                  <div>
                    <strong>Trận đấu:</strong> {selectedReportDetail.matchInfo}
                  </div>
                )}
                <div>
                  <strong>Lý do:</strong> {selectedReportDetail.reason}
                </div>
                <div>
                  <strong>Ngày báo cáo:</strong>{" "}
                  {new Date(selectedReportDetail.createdDate).toLocaleString("vi-VN")}
                </div>
              </div>

              {/* Evidence */}
              {selectedReportDetail.evidenceUrl && (
                <div className="p-4 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                  <h4 className="font-semibold mb-2 text-gray-900 dark:text-white">Bằng chứng</h4>
                  <img
                    src={selectedReportDetail.evidenceUrl}
                    alt="Bằng chứng"
                    className="w-full rounded-lg cursor-pointer hover:opacity-80"
                    onClick={() => {
                      setSelectedEvidence(selectedReportDetail.evidenceUrl);
                      setShowEvidenceModal(true);
                    }}
                  />
                </div>
              )}

              {/* Review Comments */}
              {selectedReportDetail.tournamentLeaderComment && (
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                    Nhận xét của Tournament Leader
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {selectedReportDetail.tournamentLeaderComment}
                  </p>
                </div>
              )}

              {selectedReportDetail.escalationReason && (
                <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <h4 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
                    Lý do chuyển lên Admin
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {selectedReportDetail.escalationReason}
                  </p>
                </div>
              )}

              {/* Ban Info */}
              {selectedReportDetail.banId && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <h4 className="font-semibold text-red-900 dark:text-red-100 mb-2">
                    Thông tin xử phạt
                  </h4>
                  <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                    <div>
                      <strong>Phạm vi:</strong>{" "}
                      {selectedReportDetail.banScope === "TOURNAMENT_LEADER" ? "Giải đấu của bạn" : "Toàn hệ thống"}
                    </div>
                    {selectedReportDetail.banExpireDate && (
                      <div>
                        <strong>Hết hạn:</strong>{" "}
                        {new Date(selectedReportDetail.banExpireDate).toLocaleString("vi-VN")}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  setSelectedReportDetail(null);
                }}
                className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Ban Modal */}
      {showRevokeModal && selectedBan && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-lg w-full">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              Hủy cấm người chơi
            </h2>

            <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Người chơi: <strong>{selectedBan.userName}</strong>
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Giải đấu: <strong>{selectedBan.tournamentName}</strong>
              </p>
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                ⚠️ Người chơi sẽ có thể tham gia lại giải đấu sau khi hủy cấm
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Lý do hủy cấm
              </label>
              <textarea
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="Nhập lý do hủy cấm (tùy chọn)"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowRevokeModal(false);
                  setRevokeReason("");
                  setSelectedBan(null);
                }}
                disabled={submitting}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
              >
                Hủy
              </button>
              <button
                onClick={handleRevokeBan}
                disabled={submitting}
                className={`px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2 ${
                  submitting ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {submitting && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                Xác nhận hủy cấm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Ban Modal */}
      {showManualBanModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-2xl w-full my-8 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6 text-gray-900 dark:text-white">
              Thêm người chơi vi phạm
            </h2>

            <div className="space-y-4">
              {/* Email Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Email người chơi <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={emailQuery}
                    onChange={(e) => {
                      setEmailQuery(e.target.value);
                      setSelectedUser(null);
                    }}
                    placeholder="Nhập email người chơi..."
                    disabled={submitting}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                  {searchingEmail && (
                    <div className="absolute right-3 top-3">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    </div>
                  )}
                </div>

                {/* Email Suggestions */}
                {emailSuggestions.length > 0 && !selectedUser && (
                  <div className="mt-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg bg-white dark:bg-gray-700 max-h-60 overflow-y-auto">
                    {emailSuggestions.map(user => (
                      <button
                        key={user.id}
                        onClick={() => handleSelectUser(user)}
                        className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors flex items-center gap-3"
                      >
                        {user.avatarUrl ? (
                          <img src={user.avatarUrl} alt={user.name} className="w-10 h-10 rounded-full" />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{user.name}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{user.email}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Selected User Display */}
                {selectedUser && (
                  <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center gap-3">
                    {selectedUser.avatarUrl ? (
                      <img src={selectedUser.avatarUrl} alt={selectedUser.name} className="w-10 h-10 rounded-full" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                        {selectedUser.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 dark:text-white">{selectedUser.name}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{selectedUser.email}</div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedUser(null);
                        setEmailQuery("");
                      }}
                      className="text-red-500 hover:text-red-700"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>

              {/* Reason */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Lý do vi phạm <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={manualBanReason}
                  onChange={(e) => setManualBanReason(e.target.value)}
                  placeholder="Mô tả chi tiết lý do vi phạm..."
                  rows={3}
                  disabled={submitting}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>

              {/* Ban Duration */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Thời gian cấm <span className="text-red-500">*</span>
                </label>
                <select
                  value={manualBanDuration}
                  onChange={(e) => setManualBanDuration(e.target.value)}
                  disabled={submitting}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="7">7 ngày</option>
                  <option value="14">14 ngày</option>
                  <option value="30">30 ngày (1 tháng)</option>
                  <option value="90">90 ngày (3 tháng)</option>
                  <option value="180">180 ngày (6 tháng)</option>
                  <option value="365">365 ngày (1 năm)</option>
                  <option value="custom">Khác (tùy chỉnh)</option>
                  <option value="permanent">Vĩnh viễn</option>
                </select>
                {manualBanDuration === "custom" && (
                  <input
                    type="number"
                    min="1"
                    max="3650"
                    value={manualCustomDays}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === "" || parseInt(value) >= 1) {
                        setManualCustomDays(value);
                      }
                    }}
                    placeholder="Nhập số ngày"
                    disabled={submitting}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white mt-2"
                  />
                )}
                {manualBanExpireDate && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    Kết thúc: <strong>{manualBanExpireDate}</strong>
                  </p>
                )}
              </div>

              {/* Evidence Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Bằng chứng <span className="text-red-500">*</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleEvidenceFilesChange}
                  disabled={submitting}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Tải lên nhiều ảnh bằng chứng (bắt buộc)
                </p>

                {/* Evidence Previews */}
                {evidencePreviewUrls.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {evidencePreviewUrls.map((url, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={url}
                          alt={`Evidence ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <button
                          onClick={() => handleRemoveEvidence(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Warning */}
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  ⚠️ Người chơi sẽ bị cấm tham gia TẤT CẢ các giải đấu do bạn tổ chức và sẽ nhận thông báo trên hệ thống cũng như email về việc bị cấm, bao gồm lý do, bằng chứng và thời hạn cấm.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowManualBanModal(false);
                  setEmailQuery("");
                  setSelectedUser(null);
                  setManualBanReason("");
                  setManualBanDuration("30");
                  setManualCustomDays("");
                  setEvidenceFiles([]);
                  setEvidencePreviewUrls([]);
                }}
                disabled={submitting}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
              >
                Hủy
              </button>
              <button
                onClick={handleSubmitManualBan}
                disabled={submitting}
                className={`px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2 ${
                  submitting ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {submitting && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                Xác nhận cấm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TournamentLeaderReportsPage;
