import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import FilterListIcon from "@mui/icons-material/FilterList";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import WarningIcon from "@mui/icons-material/Warning";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
    AdminRefundDTO,
    confirmRefund,
    getAllRefunds,
    getRefundStats,
    RefundStats,
    resendBankInfoReminder,
} from "../../../api/adminAPI";

const AdminManageRefund = () => {
    const [refunds, setRefunds] = useState<AdminRefundDTO[]>([]);
    const [stats, setStats] = useState<RefundStats>({ pending: 0, completed: 0, pendingAmount: 0, completedAmount: 0 });
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<string>("");
    const [showFilters, setShowFilters] = useState(false);

    // Modal state
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [selectedRefund, setSelectedRefund] = useState<AdminRefundDTO | null>(null);
    const [proofImage, setProofImage] = useState<File | null>(null);
    const [proofImagePreview, setProofImagePreview] = useState<string | null>(null);
    const [note, setNote] = useState("");
    const [confirming, setConfirming] = useState(false);
    const [sendingReminder, setSendingReminder] = useState<number | null>(null); // Track which refund is sending reminder

    // Image preview modal
    const [showImageModal, setShowImageModal] = useState(false);
    const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

    useEffect(() => {
        loadRefunds();
        loadStats();
    }, [statusFilter]);

    const loadRefunds = async () => {
        setLoading(true);
        try {
            const data = await getAllRefunds(statusFilter || undefined);
            setRefunds(data);
        } catch (error) {
            console.error("Failed to load refunds:", error);
            toast.error("Không thể tải danh sách hoàn tiền");
        } finally {
            setLoading(false);
        }
    };

    const loadStats = async () => {
        try {
            const data = await getRefundStats();
            setStats(data);
        } catch (error) {
            console.error("Failed to load stats:", error);
        }
    };

    const formatCurrency = (amount: number | null) => {
        if (amount === null) return "—";
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(amount);
    };

    const getStatusBadge = (status: string) => {
        const statusConfig = {
            PENDING: { label: "Chờ hoàn tiền", icon: <HourglassEmptyIcon fontSize="small" />, color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
            REFUNDED: { label: "Đã hoàn tiền", icon: <CheckCircleIcon fontSize="small" />, color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
            NONE: { label: "Chưa có thông tin để hoàn", icon: <WarningIcon fontSize="small" />, color: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400" },
        };
        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
        return (
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${config.color}`}>
                {config.icon}
                {config.label}
            </span>
        );
    };

    const openConfirmModal = (refund: AdminRefundDTO) => {
        setSelectedRefund(refund);
        setShowConfirmModal(true);
        setProofImage(null);
        setProofImagePreview(null);
        setNote("");
    };

    const closeConfirmModal = () => {
        setShowConfirmModal(false);
        setSelectedRefund(null);
        setProofImage(null);
        setProofImagePreview(null);
        setNote("");
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setProofImage(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setProofImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleConfirmRefund = async () => {
        if (!selectedRefund || !proofImage) {
            toast.error("Vui lòng chọn ảnh chứng từ");
            return;
        }

        setConfirming(true);
        try {
            await confirmRefund(selectedRefund.id, proofImage, note);
            toast.success("Xác nhận hoàn tiền thành công!");
            closeConfirmModal();
            loadRefunds();
            loadStats();
        } catch (error: unknown) {
            console.error("Failed to confirm refund:", error);
            const err = error as { response?: { data?: string } };
            toast.error(err.response?.data || "Không thể xử lý yêu cầu");
        } finally {
            setConfirming(false);
        }
    };

    const openImagePreview = (imageUrl: string) => {
        setPreviewImageUrl(imageUrl);
        setShowImageModal(true);
    };

    const hasBankInfo = (refund: AdminRefundDTO) => {
        return refund.bankName && refund.bankAccountNumber && refund.bankAccountOwnerName;
    };

    // Pagination
    const filteredRefunds = useMemo(() => {
        return refunds;
    }, [refunds]);

    if (loading && refunds.length === 0) {
        return (
            <div className="p-4 md:p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-gray-200 dark:border-gray-700 pb-4 mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                        <AccountBalanceIcon className="text-3xl text-orange-600 dark:text-orange-400" />
                        Quản lý hoàn tiền
                    </h2>
                </div>
                <div className="flex items-center justify-center py-20">
                    <div className="text-center text-gray-500 dark:text-gray-400 text-lg">Đang tải danh sách...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-gray-200 dark:border-gray-700 pb-4 mb-6">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                    <AccountBalanceIcon className="text-3xl text-orange-600 dark:text-orange-400" />
                    Quản lý hoàn tiền
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">({filteredRefunds.length} đội)</span>
                </h2>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-yellow-100 dark:bg-yellow-900/40 rounded-lg">
                            <HourglassEmptyIcon className="text-yellow-600 dark:text-yellow-400" />
                        </div>
                        <div>
                            <p className="text-sm text-yellow-600 dark:text-yellow-400 font-medium">Chờ hoàn tiền</p>
                            <p className="text-2xl font-bold text-yellow-800 dark:text-yellow-300">{stats.pending}</p>
                            <p className="text-sm text-yellow-700 dark:text-yellow-400 font-medium">{formatCurrency(stats.pendingAmount)}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-green-100 dark:bg-green-900/40 rounded-lg">
                            <CheckCircleIcon className="text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                            <p className="text-sm text-green-600 dark:text-green-400 font-medium">Đã hoàn tiền</p>
                            <p className="text-2xl font-bold text-green-800 dark:text-green-300">{stats.completed}</p>
                            <p className="text-sm text-green-700 dark:text-green-400 font-medium">{formatCurrency(stats.completedAmount)}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 space-y-4 md:space-y-0">
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`px-5 py-2 rounded-lg font-semibold text-sm transition-colors flex items-center gap-2 ${showFilters
                            ? "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-700"
                            : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 hover:bg-gray-200 dark:hover:bg-gray-600"
                            }`}
                    >
                        <FilterListIcon fontSize="small" />
                        Bộ lọc
                    </button>
                </div>
            </div>

            {/* Filter Options */}
            {showFilters && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-6 border border-gray-200 dark:border-gray-600">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Trạng thái</label>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 text-sm"
                            >
                                <option value="">Tất cả</option>
                                <option value="PENDING">Chờ hoàn tiền</option>
                                <option value="REFUNDED">Đã hoàn tiền</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex justify-end mt-4">
                        <button
                            onClick={() => setStatusFilter("")}
                            className="px-5 py-2 bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-200 rounded-lg font-semibold text-sm transition-colors"
                        >
                            Xóa bộ lọc
                        </button>
                    </div>
                </div>
            )}

            {/* Refunds Table */}
            {filteredRefunds.length === 0 ? (
                <div className="text-center py-10 text-gray-500 dark:text-gray-400 text-lg">Không có đội nào cần hoàn tiền</div>
            ) : (
                <div className="rounded-xl shadow-inner border border-gray-100 dark:border-gray-700 overflow-x-auto">
                    <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Giải đấu
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Đội / Người nhận
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">
                                    Thông tin ngân hàng
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Số tiền
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Trạng thái
                                </th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Thao tác
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredRefunds.map((refund) => (
                                <tr key={refund.id} className="hover:bg-orange-50 dark:hover:bg-orange-900/20 transition duration-150">
                                    <td className="px-4 py-4">
                                        <div className="text-sm font-medium text-gray-900 dark:text-gray-200">{refund.tournamentName}</div>
                                    </td>
                                    <td className="px-4 py-4">
                                        <div className="text-sm font-medium text-gray-900 dark:text-gray-200">{refund.teamName}</div>
                                        <div className="text-xs text-gray-500 dark:text-gray-400">{refund.payerName}</div>
                                        <div className="text-xs text-gray-400 dark:text-gray-500">{refund.payerEmail}</div>
                                    </td>
                                    <td className="px-4 py-4 hidden md:table-cell">
                                        {hasBankInfo(refund) ? (
                                            <div>
                                                <div className="text-sm text-gray-900 dark:text-gray-200">{refund.bankName}</div>
                                                <div className="text-xs text-gray-500 dark:text-gray-400">STK: {refund.bankAccountNumber}</div>
                                                <div className="text-xs text-gray-500 dark:text-gray-400">{refund.bankAccountOwnerName}</div>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-red-500 dark:text-red-400 font-medium">
                                                ⚠️ Chưa có thông tin
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-4">
                                        <span className="font-semibold text-green-600 dark:text-green-400">
                                            {formatCurrency(refund.amount)}
                                        </span>
                                    </td>
                                    <td className="px-4 py-4">
                                        {getStatusBadge(refund.status)}
                                    </td>
                                    <td className="px-4 py-4 text-center">
                                        {refund.status === "PENDING" ? (
                                            <div className="flex gap-2 justify-center">
                                                {hasBankInfo(refund) ? (
                                                    <button
                                                        onClick={() => openConfirmModal(refund)}
                                                        className="px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-orange-600 hover:bg-orange-700 dark:bg-orange-500 dark:hover:bg-orange-600 text-white"
                                                    >
                                                        Hoàn tiền
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={async () => {
                                                            setSendingReminder(refund.id);
                                                            try {
                                                                const result = await resendBankInfoReminder(refund.id);
                                                                toast.success(result);
                                                            } catch (error: any) {
                                                                toast.error(error?.response?.data || "Không thể gửi nhắc nhở");
                                                            } finally {
                                                                setSendingReminder(null);
                                                            }
                                                        }}
                                                        disabled={sendingReminder === refund.id}
                                                        className="px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                                                        title="Gửi email nhắc người dùng cập nhật thông tin ngân hàng"
                                                    >
                                                        {sendingReminder === refund.id ? (
                                                            <>
                                                                <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                                </svg>
                                                                Đang gửi...
                                                            </>
                                                        ) : (
                                                            "Gửi nhắc nhở"
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        ) : refund.status === "REFUNDED" && refund.proofUrl ? (
                                            <button
                                                onClick={() => openImagePreview(refund.proofUrl!)}
                                                className="text-orange-600 dark:text-orange-400 hover:text-orange-800 dark:hover:text-orange-300 text-sm underline"
                                            >
                                                Xem chứng từ
                                            </button>
                                        ) : (
                                            <span className="text-gray-400">—</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Confirm Modal */}
            {showConfirmModal && selectedRefund && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
                        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                Xác nhận hoàn tiền
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                Chuyển tiền hoàn lại cho người đã đăng ký
                            </p>
                        </div>

                        <div className="p-6">
                            {/* Refund Info */}
                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-6">
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Giải đấu:</span>
                                        <span className="font-medium text-gray-900 dark:text-white">{selectedRefund.tournamentName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Đội:</span>
                                        <span className="text-gray-900 dark:text-gray-200">{selectedRefund.teamName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Người nhận:</span>
                                        <span className="text-gray-900 dark:text-gray-200">{selectedRefund.payerName}</span>
                                    </div>
                                    <div className="border-t border-gray-200 dark:border-gray-600 pt-2 mt-2">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600 dark:text-gray-400 font-medium">Số tiền hoàn:</span>
                                            <span className="font-bold text-green-600 dark:text-green-400 text-lg">
                                                {formatCurrency(selectedRefund.amount)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Bank Info */}
                            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 mb-6 border border-blue-200 dark:border-blue-800">
                                <h4 className="font-semibold text-blue-800 dark:text-blue-300 mb-2">Thông tin chuyển khoản</h4>
                                <div className="space-y-1 text-sm">
                                    <p className="text-blue-900 dark:text-blue-200">
                                        <span className="text-blue-600 dark:text-blue-400">Ngân hàng:</span> {selectedRefund.bankName}
                                    </p>
                                    <p className="text-blue-900 dark:text-blue-200">
                                        <span className="text-blue-600 dark:text-blue-400">Số TK:</span> {selectedRefund.bankAccountNumber}
                                    </p>
                                    <p className="text-blue-900 dark:text-blue-200">
                                        <span className="text-blue-600 dark:text-blue-400">Chủ TK:</span> {selectedRefund.bankAccountOwnerName}
                                    </p>
                                </div>
                            </div>

                            {/* Upload Proof Image */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Ảnh chứng từ chuyển tiền <span className="text-red-500">*</span>
                                </label>
                                <div
                                    className={`border-2 border-dashed rounded-xl p-4 text-center transition-colors ${proofImagePreview ? "border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20" : "border-gray-300 dark:border-gray-600 hover:border-orange-400 dark:hover:border-orange-500"
                                        }`}
                                >
                                    {proofImagePreview ? (
                                        <div className="relative">
                                            <img
                                                src={proofImagePreview}
                                                alt="Preview"
                                                className="max-h-48 mx-auto rounded-lg"
                                            />
                                            <button
                                                onClick={() => {
                                                    setProofImage(null);
                                                    setProofImagePreview(null);
                                                }}
                                                className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ) : (
                                        <label className="cursor-pointer">
                                            <CloudUploadIcon className="text-gray-400 dark:text-gray-500 text-4xl mb-2" />
                                            <p className="text-gray-600 dark:text-gray-400">Click để chọn ảnh</p>
                                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">PNG, JPG (max 5MB)</p>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleImageChange}
                                                className="hidden"
                                            />
                                        </label>
                                    )}
                                </div>
                            </div>

                            {/* Note */}
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Ghi chú (tùy chọn)</label>
                                <textarea
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    placeholder="Nhập ghi chú nếu có..."
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-700"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3">
                                <button
                                    onClick={closeConfirmModal}
                                    disabled={confirming}
                                    className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleConfirmRefund}
                                    disabled={confirming || !proofImage}
                                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${confirming || !proofImage
                                        ? "bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed"
                                        : "bg-orange-600 hover:bg-orange-700 dark:bg-orange-500 dark:hover:bg-orange-600 text-white"
                                        }`}
                                >
                                    {confirming ? "Đang xử lý..." : "Xác nhận đã hoàn tiền"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Image Preview Modal */}
            {showImageModal && previewImageUrl && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
                    onClick={() => setShowImageModal(false)}
                >
                    <div className="relative max-w-4xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
                        <button
                            onClick={() => setShowImageModal(false)}
                            className="absolute -top-10 right-0 text-white hover:text-gray-300 text-3xl"
                        >
                            ×
                        </button>
                        <img
                            src={previewImageUrl}
                            alt="Chứng từ"
                            className="max-w-full max-h-[90vh] rounded-lg"
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminManageRefund;
