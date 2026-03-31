import React from 'react';

interface Tournament {
    id: number;
    title: string;
    description?: string;
    bannerUrl?: string;
    startDate: string;
    endDate: string;
    status: string;
    organizationUnit: string;
    numberOfTeam: number;
    registeredTeamsCount?: number;
    competitionLocation?: string;
    registrationFee?: number;
    requestDate?: string;
}

interface HistoryData {
    participations: any[];
    organized: Tournament[];
}

interface HistoryViewProps {
    type: 'PARTICIPATION' | 'ORGANIZED';
    history: HistoryData;
    loading: boolean;
    REGISTRATION_STATUS: any;
}

const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
};

const statusColors: Record<string, string> = {
    REGISTRATION_OPEN: 'bg-green-100 text-green-700',
    REGISTRATION_CLOSE: 'bg-yellow-100 text-yellow-700',
    ONGOING: 'bg-blue-100 text-blue-700', // Đang thi đấu
    FINISHED: 'bg-gray-100 text-gray-700',
    CANCELLED: 'bg-red-100 text-red-700',
    PLANNING: 'bg-purple-100 text-purple-700',
    UPCOMING: 'bg-indigo-100 text-indigo-700',
};

export const HistoryView: React.FC<HistoryViewProps> = ({ type, history, loading }) => {
    if (loading) {
        return (
            <div className="text-center py-12 text-gray-500">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                <p className="mt-3">Đang tải lịch sử...</p>
            </div>
        );
    }

    const data = type === 'PARTICIPATION' ? history.participations : history.organized;

    if (!data || data.length === 0) {
        return (
            <div className="text-center py-16 bg-gray-50 rounded-xl">
                <p className="text-lg text-gray-500 font-medium">
                    Người dùng này chưa {type === 'PARTICIPATION' ? 'tham gia' : 'tổ chức'} giải đấu nào.
                </p>
            </div>
        );
    }

    if (type === 'ORGANIZED') {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {data.map((t: Tournament) => (
                    <div
                        key={t.id}
                        className="border border-gray-200 rounded-xl overflow-hidden shadow hover:shadow-lg transition-all bg-white"
                    >
                        {/* Banner */}
                        {t.bannerUrl ? (
                            <img
                                src={t.bannerUrl}
                                alt={t.title}
                                className="w-full h-48 object-cover"
                                loading="lazy"
                            />
                        ) : (
                            <div className="bg-gradient-to-br from-gray-200 to-gray-300 h-48 flex items-center justify-center">
                                <span className="text-gray-500 font-medium">Không có ảnh bìa</span>
                            </div>
                        )}

                        {/* Nội dung */}
                        <div className="p-5">
                            <h3 className="font-bold text-xl text-indigo-700 line-clamp-2 mb-2">
                                {t.title}
                            </h3>

                            {t.description && (
                                <p className="text-sm text-gray-600 line-clamp-3 mb-4">
                                    {t.description}
                                </p>
                            )}

                            <div className="space-y-2 text-sm text-gray-700">
                                <p><strong>Tổ chức:</strong> {t.organizationUnit}</p>
                                <p>
                                    <strong>Thời gian:</strong> {formatDate(t.startDate)} → {formatDate(t.endDate)}
                                </p>
                                <p>
                                    <strong>Số đội:</strong>{' '}
                                    <span className="font-medium">
                                        {t.registeredTeamsCount || 0} / {t.numberOfTeam}
                                    </span>
                                </p>
                                {t.competitionLocation && (
                                    <p><strong>Địa điểm:</strong> {t.competitionLocation}</p>
                                )}
                                {t.registrationFee !== undefined && t.registrationFee > 0 && (
                                    <p>
                                        <strong>Phí đăng ký:</strong>{' '}
                                        <span className="font-semibold text-green-600">
                                            {t.registrationFee.toLocaleString('vi-VN')}₫
                                        </span>
                                    </p>
                                )}
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                                <span
                                    className={`px-4 py-2 rounded-full text-xs font-bold ${
                                        statusColors[t.status] || 'bg-gray-100 text-gray-700'
                                    }`}
                                >
                                    {t.status.replace(/_/g, ' ')}
                                </span>

                                {t.requestDate && (
                                    <span className="text-xs text-gray-500">
                                        Tạo ngày: {formatDate(t.requestDate.split('T')[0])}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }
    // ==================== LỊCH SỬ THAM GIA (PARTICIPATION) ====================
    if (type === 'PARTICIPATION') {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {data.map((item: any) => (
                    <div
                        key={item.registrationId}
                        className="border border-gray-200 rounded-xl overflow-hidden shadow hover:shadow-lg transition-all bg-white"
                    >
                        {/* Banner giải đấu */}
                        {item.tournamentBanner ? (
                            <img
                                src={item.tournamentBanner}
                                alt={item.tournamentTitle}
                                className="w-full h-48 object-cover"
                                loading="lazy"
                            />
                        ) : (
                            <div className="bg-gradient-to-br from-gray-200 to-gray-300 h-48 flex items-center justify-center">
                                <span className="text-gray-500 font-medium">Không có ảnh bìa</span>
                            </div>
                        )}

                        <div className="p-5">
                            <h3 className="font-bold text-xl text-indigo-700 line-clamp-2 mb-2">
                                {item.tournamentTitle}
                            </h3>

                            <div className="space-y-2 text-sm text-gray-700">
                                <p>
                                    <strong>Đội tham gia:</strong>{' '}
                                    <span className="font-semibold text-purple-600">
                                        {item.teamName}
                                    </span>
                                </p>
                                <p>
                                    <strong>Thời gian:</strong> {formatDate(item.tournamentStartDate)} →{' '}
                                    {formatDate(item.tournamentEndDate)}
                                </p>
                                <p>
                                    <strong>Phí đăng ký:</strong>{' '}
                                    <span className="font-semibold text-green-600">
                                        {item.registrationFee?.toLocaleString('vi-VN') || 0}₫
                                    </span>
                                </p>
                                <p>
                                    <strong>Số thành viên:</strong> {item.rosterCount || 0} người
                                </p>
                                <p>
                                    <strong>Trạng thái ĐK:</strong>{' '}
                                    <span
                                        className={`ml-2 px-3 py-1 rounded-full text-xs font-bold ${
                                            item.registrationStatus === 'CONFIRMED'
                                                ? 'bg-green-100 text-green-700'
                                                : item.registrationStatus === 'PENDING'
                                                    ? 'bg-yellow-100 text-yellow-700'
                                                    : 'bg-red-100 text-red-700'
                                        }`}
                                    >
                                        {item.registrationStatus === 'CONFIRMED'
                                            ? 'ĐÃ XÁC NHẬN'
                                            : item.registrationStatus === 'PENDING'
                                                ? 'CHỜ DUYỆT'
                                                : 'BỊ TỪ CHỐI'}
                                    </span>
                                </p>
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                                <span
                                    className={`px-4 py-2 rounded-full text-xs font-bold ${
                                        statusColors[item.tournamentStatus] || 'bg-gray-100 text-gray-700'
                                    }`}
                                >
                                    {item.tournamentStatus.replace(/_/g, ' ')}
                                </span>

                                <span className="text-xs text-gray-500">
                                    Đăng ký: {item.registrationDate ? formatDate(item.registrationDate.split('T')[0]) : '—'}
                                </span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }
    return (
        <div className="text-center py-16 bg-gray-50 rounded-xl">
            <p className="text-lg text-gray-500">
                Chưa có dữ liệu tham gia giải đấu
            </p>
        </div>
    );
};