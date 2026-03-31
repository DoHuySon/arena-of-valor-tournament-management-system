import { FaMoneyBillWave } from "react-icons/fa";
import { UserTransaction } from "../services/userTransactionService";

interface TransactionStatsProps {
    transactions: UserTransaction[];
}

export default function TransactionStats({ transactions }: TransactionStatsProps) {
    const totalAmount = transactions
        .filter(t => t.status === "SUCCESS")
        .reduce((sum, t) => sum + t.amount, 0);

    const successCount = transactions.filter(t => t.status === "SUCCESS").length;
    const failedCount = transactions.filter(t => t.status === "FAILED").length;
    const pendingCount = transactions.filter(t => t.status === "PENDING").length;

    return (
        <div className="mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Status Summary - Vertical */}
                <div className="border border-theme bg-brand-surface-soft backdrop-blur-xl rounded-theme p-2">
                    <p className="text-xs text-brand-text-muted font-medium mb-3">Trạng thái thanh toán</p>
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-success-400"></div>
                                <span className="text-xs text-brand-text-muted">Thành công</span>
                            </div>
                            <span className="text-sm font-semibold text-brand-text-main">{successCount}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-error-400"></div>
                                <span className="text-xs text-brand-text-muted">Thất bại</span>
                            </div>
                            <span className="text-sm font-semibold text-brand-text-main">{failedCount}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-warning-400"></div>
                                <span className="text-xs text-brand-text-muted">Đang xử lý</span>
                            </div>
                            <span className="text-sm font-semibold text-brand-text-main">{pendingCount}</span>
                        </div>
                    </div>
                </div>  
                <div className="relative overflow-hidden border border-theme bg-brand-surface-soft backdrop-blur-xl rounded-theme p-4 hover:bg-brand-surface transition-all duration-300 group">
                    <div className="flex items-start justify-between">
                        <div className="flex-1">
                            <p className="text-xs text-brand-text-muted font-medium mb-1">Tổng tiền đã thanh toán</p>
                            <h3 className="text-2xl font-bold text-brand-text-main mb-0.5">{totalAmount.toLocaleString("vi-VN")} ₫</h3>
                        </div>
                        <div className="bg-brand-accent/10 p-2.5 rounded-theme">
                            <FaMoneyBillWave className="h-5 w-5 text-brand-accent" />
                        </div>
                    </div>
                    <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-brand-accent to-brand-primary opacity-70 group-hover:opacity-100 transition-opacity"></div>
                </div>


            </div>
        </div>
    );
}
