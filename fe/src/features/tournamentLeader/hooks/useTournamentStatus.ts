import { useMemo } from 'react';

export interface StatusConfig {
    title: string;
    color: string;
    badgeColor: string;
    borderColor: string;
}

export const statusConfig: Record<string, StatusConfig> = {
    PLANNING: {
        title: 'Lên lịch',
        color: 'text-yellow-700',
        badgeColor: 'bg-yellow-100 text-yellow-800',
        borderColor: 'border-yellow-400'
    },
    UPCOMING: {
        title: 'Sắp mở đăng ký',
        color: 'text-blue-700',
        badgeColor: 'bg-blue-100 text-blue-800',
        borderColor: 'border-blue-400'
    },
    REGISTRATION_OPEN: {
        title: 'Đang mở đăng ký',
        color: 'text-green-700',
        badgeColor: 'bg-green-100 text-green-800',
        borderColor: 'border-green-400'
    },
    REGISTRATION_CLOSE: {
        title: 'Đã đóng đăng ký',
        color: 'text-orange-700',
        badgeColor: 'bg-orange-100 text-orange-800',
        borderColor: 'border-orange-400'
    },
    ONGOING: {
        title: 'Đang thi đấu',
        color: 'text-purple-700',
        badgeColor: 'bg-purple-100 text-purple-800',
        borderColor: 'border-purple-400'
    },
    FINISHED: {
        title: 'Kết thúc',
        color: 'text-gray-700',
        badgeColor: 'bg-gray-100 text-gray-800',
        borderColor: 'border-gray-400'
    },
    CANCELLED: {
        title: 'Đã hủy',
        color: 'text-red-700',
        badgeColor: 'bg-red-100 text-red-800',
        borderColor: 'border-red-400'
    }
};

interface UseTournamentStatusReturn {
    getStatusConfig: (status: string) => StatusConfig | undefined;
    getStatusText: (status: string) => string;
    getStatusColor: (status: string) => string;
    getStatusBadge: (status: string) => string;
    getStatusBorder: (status: string) => string;
    getAllStatuses: () => Array<{ value: string; label: string }>;
}

export const useTournamentStatus = (): UseTournamentStatusReturn => {
    const getStatusConfig = (status: string): StatusConfig | undefined => {
        return statusConfig[status];
    };

    const getStatusText = (status: string): string => {
        return statusConfig[status]?.title || status;
    };

    const getStatusColor = (status: string): string => {
        return statusConfig[status]?.color || 'text-gray-700';
    };

    const getStatusBadge = (status: string): string => {
        return statusConfig[status]?.badgeColor || 'bg-gray-100 text-gray-800';
    };

    const getStatusBorder = (status: string): string => {
        return statusConfig[status]?.borderColor || 'border-gray-400';
    };

    const getAllStatuses = useMemo(() => {
        return () => Object.entries(statusConfig).map(([value, config]) => ({
            value,
            label: config.title
        }));
    }, []);

    return {
        getStatusConfig,
        getStatusText,
        getStatusColor,
        getStatusBadge,
        getStatusBorder,
        getAllStatuses
    };
};
