import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ComponentCard from "../../../components/common/ComponentCard";
import {
  getEscalatedReportsForAdmin,
  getReviewedReportsByAdmin,
  approveReportByAdmin,
  rejectReportByAdmin,
  getAllBannedPlayers,
  revokeBan,
  ReportDTO,
  BanDTO,
  ReviewReportRequest,
} from "../../../api/reportAPI";
import { toast } from "react-toastify";

const AdminReportsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<"escalated" | "reviewed" | "banned">(
    (searchParams.get('tab') as "escalated" | "reviewed" | "banned") || "escalated"
  );
  const [escalatedReports, setEscalatedReports] = useState<ReportDTO[]>([]);
  const [reviewedReports, setReviewedReports] = useState<ReportDTO[]>([]);
  const [bannedPlayers, setBannedPlayers] = useState<BanDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ReportDTO | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject">("approve");
  const [_adminComment, setAdminComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [banDuration, setBanDuration] = useState("90"); // Default 90 days for Admin
  const [customDays, setCustomDays] = useState<string>("");
  const [banExpireDate, setBanExpireDate] = useState<string | null>(null);

  // Revoke ban modal
  const [selectedBan, setSelectedBan] = useState<BanDTO | null>(null);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [revokeReason, setRevokeReason] = useState("");

  // Pagination state
  const [reviewedPage, setReviewedPage] = useState(1);
  const [bannedPage, setBannedPage] = useState(1);
  const itemsPerPage = 8; // 4 cards per row x 2 rows

  // Evidence modal
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [selectedEvidence, setSelectedEvidence] = useState<string | null>(null);
  const [_imageScale, setImageScale] = useState(1);

  // Detail modal for reviewed reports
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedReportDetail, setSelectedReportDetail] = useState<ReportDTO | null>(null);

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

  // const handleWheel = (e: React.WheelEvent) => {
  //   e.preventDefault();
  //   const delta = e.deltaY > 0 ? -0.1 : 0.1;
  //   setImageScale((prev) => Math.min(Math.max(0.5, prev + delta), 3));
  // };

  const closeEvidenceModal = () => {
    setShowEvidenceModal(false);
    setSelectedEvidence(null);
    setImageScale(1);
  };

  // Set default tab in URL if not present
  useEffect(() => {
    if (!searchParams.get('tab')) {
      setSearchParams({ tab: 'escalated' }, { replace: true });
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  // Calculate ban expiry date when duration changes
  useEffect(() => {
    if (reviewAction === "approve" && banDuration !== "permanent") {
      let days: number;
      if (banDuration === "custom") {
        days = parseInt(customDays) || 0;
      } else {
        days = parseInt(banDuration);
      }
      if (days > 0) {
        const expireDate = new Date();
        expireDate.setDate(expireDate.getDate() + days);
        setBanExpireDate(
          expireDate.toLocaleDateString("vi-VN", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })
        );
      } else {
        setBanExpireDate(null);
      }
    } else if (banDuration === "permanent") {
      setBanExpireDate(null);
    }
  }, [banDuration, customDays, reviewAction]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === "escalated") {
        const data = await getEscalatedReportsForAdmin();
        setEscalatedReports(data);
      } else if (activeTab === "reviewed") {
        const data = await getReviewedReportsByAdmin();
        setReviewedReports(data);
      } else {
        const data = await getAllBannedPlayers();
        setBannedPlayers(data);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể tải dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReviewModal = (
    report: ReportDTO,
    action: "approve" | "reject"
  ) => {
    setSelectedReport(report);
    setReviewAction(action);
    setAdminComment(""); // Reset to empty, will be sent as null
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
            ? parseInt(customDays)
            : parseInt(banDuration),
      };

      // Approve all reports in the team group
      const promises = reports.map(report =>
        approveReportByAdmin(report.id, request)
      );

      await Promise.all(promises);

      toast.success(`Đã cấm cả đội (${reports.length} thành viên) toàn hệ thống`);
      setShowReviewModal(false);
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể cấm cả đội");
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
        rejectReportByAdmin(report.id, request)
      );

      await Promise.all(promises);

      toast.success(`Đã từ chối báo cáo cả đội (${reports.length} thành viên)`);
      setShowReviewModal(false);
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể từ chối báo cáo cả đội");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!selectedReport) return;

    // If this is a team report, get all reports in the group
    if (selectedReport.isTeamReport && selectedReport.teamReportGroupId) {
      const allTeamReports = escalatedReports.filter(
        r => r.teamReportGroupId === selectedReport.teamReportGroupId
      );

      if (reviewAction === "approve") {
        await handleApproveTeamReports(allTeamReports);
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
        banDurationDays: reviewAction === "approve"
          ? (banDuration === "permanent"
              ? undefined
              : banDuration === "custom"
                ? parseInt(customDays)
                : parseInt(banDuration))
          : undefined,
      };

      if (reviewAction === "approve") {
        await approveReportByAdmin(selectedReport.id, request);
        toast.success("Đã cấm người chơi và áp dụng xử phạt toàn hệ thống");
      } else {
        await rejectReportByAdmin(selectedReport.id, request);
        toast.success("Đã từ chối báo cáo");
      }

      setShowReviewModal(false);
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể xử lý báo cáo");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenRevokeModal = (ban: BanDTO) => {
    setSelectedBan(ban);
    setRevokeReason("");
    setShowRevokeModal(true);
  };

  const handleRevokeBan = async () => {
    if (!selectedBan) return;
    if (!revokeReason.trim()) {
      toast.error("Vui lòng nhập lý do hủy cấm");
      return;
    }

    setSubmitting(true);
    try {
      await revokeBan(selectedBan.id, revokeReason.trim());
      toast.success("Đã hủy cấm");
      setShowRevokeModal(false);
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể hủy cấm");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTabChange = (tab: "escalated" | "reviewed" | "banned") => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setReviewedPage(1);
    setBannedPage(1);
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
      case "ESCALATED":
        return <span className="px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">Chờ Admin xử lý</span>;
      case "ADMIN_APPROVED":
        return <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">Admin đã cấm</span>;
      case "ADMIN_REJECTED":
        return <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">Admin đã từ chối</span>;
      default:
        return <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">{status}</span>;
    }
  };

  const getBanStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">Đang bị cấm</span>;
      case "EXPIRED":
        return <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">Hết thời hạn cấm</span>;
      case "REVOKED":
        return <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">Đã hủy cấm</span>;
      default:
        return <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">{status}</span>;
    }
  };

  const reports = activeTab === "escalated" ? escalatedReports : reviewedReports;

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
            onClick={() => handleTabChange("escalated")}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === "escalated"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Chờ xử lý ({escalatedReports.length})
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
            Người chơi vi phạm ({bannedPlayers.length})
          </button>
        </nav>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : activeTab === "banned" ? (
        // Banned Players List
        bannedPlayers.length === 0 ? (
          <ComponentCard title="Không có người chơi bị báo cáo" className="text-center">
            <p className="text-gray-500 dark:text-gray-400">
              Chưa có người chơi nào bị báo cáo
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
                      {getBanStatusBadge(ban.status)}
                    </div>

                    <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                      {ban.tournamentName && (
                        <div>
                          <strong>Giải đấu:</strong> {ban.tournamentName}
                        </div>
                      )}
                      <div>
                        <strong>Ngày báo cáo:</strong> {new Date(ban.createdDate).toLocaleString("vi-VN")}
                      </div>
                      <div>
                        <strong>Người xử lý:</strong> {ban.createdBy}
                      </div>
                      {ban.expireDate && (
                        <div>
                          <strong>Hết hạn:</strong> {new Date(ban.expireDate).toLocaleString("vi-VN")}
                          {ban.banDurationText && ` (${ban.banDurationText})`}
                        </div>
                      )}

                      {ban.revokedDate && (
                        <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                          <div><strong>Đã hủy cấm vào:</strong> {new Date(ban.revokedDate).toLocaleString("vi-VN")}</div>
                          <div><strong>Người hủy:</strong> {ban.revokedByName}</div>
                          <div><strong>Lý do hủy:</strong> {ban.revokeReason}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {ban.status === "ACTIVE" && (
                    <div className="ml-4">
                      <button
                        onClick={() => handleOpenRevokeModal(ban)}
                        className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 text-sm"
                      >
                        Hủy cấm
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination for banned players */}
          {bannedPlayers.length > itemsPerPage && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <button
                onClick={() => setBannedPage(p => Math.max(1, p - 1))}
                disabled={bannedPage === 1}
                className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Trước
              </button>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Trang {bannedPage} / {Math.ceil(bannedPlayers.length / itemsPerPage)}
              </span>
              <button
                onClick={() => setBannedPage(p => Math.min(Math.ceil(bannedPlayers.length / itemsPerPage), p + 1))}
                disabled={bannedPage >= Math.ceil(bannedPlayers.length / itemsPerPage)}
                className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Sau
              </button>
            </div>
          )}
          </>
        )
      ) : (
        // Reports List
        reports.length === 0 ? (
          <ComponentCard title="Không có báo cáo" className="text-center">
            <p className="text-gray-500 dark:text-gray-400">
              Không có báo cáo nào
            </p>
          </ComponentCard>
        ) : activeTab === "reviewed" ? (
          // Reviewed reports - simplified view
          reports.length === 0 ? (
            <ComponentCard title="Không có báo cáo" className="text-center">
              <p className="text-gray-500 dark:text-gray-400">
                Không có báo cáo nào
              </p>
            </ComponentCard>
          ) : (
            <>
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
                  {report.status === "ADMIN_APPROVED" && (
                    <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                      {report.banScope === "ADMIN" ? "Vi phạm check-in" : getTypeLabel(report.type)}
                    </span>
                  )}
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

          {/* Pagination for reviewed reports */}
          {reports.length > itemsPerPage && (
            <div className="flex justify-center items-center gap-2 mt-6">
              <button
                onClick={() => setReviewedPage(p => Math.max(1, p - 1))}
                disabled={reviewedPage === 1}
                className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Trước
              </button>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Trang {reviewedPage} / {Math.ceil(reports.length / itemsPerPage)}
              </span>
              <button
                onClick={() => setReviewedPage(p => Math.min(Math.ceil(reports.length / itemsPerPage), p + 1))}
                disabled={reviewedPage >= Math.ceil(reports.length / itemsPerPage)}
                className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Sau
              </button>
            </div>
          )}
          </>
        )
      ) : (
        // Escalated reports - with team grouping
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
                            BÁO CÁO CẢ ĐỘI ({teamReports.length} thành viên)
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
                            {teamReports.map((report) => (
                              <div key={report.id} className="p-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 text-center">
                                <div className="text-xs font-medium text-gray-900 dark:text-white truncate">
                                  {report.userName}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {activeTab === "escalated" && (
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
                  {individual.map((report) => (
                    <div key={report.id} className="p-6 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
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

                            {report.banId && (
                              <div className="mt-2 p-3 bg-red-50 dark:bg-red-900/20 rounded">
                                <strong>Phạm vi xử phạt:</strong>{" "}
                                {report.banScope === "ADMIN" ? "Toàn hệ thống" : "Giải đấu"}
                                {report.banExpireDate && (
                                  <>
                                    {" | "}
                                    <strong>Hết hạn:</strong>{" "}
                                    {new Date(report.banExpireDate).toLocaleString("vi-VN")}
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {activeTab === "escalated" && (
                          <div className="flex gap-2 ml-4">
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
                      </div>
                    </div>
                  ))}
                </>
              );
            })()}
          </div>
        )
      )}

      {/* Review Modal */}
      {showReviewModal && selectedReport && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              {reviewAction === "approve" && (selectedReport.isTeamReport ? `Cấm cả đội (${selectedReport.teamReportCount} thành viên)` : "Cấm người chơi")}
              {reviewAction === "reject" && "Từ chối báo cáo"}
            </h2>

            <div className="mb-4 space-y-2">
              {selectedReport.isTeamReport ? (
                <>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <strong>Đội:</strong> {selectedReport.teamName}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <strong>Số thành viên:</strong> {selectedReport.teamReportCount}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <strong>Lý do:</strong> {selectedReport.reason}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <strong>Người chơi:</strong> {selectedReport.userName}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <strong>Lý do:</strong> {selectedReport.reason}
                  </p>
                </>
              )}
            </div>

            <div className="space-y-4">
              {reviewAction === "approve" && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Thời gian xử phạt <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={banDuration}
                      onChange={(e) => setBanDuration(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                      <option value="30">30 ngày (1 tháng)</option>
                      <option value="60">60 ngày (2 tháng)</option>
                      <option value="90">90 ngày (3 tháng)</option>
                      <option value="180">180 ngày (6 tháng)</option>
                      <option value="365">365 ngày (1 năm)</option>
                      <option value="730">730 ngày (2 năm)</option>
                      <option value="custom">Khác (tùy chỉnh)</option>
                      <option value="permanent">Vĩnh viễn</option>
                    </select>
                    {banDuration === "custom" && (
                      <input
                        type="number"
                        min="1"
                        max="3650"
                        value={customDays}
                        onChange={(e) => setCustomDays(e.target.value)}
                        placeholder="Nhập số ngày"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white mt-2"
                      />
                    )}
                    {banExpireDate && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                        Kết thúc: <strong>{banExpireDate}</strong>
                      </p>
                    )}
                    {banDuration === "permanent" && (
                      <p className="text-sm text-red-600 dark:text-red-400 mt-2 font-semibold">
                        Xử phạt vĩnh viễn - không có thời hạn
                      </p>
                    )}
                  </div>

                  <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <p className="text-sm text-red-800 dark:text-red-200 font-semibold">
                      Người chơi sẽ bị xử phạt toàn hệ thống và không thể tham gia bất kỳ giải đấu nào trên nền tảng.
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
                    : "bg-red-600 hover:bg-red-700"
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

      {/* Revoke Ban Modal */}
      {showRevokeModal && selectedBan && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-lg w-full">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              Hủy cấm
            </h2>

            <div className="mb-4">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                <strong>Người chơi:</strong> {selectedBan.userName}
              </p>
              {selectedBan.tournamentName && (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>Giải đấu:</strong> {selectedBan.tournamentName}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Lý do hủy cấm <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Giải thích lý do hủy cấm..."
                />
              </div>

              <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  ℹ️ Người chơi sẽ được phép tham gia giải đấu trở lại
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowRevokeModal(false)}
                disabled={submitting}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
              >
                Hủy
              </button>
              <button
                onClick={handleRevokeBan}
                disabled={submitting}
                className={`px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg flex items-center gap-2 ${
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

      {/* Evidence Image Modal */}
      {showEvidenceModal && selectedEvidence && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={closeEvidenceModal}
        >
          <div className="relative bg-white dark:bg-gray-800 rounded-lg p-4 max-w-2xl">
            <button
              onClick={closeEvidenceModal}
              className="absolute -top-3 -right-3 bg-gray-900 text-white hover:bg-gray-700 w-8 h-8 rounded-full flex items-center justify-center text-xl font-bold shadow-lg z-10"
            >
              ✕
            </button>
            <img
              src={selectedEvidence}
              alt="Bằng chứng"
              className="w-full h-auto rounded"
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
                <div className="grid grid-cols-2 gap-4">
                  <div><strong>Người chơi:</strong> {selectedReportDetail.userName}</div>
                  <div><strong>Đội:</strong> {selectedReportDetail.teamName}</div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><strong>Trọng tài:</strong> {selectedReportDetail.refereeName}</div>
                  {selectedReportDetail.matchId && (
                    <div><strong>Trận đấu:</strong> {selectedReportDetail.matchInfo}</div>
                  )}
                </div>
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

              {/* Tournament Leader Review */}
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                  Xét duyệt của Tournament Leader
                </h4>
                <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                  <div>
                    <strong>Người xét:</strong> {selectedReportDetail.tournamentLeaderReviewedByName}
                  </div>
                  <div>
                    <strong>Ngày xét:</strong>{" "}
                    {selectedReportDetail.tournamentLeaderReviewedDate &&
                      new Date(selectedReportDetail.tournamentLeaderReviewedDate).toLocaleString("vi-VN")}
                  </div>
                  {selectedReportDetail.tournamentLeaderComment && (
                    <div>
                      <strong>Nhận xét:</strong> {selectedReportDetail.tournamentLeaderComment}
                    </div>
                  )}
                  {selectedReportDetail.escalationReason && (
                    <div className="mt-2 p-2 bg-purple-100 dark:bg-purple-800/30 rounded">
                      <strong>Lý do chuyển lên Admin:</strong> {selectedReportDetail.escalationReason}
                    </div>
                  )}
                </div>
              </div>

              {/* Admin Review */}
              {selectedReportDetail.adminComment && (
                <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <h4 className="font-semibold text-green-900 dark:text-green-100 mb-2">
                    Xét duyệt của Admin
                  </h4>
                  <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                    <div>
                      <strong>Người xét:</strong> {selectedReportDetail.adminReviewedByName}
                    </div>
                    <div>
                      <strong>Ngày xét:</strong>{" "}
                      {selectedReportDetail.adminReviewedDate &&
                        new Date(selectedReportDetail.adminReviewedDate).toLocaleString("vi-VN")}
                    </div>
                    <div>
                      <strong>Nhận xét:</strong> {selectedReportDetail.adminComment}
                    </div>
                  </div>
                </div>
              )}

              {/* Ban Info */}
              {selectedReportDetail.banId && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <h4 className="font-semibold text-red-900 dark:text-red-100 mb-2">
                    Thông tin xử phạt
                  </h4>
                  <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                    {selectedReportDetail.banExpireDate ? (
                      <div>
                        <strong>Hết hạn:</strong>{" "}
                        {new Date(selectedReportDetail.banExpireDate).toLocaleString("vi-VN")}
                      </div>
                    ) : (
                      <div className="text-red-600 font-semibold">
                        ⚠️ Vi phạm vĩnh viễn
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
    </div>
  );
};

export default AdminReportsPage;
