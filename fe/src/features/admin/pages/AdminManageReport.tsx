import { useState, useEffect, useMemo } from 'react';
import adminService from '../services/adminService';
import BugReportDetailModal from '../components/BugReportDetailModal';

interface BugReportDTO {
    id: number;
    title: string;
    content: string;
    imageUrl: string | null;
    createdAt: string;
    createdBy: number;
    isResponded?: boolean;
    responseContent?: string | null;
    respondedAt?: string | null;
}

export default function BugReportManager() {
    const [allReports, setAllReports] = useState<BugReportDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedReport, setSelectedReport] = useState<BugReportDTO | null>(null);
    const [userNames, setUserNames] = useState<Record<number, string>>({});

    const [searchName, setSearchName] = useState('');
    const [sortOrder, setSortOrder] = useState<'DESC' | 'ASC'>('DESC');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [activeTab, setActiveTab] = useState<'PENDING' | 'RESPONDED'>('PENDING');

    useEffect(() => {
        const loadAllReports = async () => {
            try {
                setLoading(true);
                setError(null);
                let page = 0;
                let allData: BugReportDTO[] = [];
                let hasMore = true;

                while (hasMore) {
                    const response = await adminService.getAllBugReports(page, 50);
                    allData = [...allData, ...response.content];
                    hasMore = !response.last;
                    page++;
                }

                setAllReports(allData);

                const uniqueUserIds = [...new Set(allData.map(r => r.createdBy))];
                const names: Record<number, string> = {};

                await Promise.all(
                    uniqueUserIds.map(async (userId) => {
                        try {
                            const userInfo = await adminService.getUserInfo(userId);
                            names[userId] = userInfo?.name || `User #${userId}`;
                        } catch {
                            names[userId] = `User #${userId}`;
                        }
                    })
                );

                setUserNames(names);
            } catch (err) {
                setError('Không thể tải danh sách báo cáo. Vui lòng thử lại sau.');
            } finally {
                setLoading(false);
            }
        };

        loadAllReports();
    }, []);

    const filteredAndSortedReports = useMemo(() => {
        let result = [...allReports];

        if (searchName.trim()) {
            const lowerSearch = searchName.toLowerCase();
            result = result.filter(report => {
                const userName = userNames[report.createdBy]?.toLowerCase() || '';
                return userName.includes(lowerSearch);
            });
        }

        if (dateFrom) {
            const from = new Date(dateFrom);
            result = result.filter(r => new Date(r.createdAt) >= from);
        }
        if (dateTo) {
            const to = new Date(dateTo);
            to.setHours(23, 59, 59, 999);
            result = result.filter(r => new Date(r.createdAt) <= to);
        }

        result.sort((a, b) => {
            const dateA = new Date(a.createdAt).getTime();
            const dateB = new Date(b.createdAt).getTime();
            return sortOrder === 'DESC' ? dateB - dateA : dateA - dateB;
        });

        return result;
    }, [allReports, userNames, searchName, dateFrom, dateTo, sortOrder]);

    const pendingReports = filteredAndSortedReports.filter(r => !r.isResponded);
    const respondedReports = filteredAndSortedReports.filter(r => r.isResponded);

    const currentReports = activeTab === 'PENDING' ? pendingReports : respondedReports;

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const clearFilters = () => {
        setSearchName('');
        setDateFrom('');
        setDateTo('');
        setSortOrder('DESC');
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center transition-colors duration-200">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 dark:border-indigo-400 mx-auto"></div>
                    <p className="mt-4 text-gray-600 dark:text-gray-400">Đang tải dữ liệu...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4 transition-colors duration-200">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-md w-full text-center">
                    <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="bg-indigo-600 dark:bg-indigo-700 text-white py-2 px-6 rounded-lg hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-colors"
                    >
                        Thử lại
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4 transition-colors duration-200">
            <div className="max-w-7xl mx-auto bg-white dark:bg-gray-800 rounded-xl shadow-2xl overflow-hidden">

                {/* Header + Tabs */}
                <div className="p-6 md:p-8 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6">
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                            Quản lý báo cáo lỗi
                            <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-3">
                                ({filteredAndSortedReports.length} báo cáo)
                            </span>
                        </h2>
                    </div>

                    {/* Tabs */}
                    <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6">
                        <button
                            onClick={() => setActiveTab('PENDING')}
                            className={`px-6 py-3 text-sm font-semibold transition-colors relative ${
                                activeTab === 'PENDING'
                                    ? 'text-red-700 dark:text-red-400 border-b-2 border-red-600 dark:border-red-400'
                                    : 'text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400'
                            }`}
                        >
                            Cần hỗ trợ
                            <span className="ml-2 px-2.5 py-0.5 text-xs font-bold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-full">
                                {pendingReports.length}
                            </span>
                        </button>
                        <button
                            onClick={() => setActiveTab('RESPONDED')}
                            className={`px-6 py-3 text-sm font-semibold transition-colors relative ${
                                activeTab === 'RESPONDED'
                                    ? 'text-green-700 dark:text-green-400 border-b-2 border-green-600 dark:border-green-400'
                                    : 'text-gray-600 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400'
                            }`}
                        >
                            Đã phản hồi
                            <span className="ml-2 px-2.5 py-0.5 text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full">
                                {respondedReports.length}
                            </span>
                        </button>
                    </div>

                    {/* Bộ lọc */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <input
                            type="text"
                            value={searchName}
                            onChange={(e) => setSearchName(e.target.value)}
                            placeholder="Tìm theo tên người gửi..."
                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                        />
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        />
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        />
                        <select
                            value={sortOrder}
                            onChange={(e) => setSortOrder(e.target.value as 'DESC' | 'ASC')}
                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        >
                            <option value="DESC">Mới nhất trước</option>
                            <option value="ASC">Cũ nhất trước</option>
                        </select>
                    </div>
                    {(searchName || dateFrom || dateTo) && (
                        <button
                            onClick={clearFilters}
                            className="mt-3 text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                            Xóa bộ lọc
                        </button>
                    )}
                </div>

                {/* Bảng dữ liệu */}
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Tiêu đề</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Người gửi</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                {activeTab === 'PENDING' ? 'Thời gian gửi' : 'Thời gian gửi'}
                            </th>
                            {activeTab === 'RESPONDED' && (
                                <>
                                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Thời gian phản hồi</th>
                                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Nội dung phản hồi</th>
                                </>
                            )}
                            <th className="px-6 py-4 text-center text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">Thao tác</th>
                        </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {currentReports.length === 0 ? (
                            <tr>
                                <td colSpan={activeTab === 'PENDING' ? 4 : 6} className="text-center py-16 text-gray-500 dark:text-gray-400 text-lg">
                                    {activeTab === 'PENDING'
                                        ? 'Không có báo cáo nào cần hỗ trợ'
                                        : 'Chưa có báo cáo nào được phản hồi'}
                                </td>
                            </tr>
                        ) : (
                            currentReports.map((report) => (
                                <tr
                                    key={report.id}
                                    className="hover:bg-indigo-50 dark:hover:bg-gray-700/50 transition duration-150 cursor-pointer"
                                    onClick={() => setSelectedReport(report)}
                                >
                                    <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white max-w-xs truncate" title={report.title}>
                                        {report.title}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                                        {userNames[report.createdBy] || `User #${report.createdBy}`}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">{formatDate(report.createdAt)}</td>
                                    {activeTab === 'RESPONDED' && (
                                        <>
                                            <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                                                {report.respondedAt ? formatDate(report.respondedAt) : '-'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300 max-w-md truncate" title={report.responseContent || ''}>
                                                {report.responseContent || '-'}
                                            </td>
                                        </>
                                    )}
                                    <td className="px-6 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                                        <button
                                            onClick={() => setSelectedReport(report)}
                                            className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 font-semibold text-sm"
                                        >
                                            Xem chi tiết
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal chi tiết */}
            {selectedReport && (
                <BugReportDetailModal
                    report={selectedReport}
                    userName={userNames[selectedReport.createdBy] || `User #${selectedReport.createdBy}`}
                    onClose={() => setSelectedReport(null)}
                />
            )}
        </div>
    );
}