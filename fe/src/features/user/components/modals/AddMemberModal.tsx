import { useState, useEffect } from 'react';
import { BsX, BsClockHistory } from 'react-icons/bs';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import userService from '../../services/userService';
import SentInvitationsModal from './SentInvitationsModal';
import { useModal } from '../../../../hooks/useModal';

interface SuggestedUser {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    rank?: string;
    gameStats?: {
        matchesPlayed: number;
        winRate: number;
    };
}

interface AddMemberModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddMember: (email: string) => Promise<void>;
    teamName: string;
    teamId: string | number;
    onSuccess?: () => void;
}

// Helper function to extract error message from backend response
const extractErrorMessage = (err: any): string => {
    // Try to get message from axios response (err.response.data.message)
    const responseMessage = err?.response?.data?.message;
    
    if (responseMessage) {
        // If message is an object (e.g., {email: "Invalid email format"})
        if (typeof responseMessage === 'object') {
            // Get the first field's error message
            const firstKey = Object.keys(responseMessage)[0];
            if (firstKey && typeof responseMessage[firstKey] === 'string') {
                return responseMessage[firstKey];
            }
            return responseMessage.text || responseMessage.error || JSON.stringify(responseMessage);
        }
        // If message is a string, return it directly
        if (typeof responseMessage === 'string') {
            return responseMessage;
        }
    }
    
    // Fallback to err.message or default
    return err?.message || 'Có lỗi xảy ra. Vui lòng thử lại.';
};

export default function AddMemberModal({ isOpen, onClose, onAddMember, teamName, teamId, onSuccess }: AddMemberModalProps) {
    const [email, setEmail] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [suggestedUsers, setSuggestedUsers] = useState<SuggestedUser[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);
    const { isOpen: isHistoryOpen, openModal: openHistory, closeModal: closeHistory } = useModal();

    // Load suggested users when modal opens
    useEffect(() => {
        const loadSuggestedUsers = async () => {
            if (isOpen && teamId) {
                await refreshSuggestedUsers();
            } else if (!isOpen) {
                setSuggestedUsers([]);
            }
        };

        loadSuggestedUsers();
    }, [isOpen, teamId]);

    const refreshSuggestedUsers = async () => {
        setLoadingSuggestions(true);
        try {
            const response = await userService.getSuggestedMembers(teamId);

            if (response?.data?.data) {
                const suggestedUsers: SuggestedUser[] = response.data.data.map((user: any, index: number) => ({
                    id: `suggested-${index}-${Date.now()}`,
                    name: user.name || "",
                    email: user.email,
                    avatar: user.avatarUrl || "",
                }));
                setSuggestedUsers(suggestedUsers);
            } else {
                setSuggestedUsers([]);
            }
        } catch (error) {
            setSuggestedUsers([]);
        } finally {
            setLoadingSuggestions(false);
        }
    };

    const handleAddMember = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!email.trim()) {
            setError('Vui lòng nhập email');
            return;
        }
        setError(null);
        setLoading(true);

        try {
            await onAddMember(email);
            setEmail('');
            await refreshSuggestedUsers();
            onSuccess?.();
        } catch (err: any) {
            setError(extractErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    const handleInviteSuggestedUser = async (user: SuggestedUser) => {
        setError(null);
        setLoading(true);

        try {
            await onAddMember(user.email);
            await refreshSuggestedUsers();
            onSuccess?.();
        } catch (err: any) {
            setError(extractErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="w-full max-w-2xl">
            <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme overflow-hidden">
                {/* Header */}
                <div className="flex justify-between items-center p-5 border-b border-theme">
                    <h3 className="text-lg font-medium text-brand-text-main">Thêm thành viên vào team {teamName}</h3>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={openHistory}
                            className="p-2 rounded-full hover:bg-brand-surface-soft transition-colors"
                            title="Xem lịch sử lời mời"
                        >
                            <BsClockHistory className="w-5 h-5 text-brand-text-muted" />
                        </button>
                        <button
                            onClick={onClose}
                            className="p-1 rounded-full hover:bg-brand-surface-soft transition-colors"
                        >
                            <BsX className="w-6 h-6 text-brand-text-muted" />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="p-5">
                    {/* Manual Input Section */}
                    <form onSubmit={handleAddMember} className="mb-6">
                        <div className="mb-4">
                            <label htmlFor="email" className="block text-sm font-medium text-brand-text-muted mb-1">
                                Email người dùng
                            </label>
                            <div className="flex gap-2">
                                <input
                                    id="email"
                                    type="text"
                                    placeholder="Nhập email người dùng để thêm vào team"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className={`w-full input-theme ${error ? 'border-error-500 focus:ring-error-500' : ''}`}
                                />
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="btn-primary-theme px-4 py-2 rounded-theme transition-colors whitespace-nowrap disabled:opacity-70 disabled:cursor-not-allowed"
                                >
                                    {loading ? 'Đang thêm...' : 'Thêm'}
                                </button>
                            </div>
                            {error && (
                                <p className="mt-2 text-sm text-error-400">{error}</p>
                            )}
                        </div>
                    </form>

                    {(loadingSuggestions || suggestedUsers.length > 0) && (
                        <div>
                            <h4 className="text-sm font-medium text-brand-text-main mb-3">
                                Đề xuất thành viên
                            </h4>
                            {loadingSuggestions ? (
                                <div className="flex items-center justify-center py-8">
                                    <div className="text-brand-text-muted">Đang tải đề xuất...</div>
                                </div>
                            ) : (
                                <div className="space-y-2 max-h-60 overflow-y-auto">
                                    {suggestedUsers.map((user) => (
                                        <div
                                            key={user.id}
                                            className="flex items-center justify-between p-3 bg-brand-surface-soft border border-theme rounded-theme"
                                        >
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div className="w-10 h-10 rounded-full overflow-hidden bg-brand-surface flex items-center justify-center flex-shrink-0">
                                                    {user.avatar ? (
                                                        <img
                                                            src={user.avatar}
                                                            alt={user.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <span className="text-brand-text-main font-medium text-sm">
                                                            {user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-brand-text-main font-medium truncate">
                                                            {user.name || user.email.split('@')[0]}
                                                        </p>
                                                    </div>
                                                    <p className="text-brand-text-muted text-sm truncate">{user.email}</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleInviteSuggestedUser(user)}
                                                disabled={loading}
                                                className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-success-500 hover:bg-success-600 text-white rounded-theme disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                Mời
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="mt-6 text-sm text-brand-text-muted">
                        <p>Lưu ý: Chỉ có thể mời thành viên trong hệ thống.</p>
                    </div>
                </div>
                <div className="flex justify-end gap-3 p-5 border-t border-theme">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 btn-outline-theme rounded-theme"
                    >
                        Đóng
                    </button>
                </div>
            </div>

            {/* Sent Invitations Modal */}
            <SentInvitationsModal
                isOpen={isHistoryOpen}
                onClose={closeHistory}
                teamId={teamId}
                teamName={teamName}
            />
        </PortalModal>
    );
}
