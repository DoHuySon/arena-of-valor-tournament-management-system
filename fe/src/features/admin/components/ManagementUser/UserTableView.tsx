import React, { useMemo } from 'react';
import { Card } from '../../ui/Card';
//import { Button } from '../../ui/Button';
import { TabButton } from '../../ui/TabButton';
import { User } from "../../types/users"

interface Role {
    name: string;
    label: string;
}

interface UserTableViewProps {
    users: User[];
    onSelectUser: (user: User) => void;
    loading: boolean;
    searchTerm: string;
    setSearchTerm: (term: string) => void;
    activeTab: 'PLAYER' | 'LEADER';
    setActiveTab: (tab: 'PLAYER' | 'LEADER') => void;
    onCreateLeader: () => void;
    ROLES: { PLAYER: Role; TOURNAMENT_LEADER: Role };
    // Pagination props
    currentPage: number;
    totalPages: number;
    totalElements: number;
    onPageChange: (page: number) => void;
}

export const UserTableView: React.FC<UserTableViewProps> = ({
                                                                users,
                                                                onSelectUser,
                                                                loading,
                                                                searchTerm,
                                                                setSearchTerm,
                                                                activeTab,
                                                                setActiveTab,
                                                                //onCreateLeader,
                                                                ROLES,
                                                                currentPage,
                                                                totalPages,
                                                                totalElements,
                                                                onPageChange,
                                                            }) => {
    // Tìm kiếm local trên trang hiện tại
    const filteredUsers = useMemo(() => {
        if (!searchTerm) return users;

        const lower = searchTerm.toLowerCase();
        return users.filter(u =>
            u.name.toLowerCase().includes(lower) ||
            u.email.toLowerCase().includes(lower) ||
            u.id.toString().includes(lower)
        );
    }, [users, searchTerm]);

    const isLeaderTab = activeTab === 'LEADER';
    const isUserTab = activeTab === 'PLAYER';

    // Tạo danh sách số trang để hiển thị
    const getPageNumbers = () => {
        const pages: (number | string)[] = [];
        const maxVisible = 5;

        if (totalPages <= maxVisible) {
            for (let i = 0; i < totalPages; i++) {
                pages.push(i);
            }
        } else {
            if (currentPage <= 2) {
                for (let i = 0; i < 3; i++) pages.push(i);
                pages.push('...');
                pages.push(totalPages - 1);
            } else if (currentPage >= totalPages - 3) {
                pages.push(0);
                pages.push('...');
                for (let i = totalPages - 3; i < totalPages; i++) pages.push(i);
            } else {
                pages.push(0);
                pages.push('...');
                pages.push(currentPage - 1);
                pages.push(currentPage);
                pages.push(currentPage + 1);
                pages.push('...');
                pages.push(totalPages - 1);
            }
        }
        return pages;
    };

    return (
        <Card className="p-6 md:p-8 bg-white dark:bg-gray-800 shadow-2xl transition-colors duration-200">
            <div className="flex flex-col md:flex-row md:justify-between md:items-center border-b border-gray-200 dark:border-gray-700 pb-4 mb-6">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                    Danh sách {isLeaderTab ? 'người tạo giải đấu' : 'người chơi'}
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
                        ({totalElements} người)
                    </span>
                </h2>
                {/*<div className='flex space-x-4 mt-3 md:mt-0'>*/}
                {/*    {isLeaderTab && (*/}
                {/*        <Button onClick={onCreateLeader} variant="success" className="text-sm py-2.5">*/}
                {/*            <span className="flex items-center justify-center">*/}
                {/*                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">*/}
                {/*                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />*/}
                {/*                </svg>*/}
                {/*                Tạo Leader Mới*/}
                {/*            </span>*/}
                {/*        </Button>*/}
                {/*    )}*/}
                {/*</div>*/}
            </div>

            <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 space-y-4 md:space-y-0">
                <div className="flex border-b md:border-b-0 border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-700/50 rounded-lg">
                    <TabButton name="PLAYER" current={activeTab} onClick={setActiveTab}>Người Chơi</TabButton>
                    <TabButton name="LEADER" current={activeTab} onClick={setActiveTab}>Người tổ chức giải đấu</TabButton>
                </div>
                <input
                    type="text"
                    placeholder="Tìm kiếm theo Tên, Email, hoặc ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full text-gray-900 dark:text-white md:w-80 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-full shadow-sm focus:ring-indigo-500 focus:border-indigo-500 text-sm transition duration-150 bg-white dark:bg-gray-700 placeholder-gray-500 dark:placeholder-gray-400"
                />
            </div>

            <div className="overflow-x-auto rounded-xl shadow-inner border border-gray-100 dark:border-gray-700">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700/50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Tên Người Dùng
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider hidden sm:table-cell">
                            Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider hidden md:table-cell">
                            Vai Trò
                        </th>
                        {isLeaderTab && (
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider hidden lg:table-cell">
                                Số Giải Đấu Đã Tạo
                            </th>
                        )}
                        {isUserTab && (
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider hidden lg:table-cell">
                                Số Giải Đấu Tham Gia
                            </th>
                        )}
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Trạng Thái
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Hành Động
                        </th>
                    </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {loading ? (
                        <tr>
                            <td colSpan={isLeaderTab ? 6 : 6} className="text-center py-10 text-gray-500 dark:text-gray-400 text-lg">
                                Đang tải danh sách người dùng...
                            </td>
                        </tr>
                    ) : filteredUsers.length === 0 ? (
                        <tr>
                            <td colSpan={isLeaderTab ? 6 : 6} className="text-center py-10 text-gray-500 dark:text-gray-400 text-lg">
                                {searchTerm
                                    ? 'Không tìm thấy người dùng phù hợp.'
                                    : `Hiện chưa có tài khoản ${isLeaderTab ? 'Tournament Leader' : 'Người Chơi'}.`
                                }
                            </td>
                        </tr>
                    ) : (
                        filteredUsers.map((user) => (
                            <tr
                                key={user.id}
                                className="hover:bg-indigo-50 dark:hover:bg-gray-700/50 transition duration-150 cursor-pointer"
                                onClick={() => onSelectUser(user)}
                            >
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center">
                                        {user.avatarUrl ? (
                                            <img
                                                src={user.avatarUrl}
                                                alt={user.name}
                                                className="h-10 w-10 rounded-full mr-3 object-cover"
                                                onError={(e) => {
                                                    e.currentTarget.src = 'https://via.placeholder.com/40';
                                                }}
                                            />
                                        ) : (
                                            <div className="h-10 w-10 rounded-full mr-3 bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                                                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold text-sm">
                                                        {user.name.charAt(0).toUpperCase()}
                                                    </span>
                                            </div>
                                        )}
                                        <div>
                                            <div className="text-sm font-medium text-gray-900 dark:text-white">{user.name}</div>
                                            <div className="text-xs text-gray-500 dark:text-gray-400 md:hidden">{user.email}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 hidden sm:table-cell">
                                    {user.email}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                                        <span className={`px-3 inline-flex text-xs leading-5 font-semibold rounded-full ${user.role === ROLES.TOURNAMENT_LEADER.name
                                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400'
                                            : 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400'
                                        }`}>
                                            {user.role === ROLES.TOURNAMENT_LEADER.name
                                                ? ROLES.TOURNAMENT_LEADER.label
                                                : ROLES.PLAYER.label
                                            }
                                        </span>
                                </td>
                                {isLeaderTab && (
                                    <td className="px-6 py-4 whitespace-nowrap text-center hidden lg:table-cell">
                                            <span className="inline-flex items-center justify-center px-3 py-1 text-sm font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 rounded-full">
                                                {user.tournamentCount}
                                            </span>
                                    </td>
                                )}
                                {isUserTab && (
                                    <td className="px-6 py-4 whitespace-nowrap text-center hidden lg:table-cell">
                                            <span className="inline-flex items-center justify-center px-3 py-1 text-sm font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 rounded-full">
                                                {user.tournamentParticipatedCount}
                                            </span>
                                    </td>
                                )}
                                <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-3 inline-flex text-xs leading-5 font-semibold rounded-full ${user.accountNonLocked
                                            ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-400'
                                            : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400'
                                        }`}>
                                            {user.accountNonLocked ? 'Kích hoạt' : 'Vô hiệu hóa'}
                                        </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onSelectUser(user);
                                        }}
                                        className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 font-semibold transition duration-150"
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

            {/* Pagination Controls */}
            {!loading && totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 px-4">
                    <div className="text-sm text-gray-700 dark:text-gray-300">
                        Trang <span className="font-medium">{currentPage + 1}</span> / <span className="font-medium">{totalPages}</span>
                    </div>

                    <div className="flex items-center space-x-2">
                        {/* Previous Button */}
                        <button
                            onClick={() => onPageChange(currentPage - 1)}
                            disabled={currentPage === 0}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${currentPage === 0
                                ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                : 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'
                            }`}
                        >
                            ← Trước
                        </button>

                        {/* Page Numbers */}
                        <div className="hidden md:flex items-center space-x-1">
                            {getPageNumbers().map((page, idx) => (
                                page === '...' ? (
                                    <span key={`ellipsis-${idx}`} className="px-3 py-2 text-gray-500 dark:text-gray-400">...</span>
                                ) : (
                                    <button
                                        key={page}
                                        onClick={() => onPageChange(page as number)}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${currentPage === page
                                            ? 'bg-indigo-600 dark:bg-indigo-700 text-white'
                                            : 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'
                                        }`}
                                    >
                                        {(page as number) + 1}
                                    </button>
                                )
                            ))}
                        </div>

                        {/* Next Button */}
                        <button
                            onClick={() => onPageChange(currentPage + 1)}
                            disabled={currentPage >= totalPages - 1}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${currentPage >= totalPages - 1
                                ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                : 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-indigo-50 dark:hover:bg-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'
                            }`}
                        >
                            Sau →
                        </button>
                    </div>
                </div>
            )}
        </Card>
    );
};