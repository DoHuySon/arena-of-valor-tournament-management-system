import { useState, useCallback } from 'react';
import axiosInstance from '../../../api/axios';
import { toast } from 'react-toastify';

interface UseTournamentActionsOptions {
    onSuccess?: () => void;
    onError?: (error: any) => void;
}

interface UseTournamentActionsReturn {
    isDeleting: boolean;
    isApproving: boolean;
    isRejecting: boolean;
    isSendingEmail: boolean;
    processingId: number | null;
    deleteTournament: (id: number) => Promise<void>;
    approveRegistration: (id: number, tournamentId: number) => Promise<void>;
    rejectRegistration: (id: number, tournamentId: number) => Promise<void>;
    sendPaymentReminder: (registrationId: number, tournamentId: number) => Promise<void>;
}

export const useTournamentActions = (
    options: UseTournamentActionsOptions = {}
): UseTournamentActionsReturn => {
    const { onSuccess, onError } = options;

    const [isDeleting, setIsDeleting] = useState(false);
    const [isApproving, setIsApproving] = useState(false);
    const [isRejecting, setIsRejecting] = useState(false);
    const [isSendingEmail, setIsSendingEmail] = useState(false);
    const [processingId, setProcessingId] = useState<number | null>(null);

    const deleteTournament = useCallback(async (id: number) => {
        setIsDeleting(true);
        setProcessingId(id);
        try {
            await axiosInstance.delete(`/api/tournaments/${id}`);
            toast.success("Xóa giải đấu thành công!");
            onSuccess?.();
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || "Có lỗi xảy ra khi xóa giải đấu!";
            toast.error(errorMessage);
            onError?.(error);
        } finally {
            setIsDeleting(false);
            setProcessingId(null);
        }
    }, [onSuccess, onError]);

    const approveRegistration = useCallback(async (id: number, _tournamentId: number) => {
        setIsApproving(true);
        setProcessingId(id);
        try {
            await axiosInstance.put(`/api/tournament-teams/${id}/approve`);
            toast.success("Duyệt đăng ký thành công!");
            onSuccess?.();
        } catch (error: any) {
            toast.error("Có lỗi xảy ra khi duyệt đăng ký!");
            onError?.(error);
        } finally {
            setIsApproving(false);
            setProcessingId(null);
        }
    }, [onSuccess, onError]);

    const rejectRegistration = useCallback(async (id: number, _tournamentId: number) => {
        setIsRejecting(true);
        setProcessingId(id);
        try {
            await axiosInstance.put(`/api/tournament-teams/${id}/reject`);
            toast.success("Từ chối đăng ký thành công!");
            onSuccess?.();
        } catch (error: any) {
            toast.error("Có lỗi xảy ra khi từ chối đăng ký!");
            onError?.(error);
        } finally {
            setIsRejecting(false);
            setProcessingId(null);
        }
    }, [onSuccess, onError]);

    const sendPaymentReminder = useCallback(async (registrationId: number, tournamentId: number) => {
        setIsSendingEmail(true);
        setProcessingId(registrationId);
        try {
            await axiosInstance.post('/api/mail/payment-reminder', {
                tournamentRegistrationId: registrationId,
                tournamentId: tournamentId
            });
            toast.success("Email nhắc nhở đã được gửi đến tất cả thành viên trong đội!");
            onSuccess?.();
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || "Có lỗi xảy ra khi gửi email!";
            toast.error(errorMessage);
            onError?.(error);
        } finally {
            setIsSendingEmail(false);
            setProcessingId(null);
        }
    }, [onSuccess, onError]);

    return {
        isDeleting,
        isApproving,
        isRejecting,
        isSendingEmail,
        processingId,
        deleteTournament,
        approveRegistration,
        rejectRegistration,
        sendPaymentReminder
    };
};
