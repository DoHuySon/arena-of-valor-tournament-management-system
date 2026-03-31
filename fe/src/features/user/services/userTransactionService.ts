import axiosInstance from "../../../api/axios";

export type UserTransaction = {
    id: number;
    orderCode: number;
    amount: number;
    status: "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | "EXPIRED";
    transactionType: "PAYMENT" | "REFUND";
    tournamentName?: string;
    teamName?: string;
    transactionDate?: string;
    description?: string;
};

export type TransactionFilters = {
    page?: number;
    size?: number;
    type?: "PAYMENT" | "REFUND";
    status?: "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | "EXPIRED";
    from?: string; // ISO string
    to?: string;   // ISO string
};

const userTransactionService = {
    async getByUser(userId: number, filters: TransactionFilters = {}) {
        const params = new URLSearchParams();
        if (filters.page !== undefined) params.set("page", String(filters.page));
        if (filters.size !== undefined) params.set("size", String(filters.size));
        if (filters.type) params.set("type", filters.type);
        if (filters.status) params.set("status", filters.status);
        if (filters.from) params.set("from", filters.from);
        if (filters.to) params.set("to", filters.to);

        const { data } = await axiosInstance.get(
            `/api/transactions/user/${userId}?${params.toString()}`
        );
        return data?.data as {
            content: UserTransaction[];
            currentPage: number;
            totalPages: number;
            totalElements: number;
            pageSize: number;
            isLast: boolean;
        };
    },
};

export default userTransactionService;
