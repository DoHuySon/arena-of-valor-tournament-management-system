import React, { useState, useEffect, useMemo } from 'react';
import adminService from '../services/adminService';
import { formatDate } from '../utils/dateUtils';
import TournamentDetailModal from '../components/TournamentDetailModal';

// Hàm tính số cảnh báo cho tournament
const calculateWarnings = (tournament: any): number => {
    let warningCount = 0;

    // 1. Kiểm tra các ngày
    const dates = [
        tournament.registrationOpenDate,
        tournament.publishDate,
        tournament.registrationOpenDate,
        tournament.registrationCloseDate,
        tournament.endDate
    ].filter(d => d); // Lọc bỏ null/undefined

    for (let i = 0; i < dates.length - 1; i++) {
        const date1 = new Date(dates[i]);
        const date2 = new Date(dates[i + 1]);
        const diffInDays = Math.abs((date2.getTime() - date1.getTime()) / (1000 * 60 * 60 * 24));

        if (diffInDays < 5) {
            warningCount++;
        }
    }

    // 2. Kiểm tra số đội tham gia
    if (tournament.numberOfTeam && tournament.numberOfTeam < 4) {
        warningCount++;
    }

    // 3. Kiểm tra giải thưởng
    if (!tournament.prizes || tournament.prizes.length <= 1) {
        warningCount++;
    }

    // 4. Kiểm tra mô tả
    if (!tournament.description || tournament.description.length < 200) {
        warningCount++;
    }

    // 5. Kiểm tra banner (ảnh bìa)
    if (!tournament.bannerUrl || tournament.bannerUrl.trim() === '') {
        warningCount++;
    }

    // 6. Kiểm tra địa điểm thi đấu
    if (!tournament.competitionLocation || tournament.competitionLocation.trim() === '') {
        warningCount++;
    }

    // 7. Kiểm tra đơn vị tổ chức
    if (!tournament.organizationUnit || tournament.organizationUnit.trim() === '') {
        warningCount++;
    }

    // 8. Kiểm tra thời gian biểu (timelines)
    if (!tournament.timelines || tournament.timelines.length === 0) {
        warningCount++;
    }

    // 9. Kiểm tra quy định (regulations)
    if (!tournament.regulations || tournament.regulations.length === 0) {
        warningCount++;
    }

    // 10. Kiểm tra luật giải đấu (tournamentRules)
    if (!tournament.tournamentRules || tournament.tournamentRules.length === 0) {
        warningCount++;
    }

    // 11. Kiểm tra mùa giải (season)
    if (!tournament.season || !tournament.seasonId) {
        warningCount++;
    }

    // 12. Kiểm tra lệ phí đăng ký hợp lý
    if (tournament.registrationFee && tournament.registrationFee < 0) {
        warningCount++;
    }

    // 13. Kiểm tra số đội đã đăng ký không vượt quá giới hạn
    if (tournament.registeredTeamsCount > tournament.numberOfTeam) {
        warningCount++;
    }

    // 14. Kiểm tra ngày bắt đầu phải sau ngày hiện tại
    if (tournament.registrationOpenDate) {
        const startDate = new Date(tournament.registrationOpenDate);
        const now = new Date();
        if (startDate < now) {
            warningCount++;
        }
    }

    // 15. Kiểm tra giải thưởng có rank hợp lệ
    if (tournament.prizes && tournament.prizes.length > 0) {
        const hasInvalidRank = tournament.prizes.some((p: any) => !p.rank || p.rank < 1);
        if (hasInvalidRank) {
            warningCount++;
        }
    }

    return warningCount;
};

const ListPendingApproval: React.FC = () => {
    const [tournaments, setTournaments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedTournamentId, setSelectedTournamentId] = useState<number | null>(null);
    //const [filterStatus, setFilterStatus] = useState('');
    const [filterCreator, setFilterCreator] = useState('');
    const [filterId, setFilterId] = useState('');
    const [sortByDate, setSortByDate] = useState<'desc' | 'asc'>('desc');

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const data = await adminService.getPendingTournaments();
                setTournaments(data);
            } catch (err: any) {
                setError('Không thể tải danh sách giải đấu');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const filteredTournaments = useMemo(() => {
        let result = [...tournaments];

        if (filterId.trim()) {
            result = result.filter(t =>
                t.id.toString().includes(filterId.trim())
            );
        }

        if (filterCreator.trim()) {
            result = result.filter(t =>
                t.creatorName?.toLowerCase().includes(filterCreator.toLowerCase()) ||
                t.creatorEmail?.toLowerCase().includes(filterCreator.toLowerCase())
            );
        }

        result.sort((a, b) => {
            const dateA = a.requestDate ? new Date(a.requestDate).getTime() : 0;
            const dateB = b.requestDate ? new Date(b.requestDate).getTime() : 0;

            if (dateA === 0 && dateB === 0) {
                return sortByDate === 'desc' ? b.id - a.id : a.id - b.id;
            }

            if (dateA === 0) return 1;
            if (dateB === 0) return -1;

            return sortByDate === 'desc' ? dateB - dateA : dateA - dateB;
        });

        return result;
    }, [tournaments, filterCreator, filterId, sortByDate]);


    const getWarningColor = (count: number) => {
        if (count === 0) return 'bg-green-100 text-green-800';
        if (count <= 2) return 'bg-yellow-100 text-yellow-800';
        return 'bg-red-100 text-red-800';
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="text-lg">Đang tải danh sách giải đấu...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center text-red-600 p-8">
                <p>{error}</p>
                <button
                    onClick={() => window.location.reload()}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                    Thử lại
                </button>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-6 max-w-7xl">
            {/* Bộ lọc */}
            <div className="bg-white p-5 rounded-lg shadow-md mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Người tạo
                    </label>
                    <input
                        type="text"
                        placeholder="Tìm theo tên hoặc email..."
                        value={filterCreator}
                        onChange={(e) => setFilterCreator(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        ID giải đấu
                    </label>
                    <input
                        type="text"
                        placeholder="Nhập ID..."
                        value={filterId}
                        onChange={(e) => setFilterId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Sắp xếp theo ngày gửi
                    </label>
                    <select
                        value={sortByDate}
                        onChange={(e) => setSortByDate(e.target.value as 'desc' | 'asc')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                        <option value="desc">Mới nhất</option>
                        <option value="asc">Cũ nhất</option>
                    </select>
                </div>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            ID
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Tên giải đấu
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Người tạo
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Ngày gửi
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Trạng thái
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Lưu ý
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Hành động
                        </th>
                    </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                    {filteredTournaments.length === 0 ? (
                        <tr>
                            <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                                Không tìm thấy giải đấu nào phù hợp
                            </td>
                        </tr>
                    ) : (
                        filteredTournaments.map((t) => {
                            const warningCount = calculateWarnings(t);
                            return (
                                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {t.id}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                                        {t.title}
                                    </td>
                                    <td className="px-6 py-4 text-sm font-medium text-gray-700">
                                        {t.creatorName || '—'}
                                    </td>
                                    <td className="px-6 py-4 text-xs text-gray-500">
                                        {t.creatorEmail || '—'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {formatDate(t.requestDate)}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className="inline-flex px-2.5 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                            {t.status === 'PENDING_APPROVAL' ? 'Chờ duyệt' : t.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <span
                                            className={`inline-flex items-center justify-center w-14 h-8 text-sm font-bold rounded-full ${getWarningColor(warningCount)}`}
                                            title={`${warningCount} lưu ý`}
                                        >
                                            {warningCount} lưu ý
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <button
                                            onClick={() => setSelectedTournamentId(t.id)}
                                            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition"
                                        >
                                            Xem chi tiết
                                        </button>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                    </tbody>
                </table>
            </div>

            {/* Tổng kết */}
            <div className="mt-4 text-sm text-gray-600">
                Hiển thị <strong>{filteredTournaments.length}</strong> giải đấu
            </div>

            {/* POPUP */}
            <TournamentDetailModal
                tournamentId={selectedTournamentId!}
                isOpen={!!selectedTournamentId}
                onClose={() => setSelectedTournamentId(null)}
            />
        </div>
    );
};

export default ListPendingApproval;