import { toast } from 'react-toastify';
import PortalModal from '../../../../components/ui/modal/PortalModal';
import { BracketTreeNode } from '../../types';
import { MatchReportDTO } from '../../types/matchDetail.types';
import { matchApiService } from '../../services/matchApiService';

interface MatchReportsModalProps {
    isOpen: boolean;
    onClose: () => void;
    match: BracketTreeNode;
    reports: MatchReportDTO[];
    setReports: React.Dispatch<React.SetStateAction<MatchReportDTO[]>>;
    unreadReportCount: number;
    setUnreadReportCount: React.Dispatch<React.SetStateAction<number>>;
}

export const MatchReportsModal: React.FC<MatchReportsModalProps> = ({
    isOpen,
    onClose,
    match,
    reports,
    setReports,
    unreadReportCount,
    setUnreadReportCount,
}) => {
    const handleMarkReportAsRead = async (reportId: number, isRead: boolean = true) => {
        try {
            await matchApiService.markReportAsRead(reportId, isRead);
            setReports((prev) =>
                prev.map((r) => (r.id === reportId ? { ...r, isRead } : r))
            );
            if (isRead) {
                setUnreadReportCount((prev) => Math.max(0, prev - 1));
            } else {
                setUnreadReportCount((prev) => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to mark report as read:', error);
            toast.error('Không thể đánh dấu báo cáo đã đọc');
        }
    };

    const handleMarkAllReportsAsRead = async () => {
        try {
            const result = await matchApiService.markAllReportsAsRead(match.id);
            setReports((prev) => prev.map((r) => ({ ...r, isRead: true })));
            setUnreadReportCount(0);
            toast.success(`Đã đánh dấu ${result.markedCount} báo cáo đã đọc`);
        } catch (error: any) {
            console.error('Failed to mark all reports as read:', error);
            toast.error('Không thể đánh dấu tất cả báo cáo đã đọc');
        }
    };

    const getViolatingTeam = (report: MatchReportDTO) => {
        if (!report.registrationId) return null;
        if (match.teamA && report.registrationId === match.teamA.id) return match.teamA;
        if (match.teamB && report.registrationId === match.teamB.id) return match.teamB;
        return null;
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
                                <p className="text-xs uppercase tracking-widest text-brand-text-muted font-medium">Báo cáo vi phạm</p>
                                <h2 className="text-xl font-bold text-brand-text-main mt-0.5">Match {match.id}</h2>
                            </div>
                            <div className="text-xs text-brand-text-muted flex items-center gap-3 mt-2">
                                <span>Vòng {match.roundNumber}</span>
                                <span>{reports.length} báo cáo</span>
                                {unreadReportCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-theme bg-error-500/20 text-error-200 border border-error-500/30 font-semibold">
                                        {unreadReportCount} chưa đọc
                                    </span>
                                )}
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
                    {reports.length === 0 ? (
                        <div className="py-12 text-center">
                            <p className="text-brand-text-muted text-sm">Chưa có báo cáo vi phạm nào cho trận đấu này.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {reports.map((report) => {
                                const violatingTeam = getViolatingTeam(report);
                                const isUnread = !report.isRead;
                                return (
                                    <div
                                        key={report.id}
                                        className={`border rounded-theme px-4 py-3.5 transition-colors ${
                                            isUnread
                                                ? 'border-error-500/30 bg-error-500/10 hover:bg-error-500/15'
                                                : 'border-theme bg-brand-surface-soft hover:bg-brand-surface'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-4 mb-2">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                    {isUnread && (
                                                        <span className="px-2 py-0.5 rounded-theme text-[10px] font-semibold bg-error-500/20 text-error-200 border border-error-500/30">
                                                            MỚI
                                                        </span>
                                                    )}
                                                    <span className="text-xs text-brand-text-muted">
                                                        {formatDate(report.createdDate)}
                                                    </span>
                                                </div>
                                                <p className="text-sm font-semibold text-brand-text-main mb-2 leading-relaxed">
                                                    {report.reason || 'Không có lý do'}
                                                </p>
                                                {violatingTeam && (
                                                    <div className="mt-2 pt-2 border-t border-theme">
                                                        <p className="text-xs text-brand-text-muted mb-0.5">Đội vi phạm:</p>
                                                        <p className="text-xs text-brand-text-main font-medium">
                                                            {violatingTeam.name}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                            <button
                                                onClick={() =>
                                                    handleMarkReportAsRead(report.id, !report.isRead)
                                                }
                                                className={`px-3 py-1.5 text-xs rounded-theme border transition-all font-medium flex-shrink-0 ${
                                                    isUnread
                                                        ? 'bg-error-500/20 text-error-200 border-error-500/30 hover:bg-error-500/30'
                                                        : 'bg-brand-surface text-brand-text-muted border-theme hover:bg-brand-surface-soft'
                                                }`}
                                            >
                                                {isUnread ? 'Đánh dấu đã đọc' : 'Đã đọc'}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex justify-between items-center px-6 py-4 border-t border-theme bg-brand-surface-soft">
                    {unreadReportCount > 0 && (
                        <button
                            onClick={handleMarkAllReportsAsRead}
                            className="px-5 py-2.5 text-sm rounded-theme bg-brand-accent hover:bg-brand-accent-hover text-brand-text-main transition-all font-semibold"
                        >
                            Đã đọc tất cả ({unreadReportCount})
                        </button>
                    )}
                    <div className={`flex justify-end gap-2 ${unreadReportCount === 0 ? 'ml-auto' : ''}`}>
                        <button
                            onClick={onClose}
                            className="px-5 py-2.5 text-sm rounded-theme border border-theme hover:bg-brand-surface transition-colors font-medium"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            </div>
        </PortalModal>
    );
};
