import { useState, useRef, useEffect } from 'react';
import { BsX, BsTrash } from 'react-icons/bs';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import userService from '../../services/userService';

interface SuggestedUser {
    id: string;
    name: string;
    email: string;
    avatar?: string;
}

interface AddTeamModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreateTeam: (teamData: { name: string; logo?: File; inviteEmails: string[] }) => Promise<void>;
}

export default function AddTeamModal({ isOpen, onClose, onCreateTeam }: AddTeamModalProps) {
    const [teamName, setTeamName] = useState('');
    const [inviteEmails, setInviteEmails] = useState<string[]>([]);
    const [emailInput, setEmailInput] = useState('');
    const emailInputRef = useRef<HTMLInputElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [suggestedUsers, setSuggestedUsers] = useState<SuggestedUser[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);

    // Load suggested users when modal opens
    useEffect(() => {
        const loadSuggestedUsers = async () => {
            if (isOpen) {
                await refreshSuggestedUsers();
            } else {
                setSuggestedUsers([]);
                setTeamName('');
                setInviteEmails([]);
                setEmailInput('');
                setError(null);
            }
        };

        loadSuggestedUsers();
    }, [isOpen]);

    const refreshSuggestedUsers = async () => {
        setLoadingSuggestions(true);
        try {
            // Call API without teamId since we're creating a new team
            const response = await userService.getSuggestedMembers();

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


    const handleEmailInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setEmailInput(e.target.value);
    };

    const MAX_INVITES = 6;
    const addEmail = (email: string) => {
        const trimmed = email.trim();
        if (!trimmed) return;
        if (inviteEmails.includes(trimmed)) return;
        if (inviteEmails.length >= MAX_INVITES) return;
        setInviteEmails([...inviteEmails, trimmed]);
        setEmailInput('');
    };

    const handleEmailInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === ',') {
            e.preventDefault();
            if (emailInput.trim() && inviteEmails.length < MAX_INVITES) {
                addEmail(emailInput);
            }
        } else if (e.key === 'Backspace' && !emailInput && inviteEmails.length > 0) {
            setInviteEmails(inviteEmails.slice(0, -1));
        }
    };

    const handleRemoveEmail = (index: number) => {
        setInviteEmails(inviteEmails.filter((_, i) => i !== index));
        setTimeout(() => {
            emailInputRef.current?.focus();
        }, 0);
    };

    const handleInviteSuggestedUser = (user: SuggestedUser) => {
        if (inviteEmails.length >= MAX_INVITES) {
            return;
        }
        if (!inviteEmails.includes(user.email)) {
            setInviteEmails([...inviteEmails, user.email]);
        }
    };


    const handleCreateTeam = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        
        const trimmedName = teamName.trim();
        if (!trimmedName) {
            setError('Vui lòng nhập tên team');
            return;
        }
        if (trimmedName.length < 3) {
            setError('Tên team phải có ít nhất 3 ký tự');
            return;
        }
        if (trimmedName.length > 50) {
            setError('Tên team không được quá 50 ký tự');
            return;
        }
        
        setLoading(true);
        try {
            await onCreateTeam({
                name: trimmedName,
                inviteEmails: inviteEmails
            });

            setTeamName('');
            setInviteEmails([]);
            setEmailInput('');
            onClose();
        } catch (err: any) {
            setError(err.message || 'Không thể tạo team. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="w-full max-w-2xl">
            <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme overflow-hidden">
                {/* Header */}
                <div className="flex justify-between items-center p-5 border-b border-theme">
                    <h3 className="text-lg font-medium text-brand-text-main">Tạo team mới</h3>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full hover:bg-brand-surface-soft transition-all"
                    >
                        <BsX className="w-6 h-6 text-brand-text-muted hover:text-brand-text-main" />
                    </button>
                </div>

                {/* Body */}
                <form onSubmit={handleCreateTeam} className="p-5">
                    <div className="space-y-4">
                        {/* Team Name */}
                        <div>
                            <label htmlFor="team-name" className="block text-sm font-medium text-brand-text-muted mb-1">
                                Tên team <span className="text-error-500">*</span>
                            </label>
                            <input
                                id="team-name"
                                type="text"
                                placeholder="Nhập tên team (tối đa 50 ký tự)"
                                value={teamName}
                                onChange={(e) => setTeamName(e.target.value)}
                                maxLength={50}
                                className="w-full input-theme"
                            />
                            <p className="text-xs text-brand-text-muted mt-1">{teamName.length}/50 ký tự</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-brand-text-muted mb-1">
                                Mời thành viên (tùy chọn)
                            </label>
                            <div className="flex flex-wrap items-center gap-2 bg-brand-surface-soft border border-theme rounded-theme p-2 min-h-[48px]">
                                {inviteEmails.map((email, idx) => (
                                    <span
                                        key={email + idx}
                                        className="flex items-center bg-brand-accent text-white rounded-theme px-3 py-1 text-sm mr-1 mb-1 gap-1 border border-brand-accent/40"
                                    >
                                        {email}
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveEmail(idx)}
                                            className="ml-1 text-white/70 hover:text-error-400 focus:outline-none"
                                            tabIndex={-1}
                                        >
                                            <BsTrash className="w-3 h-3" />
                                        </button>
                                    </span>
                                ))}
                                <input
                                    ref={emailInputRef}
                                    type="text"
                                    value={emailInput}
                                    onChange={handleEmailInputChange}
                                    onKeyDown={handleEmailInputKeyDown}
                                    placeholder={inviteEmails.length >= MAX_INVITES ? "Đã đạt tối đa 6 thành viên" : "Nhập email và nhấn Enter hoặc Space"}
                                    className="flex-1 min-w-[120px] bg-transparent border-none outline-none text-brand-text-main p-2 disabled:opacity-60"
                                    disabled={inviteEmails.length >= MAX_INVITES}
                                />
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="mt-4 p-3 bg-error-500/20 border border-error-400/30 rounded-theme">
                            <p className="text-sm text-error-400">{error}</p>
                        </div>
                    )}

                    <div className="mt-6 text-sm text-brand-text-muted">
                        <p>• Chỉ có thể mời thành viên đã đăng ký trong hệ thống</p>
                        <p>• Mời thêm tối đa 6 thành viên</p>
                    </div>
                </form>

                {/* Suggested Users Section */}
                {(loadingSuggestions || suggestedUsers.length > 0) && (
                    <div className="px-5 pb-5">
                        <h4 className="text-sm font-medium text-gray-300 mb-3">
                            Đề xuất thành viên
                        </h4>
                        {loadingSuggestions ? (
                            <div className="flex items-center justify-center py-8">
                                <div className="text-gray-400">Đang tải đề xuất...</div>
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-60 overflow-y-auto">
                                {suggestedUsers.length > 10 && (
                                    <p className="text-xs text-brand-text-muted mb-2">Hiển thị {Math.min(10, suggestedUsers.length)} / {suggestedUsers.length} người dùng</p>
                                )}
                                {suggestedUsers.slice(0, 10).map((user) => (
                                    <div
                                        key={user.id}
                                        className="flex items-center justify-between p-3 bg-brand-surface-soft border border-theme rounded-theme hover:bg-brand-surface transition-colors"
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
                                            disabled={loading || inviteEmails.includes(user.email) || inviteEmails.length >= MAX_INVITES}
                                            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-success-500 hover:bg-success-600 text-white rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {inviteEmails.includes(user.email) ? 'Đã mời' : 'Mời'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Footer */}
                <div className="flex justify-end gap-3 p-5 border-t border-theme">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 btn-outline-theme rounded-theme transition-colors duration-150 ease-in-out"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleCreateTeam}
                        disabled={loading || !teamName.trim()}
                        className="px-4 py-2 btn-primary-theme rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed duration-300"
                    >
                        {loading ? 'Đang tạo...' : 'Tạo team'}
                    </button>
                </div>
            </div>
        </PortalModal>
    );
}
