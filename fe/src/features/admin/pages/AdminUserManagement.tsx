import { useState, useEffect } from 'react';
import { UserTableView } from '../components/ManagementUser/UserTableView';
import { UserDetailsModal } from '../components/ManagementUser/UserDetailsModal';
import { CreateLeaderModal } from '../components/ManagementUser/CreateLeaderModal';
import adminService from '../services/adminService';
import { toast } from 'react-toastify';
import { User } from '../types/users';
import { Tournament } from '../types/tournament';

const REGISTRATION_STATUS = {
    PENDING: 'CHỜ_DUYỆT',
    CONFIRMED: 'ĐÃ_XÁC_NHẬN',
    REJECTED: 'BỊ_TỪ_CHỐI',
};

interface RoleItem {
    id: number;
    name: string;
    label: string;
}

interface AppRoles {
    PLAYER: RoleItem;
    TOURNAMENT_LEADER: RoleItem;
}

export default function AdminUserManagement() {
    const [users, setUsers] = useState<User[]>([]);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [historyData, setHistoryData] = useState<{
        participations: any[];
        organized: Tournament[];
    } | null>(null);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState<'PLAYER' | 'LEADER'>('PLAYER');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [pageSize] = useState(15);

    const [ROLES, setROLES] = useState<AppRoles>({
        PLAYER: { id: 1, name: 'PLAYER', label: 'Người Chơi' },
        TOURNAMENT_LEADER: { id: 3, name: 'TOURNAMENT_LEADER', label: 'Leader' },
    });

    useEffect(() => {
        const fetchRoles = async () => {
            try {
                const rolesFromApi = await adminService.getRoles();

                if (rolesFromApi.length > 0) {
                    const updated: AppRoles = { ...ROLES };

                    rolesFromApi.forEach((role) => {
                        if (role.name === 'PLAYER') {
                            updated.PLAYER = {
                                id: role.id,
                                name: role.name,
                                label: 'Người Chơi',
                            };
                        }
                        if (role.name === 'TOURNAMENT_LEADER') {
                            updated.TOURNAMENT_LEADER = {
                                id: role.id,
                                name: role.name,
                                label: 'Leader',
                            };
                        }
                    });

                    setROLES(updated);
                    console.log('Roles đã được cập nhật từ API:', updated);
                }
            } catch (error) {
                console.error('Không tải được roles, dùng mặc định:', error);
                toast.warn('Không tải được danh sách vai trò, dùng dữ liệu mặc định');
            }
        };

        fetchRoles();
    }, []);

    useEffect(() => {
        setCurrentPage(0); // Reset về trang đầu khi đổi tab
        loadUsers(0);
    }, [activeTab]);

    const loadUsers = async (page: number = currentPage) => {
        setLoading(true);
        try {
            let response;

            if (activeTab === 'PLAYER') {
                response = await adminService.getPlayers(page, pageSize);
            } else {
                response = await adminService.getTournamentLeaders(page, pageSize);
            }

            setUsers(response.content);
            setTotalPages(response.totalPages);
            setTotalElements(response.totalElements);
            setCurrentPage(response.number);
        } catch (error) {
            console.error('Error loading users:', error);
            toast.error('Không thể tải danh sách người dùng');
            setUsers([]);
            setTotalPages(0);
            setTotalElements(0);
        } finally {
            setLoading(false);
        }
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 0 && newPage < totalPages) {
            loadUsers(newPage);
        }
    };

    const createNewUser = async (email: string) => {
        try {
            const success = await adminService.createTournamentLeader(email);

            if (success) {
                await loadUsers(0); // Reload trang đầu
                setCurrentPage(0);
                return { success: true, message: `Đã tạo Tournament Leader ${email} thành công.` };
            }
            return { success: false, message: 'Tạo Tournament Leader thất bại' };
        } catch (error: any) {
            const msg = error.response?.data?.message || 'Tạo Tournament Leader thất bại';
            toast.error(msg);
            return { success: false, message: msg };
        }
    };

    const updateUserDetails = async (userId: string, data: any) => {
        setUsers((prev) =>
            prev.map((u) => (u.id === parseInt(userId) ? { ...u, ...data } : u))
        );
        //toast.success('Cập nhật thông tin người dùng thành công');
        return true;
    };

    const getHistory = async (userId: number) => {
        setHistoryLoading(true);
        try {
            let organized: Tournament[] = [];
            let participated: any[] = [];
            if (selectedUser?.role === 'TOURNAMENT_LEADER') {
                try {
                    organized = await adminService.getTournamentsByUserId(userId);
                } catch (err) {
                    organized = [];
                }
            }
            if (selectedUser?.role === 'USER') {
                try {
                    participated = await adminService.getParticipatedTournaments(userId);
                } catch (err) {
                    toast.error('Không thể tải lịch sử tham gia giải đấu');
                    participated = [];
                }
            }
            setHistoryData({
                participations: participated,
                organized: organized,
            });
        } catch (err: any) {
            toast.error('Lỗi tải lịch sử người dùng');
            setHistoryData({ participations: [], organized: [] });
        } finally {
            setHistoryLoading(false);
        }
    };

    const handleHistoryLoad = async (userId: string) => {
        await getHistory(parseInt(userId));
    };

    const handleSelectUser = (user: User) => {
        setSelectedUser(user);
        setHistoryData(null);
    };

    return (
        <div className="p-4 md:p-8 bg-gray-50 dark:bg-gray-900 min-h-screen font-[Inter] transition-colors duration-200">
            <h1 className="hidden text-4xl font-black text-gray-800 dark:text-white mb-8">
                <span className="text-indigo-600 dark:text-indigo-400">Quản Lý</span> Tài Khoản Người Dùng
            </h1>

            <UserTableView
                users={users}
                onSelectUser={handleSelectUser}
                loading={loading}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                onCreateLeader={() => setIsCreateModalOpen(true)}
                ROLES={ROLES}
                // Pagination props
                currentPage={currentPage}
                totalPages={totalPages}
                totalElements={totalElements}
                onPageChange={handlePageChange}
            />

            {selectedUser && (
                <UserDetailsModal
                    selectedUser={selectedUser}
                    onClose={() => setSelectedUser(null)}
                    onUserUpdate={updateUserDetails}
                    history={historyData}
                    onHistoryLoad={handleHistoryLoad}
                    historyLoading={historyLoading}
                    ROLES={ROLES}
                    REGISTRATION_STATUS={REGISTRATION_STATUS}
                />
            )}

            <CreateLeaderModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onCreate={createNewUser}
            />
        </div>
    );
}