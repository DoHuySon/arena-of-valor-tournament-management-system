import { BsX } from 'react-icons/bs';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import { BracketTreeNode } from '../../types';
import { MatchPermissions } from '../../types/matchDetail.types';
import { MatchFinishType } from '../../types';

interface EditResultModalProps {
    isOpen: boolean;
    onClose: () => void;
    match: BracketTreeNode;
    permissions: MatchPermissions | null;
    editResultScoreA: string;
    editResultScoreB: string;
    editResultWinner: number | null;
    editResultFinishType: MatchFinishType;
    editResultReason: string;
    setEditResultScoreA: (value: string) => void;
    setEditResultScoreB: (value: string) => void;
    setEditResultWinner: (value: number | null) => void;
    setEditResultFinishType: (value: MatchFinishType) => void;
    setEditResultReason: (value: string) => void;
    onContinue: () => void;
    isSaving: boolean;
}

export const EditResultModal: React.FC<EditResultModalProps> = ({
    isOpen,
    onClose,
    match,
    permissions,
    editResultScoreA,
    editResultScoreB,
    editResultWinner,
    editResultFinishType,
    editResultReason,
    setEditResultScoreA,
    setEditResultScoreB,
    setEditResultWinner,
    setEditResultFinishType,
    setEditResultReason,
    onContinue,
    isSaving,
}) => {
    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="w-full max-w-md">
            <div className="bg-brand-surface text-brand-text-main border border-theme rounded-theme overflow-hidden shadow-2xl">
                <div className="px-6 py-5 border-b border-theme bg-brand-surface-soft">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs uppercase tracking-widest text-brand-text-muted font-medium">Hiệu chỉnh kết quả</p>
                            <h2 className="text-xl font-bold text-brand-text-main mt-1">Match {match.id}</h2>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-theme hover:bg-brand-accent-soft transition-colors border border-transparent hover:border-theme"
                            aria-label="Đóng"
                        >
                            <BsX className="w-5 h-5 text-brand-text-muted hover:text-brand-text-main transition-colors" />
                        </button>
                    </div>
                </div>

                <div className="px-6 py-5 space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-brand-text-muted mb-2">
                                Điểm {match.teamA?.name || 'Đội A'}
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={editResultScoreA}
                                onChange={(e) => setEditResultScoreA(e.target.value)}
                                className="input-theme w-full text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-brand-text-muted mb-2">
                                Điểm {match.teamB?.name || 'Đội B'}
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={editResultScoreB}
                                onChange={(e) => setEditResultScoreB(e.target.value)}
                                className="input-theme w-full text-sm"
                            />
                        </div>
                    </div>

                    {permissions?.canEditResult && (
                        <>
                            <div>
                                <label className="block text-xs font-semibold text-brand-text-muted mb-3">Hình thức kết thúc</label>
                                <div className="space-y-2.5 bg-brand-surface-soft rounded-theme p-3">
                                    <label className="flex items-center gap-3 cursor-pointer p-2 rounded-theme hover:bg-brand-accent-soft transition-colors">
                                        <input
                                            type="radio"
                                            name="editResultFinishType"
                                            value="NORMAL"
                                            checked={editResultFinishType === 'NORMAL'}
                                            onChange={() => setEditResultFinishType('NORMAL')}
                                            className="text-brand-accent focus:ring-brand-accent w-4 h-4"
                                        />
                                        <span className="text-sm text-brand-text-main">Trận kết thúc bình thường (NORMAL)</span>
                                    </label>
                                    <label className="flex items-center gap-3 cursor-pointer p-2 rounded-theme hover:bg-brand-accent-soft transition-colors">
                                        <input
                                            type="radio"
                                            name="editResultFinishType"
                                            value="DOUBLE_FORFEIT"
                                            checked={editResultFinishType === 'DOUBLE_FORFEIT'}
                                            onChange={() => setEditResultFinishType('DOUBLE_FORFEIT')}
                                            className="text-orange-500 focus:ring-orange-500 w-4 h-4"
                                        />
                                        <span className="text-sm text-brand-text-main">Xử thua cả 2 đội (Double forfeit)</span>
                                    </label>
                                    <label className="flex items-center gap-3 cursor-pointer p-2 rounded-theme hover:bg-brand-accent-soft transition-colors">
                                        <input
                                            type="radio"
                                            name="editResultFinishType"
                                            value="KNOCKOUT"
                                            checked={editResultFinishType === 'KNOCKOUT'}
                                            onChange={() => setEditResultFinishType('KNOCKOUT')}
                                            className="text-error-500 focus:ring-error-500 w-4 h-4"
                                        />
                                        <span className="text-sm text-brand-text-main">Thắng do đối thủ bỏ cuộc / bị xử thua (Knockout)</span>
                                    </label>
                                </div>
                            </div>

                            {editResultFinishType !== 'DOUBLE_FORFEIT' && (
                                <div>
                                    <label className="block text-xs font-semibold text-brand-text-muted mb-2">Đội thắng</label>
                                    <select
                                        value={editResultWinner ?? ''}
                                        onChange={(e) =>
                                            setEditResultWinner(e.target.value ? Number(e.target.value) : null)
                                        }
                                        className="input-theme w-full text-sm"
                                    >
                                        <option value="">Chưa chọn</option>
                                        {match.teamA && <option value={match.teamA.id}>{match.teamA.name}</option>}
                                        {match.teamB && <option value={match.teamB.id}>{match.teamB.name}</option>}
                                    </select>
                                </div>
                            )}
                        </>
                    )}

                    <div>
                        <label className="block text-xs font-semibold text-brand-text-muted mb-2">Lý do hiệu chỉnh <span className="text-brand-text-muted font-normal">(tùy chọn)</span></label>
                        <textarea
                            value={editResultReason}
                            onChange={(e) => setEditResultReason(e.target.value)}
                            rows={3}
                            className="input-theme w-full text-sm resize-none"
                            placeholder="Nhập lý do hiệu chỉnh kết quả..."
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-3 px-6 py-4 border-t border-theme bg-brand-surface">
                    <button
                        onClick={onClose}
                        className="btn-outline-theme px-4 py-2.5 text-sm font-medium"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={onContinue}
                        disabled={isSaving}
                        className="px-5 py-2.5 text-sm rounded-theme bg-orange-600 hover:bg-orange-500 text-white transition-all disabled:opacity-50 font-semibold"
                    >
                        Tiếp tục
                    </button>
                </div>
            </div>
        </PortalModal>
    );
};
