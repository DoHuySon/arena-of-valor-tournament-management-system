import React, { useState } from 'react';
import { User } from '../../types/users';

interface UserInfoFormProps {
    formData: {
        name: string;
        phoneNumber: string;
        accountNonLocked: boolean;
    };
    selectedUser: User;
    onToggleEnabled: (accountNonLocked: boolean) => Promise<void>;
    onUpdateLeaderInfo?: (email: string, password: string) => Promise<boolean>;
    isToggling?: boolean;
}

export const UserInfoForm: React.FC<UserInfoFormProps> = ({
                                                              formData,
                                                              selectedUser,
                                                              onToggleEnabled,
                                                              onUpdateLeaderInfo,
                                                              isToggling = false,
                                                          }) => {
    const [isEditingLeader, setIsEditingLeader] = useState(false);
    const [leaderEmail, setLeaderEmail] = useState(selectedUser.email);
    const [leaderPassword, setLeaderPassword] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    const isTournamentLeader = selectedUser.role === 'TOURNAMENT_LEADER';

    const handleUpdateLeader = async () => {
        if (!onUpdateLeaderInfo) return;

        // Validate
        if (leaderEmail.trim() === '' && leaderPassword.trim() === '') {
            alert('Vui lòng nhập ít nhất một trường để cập nhật');
            return;
        }

        if (leaderEmail.trim() !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leaderEmail)) {
            alert('Email không hợp lệ');
            return;
        }

        setIsUpdating(true);
        try {
            const success = await onUpdateLeaderInfo(
                leaderEmail.trim() || selectedUser.email,
                leaderPassword.trim()
            );

            if (success) {
                setIsEditingLeader(false);
                setLeaderPassword('');
                setLeaderEmail(leaderEmail.trim() || selectedUser.email);
            }
        } finally {
            setIsUpdating(false);
        }
    };

    const handleCancelEdit = () => {
        setIsEditingLeader(false);
        setLeaderEmail(selectedUser.email);
        setLeaderPassword('');
    };

    return (
        <div className="space-y-6 bg-white p-4 rounded-xl shadow-inner border border-gray-100">
            <h3 className="text-xl font-bold mb-4 text-gray-700 border-b pb-2">Thông tin người dùng</h3>

            {/* Tên + Email */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tên người dùng</label>
                    <input
                        type="text"
                        value={formData.name}
                        disabled
                        className="w-full border border-gray-200 bg-gray-50 rounded-lg shadow-sm p-3 cursor-not-allowed text-gray-700"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                        type="email"
                        value={selectedUser.email}
                        disabled
                        className="w-full border border-gray-200 bg-gray-50 rounded-lg shadow-sm p-3 cursor-not-allowed text-gray-700"
                    />
                </div>
            </div>

            {/* Số điện thoại + Vai trò */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                    <input
                        type="text"
                        value={formData.phoneNumber || 'Chưa cập nhật'}
                        disabled
                        className="w-full border border-gray-200 bg-gray-50 rounded-lg shadow-sm p-3 cursor-not-allowed text-gray-700"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Vai trò hiện tại</label>
                    <p className={`mt-1 font-bold text-xl ${selectedUser.role === 'TOURNAMENT_LEADER' ? 'text-green-600' : 'text-blue-600'}`}>
                        {selectedUser.role === 'TOURNAMENT_LEADER' ? 'Người tạo giải đấu' : 'Người Chơi'}
                    </p>
                </div>
            </div>

            {/* Phần cập nhật thông tin Tournament Leader */}
            {isTournamentLeader && (
                <div className="pt-6 bg-blue-50 rounded-xl border border-blue-200 p-5">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <p className="font-semibold text-gray-800">Thông tin đăng nhập</p>
                            <p className="text-sm text-gray-600">
                                Cập nhật email hoặc mật khẩu đăng nhập
                            </p>
                        </div>
                        {!isEditingLeader && (
                            <button
                                onClick={() => setIsEditingLeader(true)}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm"
                            >
                                Thay đổi thông tin
                            </button>
                        )}
                    </div>

                    {isEditingLeader && (
                        <div className="space-y-4 mt-4 pt-4 border-t border-blue-200">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Email mới
                                    <span className="text-gray-500 font-normal ml-2">(để trống nếu không đổi)</span>
                                </label>
                                <input
                                    type="email"
                                    value={leaderEmail}
                                    onChange={(e) => setLeaderEmail(e.target.value)}
                                    placeholder="Nhập email mới..."
                                    disabled={isUpdating}
                                    className="w-full text-black border border-gray-300 rounded-lg shadow-sm p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Mật khẩu mới
                                    <span className="text-gray-500 font-normal ml-2">(để trống nếu không đổi)</span>
                                </label>
                                <input
                                    type="password"
                                    value={leaderPassword}
                                    onChange={(e) => setLeaderPassword(e.target.value)}
                                    placeholder="Nhập mật khẩu mới..."
                                    disabled={isUpdating}
                                    className="w-full text-black border border-gray-300 rounded-lg shadow-sm p-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                                />
                            </div>

                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={handleUpdateLeader}
                                    disabled={isUpdating}
                                    className="flex-1 px-4 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
                                >
                                    {isUpdating ? (
                                        <span className="flex items-center justify-center">
                                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Đang cập nhật...
                                        </span>
                                    ) : (
                                        'Cập nhật'
                                    )}
                                </button>
                                <button
                                    onClick={handleCancelEdit}
                                    disabled={isUpdating}
                                    className="flex-1 px-4 py-2.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium disabled:bg-gray-100 disabled:cursor-not-allowed"
                                >
                                    Hủy
                                </button>
                            </div>

                            <p className="text-xs text-blue-700 mt-2">
                                <strong>Lưu ý:</strong> Nếu thay đổi email, người dùng sẽ cần dùng email mới để đăng nhập.
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Toggle bật/tắt tài khoản - Chỉ hiển thị cho Player */}
            {!isTournamentLeader && (
                <div className="pt-6 bg-amber-50 rounded-xl border border-amber-200 p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="font-semibold text-gray-800">Trạng thái tài khoản</p>
                            <p className="text-sm text-gray-600">
                                {formData.accountNonLocked ? 'Tài khoản đang hoạt động' : 'Tài khoản đã bị vô hiệu hóa'}
                            </p>
                        </div>

                        <label className="relative inline-flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked={formData.accountNonLocked}
                                disabled={isToggling}
                                onChange={async (e) => {
                                    const newStatus = e.target.checked;
                                    await onToggleEnabled(newStatus);
                                }}
                                className="sr-only peer"
                            />
                            <div className={`w-14 h-7 rounded-full transition-all peer
                                ${isToggling ? 'bg-gray-400' : formData.accountNonLocked ? 'bg-indigo-600' : 'bg-gray-300'}
                                after:content-[''] after:absolute after:top-0.5 after:left-0.5 
                                after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all
                                peer-checked:after:translate-x-full
                            `}></div>
                        </label>
                    </div>
                    <p className="text-xs text-amber-700 mt-3">
                        Thay đổi trạng thái sẽ có hiệu lực <strong>ngay lập tức</strong>.
                    </p>
                </div>
            )}
        </div>
    );
};