import { BsX, BsCheck, BsXCircle } from 'react-icons/bs';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import { useState } from 'react';

interface Invitation {
    id: string;
    teamName: string;       // Tên đội tham gia giải
    tournamentName: string; // Tên giải đấu
    inviter: string;        // Người mời
    date: string;           // Ngày mời
    expireDate: string;     // Ngày hết hạn
}

interface TournamentInvitationModalProps {
    isOpen: boolean;
    onClose: () => void;
    invitations: Invitation[];
    onAccept: (invitationId: string) => Promise<void>;
    onDecline: (invitationId: string) => Promise<void>;
}

export default function TournamentInvitationModal({
    isOpen,
    onClose,
    invitations,
    onAccept,
    onDecline
}: TournamentInvitationModalProps) {
    const [loadingId, setLoadingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleAccept = async (id: string) => {
        setLoadingId(id);
        setError(null);
        try {
            await onAccept(id);
        } catch (err: any) {
            setError(err.message || 'Không thể xác nhận tham gia. Vui lòng thử lại.');
        } finally {
            setLoadingId(null);
        }
    };

    const handleDecline = async (id: string) => {
        setLoadingId(id);
        setError(null);
        try {
            await onDecline(id);
        } catch (err: any) {
            setError(err.message || 'Không thể từ chối. Vui lòng thử lại.');
        } finally {
            setLoadingId(null);
        }
    };

    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="w-full max-w-2xl">
            <div className="bg-black/80 backdrop-blur-xl border border-white/10 rounded-xl shadow-lg overflow-hidden">
                {/* Header */}
                <div className="flex justify-between items-center p-5 border-b border-white/10">
                    <h3 className="text-lg font-medium text-white">Lời mời tham gia giải đấu</h3>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full hover:bg-white/10 transition-all"
                    >
                        <BsX className="w-6 h-6 text-gray-400 hover:text-white" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5">
                    <div className="max-h-96 overflow-auto pr-1">
                        {invitations.length === 0 ? (
                            <div className="text-gray-400 text-center py-8">Không có lời mời nào.</div>
                        ) : (
                            <ul className="space-y-4">
                                {invitations.map((inv) => (
                                    <li key={inv.id} className="bg-white/5 border border-white/10 rounded-lg p-4 flex flex-col gap-3">
                                        <div className="flex items-start justify-between gap-4">
                                            {/* Left: tournament & team info */}
                                            <div className="flex-1">
                                                <div className="text-white font-semibold text-base mb-1">{inv.tournamentName}</div>
                                                <div className="flex items-center gap-2 text-sm">
                                                    <span className="text-gray-400">Tham gia với đội:</span>
                                                    <span className="text-blue-300 font-medium">{inv.teamName}</span>
                                                </div>
                                                <div className="text-gray-400 text-sm mt-1">Mời bởi: {inv.inviter}</div>
                                            </div>
                                            {/* Right: date & expire */}
                                            <div className="text-right min-w-[110px]">
                                                <div className="text-gray-500 text-xs">Ngày mời:</div>
                                                <div className="text-white text-sm">{inv.date}</div>
                                                <div className="text-gray-500 text-xs mt-1">Hết hạn:</div>
                                                <div className="text-red-400 text-xs">{inv.expireDate || '--/--/----'}</div>
                                            </div>
                                        </div>
                                        {/* Bottom: action buttons */}
                                        <div className="flex gap-2 mt-3">
                                            <button
                                                title="Từ chối"
                                                onClick={() => handleDecline(inv.id)}
                                                disabled={loadingId === inv.id}
                                                className="flex-1 p-2 rounded-lg border border-red-400 text-red-400 hover:bg-red-500/10 hover:text-red-500 transition-colors disabled:opacity-60"
                                            >
                                                <BsXCircle className="inline-block mr-1 w-5 h-5 align-middle" /> Từ chối
                                            </button>
                                            <button
                                                title="Đồng ý"
                                                onClick={() => handleAccept(inv.id)}
                                                disabled={loadingId === inv.id}
                                                className="flex-1 p-2 rounded-lg border border-green-400 text-green-400 hover:bg-green-500/10 hover:text-green-500 transition-colors disabled:opacity-60"
                                            >
                                                <BsCheck className="inline-block mr-1 w-5 h-5 align-middle" /> Đồng ý
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    {error && <p className="mt-4 text-sm text-red-400 text-center">{error}</p>}
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 p-5 border-t border-white/10">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg border border-white/10 hover:bg-white/5 text-white transition-colors"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </PortalModal>
    );
}
