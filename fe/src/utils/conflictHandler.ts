import { toast } from 'react-toastify';

/**
 * Kiểm tra xem error có phải HTTP 409 Conflict không
 */
export const isConflictError = (error: any): boolean => {
    return error?.response?.status === 409;
};

/**
 * Xử lý conflict error: hiển thị toast và tự động refresh data
 * @param error - Error object từ API call
 * @param refreshFn - Function để refresh data (ví dụ: reload match detail)
 */
export const handleConflict = async (
    error: any,
    refreshFn: () => Promise<void>
): Promise<void> => {
    if (isConflictError(error)) {
        const message = error?.response?.data?.message || 
            "Trận đấu đã được cập nhật. Vui lòng refresh trang để xem thay đổi mới nhất.";
        toast.warning(message);
        await refreshFn();
    }
};

/**
 * Wrapper function để wrap API call với conflict handling
 * @param apiCall - Function thực hiện API call
 * @param refreshFn - Function để refresh data khi có conflict
 * @returns Result từ API call hoặc refreshed data
 */
export const withConflictHandler = async <T>(
    apiCall: () => Promise<T>,
    refreshFn: () => Promise<T>
): Promise<T> => {
    try {
        return await apiCall();
    } catch (error: any) {
        if (isConflictError(error)) {
            const message = error?.response?.data?.message || 
                "Trận đấu đã được cập nhật. Đã tự động làm mới dữ liệu.";
            toast.warning(message);
            return await refreshFn();
        }
        throw error;
    }
};

