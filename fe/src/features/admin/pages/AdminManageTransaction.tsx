import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CancelIcon from "@mui/icons-material/Cancel";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import FilterListIcon from "@mui/icons-material/FilterList";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import SearchIcon from "@mui/icons-material/Search";
import { useEffect, useMemo, useState } from "react";
import { AiOutlineInfoCircle } from "react-icons/ai";
import { toast } from "react-toastify";
import { AdminTransactionDTO, getAllTransactionsForAdmin, TransactionFilters } from "../../../api/adminAPI";

const AdminManageTransaction = () => {
    const [transactions, setTransactions] = useState<AdminTransactionDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [filters, setFilters] = useState<TransactionFilters>({
        page: 0,
        size: 10,
        search: "",
        type: undefined,
        status: undefined,
        from: undefined,
        to: undefined,
    });

    const [showFilters, setShowFilters] = useState(false);

    useEffect(() => {
        loadTransactions();
    }, [filters.page, filters.size]);

    const loadTransactions = async (overrideFilters?: TransactionFilters) => {
        const activeFilters = overrideFilters || filters;
        setLoading(true);
        try {
            const response = await getAllTransactionsForAdmin(activeFilters);
            setTransactions(response.content);
            setTotalPages(response.totalPages);
            setTotalElements(response.totalElements);
        } catch (error) {
            console.error("Failed to load transactions:", error);
            toast.error("Không thể tải danh sách giao dịch");
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = () => {
        setFilters({ ...filters, page: 0 });
        loadTransactions({ ...filters, page: 0 });
    };

    const handleClearFilters = () => {
        const clearedFilters: TransactionFilters = {
            page: 0,
            size: 10,
            search: "",
            type: undefined,
            status: undefined,
            from: undefined,
            to: undefined,
        };
        setFilters(clearedFilters);
        loadTransactions(clearedFilters);
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(amount);
    };

    const formatDate = (dateString: string): string => {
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

    const getStatusBadge = (status: string, description?: string | null) => {
        const statusConfig = {
            SUCCESS: { label: "Thành công", icon: <CheckCircleIcon fontSize="small" />, color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" },
            FAILED: { label: "Thất bại", icon: <CancelIcon fontSize="small" />, color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400" },
            PENDING: { label: "Đang chờ", icon: <HourglassEmptyIcon fontSize="small" />, color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400" },
            CANCELLED: { label: "Đã hủy", icon: <CancelIcon fontSize="small" />, color: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300" },
            EXPIRED: { label: "Hết hạn", icon: <CancelIcon fontSize="small" />, color: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400" },
        };
        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;

        // Hiển thị description khi có (cho SUCCESS, FAILED và PENDING)
        if (description && (status === "SUCCESS" || status === "FAILED" || status === "PENDING")) {
            const tooltipTitle = status === "FAILED" ? "Lý do thất bại:" : "Ghi chú:";
            return (
                <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${config.color}`}>
                        {config.icon}
                        {config.label}
                    </span>
                    <div className="relative group">
                        <AiOutlineInfoCircle className="h-4 w-4 text-gray-500 dark:text-gray-400 cursor-help" />
                        <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block w-56 p-3 bg-gray-900 dark:bg-gray-700 text-white text-xs rounded-lg shadow-xl border border-white/20 z-50 pointer-events-none">
                            <div className="font-semibold mb-1">{tooltipTitle}</div>
                            <div className="text-gray-300 break-words">{description}</div>
                            <div className="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-gray-900 dark:border-t-gray-700"></div>
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${config.color}`}>
                {config.icon}
                {config.label}
            </span>
        );
    };

    // Tạo danh sách số trang để hiển thị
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
                pages.push('...');
                pages.push(totalPages - 1);
            } else if (currentPage >= totalPages - 3) {
                pages.push(0);
                pages.push('...');
                for (let i = totalPages - 3; i < totalPages; i++) pages.push(i);
            } else {
                pages.push(0);
                pages.push('...');
                pages.push(currentPage - 1);
                pages.push(currentPage);
                pages.push(currentPage + 1);
                pages.push('...');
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

    if (loading && transactions.length === 0) {
        return (
            <div className="p-4 md:p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-gray-200 dark:border-gray-700 pb-4 mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                        <AccountBalanceWalletIcon className="text-3xl text-purple-600 dark:text-purple-400" />
                        Quản lý giao dịch
                    </h2>
                </div>
                <div className="flex items-center justify-center py-20">
                    <div className="text-center text-gray-500 dark:text-gray-400 text-lg">Đang tải danh sách giao dịch...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-gray-200 dark:border-gray-700 pb-4 mb-6">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-3">
                    <AccountBalanceWalletIcon className="text-3xl text-purple-600 dark:text-purple-400" />
                    Quản lý giao dịch
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
                        ({totalElements} giao dịch)
                    </span>
                </h2>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 space-y-4 md:space-y-0">
                <div className="flex-1 relative max-w-md">
                    <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                    <input
                        type="text"
                        placeholder="Tìm theo mã GD, người dùng, đội, giải đấu, mùa giải..."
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
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Trạng thái
                            </label>
                            <select
                                value={filters.status || ""}
                                onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 text-sm"
                            >
                                <option value="">Tất cả</option>
                                <option value="SUCCESS">Thành công</option>
                                <option value="FAILED">Thất bại</option>
                                <option value="PENDING">Đang chờ</option>
                                <option value="CANCELLED">Đã hủy</option>
                                <option value="EXPIRED">Hết hạn</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Từ ngày
                            </label>
                            <input
                                type="date"
                                value={filters.from?.split("T")[0] || ""}
                                onChange={(e) => setFilters({ ...filters, from: e.target.value ? `${e.target.value}T00:00:00` : undefined })}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Đến ngày
                            </label>
                            <input
                                type="date"
                                value={filters.to?.split("T")[0] || ""}
                                onChange={(e) => setFilters({ ...filters, to: e.target.value ? `${e.target.value}T23:59:59` : undefined })}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 text-sm"
                            />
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

            {/* Transactions Table */}
            {transactions.length === 0 ? (
                <div className="text-center py-10 text-gray-500 dark:text-gray-400 text-lg">
                    Không tìm thấy giao dịch nào
                </div>
            ) : (
                <div className="rounded-xl shadow-inner border border-gray-100 dark:border-gray-700 overflow-hidden">
                    <table className="w-full table-fixed divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                                <th className="w-[140px] px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Mã GD
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden md:table-cell">
                                    Giải đấu
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Người tạo
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">
                                    Đội
                                </th>
                                <th className="w-[120px] px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Số tiền
                                </th>
                                <th className="w-[120px] px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                    Trạng thái
                                </th>
                                <th className="w-[140px] px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden lg:table-cell">
                                    Thời gian
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="text-center py-10 text-gray-500 dark:text-gray-400 text-lg">
                                        Đang tải danh sách giao dịch...
                                    </td>
                                </tr>
                            ) : (
                                transactions.map((transaction) => (
                                    <tr key={transaction.id} className="hover:bg-purple-50 dark:hover:bg-purple-900/20 transition duration-150">
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <span className="font-mono text-sm font-semibold text-purple-600 dark:text-purple-400">
                                                #{transaction.orderCode}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 hidden md:table-cell">
                                            <div className="text-sm text-gray-900 dark:text-gray-200 truncate" title={transaction.tournamentName || "N/A"}>
                                                {transaction.tournamentName || "N/A"}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="text-sm font-medium text-gray-900 dark:text-gray-200 truncate" title={transaction.creatorUserName || "N/A"}>
                                                {transaction.creatorUserName || "N/A"}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 hidden sm:table-cell">
                                            <div className="text-sm text-gray-900 dark:text-gray-200 truncate" title={transaction.teamName || "N/A"}>
                                                {transaction.teamName || "N/A"}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <span className="font-semibold text-green-600 dark:text-green-400">
                                                {formatCurrency(transaction.amount)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            {getStatusBadge(transaction.status, transaction.description)}
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap hidden lg:table-cell">
                                            <div className="text-sm text-gray-900 dark:text-gray-200">
                                                {formatDate(transaction.transactionDate)}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination Controls */}
            {!loading && totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 px-4">
                    <div className="text-sm text-gray-700 dark:text-gray-300">
                        Trang <span className="font-medium">{(filters.page || 0) + 1}</span> / <span className="font-medium">{totalPages}</span>
                    </div>

                    <div className="flex items-center space-x-2">
                        {/* Previous Button */}
                        <button
                            onClick={() => handlePageChange((filters.page || 0) - 1)}
                            disabled={(filters.page || 0) === 0}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${(filters.page || 0) === 0
                                ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                : 'bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-300 dark:hover:border-purple-700'
                                }`}
                        >
                            ← Trước
                        </button>

                        {/* Page Numbers */}
                        <div className="hidden md:flex items-center space-x-1">
                            {getPageNumbers.map((page, idx) => (
                                page === '...' ? (
                                    <span key={`ellipsis-${idx}`} className="px-3 py-2 text-gray-500 dark:text-gray-400">...</span>
                                ) : (
                                    <button
                                        key={page}
                                        onClick={() => handlePageChange(page as number)}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${(filters.page || 0) === page
                                            ? 'bg-purple-600 dark:bg-purple-500 text-white'
                                            : 'bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-300 dark:hover:border-purple-700'
                                            }`}
                                    >
                                        {(page as number) + 1}
                                    </button>
                                )
                            ))}
                        </div>

                        {/* Next Button */}
                        <button
                            onClick={() => handlePageChange((filters.page || 0) + 1)}
                            disabled={(filters.page || 0) >= totalPages - 1}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${(filters.page || 0) >= totalPages - 1
                                ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                : 'bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-300 dark:hover:border-purple-700'
                                }`}
                        >
                            Sau →
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminManageTransaction;
