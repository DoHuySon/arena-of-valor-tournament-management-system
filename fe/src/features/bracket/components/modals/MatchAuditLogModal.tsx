import PortalModal from '../../../../components/ui/modal/PortalModal';
import { BracketTreeNode } from '../../types';
import { MatchAuditLog, AuditAction } from '../../types/matchDetail.types';

interface MatchAuditLogModalProps {
    isOpen: boolean;
    onClose: () => void;
    match: BracketTreeNode;
    auditLogs: MatchAuditLog[];
}

export const MatchAuditLogModal: React.FC<MatchAuditLogModalProps> = ({
    isOpen,
    onClose,
    match,
    auditLogs,
}) => {
    const getActionLabel = (action: AuditAction): string => {
        switch (action) {
            case 'MATCH_START':
                return 'Bắt đầu trận đấu';
            case 'SCORE_UPDATE':
                return 'Cập nhật tỉ số';
            case 'MATCH_FINISH':
                return 'Kết thúc trận đấu';
            case 'EDIT_RESULT':
                return 'Hiệu chỉnh kết quả';
            case 'REPORT_ISSUE':
                return 'Báo cáo vi phạm';
            case 'AUTO_ADVANCE':
                return 'Tự động tiến';
            default:
                return action;
        }
    };

    const getActionBadgeStyle = (action: AuditAction) => {
        switch (action) {
            case 'MATCH_START':
                return 'bg-success-500/15 text-success-300 border-success-500/40';
            case 'SCORE_UPDATE':
                return 'bg-brand-accent/15 text-brand-accent border-brand-accent/40';
            case 'MATCH_FINISH':
                return 'bg-warning-500/15 text-warning-300 border-warning-500/40';
            case 'EDIT_RESULT':
                return 'bg-brand-accent/15 text-brand-accent border-brand-accent/40';
            case 'REPORT_ISSUE':
                return 'bg-error-500/15 text-error-300 border-error-500/40';
            case 'AUTO_ADVANCE':
                return 'bg-purple-500/15 text-purple-300 border-purple-500/40';
            default:
                return 'bg-brand-surface-soft text-brand-text-muted border-theme';
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="w-full max-w-2xl">
            <div className="bg-brand-surface text-brand-text-main border border-theme rounded-theme overflow-hidden shadow-2xl">
                {/* Header */}
                <div className="bg-brand-surface-soft border-b border-theme px-6 py-5">
                    <div className="flex items-start justify-between">
                        <div className="flex-1">
                            <div className="mb-2">
                                <p className="text-xs uppercase tracking-widest text-brand-text-muted font-medium">Lịch sử thay đổi</p>
                                <h2 className="text-xl font-bold text-brand-text-main mt-0.5">Match {match.id}</h2>
                            </div>
                            <div className="text-xs text-brand-text-muted flex items-center gap-3 mt-2">
                                <span>Vòng {match.roundNumber}</span>
                                <span>{auditLogs.length} bản ghi</span>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2.5 rounded-theme hover:bg-brand-surface-soft transition-colors border border-transparent hover:border-error-500/30"
                            aria-label="Đóng"
                        >
                            Đóng
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="px-6 py-5 max-h-[70vh] overflow-y-auto">
                    {auditLogs.length === 0 ? (
                        <div className="py-12 text-center">
                            <p className="text-brand-text-muted text-sm">Chưa có lịch sử thay đổi nào cho trận đấu này.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {auditLogs.map((log) => (
                                <div 
                                    key={log.id} 
                                    className="border border-theme bg-brand-surface-soft rounded-theme px-4 py-3.5 hover:bg-brand-surface transition-colors"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                <span className={`px-2.5 py-1 rounded-theme text-xs font-semibold border ${getActionBadgeStyle(log.action)}`}>
                                                    {getActionLabel(log.action)}
                                                </span>
                                                <span className="text-xs text-brand-text-muted">
                                                    {log.actorName}
                                                    {log.actorRole && ` (${log.actorRole})`}
                                                </span>
                                            </div>
                                            {log.actionDescription && (
                                                <p className="text-sm text-brand-text-main mb-1.5 leading-relaxed">
                                                    {log.actionDescription}
                                                </p>
                                            )}
                                            {log.reason && (
                                                <div className="mt-2 pt-2 border-t border-theme">
                                                    <p className="text-xs text-brand-text-muted mb-0.5">Lý do:</p>
                                                    <p className="text-xs text-brand-text-main italic">{log.reason}</p>
                                                </div>
                                            )}
                                        </div>
                                        <span className="text-[10px] text-brand-text-muted whitespace-nowrap flex-shrink-0">
                                            {formatDate(log.timestamp)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex justify-end px-6 py-4 border-t border-theme bg-brand-surface-soft">
                    <button
                        onClick={onClose}
                        className="px-5 py-2.5 text-sm rounded-theme border border-theme hover:bg-brand-surface transition-colors font-medium"
                    >
                        Đóng
                    </button>
                </div>
            </div>
        </PortalModal>
    );
};
