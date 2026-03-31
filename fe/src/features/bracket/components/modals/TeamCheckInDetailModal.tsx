import React, { useState, useEffect } from 'react';
import { FaTimes, FaImage } from 'react-icons/fa';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import { toast } from 'react-toastify';
import { getTeamMembers, TeamRosterMember } from '../../services/teamApiService';

interface TeamCheckInDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    teamId: number;
    teamName: string;
    registrationId: number; // TournamentRegistration ID
    matchId: number;
    roundNumber?: number;
    scheduledTime?: string | null;
    action: 'checkIn' | 'disqualify';
    onConfirm: (reason?: string) => Promise<void>;
}

export const TeamCheckInDetailModal: React.FC<TeamCheckInDetailModalProps> = ({
    isOpen,
    onClose,
    teamId: _teamId, // Reserved for future use
    teamName,
    registrationId,
    matchId,
    roundNumber,
    scheduledTime,
    action,
    onConfirm,
}) => {
    const [members, setMembers] = useState<TeamRosterMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [disqualifyReason, setDisqualifyReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
    const [selectedImageTitle, setSelectedImageTitle] = useState<string>('');

    useEffect(() => {
        if (isOpen && registrationId) {
            loadTeamMembers();
        }
    }, [isOpen, registrationId]);

    const loadTeamMembers = async () => {
        setLoading(true);
        try {
            const data = await getTeamMembers(registrationId);
            setMembers(data);
        } catch (error: any) {
            console.error('Failed to load team members:', error);
            toast.error(error?.response?.data?.message || 'Không thể tải thông tin thành viên');
            setMembers([]);
        } finally {
            setLoading(false);
        }
    };

    const handleConfirm = async () => {
        if (action === 'disqualify' && !disqualifyReason.trim()) {
            toast.error('Vui lòng nhập lý do bỏ giải');
            return;
        }

        setSubmitting(true);
        try {
            await onConfirm(action === 'disqualify' ? disqualifyReason.trim() : undefined);
            setDisqualifyReason('');
            onClose();
        } catch (error) {
            // Error already handled by parent
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="w-full max-w-4xl">
            <div className="bg-brand-surface border border-theme rounded-theme overflow-hidden shadow-2xl">
                {/* Header */}
                <div className="bg-brand-surface-soft border-b border-theme px-6 py-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-xl font-bold text-brand-text-main">
                                {action === 'checkIn' ? 'Check-in' : 'Bỏ giải'} - {teamName}
                            </h3>
                            <div className="text-xs text-brand-text-muted mt-1 flex items-center gap-3">
                                <span>Match {matchId}</span>
                                {roundNumber && <span>Vòng {roundNumber}</span>}
                                {scheduledTime && (
                                    <span>{new Date(scheduledTime).toLocaleString('vi-VN')}</span>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-brand-accent-soft rounded-theme transition-colors border border-transparent hover:border-theme"
                        >
                            <FaTimes className="text-brand-text-muted w-5 h-5 hover:text-brand-text-main transition-colors" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="max-h-[60vh] overflow-y-auto px-6 py-5">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-12 gap-3">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-accent"></div>
                            <p className="text-brand-text-muted text-sm">Đang tải thông tin thành viên...</p>
                        </div>
                    ) : members.length === 0 ? (
                        <div className="text-center py-12">
                            <p className="text-brand-text-muted text-sm">Không có thành viên nào</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {members.map((member) => (
                                <div
                                    key={member.rosterId}
                                    className="bg-brand-surface-soft rounded-theme p-5 border border-theme shadow-lg"
                                >
                                    <div className="flex items-start gap-4">
                                        {/* Avatar */}
                                        {member.userAvatar ? (
                                            <img
                                                src={member.userAvatar}
                                                alt={member.realName}
                                                className="w-16 h-16 rounded-full object-cover border-2 border-brand-accent"
                                            />
                                        ) : (
                                            <div className="w-16 h-16 rounded-full bg-brand-accent flex items-center justify-center text-brand-text-main font-bold text-lg">
                                                {member.realName.charAt(0)}
                                            </div>
                                        )}

                                        <div className="flex-1">
                                            {/* Member Info */}
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <h4 className="text-brand-text-main font-bold text-lg">{member.realName}</h4>
                                                    <p className="text-brand-text-muted text-sm font-semibold mt-1">
                                                        Ingame: {member.inGameName}
                                                    </p>
                                                    <p className="text-brand-text-muted text-xs mt-1 inline-flex gap-2 flex-wrap">
                                                        <span>
                                                            <span className="font-semibold">Số CCCD:</span>{' '}
                                                            {member.identityCard || 'Chưa cập nhật'}
                                                        </span>
                                                        <span>
                                                            <span className="font-semibold">Ngày cấp:</span>{' '}
                                                            {member.identityCardIssueDate
                                                                ? new Date(member.identityCardIssueDate).toLocaleDateString('vi-VN')
                                                                : 'Chưa cập nhật'}
                                                        </span>
                                                        <span>
                                                            <span className="font-semibold">Nơi cấp:</span>{' '}
                                                            {member.identityCardIssuePlace || 'Chưa cập nhật'}
                                                        </span>
                                                    </p>
                                                    <p className="text-brand-text-muted text-xs">
                                                        <span className="font-semibold">Game ID:</span> {member.gameId}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Ban Status */}
                                            {member.banStatus === 'ACTIVE' && (
                                                <div className="mt-4 p-4 bg-error-500/10 border-l-4 border-error-500 rounded-theme">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <div className="px-3 py-1 bg-error-600 text-white rounded-theme font-bold text-xs">
                                                            Đang cấm
                                                        </div>
                                                    </div>
                                                    {member.banReason && (
                                                        <p className="text-brand-text-main text-sm mb-1">
                                                            <span className="font-semibold text-error-300">Lý do:</span> {member.banReason}
                                                        </p>
                                                    )}
                                                    <div className="flex items-center gap-4 text-xs text-brand-text-muted mt-2">
                                                        {member.banStartDate && (
                                                            <span>
                                                                <span className="font-semibold">Từ:</span>{' '}
                                                                {new Date(member.banStartDate).toLocaleDateString('vi-VN')}
                                                            </span>
                                                        )}
                                                        {member.banEndDate && (
                                                            <span>
                                                                <span className="font-semibold">Đến:</span>{' '}
                                                                {new Date(member.banEndDate).toLocaleDateString('vi-VN')}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Images Section - CCCD & Student Card */}
                                            <div className="mt-3 grid grid-cols-3 gap-2">
                                                {/* CCCD Front */}
                                                <div>
                                                    <p className="text-brand-text-muted text-[10px] font-semibold mb-1">
                                                        CCCD mặt trước
                                                        {!member.identityCardFrontImage && (
                                                            <span className="text-warning-500 ml-1">*</span>
                                                        )}
                                                    </p>
                                                    {member.identityCardFrontImage ? (
                                                        <img
                                                            src={member.identityCardFrontImage}
                                                            alt="CCCD mặt trước"
                                                            className="w-full h-16 object-cover rounded-theme border border-theme cursor-pointer hover:border-brand-accent transition-colors"
                                                            onClick={() => {
                                                                setSelectedImageUrl(member.identityCardFrontImage!);
                                                                setSelectedImageTitle(`${member.realName} - CCCD mặt trước`);
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="w-full h-16 bg-brand-surface rounded-theme border border-dashed border-theme flex flex-col items-center justify-center">
                                                            <FaImage className="text-brand-text-muted text-xs" />
                                                            <p className="text-brand-text-muted text-[8px]">Chưa có</p>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* CCCD Back */}
                                                <div>
                                                    <p className="text-brand-text-muted text-[10px] font-semibold mb-1">
                                                        CCCD mặt sau
                                                        {!member.identityCardBackImage && (
                                                            <span className="text-warning-500 ml-1">*</span>
                                                        )}
                                                    </p>
                                                    {member.identityCardBackImage ? (
                                                        <img
                                                            src={member.identityCardBackImage}
                                                            alt="CCCD mặt sau"
                                                            className="w-full h-16 object-cover rounded-theme border border-theme cursor-pointer hover:border-brand-accent transition-colors"
                                                            onClick={() => {
                                                                setSelectedImageUrl(member.identityCardBackImage!);
                                                                setSelectedImageTitle(`${member.realName} - CCCD mặt sau`);
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="w-full h-16 bg-brand-surface rounded-theme border border-dashed border-theme flex flex-col items-center justify-center">
                                                            <FaImage className="text-brand-text-muted text-xs" />
                                                            <p className="text-brand-text-muted text-[8px]">Chưa có</p>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Student Card */}
                                                <div>
                                                    <p className="text-brand-text-muted text-[10px] font-semibold mb-1">
                                                        Thẻ SV
                                                        {!member.studentCardImage && (
                                                            <span className="text-warning-500 ml-1">*</span>
                                                        )}
                                                    </p>
                                                    {member.studentCardImage ? (
                                                        <img
                                                            src={member.studentCardImage}
                                                            alt="Thẻ sinh viên"
                                                            className="w-full h-16 object-cover rounded-theme border border-theme cursor-pointer hover:border-brand-accent transition-colors"
                                                            onClick={() => {
                                                                setSelectedImageUrl(member.studentCardImage!);
                                                                setSelectedImageTitle(`${member.realName} - Thẻ sinh viên`);
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="w-full h-16 bg-brand-surface rounded-theme border border-dashed border-theme flex flex-col items-center justify-center">
                                                            <FaImage className="text-brand-text-muted text-xs" />
                                                            <p className="text-brand-text-muted text-[8px]">Chưa có</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Disqualify Reason */}
                {action === 'disqualify' && (
                    <div className="px-6 pb-5">
                        <label className="block text-sm font-semibold text-brand-text-main mb-2">
                            Lý do bỏ giải <span className="text-error-400">*</span>
                        </label>
                        <textarea
                            value={disqualifyReason}
                            onChange={(e) => setDisqualifyReason(e.target.value)}
                            rows={3}
                            className="input-theme w-full text-sm resize-none"
                            placeholder="Ví dụ: Quá thời gian check-in, vi phạm quy định..."
                        />
                    </div>
                )}

                {/* Footer */}
                <div className="bg-brand-surface border-t border-theme px-6 py-4 flex gap-3 justify-end">
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        className="btn-outline-theme px-4 py-2.5 font-medium disabled:opacity-50"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={submitting || loading}
                        className={`px-5 py-2.5 rounded-theme text-white font-semibold transition-all disabled:opacity-50 flex items-center gap-2 ${action === 'checkIn'
                            ? 'bg-success-600 hover:bg-success-500'
                            : 'bg-error-600 hover:bg-error-500'
                            }`}
                    >
                        {submitting && (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                        )}
                        {action === 'checkIn' ? 'Xác nhận Check-in' : 'Xác nhận Bỏ giải'}
                    </button>
                </div>
            </div>

            {/* Image Preview Modal */}
            {selectedImageUrl && (
                <>
                    <div
                        className="fixed inset-0 bg-black/95 z-[100]"
                        onClick={() => setSelectedImageUrl(null)}
                    />
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                        <div className="relative max-w-4xl w-full">
                            <button
                                onClick={() => setSelectedImageUrl(null)}
                                className="absolute -top-12 right-0 p-2 bg-brand-surface hover:bg-brand-surface-soft rounded-theme transition-colors border border-theme"
                            >
                                <FaTimes className="text-brand-text-main" />
                            </button>
                            {selectedImageTitle && (
                                <p className="absolute -top-12 left-0 text-brand-text-main font-semibold text-lg">
                                    {selectedImageTitle}
                                </p>
                            )}
                            <img
                                src={selectedImageUrl}
                                alt="Preview"
                                className="w-full h-auto max-h-[85vh] object-contain rounded-theme"
                            />
                        </div>
                    </div>
                </>
            )}
        </PortalModal>
    );
};
