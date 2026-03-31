import { useEffect, useState } from 'react';
import { BsCalendar, BsCheckCircle, BsTrophy, BsX, BsExclamationTriangle } from 'react-icons/bs';
import adminService from '../services/adminService';
import { formatDate } from '../utils/dateUtils';

interface TournamentPrize {
    id?: number;
    rank: number;
    prizeName: string;
    amount: number;
    description?: string;
}

interface TournamentRegulation {
    id?: number;
    ruleTitle: string;
    ruleContent: string;
}

interface TournamentRule {
    id?: number;
    ruleKey: string;
    ruleType: string;
    value: string;
    description?: string;
    isRequired: boolean;
}

interface TournamentTimeline {
    id?: number;
    title: string;
    startDate: string;
    endDate: string;
}

interface Tournament {
    id: number;
    title: string;
    description: string;
    bannerUrl: string;
    endDate: string;
    publishDate?: string;
    registrationOpenDate?: string;
    registrationCloseDate?: string;
    organizationUnit: string;
    numberOfTeam: number;
    registeredTeamsCount?: number;
    competitionLocation: string;
    registrationFee?: number;
    status: 'PENDING_APPROVAL'|'CANCELLED'|'PLANNING'|'UPCOMING' | 'REGISTRATION_OPEN' | 'REGISTRATION_CLOSE' | 'ONGOING' | 'FINISHED'|'REJECT';
    prizes?: TournamentPrize[];
    regulations?: TournamentRegulation[];
    tournamentRules?: TournamentRule[];
    timelines?: TournamentTimeline[];
    reason?: string;
    season?: any;
    seasonId?: number;
}

interface TournamentDetailModalProps {
    tournamentId: number;
    isOpen: boolean;
    onClose: () => void;
}

interface Warning {
    type: 'error' | 'warning' | 'info';
    message: string;
}

// Hàm tính toán các cảnh báo
const calculateWarnings = (tournament: Tournament): Warning[] => {
    const warnings: Warning[] = [];

    // 1. Kiểm tra các ngày
    const dates = [
        { date: tournament.registrationOpenDate, name: 'Ngày mở đăng ký' },
        { date: tournament.publishDate, name: 'Ngày công bố' },
        { date: tournament.registrationOpenDate, name: 'Ngày mở đăng ký' },
        { date: tournament.registrationCloseDate, name: 'Ngày đóng đăng ký' },
        { date: tournament.endDate, name: 'Ngày kết thúc' }
    ].filter(d => d.date);

    for (let i = 0; i < dates.length - 1; i++) {
        const date1 = new Date(dates[i].date!);
        const date2 = new Date(dates[i + 1].date!);
        const diffInDays = Math.abs((date2.getTime() - date1.getTime()) / (1000 * 60 * 60 * 24));

        if (diffInDays < 5) {
            warnings.push({
                type: 'warning',
                message: `${dates[i].name} và ${dates[i + 1].name} cách nhau < 5 ngày (${Math.round(diffInDays)} ngày)`
            });
        }
    }

    // 2. Kiểm tra số đội tham gia
    if (tournament.numberOfTeam < 4) {
        warnings.push({
            type: 'error',
            message: `Số đội tham gia quá ít (${tournament.numberOfTeam} đội, tối thiểu 4 đội)`
        });
    }

    // 3. Kiểm tra giải thưởng
    if (!tournament.prizes || tournament.prizes.length === 0) {
        warnings.push({
            type: 'error',
            message: 'Chưa có giải thưởng nào'
        });
    } else if (tournament.prizes.length === 1) {
        warnings.push({
            type: 'warning',
            message: 'Chỉ có 1 giải thưởng (nên có ít nhất 2 giải)'
        });
    }

    // 4. Kiểm tra mô tả
    if (!tournament.description || tournament.description.length < 200) {
        warnings.push({
            type: 'warning',
            message: `Mô tả quá ngắn (${tournament.description?.length || 0} ký tự, tối thiểu 200 ký tự)`
        });
    }

    // 5. Kiểm tra banner
    if (!tournament.bannerUrl || tournament.bannerUrl.trim() === '') {
        warnings.push({
            type: 'error',
            message: 'Thiếu ảnh banner'
        });
    }

    // 6. Kiểm tra địa điểm
    if (!tournament.competitionLocation || tournament.competitionLocation.trim() === '') {
        warnings.push({
            type: 'error',
            message: 'Chưa có địa điểm thi đấu'
        });
    }

    // 7. Kiểm tra đơn vị tổ chức
    if (!tournament.organizationUnit || tournament.organizationUnit.trim() === '') {
        warnings.push({
            type: 'error',
            message: 'Chưa có đơn vị tổ chức'
        });
    }

    // 8. Kiểm tra thời gian biểu
    if (!tournament.timelines || tournament.timelines.length === 0) {
        warnings.push({
            type: 'warning',
            message: 'Chưa có lịch trình chi tiết'
        });
    }

    // 9. Kiểm tra quy định
    if (!tournament.regulations || tournament.regulations.length === 0) {
        warnings.push({
            type: 'warning',
            message: 'Chưa có quy định'
        });
    }

    // 10. Kiểm tra luật giải đấu
    if (!tournament.tournamentRules || tournament.tournamentRules.length === 0) {
        warnings.push({
            type: 'warning',
            message: 'Chưa có luật giải đấu'
        });
    }

    // 11. Kiểm tra mùa giải
    if (!tournament.season || !tournament.seasonId) {
        warnings.push({
            type: 'info',
            message: 'Chưa chọn mùa giải'
        });
    }

    // 12. Kiểm tra lệ phí
    if (tournament.registrationFee && tournament.registrationFee < 0) {
        warnings.push({
            type: 'error',
            message: 'Lệ phí đăng ký không hợp lệ (số âm)'
        });
    }

    // 13. Kiểm tra số đội đăng ký
    if (tournament.registeredTeamsCount && tournament.registeredTeamsCount > tournament.numberOfTeam) {
        warnings.push({
            type: 'error',
            message: `Số đội đã đăng ký (${tournament.registeredTeamsCount}) vượt quá giới hạn (${tournament.numberOfTeam})`
        });
    }

    // 14. Kiểm tra ngày bắt đầu
    if (tournament.registrationOpenDate) {
        const startDate = new Date(tournament.registrationOpenDate);
        const now = new Date();
        if (startDate < now) {
            warnings.push({
                type: 'error',
                message: 'Ngày bắt đầu đã qua'
            });
        }
    }

    // 15. Kiểm tra rank giải thưởng
    if (tournament.prizes && tournament.prizes.length > 0) {
        const hasInvalidRank = tournament.prizes.some(p => !p.rank || p.rank < 1);
        if (hasInvalidRank) {
            warnings.push({
                type: 'error',
                message: 'Có giải thưởng với rank không hợp lệ'
            });
        }
    }

    return warnings;
};

export default function TournamentDetailModal({ tournamentId, isOpen, onClose }: TournamentDetailModalProps) {
    const [tournament, setTournament] = useState<Tournament | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<'approve' | 'reject' | null>(null);
    const [actionMessage, setActionMessage] = useState<string | null>(null);
    const [showReasonModal, setShowReasonModal] = useState(false);
    const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
    const [reason, setReason] = useState('');

    const warnings = tournament ? calculateWarnings(tournament) : [];
    const errorCount = warnings.filter(w => w.type === 'error').length;
    const warningCount = warnings.filter(w => w.type === 'warning').length;
    const infoCount = warnings.filter(w => w.type === 'info').length;

    useEffect(() => {
        if (!isOpen || !tournamentId) return;

        const fetchData = async () => {
            setLoading(true);
            try {
                const data = await adminService.getTournamentDetail(tournamentId);
                setTournament(data);
            } catch (error) {
                console.error('Lỗi tải giải đấu:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [tournamentId, isOpen]);

    const handleApprove = () => {
        setActionType('approve');
        setReason('');
        setShowReasonModal(true);
    };

    const handleReject = () => {
        setActionType('reject');
        setReason('');
        setShowReasonModal(true);
    };

    const handleConfirmAction = async () => {
        if (!tournament || actionLoading) return;

        setActionLoading(actionType);
        setActionMessage(null);
        setShowReasonModal(false);

        try {
            const success = await adminService.updateTournamentStatus(
                tournament.id,
                actionType === 'approve' ? 'PLANNING' : 'REJECT',
                reason.trim() || undefined
            );

            if (success) {
                setActionMessage(
                    actionType === 'approve'
                        ? 'Đã chấp nhận giải đấu thành công!'
                        : 'Đã từ chối giải đấu thành công!'
                );
                const updated = await adminService.getTournamentDetail(tournament.id);
                setTournament(updated);
            }
        } catch (error: any) {
            setActionMessage(error.message || 'Lỗi khi xử lý.');
        } finally {
            setActionLoading(null);
            setTimeout(() => setActionMessage(null), 3000);
        }
    };

    if (!isOpen) return null;

    return (
        <>
            {/* MODAL CHÍNH */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                <div className="relative w-full max-w-7xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
                    {/* Close Button */}
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 z-10 p-2 bg-gray-100 hover:bg-gray-200 rounded-full transition"
                    >
                        <BsX className="w-6 h-6 text-gray-700" />
                    </button>

                    {loading ? (
                        <div className="flex items-center justify-center h-96">
                            <div className="text-gray-700 text-xl">Đang tải...</div>
                        </div>
                    ) : !tournament ? (
                        <div className="flex items-center justify-center h-96">
                            <div className="text-gray-700 text-xl">Không tìm thấy giải đấu</div>
                        </div>
                    ) : (
                        <>
                            {/* Banner */}
                            <div className="relative h-64 md:h-80 overflow-hidden rounded-t-2xl">
                                <img
                                    src={tournament.bannerUrl}
                                    alt={tournament.title}
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                                <div className="absolute bottom-6 left-6 right-6">
                                    <h1 className="text-3xl md:text-5xl font-black text-white mb-2">{tournament.title}</h1>
                                    <p className="text-lg text-white/90">
                                        {tournament.registrationOpenDate ? formatDate(tournament.registrationOpenDate) : 'N/A'} đến {formatDate(tournament.endDate)}
                                    </p>
                                </div>
                            </div>

                            {/* LÝ DO TỪ CHỐI TRƯỚC ĐÓ */}
                            {tournament.reason && tournament.status === 'REJECT' && (
                                <div className="p-6 bg-red-50 border-b border-red-200">
                                    <div className="max-w-4xl mx-auto">
                                        <h3 className="text-lg font-bold text-red-700 mb-2">Lý do từ chối</h3>
                                        <p className="text-red-600 text-sm">{tournament.reason}</p>
                                    </div>
                                </div>
                            )}

                            {/* NÚT HÀNH ĐỘNG */}
                            {tournament.status === 'PENDING_APPROVAL' && (
                                <div className="p-6 border-b border-gray-200 bg-gray-50">
                                    <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto sm:mx-0">
                                        <button
                                            onClick={handleApprove}
                                            disabled={actionLoading !== null}
                                            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-green-500/25 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed"
                                        >
                                            {actionLoading === 'approve' ? (
                                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            ) : (
                                                <BsCheckCircle className="w-5 h-5" />
                                            )}
                                            Chấp nhận
                                        </button>

                                        <button
                                            onClick={handleReject}
                                            disabled={actionLoading !== null}
                                            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-red-500/25 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed"
                                        >
                                            {actionLoading === 'reject' ? (
                                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            ) : (
                                                <BsX className="w-5 h-5" />
                                            )}
                                            Từ chối
                                        </button>
                                    </div>

                                    {actionMessage && (
                                        <div className={`mt-3 text-center text-sm font-medium transition-all duration-300 ${
                                            actionMessage.includes('thành công') ? 'text-green-600' : 'text-red-600'
                                        }`}>
                                            {actionMessage}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* NỘI DUNG CHÍNH */}
                            <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8 bg-gray-50">
                                {/* LEFT & CENTER: Thông tin giải đấu */}
                                <div className="lg:col-span-2 space-y-6">
                                    <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                                        <h2 className="text-xl font-bold text-gray-800 mb-4">I. THÔNG TIN CHUNG</h2>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                                <h3 className="text-gray-800 font-semibold text-sm mb-1">Đơn vị tổ chức</h3>
                                                <p className="text-gray-600 text-sm">{tournament.organizationUnit}</p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                                <h3 className="text-gray-800 font-semibold text-sm mb-1">Số đội</h3>
                                                <p className="text-gray-600 text-sm">{tournament.numberOfTeam} đội</p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                                <h3 className="text-gray-800 font-semibold text-sm mb-1">Địa điểm</h3>
                                                <p className="text-gray-600 text-sm">{tournament.competitionLocation}</p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                                                <h3 className="text-gray-800 font-semibold text-sm mb-1">Phí tham gia</h3>
                                                <p className="text-gray-600 text-sm">
                                                    {tournament.registrationFee ? `${tournament.registrationFee.toLocaleString()}đ` : 'Miễn phí'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {tournament.description && (
                                        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                                            <h2 className="text-xl font-bold text-gray-800 mb-4">II. GIỚI THIỆU</h2>
                                            <div
                                                className="text-gray-600 text-sm leading-relaxed prose max-w-none"
                                                dangerouslySetInnerHTML={{ __html: tournament.description }}
                                            />
                                        </div>
                                    )}

                                    {tournament.regulations && tournament.regulations.length > 0 && (
                                        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                                            <h2 className="text-xl font-bold text-gray-800 mb-4">III. LƯU Ý</h2>
                                            <ul className="space-y-2">
                                                {tournament.regulations.map((r, i) => (
                                                    <li key={i} className="flex gap-2 text-sm text-gray-600">
                                                        <span className="text-gray-800">•</span>
                                                        <span>
                                                            <strong>{r.ruleTitle}:</strong> {r.ruleContent}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {tournament.tournamentRules && tournament.tournamentRules.filter(r => r.isRequired).length > 0 && (
                                        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                                            <h2 className="text-xl font-bold text-gray-800 mb-4">IV. ĐIỀU LỆ</h2>
                                            <ul className="space-y-2">
                                                {tournament.tournamentRules
                                                    .filter(r => r.isRequired)
                                                    .map((r, i) => (
                                                        <li key={i} className="flex gap-2 text-sm text-gray-600">
                                                            <span className="text-gray-800">•</span>
                                                            <span>
                                                                <strong>{r.ruleKey}:</strong> {r.value} {r.description && `(${r.description})`}
                                                            </span>
                                                        </li>
                                                    ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>

                                {/* RIGHT: Cảnh báo + Cards */}
                                <div className="space-y-6">
                                    {/* CẢNH BÁO */}
                                    <div className="bg-white border-2 border-orange-300 rounded-2xl p-6 shadow-sm">
                                        <div className="flex items-center gap-3 mb-4">
                                            <BsExclamationTriangle className="text-2xl text-orange-500" />
                                            <h3 className="text-xl font-bold text-gray-800">Cảnh báo</h3>
                                        </div>

                                        {/* Tổng quan */}
                                        <div className="grid grid-cols-3 gap-2 mb-4">
                                            <div className="bg-red-50 border border-red-300 rounded-lg p-3 text-center">
                                                <div className="text-2xl font-bold text-red-600">{errorCount}</div>
                                                <div className="text-xs text-red-500">Lỗi</div>
                                            </div>
                                            <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-3 text-center">
                                                <div className="text-2xl font-bold text-yellow-600">{warningCount}</div>
                                                <div className="text-xs text-yellow-500">Cảnh báo</div>
                                            </div>
                                            <div className="bg-blue-50 border border-blue-300 rounded-lg p-3 text-center">
                                                <div className="text-2xl font-bold text-blue-600">{infoCount}</div>
                                                <div className="text-xs text-blue-500">Thông tin</div>
                                            </div>
                                        </div>

                                        {/* Chi tiết cảnh báo */}
                                        <div className="space-y-2 max-h-96 overflow-y-auto">
                                            {warnings.length === 0 ? (
                                                <div className="text-center py-4">
                                                    <BsCheckCircle className="text-4xl text-green-500 mx-auto mb-2" />
                                                    <p className="text-green-600 text-sm font-medium">Không có vấn đề nào!</p>
                                                </div>
                                            ) : (
                                                warnings.map((w, i) => (
                                                    <div
                                                        key={i}
                                                        className={`flex gap-2 p-3 rounded-lg text-xs border ${
                                                            w.type === 'error' ? 'bg-red-50 border-red-300' :
                                                                w.type === 'warning' ? 'bg-yellow-50 border-yellow-300' :
                                                                    'bg-blue-50 border-blue-300'
                                                        }`}
                                                    >
                                                        <BsExclamationTriangle className={`flex-shrink-0 mt-0.5 ${
                                                            w.type === 'error' ? 'text-red-500' :
                                                                w.type === 'warning' ? 'text-yellow-500' :
                                                                    'text-blue-500'
                                                        }`} />
                                                        <span className={
                                                            w.type === 'error' ? 'text-red-700' :
                                                                w.type === 'warning' ? 'text-yellow-700' :
                                                                    'text-blue-700'
                                                        }>
                                                            {w.message}
                                                        </span>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    {/* Giải thưởng */}
                                    {tournament.prizes && tournament.prizes.length > 0 && (
                                        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                                            <div className="flex items-center gap-3 mb-4">
                                                <BsTrophy className="text-2xl text-yellow-500" />
                                                <h3 className="text-xl font-bold text-gray-800">Giải thưởng</h3>
                                            </div>
                                            <div className="space-y-3">
                                                {tournament.prizes
                                                    .sort((a, b) => a.rank - b.rank)
                                                    .map((p, i) => (
                                                        <div key={i} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                                                            <div className="flex items-center gap-2">
                                                                <div className={`w-3 h-3 rounded-full ${
                                                                    p.rank === 1 ? 'bg-yellow-400' : p.rank === 2 ? 'bg-gray-400' : 'bg-orange-400'
                                                                }`} />
                                                                <span className="text-gray-800 text-sm font-medium">{p.prizeName}</span>
                                                            </div>
                                                            <span className="text-gray-800 font-semibold text-sm">
                                                                {(p.amount ?? 0).toLocaleString()}đ
                                                            </span>
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Lịch trình */}
                                    {tournament.timelines && tournament.timelines.length > 0 && (
                                        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                                            <div className="flex items-center gap-3 mb-4">
                                                <BsCalendar className="text-2xl text-purple-500" />
                                                <h3 className="text-xl font-bold text-gray-800">Lịch trình</h3>
                                            </div>
                                            <div className="space-y-4">
                                                {tournament.timelines.map((t, i) => {
                                                    const now = new Date();
                                                    const start = new Date(t.startDate);
                                                    const end = new Date(t.endDate);
                                                    const completed = now > end;
                                                    const ongoing = now >= start && now <= end;

                                                    return (
                                                        <div key={i} className="flex gap-3">
                                                            <div className="flex flex-col items-center">
                                                                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                                                    completed ? 'bg-green-500 border-green-500' :
                                                                        ongoing ? 'bg-yellow-500 border-yellow-500 animate-pulse' :
                                                                            'bg-white border-gray-400'
                                                                }`}>
                                                                    {completed && <BsCheckCircle className="w-3 h-3 text-white" />}
                                                                </div>
                                                                {i < tournament.timelines!.length - 1 && (
                                                                    <div className={`w-0.5 h-8 ${completed ? 'bg-green-500' : 'bg-gray-300'}`} />
                                                                )}
                                                            </div>
                                                            <div>
                                                                <h4 className={`font-semibold text-sm ${
                                                                    completed ? 'text-green-600' :
                                                                        ongoing ? 'text-yellow-600' : 'text-gray-800'
                                                                }`}>
                                                                    {t.title} {ongoing && <span className="text-xs">(Đang thi đấu)</span>}
                                                                </h4>
                                                                <p className="text-xs text-gray-500">
                                                                    {formatDate(t.startDate)} - {formatDate(t.endDate)}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* MODAL NHẬP LÝ DO */}
            {showReasonModal && (
                <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80">
                    <div className="w-full max-w-md bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl p-6">
                        <h3 className="text-xl font-bold text-white mb-4">
                            {actionType === 'approve' ? 'Lý do chấp nhận (không bắt buộc)' : 'Lý do từ chối'}
                        </h3>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder={actionType === 'approve' ? 'Nhập lý do (không bắt buộc)' : 'Vui lòng nhập lý do từ chối...'}
                            className="w-full h-32 p-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 resize-none"
                            autoFocus
                        />
                        <div className="flex gap-3 mt-4">
                            <button
                                onClick={handleConfirmAction}
                                disabled={actionLoading !== null || (actionType === 'reject' && !reason.trim())}
                                className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-600 text-white font-semibold rounded-lg hover:shadow-lg transition disabled:opacity-50"
                            >
                                {actionLoading ? 'Đang xử lý...' : 'Xác nhận'}
                            </button>
                            <button
                                onClick={() => setShowReasonModal(false)}
                                className="flex-1 px-4 py-2 bg-white/10 text-white font-semibold rounded-lg hover:bg-white/20 transition"
                            >
                                Hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}