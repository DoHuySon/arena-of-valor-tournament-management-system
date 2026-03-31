// Utility functions for date handling in tournament management

/**
 * Format date to display (dd/mm/yyyy) without time
 */
export const formatDateForDisplay = (dateString: string | undefined): string => {
    if (!dateString) return "";
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN');
    } catch {
        return "";
    }
};

/**
 * Format date to YYYY-MM-DD for date input (without time)
 */
export const formatDateForInput = (dateString: string | undefined): string => {
    if (!dateString) return "";
    try {
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    } catch {
        return "";
    }
};

/**
 * Convert date input to YYYY-MM-DD format for LocalDate fields in backend
 * Use this for: ongoingStartDate, endDate
 */
export const formatDateForAPI = (dateString: string | undefined, _isEndDate: boolean = false): string | undefined => {
    if (!dateString) return undefined;
    try {
        // Extract YYYY-MM-DD from date string
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    } catch {
        return undefined;
    }
};

/**
 * Convert date input to LocalDateTime format for backend (YYYY-MM-DDTHH:mm:ss)
 * Use this for: publishDate, registrationOpenDate, registrationCloseDate, timeline dates
 */
export const formatDateTimeForAPI = (dateString: string | undefined, isEndDate: boolean = false): string | undefined => {
    if (!dateString) return undefined;
    try {
        const date = new Date(dateString);

        if (isEndDate) {
            // Set time to 23:59:59 for end dates
            date.setHours(23, 59, 59, 0);
        } else {
            // Set time to 00:00:00 for start dates
            date.setHours(0, 0, 0, 0);
        }

        // Format as YYYY-MM-DDTHH:mm:ss (without timezone)
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');

        return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
    } catch {
        return undefined;
    }
};

/**
 * Get today's date in YYYY-MM-DD format
 */
export const getTodayDate = (): string => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};
