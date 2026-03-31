import React from 'react';
import { useBracket, TournamentStatus } from '../contexts/BracketContext';
import { BsClock, BsXCircle } from 'react-icons/bs';

type BracketTabGuardProps = {
    children: React.ReactNode;
};

const getStatusLabel = (status: TournamentStatus | null): string => {
    const labels: Record<TournamentStatus, string> = {
        PLANNING: 'Đang lên kế hoạch',
        UPCOMING: 'Sắp diễn ra',
        REGISTRATION_OPEN: 'Đang mở đăng ký',
        REGISTRATION_CLOSE: 'Đã đóng đăng ký',
        ONGOING: 'Đang diễn ra',
        FINISHED: 'Đã kết thúc',
        CANCELLED: 'Đã hủy',
    };
    return status ? labels[status] : 'Không xác định';
};

export const BracketTabGuard: React.FC<BracketTabGuardProps> = ({ children }) => {
    const { tournamentStatus, canViewBracket } = useBracket();

    // Trường hợp giải đấu bị hủy
    if (tournamentStatus === 'CANCELLED') {
        return (
            <div className="flex items-center justify-center min-h-[400px] p-4">
                <div className="max-w-md w-full bg-red-50 border border-red-200 rounded-lg p-6">
                    <div className="flex items-start gap-3">
                        <BsXCircle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="text-lg font-semibold text-red-900 mb-2">
                                Giải đấu đã bị hủy
                            </h3>
                            <p className="text-red-700 text-sm">
                                Giải đấu này đã bị hủy và không có thông tin nhánh đấu để hiển thị.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Trường hợp chưa đóng đăng ký (PLANNING, UPCOMING, REGISTRATION_OPEN)
    if (!canViewBracket()) {
        return (
            <div className="flex items-center justify-center min-h-[400px] p-4">
                <div className="max-w-md w-full bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <div className="flex items-start gap-3">
                        <BsClock className="h-6 w-6 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="text-lg font-semibold text-blue-900 mb-2">
                                Chưa thể xem nhánh đấu
                            </h3>
                            <p className="text-blue-700 text-sm mb-3">
                                Vui lòng đóng đăng ký để bắt đầu sắp xếp đội vào nhánh đấu.
                            </p>
                            <div className="text-xs text-blue-600 bg-blue-100 rounded px-3 py-2">
                                <span className="font-medium">Trạng thái hiện tại:</span>{' '}
                                {getStatusLabel(tournamentStatus)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Cho phép xem bracket (REGISTRATION_CLOSE, ONGOING, FINISHED)
    return <>{children}</>;
};
