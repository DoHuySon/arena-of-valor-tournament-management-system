import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import EditIcon from "@mui/icons-material/Edit";
import FilterListIcon from "@mui/icons-material/FilterList";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import SearchIcon from "@mui/icons-material/Search";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
    confirmPayout,
    getAllPayouts,
    getPayoutStats,
    PayoutFilters,
    PayoutStats,
    TournamentPayoutDTO,
    updateProofImage,
} from "../../../api/adminAPI";

const AdminManagePayout = () => {
    const [payouts, setPayouts] = useState<TournamentPayoutDTO[]>([]);
    const [stats, setStats] = useState<PayoutStats>({ pending: 0, completed: 0, pendingAmount: 0, completedAmount: 0 });
    const [loading, setLoading] = useState(true);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [filters, setFilters] = useState<PayoutFilters>({
        page: 0,
        size: 10,
        search: "",
        status: undefined,
    });

    const [showFilters, setShowFilters] = useState(false);

    // Modal state
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [selectedPayout, setSelectedPayout] = useState<TournamentPayoutDTO | null>(null);
    const [proofImage, setProofImage] = useState<File | null>(null);
    const [proofImagePreview, setProofImagePreview] = useState<string | null>(null);
    const [note, setNote] = useState("");
    const [confirming, setConfirming] = useState(false);
    const [isUpdateMode, setIsUpdateMode] = useState(false);

    // Image preview modal
    const [showImageModal, setShowImageModal] = useState(false);
    const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
    const [previewPayout, setPreviewPayout] = useState<TournamentPayoutDTO | null>(null);

    useEffect(() => {
        loadPayouts();
        loadStats();
    }, [filters.page, filters.size]);

    const loadPayouts = async (overrideFilters?: PayoutFilters) => {
        const activeFilters = overrideFilters || filters;
        setLoading(true);
        try {
            const response = await getAllPayouts(activeFilters);
            setPayouts(response.content);
            setTotalPages(response.totalPages);
            setTotalElements(response.totalElements);
        } catch (error) {
            console.error("Failed to load payouts:", error);
            toast.error("Không thể tải danh sách thanh toán");
        } finally {
            setLoading(false);
        }
    };

    const loadStats = async () => {
        try {
            const stats = await getPayoutStats();
            setStats(stats);
        } catch (error) {
            console.error("Failed to load stats:", error);
        }
    };

    const handleSearch = () => {
        setFilters({ ...filters, page: 0 });
        loadPayouts({ ...filters, page: 0 });
    };

    const handleClearFilters = () => {
        const clearedFilters: PayoutFilters = {
            page: 0,
            size: 10,
            search: "",
            status: undefined,
        };
        setFilters(clearedFilters);
        loadPayouts(clearedFilters);
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(amount);
    };

    const formatDateTime = (dateString: string | null): string => {
        if (!dateString) return "—";
        try {
            const date = new Date(dateString);
            const day = String(date.getDate()).padStart(2, "0");
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const year = date.getFullYear();
            const hours = String(date.getHours()).padStart(2, "0");
            const minutes = String(date.getMinutes()).padStart(2, "0");
            return `${hours}:${minutes} ${day}/${month}/${year}`;
        } catch {
            return dateString;
        }
    };

    const getStatusBadge = (status: string) => {
        const statusConfig = {
            PENDING: { label: "Chờ chuyển", icon: <HourglassEmptyIcon fontSize="small" />, color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
            COMPLETED: { label: "Đã chuyển", icon: <CheckCircleIcon fontSize="small" />, color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
        };
        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
        return (
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${config.color}`}>
                {config.icon}
                {config.label}
            </span>
        );
    };

    const openConfirmModal = (payout: TournamentPayoutDTO, updateMode = false) => {
        setSelectedPayout(payout);
        setShowConfirmModal(true);
        setProofImage(null);
        setProofImagePreview(null);
        setNote(payout.note || "");
        setIsUpdateMode(updateMode);
    };

    const closeConfirmModal = () => {
        setShowConfirmModal(false);
        setSelectedPayout(null);
        setProofImage(null);
        setProofImagePreview(null);
        setNote("");
        setIsUpdateMode(false);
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

    const handleConfirmPayout = async () => {
        if (!selectedPayout || !proofImage) {
            toast.error("Vui lòng chọn ảnh chứng từ");
            return;
        }

        setConfirming(true);
        try {
            if (isUpdateMode) {
                await updateProofImage(selectedPayout.id, proofImage, note);
                toast.success("Cập nhật chứng từ thành công!");
            } else {
                await confirmPayout(selectedPayout.id, proofImage, note);
                toast.success("Xác nhận thanh toán thành công!");
            }
            closeConfirmModal();
            loadPayouts();
            loadStats();
        } catch (error: any) {
            console.error("Failed to confirm/update payout:", error);
            toast.error(error.response?.data || "Không thể xử lý yêu cầu");
        } finally {
            setConfirming(false);
        }
    };

    const openImagePreview = (imageUrl: string, payout: TournamentPayoutDTO) => {
        setPreviewImageUrl(imageUrl);
        setPreviewPayout(payout);
        setShowImageModal(true);
    };

    // Pagination
    const getPageNumbers = useMemo(() => {
        const pages: (number | string)[] = [];
        const maxVisible = 5;

        if (totalPages <= maxVisible) {
            for (let i = 0; i < totalPages; i++) {
                pages.push(i);
            }
        } else {
            const currentPage = filters.page || 0;
            if (currentPage <= 2) {
                for (let i = 0; i < 3; i++) pages.push(i);
                pages.push("...");
                pages.push(totalPages - 1);
            } else if (currentPage >= totalPages - 3) {
                pages.push(0);
                pages.push("...");
                for (let i = totalPages - 3; i < totalPages; i++) pages.push(i);
            } else {
                pages.push(0);
                pages.push("...");
                pages.push(currentPage - 1);
                pages.push(currentPage);
                pages.push(currentPage + 1);
                pages.push("...");
                pages.push(totalPages - 1);
            }
        }
        return pages;
    }, [totalPages, filters.page]);

    const handlePageChange = (newPage: number) => {
        if (newPage >= 0 && newPage < totalPages) {
            setFilters({ ...filters, page: newPage });
        }
    };

    if (loading && payouts.length === 0) {
        return (
            <div className="p-4 md:p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-gray-200 dark:border-gray-700 pb-4 mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                        <AccountBalanceIcon className="text-3xl text-purple-600 dark:text-purple-400" />
                        Chuyển phí đăng ký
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
                    <AccountBalanceIcon className="text-3xl text-purple-600 dark:text-purple-400" />
                    Chuyển phí đăng ký
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">({totalElements} giải)</span>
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
                            <p className="text-sm text-yellow-600 dark:text-yellow-400 font-medium">Chờ chuyển</p>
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
                            <p className="text-sm text-green-600 dark:text-green-400 font-medium">Đã chuyển</p>
                            <p className="text-2xl font-bold text-green-800 dark:text-green-300">{stats.completed}</p>
                            <p className="text-sm text-green-700 dark:text-green-400 font-medium">{formatCurrency(stats.completedAmount)}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 space-y-4 md:space-y-0">
                <div className="flex-1 relative max-w-md">
                    <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                    <input
                        type="text"
                        placeholder="Tìm theo tên giải, mùa giải, người tổ chức..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-full shadow-sm focus:ring-purple-500 focus:border-purple-500 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-700 transition duration-150"
                    />
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleSearch}
                        className="px-5 py-2 bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600 text-white rounded-lg font-semibold text-sm transition-colors"
                    >
                        Tìm kiếm
                    </button>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`px-5 py-2 rounded-lg font-semibold text-sm transition-colors flex items-center gap-2 ${showFilters
                            ? "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700"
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
                                value={filters.status || ""}
                                onChange={(e) => setFilters({ ...filters, status: (e.target.value as any) || undefined })}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 text-sm"
                            >
                                <option value="">Tất cả</option>
                                <option value="PENDING">Chờ chuyển</option>
                                <option value="COMPLETED">Đã chuyển</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex justify-end mt-4">
                        <button
                            onClick={handleClearFilters}
                            className="px-5 py-2 bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-200 rounded-lg font-semibold text-sm transition-colors"
                        >
                            Xóa bộ lọc
                        </button>
                    </div>
                </div>
            )}

            {/* Payouts Table */}
            {payouts.length === 0 ? (
                <div className="text-center py-10 text-gray-500 dark:text-gray-400 text-lg">Không có giải đấu nào cần thanh toán</div>
            ) : (
                <div className="rounded-xl shadow-inner border border-gray-100 dark:border-gray-700 overflow-x-auto">
                    <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider" title="Tên giải đấu">
                                    Giải đấu
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider" title="Đơn vị tổ chức giải đấu">
                                    Đơn vị tổ chức
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell" title="Số đội đã thanh toán phí đăng ký">
                                    Số đội
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider" title="Tổng số tiền cần chuyển cho bên tổ chức">
                                    Tổng tiền
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider" title="Trạng thái thanh toán">
                                    Trạng thái
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell" title="Thời gian cập nhật">
                                    Cập nhật
                                </th>
                                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider" title="Thao tác">
                                    Thao tác
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {payouts.map((payout) => (
                                <tr key={payout.id} className="hover:bg-purple-50 dark:hover:bg-purple-900/20 transition duration-150">
                                    <td className="px-4 py-4" title={`${payout.tournamentName}${payout.seasonName ? ` - ${payout.seasonName}` : ''}`}>
                                        <div className="text-sm font-medium text-gray-900 dark:text-gray-200">{payout.tournamentName}</div>
                                        {payout.seasonName && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400">{payout.seasonName}</div>
                                        )}
                                    </td>
                                    <td className="px-4 py-4" title={payout.organizerName || "Chưa có thông tin"}>
                                        <div className="text-sm text-gray-900 dark:text-gray-200">{payout.organizerName || "—"}</div>
                                    </td>
                                    <td className="px-4 py-4 hidden sm:table-cell" title={`${payout.teamCount} đội × ${payout.registrationFee ? formatCurrency(payout.registrationFee) : '0đ'} = ${formatCurrency(payout.totalAmount)}`}>
                                        <div className="text-sm text-gray-900 dark:text-gray-200">{payout.teamCount} đội</div>
                                        {payout.registrationFee && (
                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                × {formatCurrency(payout.registrationFee)}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-4">
                                        <div className="flex flex-col">
                                            <span className="font-semibold text-green-600 dark:text-green-400" title={`Tiền cần chuyển cho BTC: ${formatCurrency(payout.totalAmount)}`}>
                                                {formatCurrency(payout.totalAmount)}
                                            </span>
                                            {payout.overpaidAmount > 0 && (
                                                <span className="text-xs text-orange-600 dark:text-orange-400 mt-1" title={`Tiền thừa do người chơi chuyển nhiều lần: ${formatCurrency(payout.overpaidAmount)}`}>
                                                    ⚠️ +{formatCurrency(payout.overpaidAmount)} dư
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-4 py-4" title={payout.status === 'PENDING' ? 'Chờ chuyển cho bên tổ chức' : 'Đã chuyển cho bên tổ chức'}>
                                        {getStatusBadge(payout.status)}
                                    </td>
                                    <td className="px-4 py-4 hidden md:table-cell" title={payout.updatedAt ? `Cập nhật lúc: ${formatDateTime(payout.updatedAt)}` : ''}>
                                        <div className="text-sm text-gray-900 dark:text-gray-200">{formatDateTime(payout.updatedAt)}</div>
                                    </td>
                                    <td className="px-4 py-4 text-center">
                                        {payout.status === "PENDING" ? (
                                            <button
                                                onClick={() => openConfirmModal(payout)}
                                                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600 text-white rounded-lg text-sm font-medium transition-colors"
                                            >
                                                Xác nhận
                                            </button>
                                        ) : (
                                            <div className="flex items-center justify-center gap-2">
                                                {payout.proofImageUrl && (
                                                    <button
                                                        onClick={() => openImagePreview(payout.proofImageUrl!, payout)}
                                                        className="text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 text-sm underline"
                                                    >
                                                        Xem chứng từ
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => openConfirmModal(payout, true)}
                                                    className="p-1.5 text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg transition-colors"
                                                    title="Cập nhật chứng từ"
                                                >
                                                    <EditIcon fontSize="small" />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination Controls */}
            {!loading && totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 px-4">
                    <div className="text-sm text-gray-700 dark:text-gray-300">
                        Trang <span className="font-medium">{(filters.page || 0) + 1}</span> /{" "}
                        <span className="font-medium">{totalPages}</span>
                    </div>

                    <div className="flex items-center space-x-2">
                        <button
                            onClick={() => handlePageChange((filters.page || 0) - 1)}
                            disabled={(filters.page || 0) === 0}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${(filters.page || 0) === 0
                                ? "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed"
                                : "bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-300 dark:hover:border-purple-700"
                                }`}
                        >
                            ← Trước
                        </button>

                        <div className="hidden md:flex items-center space-x-1">
                            {getPageNumbers.map((page, idx) =>
                                page === "..." ? (
                                    <span key={`ellipsis-${idx}`} className="px-3 py-2 text-gray-500 dark:text-gray-400">
                                        ...
                                    </span>
                                ) : (
                                    <button
                                        key={page}
                                        onClick={() => handlePageChange(page as number)}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${(filters.page || 0) === page
                                            ? "bg-purple-600 dark:bg-purple-500 text-white"
                                            : "bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-300 dark:hover:border-purple-700"
                                            }`}
                                    >
                                        {(page as number) + 1}
                                    </button>
                                )
                            )}
                        </div>

                        <button
                            onClick={() => handlePageChange((filters.page || 0) + 1)}
                            disabled={(filters.page || 0) >= totalPages - 1}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${(filters.page || 0) >= totalPages - 1
                                ? "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed"
                                : "bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-300 dark:hover:border-purple-700"
                                }`}
                        >
                            Sau →
                        </button>
                    </div>
                </div>
            )}

            {/* Confirm Modal */}
            {showConfirmModal && selectedPayout && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
                        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                {isUpdateMode ? "Cập nhật chứng từ" : "Xác nhận thanh toán"}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                {isUpdateMode
                                    ? "Cập nhật ảnh chứng từ chuyển tiền"
                                    : "Chuyển tiền phí đăng ký cho bên tổ chức giải đấu"}
                            </p>
                        </div>

                        <div className="p-6">
                            {/* Tournament Info */}
                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-6">
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Giải đấu:</span>
                                        <span className="font-medium text-gray-900 dark:text-white">{selectedPayout.tournamentName}</span>
                                    </div>
                                    {selectedPayout.seasonName && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-600 dark:text-gray-400">Mùa giải:</span>
                                            <span className="text-gray-900 dark:text-gray-200">{selectedPayout.seasonName}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Đơn vị tổ chức:</span>
                                        <span className="text-gray-900 dark:text-gray-200">{selectedPayout.organizerName || "—"}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400">Số đội đã thanh toán:</span>
                                        <span className="text-gray-900 dark:text-gray-200">{selectedPayout.teamCount} đội</span>
                                    </div>
                                    <div className="border-t border-gray-200 dark:border-gray-600 pt-2 mt-2 space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600 dark:text-gray-400 font-medium">💰 Tiền cần chuyển cho BTC:</span>
                                            <span className="font-bold text-green-600 dark:text-green-400 text-lg">
                                                {formatCurrency(selectedPayout.totalAmount)}
                                            </span>
                                        </div>

                                        {/* Hiển thị cảnh báo nếu có tiền thừa */}
                                        {selectedPayout.overpaidAmount > 0 && (
                                            <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3 mt-2">
                                                <div className="flex items-start gap-2">
                                                    <span className="text-orange-600 dark:text-orange-400 text-lg">⚠️</span>
                                                    <div className="flex-1">
                                                        <p className="text-orange-800 dark:text-orange-300 font-medium text-sm">
                                                            Phát hiện thanh toán trùng lặp!
                                                        </p>
                                                        <p className="text-orange-700 dark:text-orange-400 text-xs mt-1">
                                                            Có <strong>{formatCurrency(selectedPayout.overpaidAmount)}</strong> tiền dư do người chơi thanh toán nhiều lần.
                                                        </p>
                                                        <p className="text-orange-600 dark:text-orange-400 text-xs mt-1 italic">
                                                            Số tiền này thuộc về hệ thống, không cần chuyển cho BTC.
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Upload Proof Image */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Ảnh chứng từ chuyển tiền <span className="text-red-500">*</span>
                                </label>
                                <div
                                    className={`border-2 border-dashed rounded-xl p-4 text-center transition-colors ${proofImagePreview ? "border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20" : "border-gray-300 dark:border-gray-600 hover:border-purple-400 dark:hover:border-purple-500"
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
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm text-gray-900 dark:text-white bg-white dark:bg-gray-700"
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
                                    onClick={handleConfirmPayout}
                                    disabled={confirming || !proofImage}
                                    className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${confirming || !proofImage
                                        ? "bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed"
                                        : "bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600 text-white"
                                        }`}
                                >
                                    {confirming ? "Đang xử lý..." : (isUpdateMode ? "Cập nhật chứng từ" : "Xác nhận đã chuyển")}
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
                            className="max-w-full max-h-[75vh] rounded-lg"
                        />
                        {previewPayout && (
                            <div className="bg-white dark:bg-gray-800 rounded-lg mt-3 p-4 text-sm border border-gray-200 dark:border-gray-700">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="font-medium text-gray-900 dark:text-white">{previewPayout.tournamentName}</span>
                                    <span className="text-green-600 dark:text-green-400 font-semibold">{formatCurrency(previewPayout.totalAmount)}</span>
                                </div>
                                {previewPayout.note && (
                                    <div className="text-gray-600 dark:text-gray-400 border-t border-gray-200 dark:border-gray-700 pt-2">
                                        <span className="font-medium">Ghi chú:</span> {previewPayout.note}
                                    </div>
                                )}
                                {previewPayout.updatedAt && (
                                    <div className="text-gray-400 dark:text-gray-500 text-xs mt-2">
                                        Cập nhật: {formatDateTime(previewPayout.updatedAt)}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminManagePayout;
