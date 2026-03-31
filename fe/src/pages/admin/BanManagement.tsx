import { useEffect, useState } from "react";
import { getPendingBans, getApprovedBans, approveBan, unbanUser, BanDTO } from "../../api/adminAPI";
import { toast } from "react-toastify";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import CloseIcon from "@mui/icons-material/Close";
import BlockIcon from "@mui/icons-material/Block";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import LockOpenIcon from "@mui/icons-material/LockOpen";
//import ImageIcon from "@mui/icons-material/Image";
import WarningIcon from "@mui/icons-material/Warning";

const BanManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"pending" | "banned">("pending");
  const [pendingBans, setPendingBans] = useState<BanDTO[]>([]);
  const [bannedPlayers, setBannedPlayers] = useState<BanDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [imageModal, setImageModal] = useState<{ isOpen: boolean; imageUrl: string; userName: string }>({
    isOpen: false,
    imageUrl: "",
    userName: "",
  });

  const [approveModal, setApproveModal] = useState<{
    isOpen: boolean;
    banId: number | null;
    userName: string;
    banDuration: string;
    customDays: string;
    submitting: boolean;
  }>({
    isOpen: false,
    banId: null,
    userName: "",
    banDuration: "3",
    customDays: "",
    submitting: false,
  });

  const [rejectModal, setRejectModal] = useState<{
    isOpen: boolean;
    banId: number | null;
    rejectReason: string;
    submitting: boolean;
  }>({
    isOpen: false,
    banId: null,
    rejectReason: "",
    submitting: false,
  });

  const [unbanModal, setUnbanModal] = useState<{
    isOpen: boolean;
    banId: number | null;
    userName: string;
    submitting: boolean;
  }>({
    isOpen: false,
    banId: null,
    userName: "",
    submitting: false,
  });

  useEffect(() => {
    if (activeTab === "pending") {
      loadPendingBans();
    } else {
      loadBannedPlayers();
    }
  }, [activeTab]);

  const loadPendingBans = async () => {
    setLoading(true);
    try {
      const data = await getPendingBans();
      setPendingBans(data);
    } catch (error) {
      console.error("Failed to load pending bans:", error);
      toast.error("Không thể tải danh sách yêu cầu cấm");
    } finally {
      setLoading(false);
    }
  };

  const loadBannedPlayers = async () => {
    setLoading(true);
    try {
      const data = await getApprovedBans();
      setBannedPlayers(data);
    } catch (error) {
      console.error("Failed to load banned players:", error);
      toast.error("Không thể tải danh sách người chơi bị cấm");
    } finally {
      setLoading(false);
    }
  };

  // Approve modal handlers
  const openApproveModal = (banId: number, userName: string) => {
    setApproveModal({
      isOpen: true,
      banId,
      userName,
      banDuration: "3",
      customDays: "",
      submitting: false,
    });
  };

  const closeApproveModal = () => {
    setApproveModal({
      isOpen: false,
      banId: null,
      userName: "",
      banDuration: "3",
      customDays: "",
      submitting: false,
    });
  };

  const handleApprove = async () => {
    if (!approveModal.banId) return;

    if (approveModal.banDuration === "custom" && !approveModal.customDays) {
      toast.error("Vui lòng nhập số ngày cấm");
      return;
    }

    if (approveModal.banDuration === "custom" && parseInt(approveModal.customDays) <= 0) {
      toast.error("Số ngày cấm phải lớn hơn 0");
      return;
    }

    setApproveModal({ ...approveModal, submitting: true });

    try {
      let banDurationMonths = undefined;
      let customBanDays = undefined;

      if (approveModal.banDuration === "custom") {
        customBanDays = parseInt(approveModal.customDays);
      } else if (approveModal.banDuration !== "permanent") {
        banDurationMonths = parseInt(approveModal.banDuration);
      }

      await approveBan({
        banId: approveModal.banId,
        approved: true,
        banDurationMonths,
        customBanDays,
      });
      toast.success(`Đã duyệt cấm ${approveModal.userName}`);
      closeApproveModal();
      loadPendingBans();
    } catch (error: any) {
      console.error("Failed to approve ban:", error);
      const errorMsg = error?.response?.data?.message || "Không thể duyệt cấm";
      toast.error(errorMsg);
      setApproveModal({ ...approveModal, submitting: false });
    }
  };

  // Reject modal handlers
  const openRejectModal = (banId: number) => {
    setRejectModal({ isOpen: true, banId, rejectReason: "", submitting: false });
  };

  const closeRejectModal = () => {
    setRejectModal({ isOpen: false, banId: null, rejectReason: "", submitting: false });
  };

  const handleReject = async () => {
    if (!rejectModal.banId) return;
    if (!rejectModal.rejectReason.trim()) {
      toast.error("Vui lòng nhập lý do từ chối");
      return;
    }

    setRejectModal({ ...rejectModal, submitting: true });

    try {
      await approveBan({
        banId: rejectModal.banId,
        approved: false,
        rejectReason: rejectModal.rejectReason,
      });
      toast.success("Đã từ chối yêu cầu cấm");
      closeRejectModal();
      loadPendingBans();
    } catch (error: any) {
      console.error("Failed to reject ban:", error);
      const errorMsg = error?.response?.data?.message || "Không thể từ chối";
      toast.error(errorMsg);
      setRejectModal({ ...rejectModal, submitting: false });
    }
  };

  // Unban modal handlers
  const openUnbanModal = (banId: number, userName: string) => {
    setUnbanModal({ isOpen: true, banId, userName, submitting: false });
  };

  const closeUnbanModal = () => {
    setUnbanModal({ isOpen: false, banId: null, userName: "", submitting: false });
  };

  const handleUnban = async () => {
    if (!unbanModal.banId) return;

    setUnbanModal({ ...unbanModal, submitting: true });

    try {
      await unbanUser(unbanModal.banId);
      toast.success(`Đã gỡ cấm ${unbanModal.userName}`);
      closeUnbanModal();
      loadBannedPlayers();
    } catch (error: any) {
      console.error("Failed to unban user:", error);
      const errorMsg = error?.response?.data?.message || "Không thể gỡ cấm";
      toast.error(errorMsg);
      setUnbanModal({ ...unbanModal, submitting: false });
    }
  };

  // Image modal handlers
  const openImageModal = (imageUrl: string, userName: string) => {
    setImageModal({ isOpen: true, imageUrl, userName });
  };

  const closeImageModal = () => {
    setImageModal({ isOpen: false, imageUrl: "", userName: "" });
  };

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return "Vĩnh viễn";
    try {
      const date = new Date(dateString);
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <BlockIcon className="text-4xl text-red-500" />
          Quản lý cấm người chơi
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Duyệt yêu cầu cấm và quản lý người chơi bị cấm
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setActiveTab("pending")}
          className={`px-6 py-3 rounded-lg font-semibold transition-all ${
            activeTab === "pending"
              ? "bg-purple-600 text-white shadow-lg"
              : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
          }`}
        >
          Duyệt người chơi bị cấm
          {pendingBans.length > 0 && (
            <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
              {pendingBans.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("banned")}
          className={`px-6 py-3 rounded-lg font-semibold transition-all ${
            activeTab === "banned"
              ? "bg-purple-600 text-white shadow-lg"
              : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
          }`}
        >
          Danh sách người chơi bị cấm
          {bannedPlayers.length > 0 && (
            <span className="ml-2 px-2 py-0.5 bg-yellow-500 text-white text-xs rounded-full">
              {bannedPlayers.length}
            </span>
          )}
        </button>
      </div>

      {/* Content */}
      {activeTab === "pending" ? (
        // Pending Bans Tab
        pendingBans.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl p-12 text-center border border-gray-200 dark:border-gray-700">
            <CheckCircleIcon className="text-6xl text-green-400 mb-4" />
            <p className="text-gray-600 dark:text-gray-400 text-xl">
              Không có yêu cầu cấm nào đang chờ duyệt
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
            {pendingBans.map((ban) => (
              <div
                key={ban.id}
                className="bg-white dark:bg-gray-800 rounded p-1.5 border border-gray-200 dark:border-gray-700 hover:shadow transition-shadow max-w-xs"
              >
                {/* User Info */}
                <div className="flex items-center gap-1.5 mb-1.5">
                  {ban.userAvatar ? (
                    <img
                      src={ban.userAvatar}
                      alt={ban.userName}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center text-white font-bold text-xs">
                      {ban.userName.charAt(0)}
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white text-xs">{ban.userName}</h3>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">
                      Trọng tài: {ban.refereeName}
                    </p>
                  </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-1.5 mb-1.5">
                  <div>
                    <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Ngày tạo</p>
                    <p className="text-[10px] text-gray-900 dark:text-white">{formatDate(ban.createdDate)}</p>
                  </div>
                  <div className="text-right">
                    {ban.evidenceUrl && (
                      <button
                        onClick={() => openImageModal(ban.evidenceUrl!, ban.userName)}
                        className="px-1.5 py-0.5 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded hover:bg-purple-100 dark:hover:bg-purple-800 transition-colors text-[10px]"
                      >
                        Xem ảnh
                      </button>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="mb-1.5">
                  <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-0.5">Lý do cấm</p>
                  <p className="text-xs text-gray-900 dark:text-white line-clamp-2">
                    {ban.description}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => openApproveModal(ban.id, ban.userName)}
                    className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded transition-colors text-sm font-semibold"
                  >
                    <CheckCircleIcon fontSize="small" />
                    <span>Duyệt</span>
                  </button>
                  <button
                    onClick={() => openRejectModal(ban.id)}
                    className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded transition-colors text-sm font-semibold"
                  >
                    <CancelIcon fontSize="small" />
                    <span>Từ chối</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        // Banned Players Tab
        bannedPlayers.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl p-12 text-center border border-gray-200 dark:border-gray-700">
            <LockOpenIcon className="text-6xl text-green-400 mb-4" />
            <p className="text-gray-600 dark:text-gray-400 text-xl">
              Không có người chơi nào đang bị cấm
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
            {bannedPlayers.map((ban) => (
              <div
                key={ban.id}
                className="bg-white dark:bg-gray-800 rounded p-1.5 border-2 border-red-500/50 hover:shadow transition-shadow max-w-xs"
              >
                {/* User Info */}
                <div className="flex items-center gap-1.5 mb-1.5">
                  {ban.userAvatar ? (
                    <img
                      src={ban.userAvatar}
                      alt={ban.userName}
                      className="w-8 h-8 rounded-full object-cover opacity-60"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-white font-bold opacity-60 text-xs">
                      {ban.userName.charAt(0)}
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-900 dark:text-white text-xs flex items-center gap-1.5">
                      {ban.userName}
                      <span className="px-1.5 py-0.5 bg-red-600 text-white text-[10px] rounded-full">
                        Đã cấm
                      </span>
                    </h3>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">
                      Trọng tài: {ban.refereeName}
                    </p>
                  </div>
                </div>

                {/* Main content: left side info, right side actions */}
                <div className="flex gap-2">
                  {/* Left: Ban duration and description */}
                  <div className="flex-1">
                    <div className="mb-1.5">
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Thời gian cấm</p>
                      <p className="text-[10px] text-red-600 dark:text-red-400">
                        {ban.banDurationText || "Không xác định"}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Lý do cấm</p>
                      <p className="text-[10px] text-gray-900 dark:text-white line-clamp-3">
                        {ban.description}
                      </p>
                    </div>
                  </div>

                  {/* Right: Expiry, Image, Approval, Unban - vertically stacked */}
                  <div className="flex flex-col items-end gap-1 min-w-[90px]">
                    <div className="text-right min-h-[32px]">
                      {ban.expireDate ? (
                        <>
                          <p className="text-xs font-medium text-gray-700 dark:text-gray-300">Ngày hết hạn</p>
                          <p className="text-[10px] text-gray-900 dark:text-white">
                            {formatDate(ban.expireDate)}
                          </p>
                        </>
                      ) : (
                        <div className="h-[32px]"></div>
                      )}
                    </div>

                    {ban.evidenceUrl && (
                      <button
                        onClick={() => openImageModal(ban.evidenceUrl!, ban.userName)}
                        className="px-1.5 py-0.5 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded hover:bg-purple-100 dark:hover:bg-purple-800 transition-colors text-[10px] whitespace-nowrap"
                      >
                        Xem ảnh
                      </button>
                    )}

                    <div className="text-right text-[9px] text-gray-500 dark:text-gray-400">
                      <div>Duyệt: {ban.approvedByName || "N/A"}</div>
                      <div>{formatDate(ban.approvedDate)}</div>
                    </div>

                    <button
                      onClick={() => openUnbanModal(ban.id, ban.userName)}
                      className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors text-[10px] font-semibold whitespace-nowrap flex items-center gap-0.5"
                    >
                      <LockOpenIcon sx={{ fontSize: 14 }} />
                      <span>Gỡ cấm</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Image Modal */}
      {imageModal.isOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={closeImageModal}
        >
          <div className="relative max-w-5xl max-h-[90vh] w-full">
            <button
              onClick={closeImageModal}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors"
            >
              <CloseIcon className="text-3xl" />
            </button>
            <p className="text-white text-lg font-semibold mb-3 text-center">
              Bằng chứng - {imageModal.userName}
            </p>
            <img
              src={imageModal.imageUrl}
              alt="Evidence"
              className="w-full h-auto max-h-[80vh] object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* Approve Modal */}
      {approveModal.isOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={closeApproveModal}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <CheckCircleIcon className="text-green-500" />
                Duyệt cấm người chơi
              </h3>
              <button
                onClick={closeApproveModal}
                disabled={approveModal.submitting}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors disabled:opacity-50"
              >
                <CloseIcon />
              </button>
            </div>

            <p className="text-gray-700 dark:text-gray-300 mb-4">
              Xác nhận cấm:{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {approveModal.userName}
              </span>
            </p>

            <div className="space-y-4">
              {/* Ban Duration Dropdown */}
              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm font-semibold mb-2">
                  Thời hạn cấm <span className="text-red-500">*</span>
                </label>
                <select
                  value={approveModal.banDuration}
                  onChange={(e) =>
                    setApproveModal({ ...approveModal, banDuration: e.target.value })
                  }
                  disabled={approveModal.submitting}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:border-purple-500 disabled:opacity-50"
                >
                  <option value="1">1 tháng</option>
                  <option value="3">3 tháng</option>
                  <option value="6">6 tháng</option>
                  <option value="9">9 tháng</option>
                  <option value="12">1 năm</option>
                  <option value="custom">Tùy chỉnh số ngày</option>
                  <option value="permanent">Vĩnh viễn</option>
                </select>
              </div>

              {/* Custom Days Input */}
              {approveModal.banDuration === "custom" && (
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 text-sm font-semibold mb-2 flex items-center gap-1">
                    <CalendarTodayIcon fontSize="small" />
                    Số ngày cấm <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={approveModal.customDays}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === "" || parseInt(value) >= 1) {
                        setApproveModal({ ...approveModal, customDays: value });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (
                        e.key === "-" ||
                        e.key === "+" ||
                        e.key === "e" ||
                        e.key === "E"
                      ) {
                        e.preventDefault();
                      }
                    }}
                    min="1"
                    placeholder="Nhập số ngày (VD: 30, 60, 90...)"
                    disabled={approveModal.submitting}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:border-purple-500 disabled:opacity-50"
                  />
                </div>
              )}

              {/* Info Text with Calculated Date */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  {(() => {
                    if (approveModal.banDuration === "permanent") {
                      return "Người chơi sẽ bị cấm vĩnh viễn khỏi hệ thống.";
                    }

                    const today = new Date();
                    let endDate: Date;

                    if (approveModal.banDuration === "custom" && approveModal.customDays) {
                      const days = parseInt(approveModal.customDays);
                      endDate = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
                    } else {
                      const months = parseInt(approveModal.banDuration);
                      endDate = new Date(today);
                      endDate.setMonth(endDate.getMonth() + months);
                    }

                    const formattedDate = endDate.toLocaleDateString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    });

                    return `Thời hạn cấm đến ngày ${formattedDate}`;
                  })()}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={closeApproveModal}
                  disabled={approveModal.submitting}
                  className="flex-1 px-4 py-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500 text-gray-800 dark:text-white rounded-lg transition-colors font-semibold disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  onClick={handleApprove}
                  disabled={approveModal.submitting}
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {approveModal.submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Đang xử lý...
                    </>
                  ) : (
                    "Xác nhận duyệt"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal.isOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={closeRejectModal}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <CancelIcon className="text-red-500" />
                Từ chối cấm
              </h3>
              <button
                onClick={closeRejectModal}
                disabled={rejectModal.submitting}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors disabled:opacity-50"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 text-sm font-semibold mb-2">
                  Lý do từ chối <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={rejectModal.rejectReason}
                  onChange={(e) =>
                    setRejectModal({ ...rejectModal, rejectReason: e.target.value })
                  }
                  disabled={rejectModal.submitting}
                  placeholder="Nhập lý do từ chối yêu cầu cấm..."
                  rows={4}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:border-purple-500 disabled:opacity-50 resize-none"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={closeRejectModal}
                  disabled={rejectModal.submitting}
                  className="flex-1 px-4 py-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500 text-gray-800 dark:text-white rounded-lg transition-colors font-semibold disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  onClick={handleReject}
                  disabled={rejectModal.submitting}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {rejectModal.submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Đang xử lý...
                    </>
                  ) : (
                    "Xác nhận từ chối"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unban Modal */}
      {unbanModal.isOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={closeUnbanModal}
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full border border-gray-200 dark:border-gray-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <LockOpenIcon className="text-blue-500" />
                Gỡ cấm người chơi
              </h3>
              <button
                onClick={closeUnbanModal}
                disabled={unbanModal.submitting}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors disabled:opacity-50"
              >
                <CloseIcon />
              </button>
            </div>

            <p className="text-gray-700 dark:text-gray-300 mb-6">
              Bạn có chắc chắn muốn gỡ cấm cho:{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {unbanModal.userName}
              </span>
              ?
            </p>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 mb-4">
              <p className="text-sm text-yellow-800 dark:text-yellow-300 flex items-center gap-2">
                <WarningIcon fontSize="small" />
                Người chơi sẽ có thể tham gia các giải đấu sau khi gỡ cấm.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={closeUnbanModal}
                disabled={unbanModal.submitting}
                className="flex-1 px-4 py-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500 text-gray-800 dark:text-white rounded-lg transition-colors font-semibold disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={handleUnban}
                disabled={unbanModal.submitting}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {unbanModal.submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Đang xử lý...
                  </>
                ) : (
                  "Xác nhận gỡ cấm"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BanManagement;
