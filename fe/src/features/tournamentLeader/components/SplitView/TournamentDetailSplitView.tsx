import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import axiosInstance from "../../../../api/axios";
import { Spinner } from "../../../../components/ui/loading/Spinner";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { FiMail } from "react-icons/fi";
import {
    Tournament,
    TournamentRegistration,
    TournamentRule,
    TabType,
    TabNavigation
} from '../..';
import { BracketTab } from "../../../bracket/pages/BracketTab";
import TournamentRefereesTab from "../Referee/TournamentRefereesTab";
import feedbackService from "../../../tournament/services/feedbackService";

interface TournamentDetailSplitViewProps {
    tournamentId: number;
}

// Display Components
const InfoField: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
    <div>
        <p className="text-base font-semibold text-brand-text-main">{label}</p>
        <p className="text-sm text-brand-text-muted mt-1">{value}</p>
    </div>
);

const TournamentInfoDisplay: React.FC<{ tournament: Tournament }> = ({ tournament }) => {
    const getStatusText = (status: string) => {
        const statusMap: Record<string, string> = {
            'PLANNING': 'Lên lịch',
            'UPCOMING': 'Sắp mở đăng ký',
            'REGISTRATION_OPEN': 'Đang mở đăng ký',
            'REGISTRATION_CLOSE': 'Đóng đăng ký',
            'ONGOING': 'Đang thi đấu',
            'FINISHED': 'Kết thúc',
            'CANCELLED': 'Đã hủy'
        };
        return statusMap[status] || status;
    };

    const getStatusColor = (status: string) => {
        const colorMap: Record<string, string> = {
            'PLANNING': 'bg-gradient-to-r from-gray-500 to-gray-600 text-white',
            'UPCOMING': 'bg-gradient-to-r from-blue-500 to-blue-600 text-white',
            'REGISTRATION_OPEN': 'bg-gradient-to-r from-green-500 to-emerald-600 text-white',
            'REGISTRATION_CLOSE': 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white',
            'ONGOING': 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white',
            'FINISHED': 'bg-gradient-to-r from-slate-500 to-slate-600 text-white',
            'CANCELLED': 'bg-gradient-to-r from-red-500 to-red-600 text-white'
        };
        return colorMap[status] || 'bg-gradient-to-r from-gray-500 to-gray-600 text-white';
    };

    return (
        <div className="space-y-6">
            <div className="flex items-start justify-between">
                <div>
                    <h3 className="text-2xl font-bold text-brand-text-main mb-2">{tournament.title}</h3>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium animate-pulse shadow-lg ${getStatusColor(tournament.status)}`}>
                        {getStatusText(tournament.status)}
                    </span>
                </div>
            </div>

            {tournament.bannerUrl && (
                <div className="rounded-lg overflow-hidden shadow-theme">
                    <img
                        src={tournament.bannerUrl}
                        alt={tournament.title}
                        className="w-full h-64 object-cover"
                    />
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InfoField label="Tên giải đấu" value={tournament.title} />
                <InfoField label="Đơn vị tổ chức" value={tournament.organizationUnit || '-'} />
                {tournament.publishDate && (
                    <InfoField 
                        label="Ngày công bố" 
                        value={new Date(tournament.publishDate).toLocaleDateString('vi-VN', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit'
                        })} 
                    />
                )}
                {tournament.registrationOpenDate && (
                    <InfoField 
                        label="Ngày mở đăng ký" 
                        value={new Date(tournament.registrationOpenDate).toLocaleDateString('vi-VN', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit'
                        })} 
                    />
                )}
                {tournament.registrationCloseDate && (
                    <InfoField 
                        label="Ngày đóng đăng ký" 
                        value={new Date(tournament.registrationCloseDate).toLocaleDateString('vi-VN', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit'
                        })} 
                    />
                )}
                {tournament.ongoingStartDate && (
                    <InfoField
                        label="Ngày bắt đầu thi đấu"
                        value={new Date(tournament.ongoingStartDate).toLocaleDateString('vi-VN', {
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit'
                        })}
                    />
                )}
                <InfoField
                    label="Ngày kết thúc"
                    value={new Date(tournament.endDate).toLocaleDateString('vi-VN', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit'
                    })}
                />
                <InfoField label="Trạng thái" value={getStatusText(tournament.status)} />
                <InfoField
                    label="Mùa giải"
                    value={tournament.season?.name || '-'}
                />
                <InfoField label="Số đội tham gia" value={tournament.numberOfTeam || 0} />
                <InfoField label="Địa điểm thi đấu" value={tournament.competitionLocation || '-'} />
                <InfoField
                    label="Lệ phí đăng ký"
                    value={tournament.registrationFee ? `${tournament.registrationFee.toLocaleString()} VNĐ` : 'Miễn phí'}
                />
            </div>

            {tournament.description && (
                <div className="pt-4 border-t border-brand-border">
                    <p className="text-base font-semibold text-brand-text-main mb-2">Mô tả</p>
                    <div 
                        className="text-sm text-brand-text-muted leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: tournament.description }}
                    />
                </div>
            )}

            {/* Lưu ý */}
            {tournament.regulations && tournament.regulations.length > 0 && (
                <div className="pt-4 border-t border-brand-border">
                    <h4 className="text-lg font-semibold text-brand-text-main mb-4">Lưu ý</h4>
                    <ul className="space-y-2">
                        {tournament.regulations.map((regulation, index) => (
                            <li key={index} className="flex items-start gap-3 text-brand-text-muted text-sm">
                                <span className="text-brand-text-main mt-0.5">•</span>
                                <div className="flex-1">
                                    <span className="font-semibold text-base text-brand-text-main">{regulation.ruleTitle}:</span>
                                    <div 
                                        className="ml-1 inline"
                                        dangerouslySetInnerHTML={{ __html: regulation.ruleContent }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

const PrizesDisplay: React.FC<{ prizes?: any[] }> = ({ prizes }) => (
    <div className="space-y-4">
        <h3 className="text-lg font-semibold text-brand-text-main">Giải thưởng</h3>
        {prizes && prizes.length > 0 ? (
            <ul className="space-y-2">
                {prizes.map((prize, index) => (
                    <li key={index} className="flex items-start gap-3 text-brand-text-muted text-sm">
                        <span className="text-brand-text-main mt-0.5">•</span>
                        <div className="flex-1">
                            <span className="font-semibold text-base text-brand-text-main">{prize.prizeName}:</span>
                            <span className="ml-1 font-semibold text-yellow-600 dark:text-yellow-400">{prize.amount?.toLocaleString()} VNĐ</span>
                            {prize.description && (
                                <p className="mt-1 text-sm text-brand-text-muted">{prize.description}</p>
                            )}
                        </div>
                    </li>
                ))}
            </ul>
        ) : (
            <div className="text-center py-12 bg-brand-surface-soft rounded-lg">
                <p className="text-sm text-brand-text-muted">Chưa có giải thưởng nào được thiết lập</p>
            </div>
        )}
    </div>
);

const TournamentRulesDisplay: React.FC<{ tournamentRules?: TournamentRule[] }> = ({ tournamentRules }) => {
    const getRuleKeyText = (ruleKey: string) => {
        const keyMap: Record<string, string> = {
            'gender': 'Giới tính',
            'min_age': 'Tuổi tối thiểu',
            'max_age': 'Tuổi tối đa',
            'residence': 'Nơi cư trú',
            'ban': 'Xử phạt vi phạm',
            'refund': 'Hoàn tiền (%)',
            'min_team': 'Số đội tối thiểu'
        };
        return keyMap[ruleKey] || ruleKey;
    };

    const formatRuleValue = (ruleKey: string, value: string): string => {
        if (ruleKey === 'gender') {
            const normalizedValue = value?.trim().toLowerCase();
            const genderMap: Record<string, string> = {
                'male': 'Nam',
                'female': 'Nữ',
                'any': 'Bất kỳ'
            };
            return genderMap[normalizedValue] || value;
        }
        return value;
    };

    // Chỉ hiển thị các rule có isRequired = true
    const activeRules = tournamentRules?.filter(rule => rule.isRequired) || [];

    return (
        <div className="space-y-4">
            <h3 className="text-lg font-semibold text-brand-text-main">Điều lệ giải đấu</h3>
            {activeRules.length > 0 ? (
                <ul className="space-y-2">
                    {activeRules.map((rule, index) => (
                        <li key={index} className="flex items-start gap-3 text-brand-text-muted text-sm">
                            <span className="text-brand-text-main mt-0.5">•</span>
                            <div className="flex-1">
                                <span className="font-semibold text-base text-brand-text-main">{getRuleKeyText(rule.ruleKey)}:</span>
                                {rule.value && (
                                    <p className="mt-1 text-sm text-brand-text-muted">{formatRuleValue(rule.ruleKey, rule.value)}</p>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="text-center py-12 bg-brand-surface-soft rounded-lg">
                    <p className="text-sm text-brand-text-muted">Chưa có điều lệ nào được thiết lập</p>
                </div>
            )}
        </div>
    );
};

const TimelinesDisplay: React.FC<{ timelines?: any[] }> = ({ timelines }) => (
    <div className="space-y-4">
        <h3 className="text-lg font-semibold text-brand-text-main">Lịch trình giải đấu</h3>
        {timelines && timelines.length > 0 ? (
            <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-brand-accent/30"></div>

                <div className="space-y-4">
                    {timelines.map((timeline, index) => (
                        <div key={index} className="relative flex gap-6 items-start pl-10">
                            {/* Timeline dot */}
                            <div className="absolute left-0 w-8 h-8 bg-brand-accent rounded-full flex items-center justify-center text-white text-xs font-semibold shadow-lg">
                                {index + 1}
                            </div>

                            {/* Content */}
                            <div className="flex-1 bg-brand-surface-soft p-4 rounded-lg border border-brand-border hover:shadow-theme transition-shadow">
                                <p className="text-base font-semibold text-brand-text-main mb-2">{timeline.title}</p>
                                <div className="flex flex-col gap-1 text-sm text-brand-text-muted">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-brand-accent">Bắt đầu:</span>
                                        <span>{new Date(timeline.startDate).toLocaleDateString('vi-VN', {
                                            year: 'numeric',
                                            month: '2-digit',
                                            day: '2-digit'
                                        })}</span>
                                    </div>
                                    {timeline.endDate && (
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold text-brand-accent">Kết thúc:</span>
                                            <span>{new Date(timeline.endDate).toLocaleDateString('vi-VN', {
                                                year: 'numeric',
                                                month: '2-digit',
                                                day: '2-digit'
                                            })}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        ) : (
            <div className="text-center py-12 bg-brand-surface-soft rounded-lg">
                <p className="text-sm text-brand-text-muted">Chưa có lịch trình nào được thiết lập</p>
            </div>
        )}
    </div>
);

// Helper functions
const getStatusBadge = (status: string): string => {
    const statusColors: Record<string, string> = {
        PENDING: 'bg-yellow-100 text-yellow-800',
        CONFIRMED: 'bg-green-100 text-green-800',
        REJECTED: 'bg-red-100 text-red-800',
        CANCELLED: 'bg-gray-100 text-gray-800',
    };
    return statusColors[status] || 'bg-gray-100 text-gray-800';
};

const getStatusText = (status: string): string => {
    const statusTexts: Record<string, string> = {
        PENDING: 'Chưa thanh toán',
        CONFIRMED: 'Đã thanh toán',
        REJECTED: 'Đã từ chối',
        CANCELLED: 'Đã hủy',
    };
    return statusTexts[status] || status;
};

const TournamentDetailSplitView: React.FC<TournamentDetailSplitViewProps> = ({ tournamentId }) => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [tournament, setTournament] = useState<Tournament | null>(null);
    const [registrations, setRegistrations] = useState<TournamentRegistration[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<TabType>((searchParams.get('tab') as TabType) || 'info');
    const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('ALL');
    const [sendingEmailId, setSendingEmailId] = useState<number | null>(null);
    const [sendingFeedbackInvitations, setSendingFeedbackInvitations] = useState(false);

    // Set default tab in URL if not present
    useEffect(() => {
        if (!searchParams.get('tab')) {
            setSearchParams({ tab: 'info' }, { replace: true });
        }
    }, []);

    useEffect(() => {
        console.log('🔵 useEffect triggered, fetching tournament:', tournamentId);
        const fetchTournament = async () => {
            try {
                setLoading(true);
                console.log('🔵 Fetching tournament data...');
                const response = await axiosInstance.get(`/api/tournaments/${tournamentId}`);
                if (response.data.data) {
                    setTournament(response.data.data);
                }

                // Fetch registrations
                try {
                    console.log('🔵 Fetching registrations...');
                    const registrationsResponse = await axiosInstance.get(`/api/tournament-teams/tournament/${tournamentId}`);
                    console.log('🔵 Registrations response:', registrationsResponse.data);
                    if (registrationsResponse.data && registrationsResponse.data.data) {
                        const regs = registrationsResponse.data.data;
                        console.log('=== REGISTRATIONS DEBUG ===');
                        console.log('Total teams:', regs.length);
                        console.log('Status breakdown:', regs.reduce((acc: any, r: any) => {
                            acc[r.status] = (acc[r.status] || 0) + 1;
                            return acc;
                        }, {}));
                        console.log('Sample team:', regs[0] ? { id: regs[0].id, teamName: regs[0].teamName, status: regs[0].status, statusType: typeof regs[0].status } : 'No teams');
                        setRegistrations(regs);
                    }
                } catch (registrationError) {
                    console.error('Error fetching registrations:', registrationError);
                }
            } catch (error) {
                toast.error("Không thể tải thông tin giải đấu");
            } finally {
                setLoading(false);
            }
        };

        fetchTournament();
    }, [tournamentId]);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Spinner />
            </div>
        );
    }

    if (!tournament) {
        return (
            <div className="p-6 text-center text-gray-500">
                Không tìm thấy thông tin giải đấu
            </div>
        );
    }

    const handleSendPaymentReminder = async (registrationId: number) => {
        setSendingEmailId(registrationId);
        try {
            await axiosInstance.post('/api/mail/payment-reminder', {
                tournamentRegistrationId: registrationId,
                tournamentId: tournamentId
            });
            toast.success("Email nhắc nhở đã được gửi đến tất cả thành viên trong đội!");
        } catch (error: any) {
            const errorMessage = error.response?.data || "Có lỗi xảy ra khi gửi email!";
            toast.error(errorMessage);
        } finally {
            setSendingEmailId(null);
        }
    };

    const handleSendFeedbackInvitations = async () => {
        const result = await Swal.fire({
            title: 'Gửi lời mời đánh giá?',
            text: 'Bạn có chắc chắn muốn gửi lời mời đánh giá đến tất cả người tham gia?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#8b5cf6',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Gửi lời mời',
            cancelButtonText: 'Hủy',
            background: 'var(--color-brand-surface)',
            color: 'var(--color-brand-text-main)',
        });
        if (!result.isConfirmed) return;

        setSendingFeedbackInvitations(true);
        try {
            await feedbackService.sendFeedbackInvitations(tournamentId);
            toast.success("Đã gửi lời mời đánh giá đến tất cả người tham gia!");
        } catch (error: any) {
            console.error("Failed to send feedback invitations:", error);
            toast.error(error.response?.data?.message || "Có lỗi xảy ra khi gửi lời mời!");
        } finally {
            setSendingFeedbackInvitations(false);
        }
    };

    const getFilteredRegistrations = () => {
        if (paymentStatusFilter === 'ALL') {
            return registrations;
        }

        return registrations.filter(reg => {
            return reg.status === paymentStatusFilter;
        });
    };

    const getPaymentStats = () => {
        const total = registrations.length;
        const pending = registrations.filter(r => r.status === 'PENDING').length;
        const confirmed = registrations.filter(r => r.status === 'CONFIRMED').length;
        console.log('=== PAYMENT STATS ===');
        console.log('Total:', total, 'Pending:', pending, 'Confirmed:', confirmed);
        console.log('All statuses:', registrations.map(r => r.status));
        return { total, pending };
    };

    const tabs: { id: TabType; label: string }[] = [
        { id: 'info', label: 'Thông tin giải đấu' },
        { id: 'prizes', label: 'Giải thưởng' },
        { id: 'regulations', label: 'Điều lệ' },
        { id: 'timeline', label: 'Lịch trình' },
        { id: 'registrations', label: 'Đội đăng ký' },
        { id: 'bracket', label: 'Bracket' },
        { id: 'referees', label: 'Trọng tài' },
    ];

    const handleTabChange = (tab: TabType) => {
        setActiveTab(tab);
        setSearchParams({ tab });
    };

    return (
        <div className="px-6 pt-3 pb-6">
            {/* Tabs */}
            <div className="mb-3">
                <TabNavigation tabs={tabs} activeTab={activeTab} onTabChange={handleTabChange} />
            </div>

            {/* Content */}
            <div>
                {activeTab === 'info' && (
                    <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-theme transition-shadow">
                        <TournamentInfoDisplay tournament={tournament} />
                    </div>
                )}

                {activeTab === 'prizes' && (
                    <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-theme transition-shadow">
                        <PrizesDisplay prizes={tournament.prizes} />
                    </div>
                )}

                {activeTab === 'regulations' && (
                    <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-theme transition-shadow">
                        <TournamentRulesDisplay tournamentRules={tournament.tournamentRules} />
                    </div>
                )}

                {activeTab === 'timeline' && (
                    <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-theme transition-shadow">
                        <TimelinesDisplay timelines={tournament.timelines} />
                    </div>
                )}

                {activeTab === 'registrations' && (
                    <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-theme transition-shadow">
                        {/* Send Feedback Button - Show only when tournament is FINISHED */}
                        {tournament.status === 'FINISHED' && (
                            <div className="mb-6 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg border border-purple-200">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center">
                                            <FiMail className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <h4 className="text-sm font-semibold text-gray-900">Gửi lời mời đánh giá</h4>
                                            <p className="text-xs text-gray-600">Gửi email mời tất cả người tham gia đánh giá giải đấu</p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleSendFeedbackInvitations}
                                        disabled={sendingFeedbackInvitations}
                                        className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                    >
                                        {sendingFeedbackInvitations ? (
                                            <>
                                                <Spinner size="sm" />
                                                Đang gửi...
                                            </>
                                        ) : (
                                            <>
                                                <FiMail className="w-4 h-4" />
                                                Gửi lời mời
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-semibold text-brand-text-main">Các đội đăng ký</h3>
                            <div className="flex items-center gap-4">
                                <div className="px-3 py-1.5 bg-brand-surface-soft border border-brand-border rounded-lg">
                                    <span className="text-sm font-medium text-brand-text-main">
                                        {(() => {
                                            const stats = getPaymentStats();
                                            return `${stats.pending}/${stats.total} đội chưa thanh toán`;
                                        })()}
                                    </span>
                                </div>
                                <select
                                    value={paymentStatusFilter}
                                    onChange={(e) => setPaymentStatusFilter(e.target.value)}
                                    className="px-4 py-2 border border-brand-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-accent focus:border-brand-accent bg-brand-surface text-brand-text-main hover:border-brand-accent transition-colors">
                                    <option value="ALL">Tất cả trạng thái</option>
                                    <option value="PENDING">Chưa thanh toán</option>
                                    <option value="CONFIRMED">Đã thanh toán</option>
                                    <option value="CANCELLED">Đã hủy</option>
                                </select>
                            </div>
                        </div>

                        {getFilteredRegistrations().length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-brand-border">
                                    <thead className="bg-brand-surface-soft">
                                        <tr>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-brand-text-muted uppercase">Tên đội</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-brand-text-muted uppercase">Thành viên</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-brand-text-muted uppercase">Ngày đăng ký</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-brand-text-muted uppercase">Trạng thái thanh toán</th>
                                            <th className="px-4 py-3 text-left text-xs font-medium text-brand-text-muted uppercase">Hành động</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-brand-surface divide-y divide-brand-border">
                                        {getFilteredRegistrations().map((registration) => (
                                            <tr key={registration.id}>
                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-brand-text-main">
                                                        {registration.teamName || 'N/A'}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap text-sm text-brand-text-muted">
                                                    {registration.rosterCount || 0}
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap text-sm text-brand-text-muted">
                                                    {new Date(registration.registrationDate).toLocaleDateString('vi-VN')}
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(registration.status)}`}>
                                                        {getStatusText(registration.status)}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap text-sm">
                                                    {registration.status === 'PENDING' && (
                                                        <button
                                                            onClick={() => handleSendPaymentReminder(registration.id!)}
                                                            disabled={sendingEmailId === registration.id}
                                                            className="text-blue-600 hover:text-blue-900 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                                                            title="Gửi email nhắc nhở thanh toán"
                                                        >
                                                            {sendingEmailId === registration.id ? <Spinner size="sm" /> : <FiMail className="w-4 h-4" />}
                                                            <span className="ml-1">Nhắc thanh toán</span>
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-brand-text-muted text-center py-8">Chưa có đội nào đăng ký</p>
                        )}
                    </div>
                )}

                {activeTab === 'bracket' && (
                    <div className="bg-white rounded-md shadow-sm border border-gray-200">
                        <BracketTab tournamentId={tournamentId} />
                    </div>
                )}

                {activeTab === 'referees' && (
                    <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
                        <TournamentRefereesTab 
                            tournamentId={tournamentId} 
                            readOnly={tournament.status === 'FINISHED' || tournament.status === 'CANCELLED'} 
                        />
                    </div>
                )}
            </div>
        </div>
    );
};

export default TournamentDetailSplitView;
