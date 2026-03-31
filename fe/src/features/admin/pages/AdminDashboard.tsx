import React, { useEffect, useState } from 'react';
import {
    Users,
    Trophy,
    Calendar,
    DollarSign,
    UserX,
    TrendingUp,
    ClipboardList,
    CheckCircle
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import adminService, { AdminDashboardDTO } from '../services/adminService';
import { toast } from 'react-toastify';

const AdminDashboard: React.FC = () => {
    const [dashboardData, setDashboardData] = useState<AdminDashboardDTO | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const data = await adminService.getDashboardData();
            if (data) {
                setDashboardData(data);
            }
        } catch (error) {
            console.error('Lỗi khi tải dashboard:', error);
            toast.error('Không thể tải dữ liệu dashboard');
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount: number): string => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    const formatCurrencyShort = (amount: number): string => {
        if (amount >= 1000000000) {
            return `${(amount / 1000000000).toFixed(1)}B`;
        } else if (amount >= 1000000) {
            return `${(amount / 1000000).toFixed(1)}M`;
        } else if (amount >= 1000) {
            return `${(amount / 1000).toFixed(1)}K`;
        }
        return amount.toString();
    };

    const StatCard: React.FC<{
        title: string;
        value: number | string;
        icon: React.ReactNode;
        color: string;
        subtitle?: string;
    }> = ({ title, value, icon, color, subtitle }) => (
        <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-md p-3 border-l-4 ${color} hover:shadow-lg transition-shadow duration-300`}>
            <div className="flex items-center justify-between">
                <div className="flex-1">
                    <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{title}</p>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">{value}</h3>
                    {subtitle && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{subtitle}</p>
                    )}
                </div>
                <div className={`p-2 rounded-full ${color.replace('border', 'bg').replace('500', '100')} dark:${color.replace('border', 'bg').replace('500', '900')}`}>
                    {icon}
                </div>
            </div>
        </div>
    );

    const prepareMonthlyChartData = () => {
        if (!dashboardData || !dashboardData.monthlyTournamentStats) return [];

        return dashboardData.monthlyTournamentStats.map(stat => ({
            name: `${stat.month}/${stat.year}`,
            giaiDau: stat.count,
            month: stat.month,
            year: stat.year
        }));
    };

    const prepareRevenueChartData = () => {
        if (!dashboardData || !dashboardData.monthlyRevenueStats) return [];

        return dashboardData.monthlyRevenueStats.map(stat => ({
            name: `${stat.month}/${stat.year}`,
            doanhThu: stat.revenue,
            month: stat.month,
            year: stat.year
        }));
    };

    const CustomBarTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            const data = payload[0];
            return (
                <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
                    <p className="font-semibold text-gray-800 dark:text-white">Tháng {data.payload.name}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                        Số giải đấu: <span className="font-bold text-blue-600 dark:text-blue-400">{data.value}</span>
                    </p>
                </div>
            );
        }
        return null;
    };

    const CustomRevenueTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            const data = payload[0];
            return (
                <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
                    <p className="font-semibold text-gray-800 dark:text-white">Tháng {data.payload.name}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                        Doanh thu: <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(data.value)}</span>
                    </p>
                </div>
            );
        }
        return null;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-500"></div>
            </div>
        );
    }

    if (!dashboardData) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
                <div className="text-center">
                    <h2 className="text-2xl font-bold text-gray-700 dark:text-gray-300 mb-4">Không có dữ liệu</h2>
                    <button
                        onClick={fetchDashboardData}
                        className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        Tải lại
                    </button>
                </div>
            </div>
        );
    }

    const monthlyChartData = prepareMonthlyChartData();
    const revenueChartData = prepareRevenueChartData();

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-4">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Dashboard Quản Trị</h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Tổng quan hệ thống quản lý giải đấu</p>
                </div>

                {/* Tournament Stats + Open Registration */}
                <div className="mb-4">
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2 flex items-center">
                        <Trophy className="mr-2 text-yellow-500" size={20} />
                        Thống Kê Giải Đấu
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                        <StatCard
                            title="Tổng Giải Đấu"
                            value={dashboardData.totalTournaments}
                            icon={<Trophy className="text-yellow-500" size={20} />}
                            color="border-yellow-500"
                        />
                        <StatCard
                            title="Tổng Mùa Giải"
                            value={dashboardData.totalSeasons}
                            icon={<Calendar className="text-purple-500" size={20} />}
                            color="border-purple-500"
                        />
                        <StatCard
                            title="Đang Diễn Ra"
                            value={dashboardData.ongoingTournaments}
                            icon={<TrendingUp className="text-green-500" size={20} />}
                            color="border-green-500"
                            subtitle="Đang hoạt động"
                        />
                        <StatCard
                            title="Sắp Công Bố"
                            value={dashboardData.upcomingPublishTournaments}
                            icon={<ClipboardList className="text-blue-500" size={20} />}
                            color="border-blue-500"
                            subtitle="Chờ công bố"
                        />
                        <StatCard
                            title="Đang Mở Đăng Ký"
                            value={dashboardData.openRegistrationTournaments}
                            icon={<CheckCircle className="text-green-500" size={20} />}
                            color="border-green-500"
                        />
                    </div>
                </div>

                {/* Monthly Tournament Stats & Revenue - Side by Side */}
                <div className="mb-4">
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2 flex items-center">
                        <TrendingUp className="mr-2 text-blue-500" size={20} />
                        Biểu Đồ Theo Tháng
                    </h2>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {/* Tournament Bar Chart */}
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow duration-300">
                            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-2 text-center">
                                Số Giải Đấu Theo Tháng
                            </h3>
                            {monthlyChartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={250}>
                                    <BarChart data={monthlyChartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" className="dark:stroke-gray-700" />
                                        <XAxis
                                            dataKey="name"
                                            tick={{ fontSize: 10, fill: 'currentColor' }}
                                            className="text-gray-600 dark:text-gray-400"
                                            stroke="#6b7280"
                                            angle={-45}
                                            textAnchor="end"
                                            height={60}
                                        />
                                        <YAxis
                                            tick={{ fontSize: 10, fill: 'currentColor' }}
                                            className="text-gray-600 dark:text-gray-400"
                                            stroke="#6b7280"
                                        />
                                        <Tooltip content={<CustomBarTooltip />} />
                                        <Bar
                                            dataKey="giaiDau"
                                            fill="#3b82f6"
                                            radius={[6, 6, 0, 0]}
                                            animationDuration={1000}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="text-center py-10 text-gray-500 dark:text-gray-400">
                                    <p className="text-sm">Chưa có dữ liệu</p>
                                </div>
                            )}
                        </div>

                        {/* Revenue Bar Chart */}
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow duration-300">
                            <h3 className="text-sm font-semibold text-gray-800 dark:text-white mb-2 text-center">
                                Doanh Thu Giao Dịch Theo Tháng
                            </h3>
                            {revenueChartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={250}>
                                    <BarChart data={revenueChartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" className="dark:stroke-gray-700" />
                                        <XAxis
                                            dataKey="name"
                                            tick={{ fontSize: 10, fill: 'currentColor' }}
                                            className="text-gray-600 dark:text-gray-400"
                                            stroke="#6b7280"
                                            angle={-45}
                                            textAnchor="end"
                                            height={60}
                                        />
                                        <YAxis
                                            tick={{ fontSize: 10, fill: 'currentColor' }}
                                            className="text-gray-600 dark:text-gray-400"
                                            stroke="#6b7280"
                                            tickFormatter={formatCurrencyShort}
                                        />
                                        <Tooltip content={<CustomRevenueTooltip />} />
                                        <Bar
                                            dataKey="doanhThu"
                                            fill="#10b981"
                                            radius={[6, 6, 0, 0]}
                                            animationDuration={1000}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="text-center py-10 text-gray-500 dark:text-gray-400">
                                    <p className="text-sm">Chưa có dữ liệu doanh thu</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* User & Financial Stats */}
                <div className="mb-4">
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2 flex items-center">
                        <Users className="mr-2 text-indigo-500" size={20} />
                        Người Dùng & Tài Chính
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <StatCard
                            title="Tổng Người Chơi"
                            value={dashboardData.totalPlayers}
                            icon={<Users className="text-indigo-500" size={20} />}
                            color="border-indigo-500"
                        />
                        <StatCard
                            title="Người Chơi Bị Cấm"
                            value={dashboardData.bannedPlayers}
                            icon={<UserX className="text-red-500" size={20} />}
                            color="border-red-500"
                            subtitle="Đang bị cấm"
                        />
                        <StatCard
                            title="Tổng Lệ Phí Thu"
                            value={formatCurrency(dashboardData.totalRegistrationFees)}
                            icon={<DollarSign className="text-emerald-500" size={20} />}
                            color="border-emerald-500"
                            subtitle="Đã thanh toán"
                        />
                    </div>
                </div>

                {/* Quick Stats Summary */}
                <div className="bg-gradient-to-r from-blue-500 to-purple-600 dark:from-blue-700 dark:to-purple-800 rounded-lg shadow-lg p-4 text-white">
                    <h3 className="text-lg font-bold mb-3">Tóm Tắt Nhanh</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="text-center">
                            <p className="text-2xl font-bold">{dashboardData.totalTournaments}</p>
                            <p className="text-xs opacity-90">Giải Đấu</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">{dashboardData.totalPlayers}</p>
                            <p className="text-xs opacity-90">Người Chơi</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">{dashboardData.ongoingTournaments}</p>
                            <p className="text-xs opacity-90">Đang Diễn Ra</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">{dashboardData.openRegistrationTournaments}</p>
                            <p className="text-xs opacity-90">Mở Đăng Ký</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;