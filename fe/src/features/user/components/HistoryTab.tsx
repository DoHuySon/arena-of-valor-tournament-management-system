import { useEffect, useState } from "react";
import { AiOutlineInfoCircle } from "react-icons/ai";
import { useAuth } from "../../../context/AuthContext";
import userTransactionService, { TransactionFilters, UserTransaction } from "../services/userTransactionService";
import DatePicker from "./DatePicker";
import TransactionStats from "./TransactionStats";

export default function HistoryTab() {
    const user = useAuth().user;
    const [items, setItems] = useState<UserTransaction[]>([]);
    const [allTransactions, setAllTransactions] = useState<UserTransaction[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [status, setStatus] = useState<TransactionFilters["status"]>();
    const [from, setFrom] = useState<string | undefined>();
    const [to, setTo] = useState<string | undefined>();
    const [searchQuery, setSearchQuery] = useState("");

    // Fetch all transactions for stats
    useEffect(() => {
        const fetchAllTransactions = async () => {
            if (!user?.id) return;
            try {
                const res = await userTransactionService.getByUser(Number(user.id), {
                    page: 0,
                    size: 9999, // Get all
                    type: "PAYMENT",
                    status,
                    from,
                    to,
                });
                setAllTransactions(res?.content ?? []);
            } catch (error) {
                console.error("Failed to fetch all transactions:", error);
            }
        };
        fetchAllTransactions();
    }, [user?.id, status, from, to]);

    useEffect(() => {
        const fetchData = async () => {
            if (!user?.id) return;
            setLoading(true);
            try {
                const res = await userTransactionService.getByUser(Number(user.id), {
                    page,
                    size: 10,
                    type: "PAYMENT",
                    status,
                    from,
                    to,
                });
                setItems(res?.content ?? []);
                setTotalPages(res?.totalPages ?? 0);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [user?.id, page, status, from, to]);

    const clearFilters = () => {
        setStatus(undefined);
        setFrom(undefined);
        setTo(undefined);
        setSearchQuery("");
        setPage(0);
    };

    // Filter items by search query
    const filteredItems = items.filter(t => {
        if (!searchQuery.trim()) return true;
        const query = searchQuery.toLowerCase();
        return (
            (t.orderCode && String(t.orderCode).toLowerCase().includes(query)) ||
            (t.tournamentName && t.tournamentName.toLowerCase().includes(query))
        );
    });

    return (
        <div className="p-6 bg-brand-surface border border-theme rounded-theme shadow-theme-md transition-shadow duration-300">
            <h2 className="text-xl font-bold text-brand-text-main mb-6">Lịch sử thanh toán</h2>

            <TransactionStats transactions={allTransactions} />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                <div>
                    <label className="block mb-2 text-xs text-brand-text-muted">Tìm kiếm</label>
                    <div className="relative">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Mã giao dịch, giải đấu..."
                            className="w-full pl-9 pr-3 py-2 input-theme text-sm"
                        />
                    </div>
                </div>
                <div>
                    <label className="block mb-2 text-xs text-brand-text-muted">Trạng thái</label>
                    <select
                        value={status ?? ""}
                        onChange={(e) => {
                            setPage(0);
                            setStatus((e.target.value || undefined) as any);
                        }}
                        className="w-full input-theme text-sm"
                        style={{ colorScheme: 'dark' }}
                    >
                        <option value="">Tất cả</option>
                        <option value="SUCCESS">Thành công</option>
                        <option value="PENDING">Đang xử lý</option>
                        <option value="FAILED">Thất bại</option>
                        <option value="CANCELLED">Đã hủy</option>
                        <option value="EXPIRED">Hết hạn</option>
                    </select>
                </div>

                <DatePicker
                    label="Từ ngày"
                    value={from ? from.split('T')[0] : ""}
                    onChange={(value) => {
                        setPage(0);
                        setFrom(value ? `${value}T00:00` : undefined);
                    }}
                />

                <DatePicker
                    label="Đến ngày"
                    value={to ? to.split('T')[0] : ""}
                    onChange={(value) => {
                        setPage(0);
                        setTo(value ? `${value}T23:59` : undefined);
                    }}
                />

                <div>
                    <label className="block mb-2 text-xs text-brand-text-muted">&nbsp;</label>
                    <button
                        onClick={clearFilters}
                        className="w-full p-3 btn-outline-theme text-sm font-medium hover:border-error-500 hover:text-error-400 transition-all"
                    >
                        Xóa bộ lọc
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-8 text-brand-text-muted">Đang tải...</div>
            ) : filteredItems.length === 0 ? (
                <div className="text-center py-8">
                    <p className="text-brand-text-muted">{searchQuery ? "Không tìm thấy giao dịch phù hợp" : "Chưa có giao dịch nào"}</p>
                </div>
            ) : (
                <>
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead>
                                <tr className="text-left text-brand-text-muted border-b border-theme">
                                    <th className="py-3 px-4 font-medium">Mã giao dịch</th>
                                    <th className="py-3 px-4 font-medium">Giải đấu</th>
                                    <th className="py-3 px-4 font-medium">Ngày</th>
                                    <th className="py-3 px-4 font-medium">Số tiền</th>
                                    <th className="py-3 px-4 font-medium">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredItems.map((t) => (
                                    <tr key={t.id} className="border-b border-theme hover:bg-brand-surface-soft transition-colors text-brand-text-main">
                                        <td className="py-3 px-4">{t.orderCode ?? "—"}</td>
                                        <td className="py-3 px-4">{t.tournamentName ?? "—"}</td>
                                        <td className="py-3 px-4">
                                            {t.transactionDate ? new Date(t.transactionDate).toLocaleString("vi-VN", {
                                                year: 'numeric',
                                                month: '2-digit',
                                                day: '2-digit',
                                                hour: '2-digit',
                                                minute: '2-digit',
                                                second: '2-digit'
                                            }) : "—"}
                                        </td>
                                        <td className="py-3 px-4 font-semibold">{t.amount?.toLocaleString("vi-VN")} đ</td>
                                        <td className="py-3 px-4">
                                            {t.status === "SUCCESS" && <span className="text-success-400">Thành công</span>}
                                            {t.status === "PENDING" && (
                                                <div className="flex items-center gap-2">
                                                    <span className="text-warning-400">Đang xử lý</span>
                                                    {t.description && (
                                                        <div className="relative group">
                                                            <AiOutlineInfoCircle className="h-4 w-4 text-warning-400 cursor-help" />
                                                            <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block w-56 p-3 bg-brand-surface text-brand-text-main text-xs rounded-theme shadow-theme border border-theme z-50 pointer-events-none">
                                                                <div className="font-semibold mb-1">Ghi chú:</div>
                                                                <div className="text-brand-text-muted break-words">{t.description}</div>
                                                                <div className="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-brand-surface"></div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                            {t.status === "FAILED" && (
                                                <div className="flex items-center gap-2">
                                                    <span className="text-error-400">Thất bại</span>
                                                    {t.description && (
                                                        <div className="relative group">
                                                            <AiOutlineInfoCircle className="h-4 w-4 text-error-400 cursor-help" />
                                                            <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block w-56 p-3 bg-brand-surface text-brand-text-main text-xs rounded-theme shadow-theme border border-theme z-50 pointer-events-none">
                                                                <div className="font-semibold mb-1">Lý do thất bại:</div>
                                                                <div className="text-brand-text-muted break-words">{t.description}</div>
                                                                <div className="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-brand-surface"></div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                            {t.status === "CANCELLED" && <span className="text-brand-text-muted">Đã hủy</span>}
                                            {t.status === "EXPIRED" && <span className="text-brand-text-muted">Hết hạn</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex items-center justify-center gap-3 mt-6 font-bold text-brand-text-main">
                        <button
                            disabled={page <= 0}
                            onClick={() => setPage((p) => Math.max(0, p - 1))}
                            className="px-4 py-2 btn-outline-theme disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            ←
                        </button>
                        <div className="text-sm font-medium px-4">
                            Trang {page + 1} / {Math.max(1, totalPages)}
                        </div>
                        <button
                            disabled={page + 1 >= totalPages}
                            onClick={() => setPage((p) => p + 1)}
                            className="px-4 py-2 btn-outline-theme disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            →
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
