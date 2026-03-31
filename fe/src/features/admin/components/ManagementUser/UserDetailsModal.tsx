import React, { useState, useEffect } from 'react';
import { Modal } from '../../ui/Modal';
import { TabButton } from '../../ui/TabButton';
import { UserInfoForm } from './UserInfoForm';
import { HistoryView } from './HistoryView';
import adminService from '../../services/adminService';
import { User } from '../../types/users';

interface HistoryData {
    participations: any[];
    organized: any[];
}

interface UserDetailsModalProps {
    selectedUser: User | null;
    onClose: () => void;
    onUserUpdate: (id: string, data: any) => Promise<boolean>;
    history: HistoryData | null;
    onHistoryLoad: (id: string) => void;
    historyLoading: boolean;
    ROLES: { PLAYER: { name: string; label: string }; TOURNAMENT_LEADER: { name: string; label: string } };
    REGISTRATION_STATUS: { PENDING: string; CONFIRMED: string; REJECTED: string };
}

export const UserDetailsModal: React.FC<UserDetailsModalProps> = ({
                                                                      selectedUser,
                                                                      onClose,
                                                                      onUserUpdate,
                                                                      history,
                                                                      onHistoryLoad,
                                                                      historyLoading,
                                                                      ROLES,
                                                                      REGISTRATION_STATUS,
                                                                  }) => {
    const [formData, setFormData] = useState({ name: '', phoneNumber: '', accountNonLocked: true });
    const [currentTab, setCurrentTab] = useState<'INFO' | 'PARTICIPATION' | 'ORGANIZED'>('INFO');
    const [isToggling, setIsToggling] = useState(false);

    useEffect(() => {
        if (selectedUser) {
            setFormData({
                name: selectedUser.name || '',
                phoneNumber: selectedUser.phoneNumber || '',
                accountNonLocked: selectedUser.accountNonLocked ?? true,
            });
            setCurrentTab('INFO');
        }
    }, [selectedUser]);

    const handleToggleEnabled = async (accountNonLocked: boolean) => {
        if (!selectedUser || isToggling) return;

        setIsToggling(true);
        try {
            const success = await adminService.toggleUserStatus(selectedUser.id, accountNonLocked);
            if (success) {
                await onUserUpdate(selectedUser.id.toString(), { accountNonLocked: accountNonLocked });
                setFormData(prev => ({ ...prev, accountNonLocked }));
                // Toast đã được hiển thị trong adminService.toggleUserStatus
            }
        } catch (err) {
            // Lỗi đã được xử lý trong adminService
        } finally {
            setIsToggling(false);
        }
    };

    const handleUpdateLeaderInfo = async (newEmail: string, newPassword: string): Promise<boolean> => {
        if (!selectedUser) return false;

        const success = await adminService.updateTournamentLeader(
            selectedUser.email, // email hiện tại
            newEmail,
            newPassword
        );

        if (success) {
            // Cập nhật lại thông tin user trong state
            await onUserUpdate(selectedUser.id.toString(), {
                email: newEmail || selectedUser.email
            });
        }

        return success;
    };

    const handleTabClick = (tab: 'INFO' | 'PARTICIPATION' | 'ORGANIZED') => {
        setCurrentTab(tab);
        if (tab !== 'INFO' && selectedUser && !history) {
            onHistoryLoad(selectedUser.id.toString());
        }
    };

    if (!selectedUser) return null;

    const isUser = selectedUser.role === ROLES.PLAYER.name;
    const isLeader = selectedUser.role === ROLES.TOURNAMENT_LEADER.name;

    return (
        <Modal isOpen={true} onClose={onClose} title={`Chi Tiết Người Dùng: ${selectedUser.name}`}>
            <div className='max-w-4xl mx-auto'>
                <div className="flex justify-between items-center mb-4 p-4 border border-gray-100 bg-gray-50 rounded-xl">
                    <div className='space-y-1'>
                        <p className="text-lg font-bold text-gray-800">{selectedUser.name}</p>
                        <p className="text-sm text-gray-500">
                            Email: <span className="font-medium text-gray-700">{selectedUser.email}</span>
                        </p>
                    </div>
                    <span className={`px-4 py-2 rounded-full font-bold text-sm ${isLeader ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                        {isLeader ? ROLES.TOURNAMENT_LEADER.label : ROLES.PLAYER.label}
                    </span>
                </div>

                <div className="flex border-b border-gray-200 mb-6">
                    <TabButton name="INFO" current={currentTab} onClick={handleTabClick}>Thông tin cơ bản</TabButton>
                    {isUser && <TabButton name="PARTICIPATION" current={currentTab} onClick={handleTabClick}>Lịch sử tham gia</TabButton>}
                    {isLeader && <TabButton name="ORGANIZED" current={currentTab} onClick={handleTabClick}>Lịch sử tổ chức</TabButton>}
                </div>

                <div className="p-2 -mx-2">
                    {currentTab === 'INFO' && (
                        <UserInfoForm
                            formData={formData}
                            selectedUser={selectedUser}
                            onToggleEnabled={handleToggleEnabled}
                            onUpdateLeaderInfo={handleUpdateLeaderInfo}
                            isToggling={isToggling}
                        />
                    )}
                    {currentTab === 'PARTICIPATION' && isUser && history && (
                        <HistoryView type="PARTICIPATION" history={history} loading={historyLoading} REGISTRATION_STATUS={REGISTRATION_STATUS} />
                    )}
                    {currentTab === 'ORGANIZED' && isLeader && history && (
                        <HistoryView type="ORGANIZED" history={history} loading={historyLoading} REGISTRATION_STATUS={REGISTRATION_STATUS} />
                    )}
                </div>
            </div>
        </Modal>
    );
};