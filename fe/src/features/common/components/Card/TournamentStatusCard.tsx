import React from 'react';
import { BsClock, BsTrophy } from 'react-icons/bs';
import { FaEye } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

interface TournamentStatusCardProps {
    status: 'FINISHED' | 'UPCOMING' | 'ONGOING' | 'REGISTRATION_CLOSE';
    tournamentId?: number;
}

/**
 * Tournament status card for FINISHED, ONGOING and UPCOMING tournaments
 */
export const TournamentStatusCard: React.FC<TournamentStatusCardProps> = ({ status, tournamentId }) => {
    const navigate = useNavigate();

    const handleViewMatches = () => {
        if (tournamentId) {
            navigate(`/tournaments/${tournamentId}/results`);
        }
    };

    if (status === 'FINISHED') {
        return (
            <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-6">
                <div className="flex items-center gap-3 mb-4">
                    <BsTrophy className="text-2xl text-brand-text-muted" />
                    <h3 className="text-xl font-bold text-brand-text-main">Giải đấu đã kết thúc</h3>
                </div>
                <div className="text-center">
                    <p className="text-brand-text-muted mb-2 text-sm">Giải đấu này đã hoàn thành</p>
                    <p className="text-sm text-brand-text-muted mb-4">
                        Cảm ơn tất cả các đội đã tham gia!
                    </p>
                    {tournamentId && (
                        <button
                            onClick={handleViewMatches}
                            className="w-full px-4 py-2 btn-primary-theme font-medium rounded-theme transition-all flex items-center justify-center gap-2"
                        >
                            <FaEye /> Xem kết quả
                        </button>
                    )}
                </div>
            </div>
        );
    }

    if (status === 'ONGOING') {
        return (
            <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-6">

                <div className="text-center">
                    <p className="text-sm text-brand-text-muted mb-4">
                        Theo dõi các trận đấu đang diễn ra
                    </p>
                    {tournamentId && (
                        <button
                            onClick={handleViewMatches}
                            className="w-full px-4 py-2 btn-primary-theme font-medium rounded-theme transition-all flex items-center justify-center gap-2"
                        >
                            <FaEye /> Theo dõi trận đấu
                        </button>
                    )}
                </div>
            </div>
        );
    }

    if (status === 'REGISTRATION_CLOSE') {
        return (
            <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-6">
                <div className="text-center">
                    <p className="text-sm text-brand-text-muted mb-4">
                        Xem lịch thi đấu các trận đấu sắp tới
                    </p>
                    {tournamentId && (
                        <button
                            onClick={handleViewMatches}
                            className="w-full px-4 py-2 btn-primary-theme font-medium rounded-theme transition-all flex items-center justify-center gap-2"
                        >
                            <FaEye /> Xem lịch thi đấu
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-6">
            <div className="flex items-center gap-3 mb-4">
                <BsClock className="text-2xl text-warning-400" />
                <h3 className="text-xl font-bold text-brand-text-main">Giải đấu sắp mở đăng ký</h3>
            </div>
            <div className="text-center">
                <p className="text-brand-text-muted mb-2 text-sm">Giải đấu chưa mở đăng ký</p>
                <p className="text-sm text-brand-text-muted">
                    Vui lòng chờ thông báo mở đăng ký
                </p>
            </div>
        </div>
    );
};
