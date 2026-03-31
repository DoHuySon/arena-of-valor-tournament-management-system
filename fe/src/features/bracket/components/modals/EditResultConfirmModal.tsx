import { BsX } from 'react-icons/bs';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import { MatchPermissions } from '../../types/matchDetail.types';
import { MatchFinishType } from '../../types';

interface EditResultConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    matchId: number;
    editResultScoreA: string;
    editResultScoreB: string;
    editResultWinner: number | null;
    editResultFinishType: MatchFinishType;
    editResultReason: string;
    detailScoreA: number | null;
    detailScoreB: number | null;
    detailWinnerId: number | null;
    detailFinishType: MatchFinishType | null;
    teamAId: number | undefined;
    teamAName: string | undefined;
    teamBName: string | undefined;
    permissions: MatchPermissions | null;
    onConfirm: () => void;
    isSaving: boolean;
}

export const EditResultConfirmModal: React.FC<EditResultConfirmModalProps> = ({
    isOpen,
    onClose,
    matchId,
    editResultScoreA,
    editResultScoreB,
    editResultWinner,
    editResultFinishType,
    editResultReason,
    detailScoreA,
    detailScoreB,
    detailWinnerId,
    detailFinishType,
    teamAId,
    teamAName = 'Đội A',
    teamBName = 'Đội B',
    permissions,
    onConfirm,
    isSaving,
}) => {
    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="w-full max-w-md">
            <div className="bg-brand-surface text-brand-text-main border border-theme rounded-theme overflow-hidden shadow-2xl">
                <div className="px-6 py-5 border-b border-theme bg-brand-surface-soft">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs uppercase tracking-widest text-brand-text-muted font-medium">Xác nhận hiệu chỉnh</p>
                            <h2 className="text-xl font-bold text-brand-text-main mt-1">Match {matchId}</h2>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-theme hover:bg-brand-accent-soft transition-colors border border-transparent hover:border-theme"
                            aria-label="Đóng"
                            disabled={isSaving}
                        >
                            <BsX className="w-5 h-5 text-brand-text-muted hover:text-brand-text-main transition-colors" />
                        </button>
                    </div>
                </div>

                <div className="px-6 py-5 space-y-4">
                    <div className="bg-brand-surface-soft border border-theme rounded-theme px-5 py-4 space-y-3">
                        <p className="text-xs uppercase tracking-wide text-brand-text-muted mb-3 font-semibold">Thay đổi kết quả</p>
                        <div className="space-y-3">
                            <div className="flex items-center justify-between p-3 bg-brand-surface rounded-theme">
                                <span className="text-brand-text-muted text-sm">Điểm {teamAName}:</span>
                                <span className="font-bold text-brand-text-main text-base">
                                    <span className="text-brand-text-muted">{detailScoreA ?? '0'}</span>
                                    <span className="mx-2 text-brand-text-muted">→</span>
                                    <span className="text-brand-accent">{editResultScoreA || '0'}</span>
                                </span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-brand-surface rounded-theme">
                                <span className="text-brand-text-muted text-sm">Điểm {teamBName}:</span>
                                <span className="font-bold text-brand-text-main text-base">
                                    <span className="text-brand-text-muted">{detailScoreB ?? '0'}</span>
                                    <span className="mx-2 text-brand-text-muted">→</span>
                                    <span className="text-brand-accent">{editResultScoreB || '0'}</span>
                                </span>
                            </div>
                            {permissions?.canEditResult && (
                                <>
                                    <div className="flex items-center justify-between p-3 bg-brand-surface rounded-theme">
                                        <span className="text-brand-text-muted text-sm">Đội thắng:</span>
                                        <span className="font-bold text-brand-text-main text-sm">
                                            <span className="text-brand-text-muted">
                                                {detailWinnerId
                                                    ? teamAId === detailWinnerId
                                                        ? teamAName
                                                        : teamBName
                                                    : 'Chưa chọn'}
                                            </span>
                                            <span className="mx-2 text-brand-text-muted">→</span>
                                            <span className="text-brand-accent">
                                                {editResultFinishType === 'DOUBLE_FORFEIT'
                                                    ? 'Không có'
                                                    : editResultWinner
                                                        ? teamAId === editResultWinner
                                                            ? teamAName
                                                            : teamBName
                                                        : 'Chưa chọn'}
                                            </span>
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between p-3 bg-brand-surface rounded-theme">
                                        <span className="text-brand-text-muted text-sm">Hình thức:</span>
                                        <span className="font-bold text-brand-text-main text-sm">
                                            <span className="text-brand-text-muted">{detailFinishType || 'NORMAL'}</span>
                                            <span className="mx-2 text-brand-text-muted">→</span>
                                            <span className="text-brand-accent">{editResultFinishType}</span>
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                    {editResultReason && (
                        <div className="bg-brand-surface-soft border border-theme rounded-theme px-5 py-4">
                            <p className="text-xs uppercase tracking-wide text-brand-text-muted mb-2 font-semibold">Lý do:</p>
                            <p className="text-sm text-brand-text-main">{editResultReason}</p>
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-3 px-6 py-4 border-t border-theme bg-brand-surface">
                    <button
                        onClick={onClose}
                        className="btn-outline-theme px-4 py-2.5 text-sm font-medium"
                        disabled={isSaving}
                    >
                        Hủy
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isSaving}
                        className="px-5 py-2.5 text-sm rounded-theme bg-orange-600 hover:bg-orange-500 text-white transition-all disabled:opacity-50 font-semibold flex items-center gap-2"
                    >
                        {isSaving && (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                        )}
                        {isSaving ? 'Đang xử lý...' : 'Xác nhận'}
                    </button>
                </div>
            </div>
        </PortalModal>
    );
};
