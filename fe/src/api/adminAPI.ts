import axios from "../api/axios";

export interface BanDTO {
  id: number;
  userId: number;
  userName: string;
  userAvatar: string | null;
  refereeId: number;
  refereeName: string;
  status: string; // NORMAL, PENDING, APPROVED, REJECTED
  expireDate: string | null;
  description: string;
  banDurationText: string | null;
  evidenceUrl: string | null;
  createdDate: string;
  approvedDate: string | null;
  approvedBy: number | null;
  approvedByName: string | null;
}

export interface BanApprovalRequest {
  banId: number;
  approved: boolean;
  rejectReason?: string;
  banDurationMonths?: number;
  customBanDays?: number;
}

export const getPendingBans = async (): Promise<BanDTO[]> => {
  const response = await axios.get("/api/admin/bans/pending");
  return response.data;
};

export const getApprovedBans = async (): Promise<BanDTO[]> => {
  const response = await axios.get("/api/admin/bans/approved");
  return response.data;
};

export const getAllBans = async (): Promise<BanDTO[]> => {
  const response = await axios.get("/api/admin/bans");
  return response.data;
};

export const approveBan = async (request: BanApprovalRequest): Promise<BanDTO> => {
  const response = await axios.post("/api/admin/bans/approve", request);
  return response.data;
};

export const unbanUser = async (banId: number): Promise<BanDTO> => {
  const response = await axios.post("/api/admin/bans/unban", { banId });
  return response.data;
};

// Transaction Management
export interface AdminTransactionDTO {
  id: number;
  orderCode: number;
  amount: number;
  status: "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | "EXPIRED";
  transactionType: "PAYMENT" | "REFUND";
  tournamentName: string | null;
  teamName: string | null;
  creatorUserName: string | null;
  creatorUserId: number | null;
  transactionDate: string;
  description: string | null;
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface TransactionFilters {
  page?: number;
  size?: number;
  search?: string;
  type?: "PAYMENT" | "REFUND";
  status?: "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | "EXPIRED";
  from?: string;
  to?: string;
}

export const getAllTransactionsForAdmin = async (
  filters: TransactionFilters
): Promise<PagedResponse<AdminTransactionDTO>> => {
  const params = new URLSearchParams();

  if (filters.page !== undefined) params.append("page", filters.page.toString());
  if (filters.size !== undefined) params.append("size", filters.size.toString());
  if (filters.search) params.append("search", filters.search);
  if (filters.type) params.append("type", filters.type);
  if (filters.status) params.append("status", filters.status);
  if (filters.from) params.append("from", filters.from);
  if (filters.to) params.append("to", filters.to);

  const response = await axios.get(`/api/transactions/admin?${params.toString()}`);
  return response.data.data;
};

// Tournament Payout Management
export interface TournamentPayoutDTO {
  id: number;
  tournamentId: number;
  tournamentName: string;
  seasonName: string | null;
  organizerName: string | null;
  organizerId: number | null;
  totalAmount: number;          // Tiền cần chuyển cho BTC
  overpaidAmount: number;       // Tiền thừa do user chuyển nhiều lần
  teamCount: number;
  registrationFee: number | null;
  status: "PENDING" | "COMPLETED";
  proofImageUrl: string | null;
  note: string | null;
  tournamentEndDate: string | null;
  updatedAt: string | null;
}

export interface PayoutFilters {
  page?: number;
  size?: number;
  search?: string;
  status?: "PENDING" | "COMPLETED";
}

export interface PayoutStats {
  pending: number;
  completed: number;
  pendingAmount: number;
  completedAmount: number;
}

export const getAllPayouts = async (
  filters: PayoutFilters
): Promise<PagedResponse<TournamentPayoutDTO>> => {
  const params = new URLSearchParams();

  if (filters.page !== undefined) params.append("page", filters.page.toString());
  if (filters.size !== undefined) params.append("size", filters.size.toString());
  if (filters.search) params.append("search", filters.search);
  if (filters.status) params.append("status", filters.status);

  const response = await axios.get(`/api/admin/payouts?${params.toString()}`);
  return response.data;
};

export const confirmPayout = async (
  payoutId: number,
  proofImage: File,
  note?: string
): Promise<TournamentPayoutDTO> => {
  const formData = new FormData();
  formData.append("proofImage", proofImage);
  if (note) formData.append("note", note);

  const response = await axios.post(`/api/admin/payouts/${payoutId}/confirm`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const updateProofImage = async (
  payoutId: number,
  proofImage: File,
  note?: string
): Promise<TournamentPayoutDTO> => {
  const formData = new FormData();
  formData.append("proofImage", proofImage);
  if (note) formData.append("note", note);

  const response = await axios.post(`/api/admin/payouts/${payoutId}/update-proof`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const getPayoutStats = async (): Promise<PayoutStats> => {
  const response = await axios.get("/api/admin/payouts/stats");
  return response.data;
};

export const getPayoutById = async (payoutId: number): Promise<TournamentPayoutDTO> => {
  const response = await axios.get(`/api/admin/payouts/${payoutId}`);
  return response.data;
};

// Refund Management
export interface AdminRefundDTO {
  id: number;
  tournamentId: number;
  tournamentName: string;
  teamName: string;
  payerId: number | null;
  payerName: string;
  payerEmail: string;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountOwnerName: string | null;
  amount: number | null;
  status: "NONE" | "PENDING" | "REFUNDED";
  proofUrl: string | null;
  refundDate: string | null;
  registrationDate: string;
}

export interface RefundStats {
  pending: number;
  completed: number;
  pendingAmount: number;
  completedAmount: number;
}

export const getAllRefunds = async (status?: string): Promise<AdminRefundDTO[]> => {
  const params = new URLSearchParams();
  if (status) params.append("status", status);

  const response = await axios.get(`/api/admin/refunds?${params.toString()}`);
  return response.data;
};

export const confirmRefund = async (
  refundId: number,
  proofImage: File,
  note?: string
): Promise<string> => {
  const formData = new FormData();
  formData.append("proofImage", proofImage);
  if (note) formData.append("note", note);

  const response = await axios.post(`/api/admin/refunds/${refundId}/confirm`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const getRefundStats = async (): Promise<RefundStats> => {
  const response = await axios.get("/api/admin/refunds/stats");
  return response.data;
};

export const resendBankInfoReminder = async (refundId: number): Promise<string> => {
  const response = await axios.post(`/api/admin/refunds/${refundId}/resend-reminder`);
  return response.data;
};
