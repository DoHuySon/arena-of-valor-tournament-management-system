import { useEffect, useState } from "react";
import { FaBars, FaBug, FaGamepad, FaHistory, FaIdCard, FaLock, FaTimes, FaTrophy, FaUsers } from "react-icons/fa";
import { useSearchParams } from "react-router-dom";
import PageMeta from "../../../components/common/PageMeta";
import FavouriteTab from "../components/FavouriteTab";
import HistoryTab from "../components/HistoryTab";
import { NavMenu } from "../components/NavMenu";
import ReportTab from "../components/ReportTab";
import TeamTab from "../components/TeamTab";
import TournamentHistoryTab from "../components/TournamentHistoryTab";
import UserAddressCard from "../components/UserAddressTab";
import UserInfoTab from "../components/UserInfoTab";
import UserProfileHeader from "../components/UserProfileHeader";
import UserMetaCard from "../components/UserProfileTab";

// Navigation items
const navItems = [
    {
        id: 'personal',
        label: 'Thông tin cá nhân',
        icon: <FaIdCard className="w-5 h-5" />
    },
    {
        id: 'address',
        label: 'Đăng nhập & Bảo mật',
        icon: <FaLock className="w-5 h-5" />
    },
    {
        id: 'history',
        label: 'Lịch sử thanh toán',
        icon: <FaHistory className="w-5 h-5" />
    },
    {
        id: 'team',
        label: 'Quản lý đội',
        icon: <FaUsers className="w-5 h-5" />
    },
    {
        id: 'tournaments',
        label: 'Giải đấu tham gia',
        icon: <FaTrophy className="w-5 h-5" />
    },
    {
        id: 'favourite',
        label: 'Giải đấu quan tâm',
        icon: <FaGamepad className="w-5 h-5" />
    },
    {
        id: 'report',
        label: 'Báo lỗi',
        icon: <FaBug className="w-5 h-5" />
    }
];

export default function UserProfile() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'personal');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Sync URL with activeTab
    useEffect(() => {
        const currentTab = searchParams.get('tab');
        if (currentTab !== activeTab) {
            setSearchParams({ tab: activeTab }, { replace: true });
        }
    }, [activeTab, searchParams, setSearchParams]);

    // Update activeTab when URL changes
    useEffect(() => {
        const tabFromUrl = searchParams.get('tab');
        if (tabFromUrl && tabFromUrl !== activeTab) {
            setActiveTab(tabFromUrl);
        }
    }, [searchParams]);

    // Close sidebar when screen size changes to desktop
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 640) { // sm breakpoint
                setIsSidebarOpen(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const renderContent = () => {
        switch (activeTab) {
            case 'profile':
                return <UserMetaCard />;
            case 'personal':
                return <UserInfoTab />;
            case 'address':
                return <UserAddressCard />;
            case 'history':
                return <HistoryTab />;
            case 'team':
                return <TeamTab />;
            case 'tournaments':
                return <TournamentHistoryTab />;
            case 'favourite':
                return <FavouriteTab />;
            case 'report':
                return <ReportTab />;
            default:
                return <UserMetaCard />;
        }
    };

    return (
        <>
            <PageMeta
                title="Thông tin cá nhân - Arenium"
                description="Trang thông tin cá nhân của người dùng trong hệ thống giải đấu Arenium."
            />
            <div className="relative">
                {/* Mobile Menu Button */}
                <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="fixed bottom-4 right-4 z-50 p-3 rounded-full bg-brand-accent text-brand-bg-main shadow-lg sm:hidden hover:shadow-theme-md transition-colors"
                >
                    {isSidebarOpen ? (
                        <FaTimes className="w-6 h-6" />
                    ) : (
                        <FaBars className="w-6 h-6" />
                    )}
                </button>


                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 sm:gap-6 relative">
                    {/* Overlay for mobile */}
                    {isSidebarOpen && (
                        <div
                            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 sm:hidden"
                            onClick={() => setIsSidebarOpen(false)}
                        />
                    )}

                    {/* Sidebar - Left Column */}
                    <div className={`fixed inset-y-0 left-0 w-72 sm:w-auto sm:relative sm:inset-auto space-y-4 sm:space-y-6 transform transition-transform duration-300 ease-in-out z-50 sm:z-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full sm:translate-x-0'} sm:sticky sm:top-4 sm:self-start sm:max-h-[calc(100vh-2rem)]`}>
                        <div className="h-full sm:h-auto rounded-r-2xl sm:rounded-2xl border border-theme bg-brand-surface/80 backdrop-blur-xl overflow-hidden shadow-theme-md transition-shadow duration-300 p-3 sm:max-h-full sm:overflow-y-auto">
                            {/* User Avatar & Name */}
                            <UserProfileHeader />

                            {/* Navigation Menu */}
                            <NavMenu
                                activeTab={activeTab}
                                onTabChange={(tab) => {
                                    setActiveTab(tab);
                                    setIsSidebarOpen(false);
                                }}
                                items={navItems}
                            />
                        </div>
                    </div>

                    {/* Main Content - Right Column */}
                    <div className="sm:col-span-3 space-y-4 sm:space-y-6 p-2 sm:p-0">
                        {renderContent()}
                    </div>
                </div>
            </div>
        </>
    );
}
