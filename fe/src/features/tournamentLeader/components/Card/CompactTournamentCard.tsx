import React, { useEffect, useState } from "react";
import { FiEdit2, FiCopy, FiTrash2, FiXCircle } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { tournamentStatusAPI } from "../../../../api/tournamentStatusAPI";

interface CompactTournamentCardProps {
    tournament: any;
    status: string;
    badgeColor: string;
    isViewed?: boolean;
    onDelete: (id: number) => void;
    onClone: (tournament: any) => void;
    onView?: (tournament: any) => void;
    onEdit?: (tournament: any) => void;
    calculateRegistrationTimeLeft: (tournament: any) => { daysLeft: number; hoursLeft: number; minutesLeft: number; secondsLeft: number; totalMilliseconds: number } | null;
}

const CompactTournamentCard: React.FC<CompactTournamentCardProps> = ({
    tournament,
    status,
    isViewed = false,
    onDelete,
    onClone,
    onView,
    onEdit,
    calculateRegistrationTimeLeft
}) => {
    const navigate = useNavigate();
    const [, setTick] = useState(0);
    const [isStarting, setIsStarting] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);
    const [isFinishing, setIsFinishing] = useState(false);
    const [showStartModal, setShowStartModal] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [showFinishModal, setShowFinishModal] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [canFinish, setCanFinish] = useState(false);
    const [canStart, setCanStart] = useState(false);
    const [matchStats, setMatchStats] = useState<{ totalMatches: number; finishedMatches: number } | null>(null);
    const timeLeft = calculateRegistrationTimeLeft(tournament);

    // Check if tournament is ready to start (REGISTRATION_CLOSE status)
    const isRegistrationClosed = status === 'REGISTRATION_CLOSE';
    
    // Check if tournament can be finished (ONGOING status)
    const canFinishTournament = status === 'ONGOING';

    // Check if tournament can start when status is REGISTRATION_CLOSE
    useEffect(() => {
        if (isRegistrationClosed) {
            console.log('Checking if can start tournament', tournament.id);
            tournamentStatusAPI.canStartTournament(tournament.id)
                .then(response => {
                    console.log('Can start response for tournament', tournament.id, ':', response);
                    console.log('Setting canStart to:', response.canStart, 'and message to:', response.message);
                    setCanStart(response.canStart);
                })
                .catch(error => {
                    console.error('Error checking if can start:', error);
                    setCanStart(false);
                });
        } else {
            // Reset states when not in REGISTRATION_CLOSE
            setCanStart(false);
        }
    }, [isRegistrationClosed, tournament.id]);

    // Check if tournament can be finished when status is ONGOING
    useEffect(() => {
        if (canFinishTournament) {
            console.log('Checking if can finish tournament', tournament.id);
            tournamentStatusAPI.canFinishTournament(tournament.id)
                .then(response => {
                    console.log('Can finish response:', response);
                    setCanFinish(response.canFinish);
                    setMatchStats({
                        totalMatches: response.totalMatches,
                        finishedMatches: response.finishedMatches
                    });
                })
                .catch(error => {
                    console.error('Error checking if can finish:', error);
                });
        }
    }, [canFinishTournament, tournament.id]);

    // Update countdown every second for REGISTRATION_OPEN tournaments
    useEffect(() => {
        if (status === 'REGISTRATION_OPEN' && tournament.registrationCloseDate) {
            const interval = setInterval(() => {
                setTick((prev: number) => prev + 1);
            }, 1000);

            return () => clearInterval(interval);
        }
    }, [status, tournament.registrationCloseDate]);

    const canDelete = status === 'FINISHED' || status === 'UPCOMING' || status === 'CANCELLED' || status === 'PLANNING';

    // Kiểm tra số đội tối thiểu từ rule min_team
    const getMinTeamRequirement = () => {
        if (!tournament.tournamentRules) return null;
        const minTeamRule = tournament.tournamentRules.find((rule: any) =>
            rule.ruleKey === 'min_team' && rule.isRequired
        );
        if (minTeamRule) {
            const minTeam = parseInt(minTeamRule.value);
            const currentTeams = tournament.registeredTeamsCount || 0;
            return {
                minTeam,
                currentTeams,
                isBelow: currentTeams < minTeam
            };
        }
        return null;
    };

    const minTeamCheck = getMinTeamRequirement();

    // Badge chỉ hiện khi: REGISTRATION_OPEN + còn ≤1 ngày + chưa đạt số đội tối thiểu
    const isClosingSoon = status === 'REGISTRATION_OPEN' && timeLeft && timeLeft.daysLeft >= 0 && timeLeft.daysLeft <= 1;
    const showRedBorder = isClosingSoon && minTeamCheck && minTeamCheck.isBelow;
    const showOrgAlert = showRedBorder; // Alert nhấp nháy khi có border đỏ

    // Tính tổng giải thưởng
    const getTotalPrize = () => {
        if (!tournament.prizes || tournament.prizes.length === 0) return 0;
        return tournament.prizes.reduce((total: number, prize: any) => total + (prize.amount || 0), 0);
    };

    // Format tiền VNĐ
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    // Tính số ngày đến trạng thái tiếp theo dựa trên timeline
    // const getDaysToNextStatus = () => {
    //     if (!tournament.timelines || tournament.timelines.length === 0) return null;

    //     const now = new Date();
    //     const sortedTimelines = [...tournament.timelines].sort((a, b) =>
    //         new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    //     );

    //     // Tìm timeline tiếp theo
    //     const nextTimeline = sortedTimelines.find(timeline =>
    //         new Date(timeline.startDate) > now
    //     );

    //     if (nextTimeline) {
    //         const timeUntilNext = new Date(nextTimeline.startDate).getTime() - now.getTime();
    //         const daysUntilNext = Math.ceil(timeUntilNext / (1000 * 60 * 60 * 24));
    //         return {
    //             days: daysUntilNext,
    //             title: nextTimeline.title
    //         };
    //     }

    //     return null;
    // };

    const totalPrize = getTotalPrize();

    const handleCardClick = () => {
        if (onView) {
            onView(tournament);
        } else {
            navigate(`/tournaments/detail/${tournament.id}`);
        }
    };

    const handleEdit = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onEdit) {
            onEdit(tournament);
        } else {
            navigate(`/tournaments/edit/${tournament.id}`);
        }
    };

    const handleClone = (e: React.MouseEvent) => {
        e.stopPropagation();
        onClone(tournament);
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete(tournament.id);
    };

    const handleStartTournament = (e: React.MouseEvent) => {
        e.stopPropagation();
        setShowStartModal(true);
    };

    const confirmStartTournament = async () => {
        setIsStarting(true);
        try {
            await tournamentStatusAPI.startTournament(tournament.id);
            toast.success("Giải đấu đã bắt đầu thi đấu thành công!");
            setShowStartModal(false);
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || "Có lỗi xảy ra khi bắt đầu giải đấu!";
            toast.error(errorMessage);
            setIsStarting(false);
        }
    };

    const handleCancelTournament = (e: React.MouseEvent) => {
        e.stopPropagation();
        setShowCancelModal(true);
    };

    const confirmCancelTournament = async () => {
        if (!cancelReason || cancelReason.trim() === "") {
            toast.warning("Vui lòng nhập lý do hủy giải đấu");
            return;
        }

        setIsCancelling(true);
        try {
            await tournamentStatusAPI.cancelTournament(tournament.id, cancelReason);
            toast.success("Giải đấu đã được hủy thành công!");
            setShowCancelModal(false);
            setCancelReason("");
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || "Có lỗi xảy ra khi hủy giải đấu!";
            toast.error(errorMessage);
            setIsCancelling(false);
        }
    };

    const handleFinishTournament = (e: React.MouseEvent) => {
        e.stopPropagation();
        setShowFinishModal(true);
    };

    const confirmFinishTournament = async () => {
        setIsFinishing(true);
        try {
            await tournamentStatusAPI.finishTournament(tournament.id);
            toast.success("Giải đấu đã kết thúc thành công!");
            setShowFinishModal(false);
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        } catch (error: any) {
            const errorMessage = error.response?.data?.message || "Có lỗi xảy ra khi kết thúc giải đấu!";
            toast.error(errorMessage);
            setIsFinishing(false);
        }
    };

    return (
        <div
            onClick={handleCardClick}
            className={`rounded-theme p-2 hover:shadow-theme transition-all cursor-pointer flex flex-col min-h-[100px] relative ${
                isRegistrationClosed && canStart
                    ? 'bg-yellow-50 dark:bg-yellow-950/30 border-2 border-yellow-500 shadow-lg shadow-yellow-200 dark:shadow-yellow-900/50'
                    : isViewed
                    ? 'bg-brand-surface-soft border-2 border-green-400 dark:border-green-500'
                    : showRedBorder
                    ? 'bg-red-50 dark:bg-red-950/30 border-2 border-red-500 shadow-lg shadow-red-200 dark:shadow-red-900/50'
                    : 'bg-brand-surface-soft border border-theme hover:border-brand-accent'
            }`}
        >
            {/* Waiting to Start Badge - Góc trên phải cho REGISTRATION_CLOSE */}
            {isRegistrationClosed && canStart && (
                <div className="absolute -top-1 -right-1 z-10">
                    <div className="bg-yellow-500 text-white text-[9px] font-bold px-2 py-1 rounded shadow-xl whitespace-nowrap">
                        <div className="flex items-center gap-1">
                            <span className="font-extrabold">Đang chờ bắt đầu thi đấu</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Organization Unit Alert - Góc trên phải (chỉ hiện khi có border đỏ) */}
            {showOrgAlert && tournament.organizationUnit && (
                <div className="absolute -top-1 -right-1 z-10">
                    <div className="bg-red-500 text-white text-[9px] font-bold px-2 py-1 rounded shadow-xl whitespace-nowrap">
                        <div className="flex items-center gap-1">
                            <span className="font-extrabold">{tournament.organizationUnit}</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Spacer khi có badge cảnh báo để đẩy nội dung xuống */}
            {((isRegistrationClosed && canStart) || (showOrgAlert && tournament.organizationUnit)) && (
                <div className="h-4 mb-1"></div>
            )}

            <div className="flex items-start justify-between gap-1 mb-1">
                <h4 className="font-bold text-xs text-brand-text-main leading-tight flex-grow line-clamp-2">
                    {tournament.title}
                </h4>
            </div>

            <div className="flex flex-col gap-0.5 text-xs text-brand-text-muted mb-2 flex-grow">
                <span>📅 {new Date(tournament.registrationOpenDate).toLocaleDateString('vi-VN')} - {new Date(tournament.endDate).toLocaleDateString('vi-VN')}</span>
                {totalPrize > 0 && (
                    <span className="text-green-600 dark:text-green-400 font-semibold">💰 {formatCurrency(totalPrize)}</span>
                )}
                <span className={isClosingSoon && minTeamCheck && minTeamCheck.isBelow ? 'text-red-600 dark:text-red-400 font-bold' : ''}>
                    👥 {tournament.registeredTeamsCount || 0}/{tournament.numberOfTeam}
                    {isClosingSoon && minTeamCheck && minTeamCheck.isBelow && (
                        <span className="ml-1 text-red-600 dark:text-red-400">
                            (Min: {minTeamCheck.minTeam})
                        </span>
                    )}
                </span>
            </div>

            <div className="flex items-center gap-0.5 justify-end mt-auto">
                {canFinishTournament && canFinish && (
                    <button
                        onClick={handleFinishTournament}
                        disabled={isFinishing}
                        className="bg-blue-500 hover:bg-blue-600 text-white p-1.5 rounded-lg transition-all flex items-center gap-1 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Kết thúc giải đấu"
                    >
                        {isFinishing ? (
                            <>
                                <svg className="animate-spin w-3 h-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span className="text-[10px] font-bold">Đang xử lý...</span>
                            </>
                        ) : (
                            <>
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                <span className="text-[10px] font-bold">Kết thúc</span>
                            </>
                        )}
                    </button>
                )}
                {isRegistrationClosed && canStart && (
                    <button
                        onClick={handleStartTournament}
                        disabled={isStarting}
                        className="bg-green-500 hover:bg-green-600 text-white p-1.5 rounded-lg transition-all flex items-center gap-1 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Bắt đầu thi đấu"
                    >
                        {isStarting ? (
                            <>
                                <svg className="animate-spin w-3 h-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span className="text-[10px] font-bold">Đang xử lý...</span>
                            </>
                        ) : (
                            <>
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                                </svg>
                                <span className="text-[10px] font-bold">Bắt đầu</span>
                            </>
                        )}
                    </button>
                )}

                {status !== 'CANCELLED' && status !== 'FINISHED' && (
                    <button
                        onClick={handleEdit}
                        className="text-brand-primary hover:text-brand-accent p-0.5 rounded transition-colors"
                        title="Sửa"
                    >
                        <FiEdit2 className="w-3 h-3" />
                    </button>
                )}

                {!(isRegistrationClosed && canStart) && (
                    <button
                        onClick={handleClone}
                        className="text-brand-text-muted hover:text-brand-text-main p-0.5 rounded transition-colors"
                        title="Clone"
                    >
                        <FiCopy className="w-3 h-3" />
                    </button>
                )}

                {status !== 'ONGOING' && status !== 'FINISHED' && status !== 'CANCELLED' && (
                    <button
                        onClick={handleCancelTournament}
                        disabled={isCancelling}
                        className="text-orange-600 dark:text-orange-400 hover:text-orange-800 dark:hover:text-orange-300 p-0.5 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Hủy giải đấu"
                    >
                        {isCancelling ? (
                            <svg className="animate-spin w-3 h-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        ) : (
                            <FiXCircle className="w-3 h-3" />
                        )}
                    </button>
                )}

                {canDelete && !(isRegistrationClosed && canStart) && (
                    <button
                        onClick={handleDelete}
                        className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 p-0.5 rounded transition-colors"
                        title="Xóa"
                    >
                        <FiTrash2 className="w-3 h-3" />
                    </button>
                )}
            </div>

            {/* Start Tournament Confirmation Modal */}
            {showStartModal && (
                <div className="fixed inset-0 flex items-center justify-center z-[9999]" onClick={(e) => e.stopPropagation()}>
                    {/* Backdrop */}
                    <div className="absolute inset-0" onClick={(e) => {
                        e.stopPropagation();
                        if (!isStarting) setShowStartModal(false);
                    }}></div>
                    {/* Modal Content */}
                    <div className="bg-brand-surface rounded-lg p-6 max-w-md w-full mx-4 shadow-2xl border border-theme relative z-10" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-xl font-bold text-brand-text-main mb-4">Xác nhận bắt đầu thi đấu</h3>
                        <p className="text-brand-text-muted mb-2">
                            Bạn có chắc chắn muốn bắt đầu thi đấu giải đấu{" "}
                            <span className="font-semibold text-brand-text-main">"{tournament.title}"</span>?
                        </p>
                        <p className="text-sm text-orange-600 dark:text-orange-400 mb-6">
                            ⚠️ Sau khi bắt đầu, giải đấu sẽ chuyển sang trạng thái Đang thi đấu.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setShowStartModal(false)}
                                disabled={isStarting}
                                className="px-4 py-2 bg-brand-surface-soft hover:bg-brand-surface-hover text-brand-text-main font-semibold rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-theme"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={confirmStartTournament}
                                disabled={isStarting}
                                className="px-4 py-2 bg-green-500 hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700 text-white font-semibold rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isStarting ? (
                                    <>
                                        <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Đang xử lý...
                                    </>
                                ) : (
                                    'Xác nhận bắt đầu'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Finish Tournament Confirmation Modal */}
            {showFinishModal && (
                <div className="fixed inset-0 flex items-center justify-center z-[9999]" onClick={(e) => e.stopPropagation()}>
                    {/* Backdrop */}
                    <div className="absolute inset-0 bg-black/50" onClick={(e) => {
                        e.stopPropagation();
                        if (!isFinishing) setShowFinishModal(false);
                    }}></div>
                    {/* Modal Content */}
                    <div className="bg-brand-surface rounded-lg p-6 max-w-md w-full mx-4 shadow-2xl border border-theme relative z-10" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-xl font-bold text-brand-text-main mb-4">Xác nhận kết thúc giải đấu</h3>
                        <p className="text-brand-text-muted mb-2">
                            Bạn có chắc chắn muốn kết thúc giải đấu{" "}
                            <span className="font-semibold text-brand-text-main">"{tournament.title}"</span>?
                        </p>
                        {matchStats && (
                            <div className="bg-brand-surface-soft border border-theme rounded-lg p-3 mb-4">
                                <p className="text-sm text-brand-text-muted">
                                    Số trận đã hoàn thành: <span className="font-semibold text-brand-text-main">{matchStats.finishedMatches}/{matchStats.totalMatches}</span>
                                </p>
                            </div>
                        )}
                        <p className="text-sm text-orange-600 dark:text-orange-400 mb-6">
                            ⚠️ Sau khi kết thúc, giải đấu sẽ chuyển sang trạng thái Đã kết thúc và không thể thay đổi.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setShowFinishModal(false)}
                                disabled={isFinishing}
                                className="px-4 py-2 bg-brand-surface-soft hover:bg-brand-surface-hover text-brand-text-main font-semibold rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-theme"
                            >
                                Hủy
                            </button>
                            <button
                                onClick={confirmFinishTournament}
                                disabled={isFinishing}
                                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 text-white font-semibold rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isFinishing ? (
                                    <>
                                        <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Đang xử lý...
                                    </>
                                ) : (
                                    'Xác nhận kết thúc'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Cancel Tournament Confirmation Modal */}
            {showCancelModal && (
                <div className="fixed inset-0 flex items-center justify-center z-[9999]" onClick={(e) => e.stopPropagation()}>
                    {/* Backdrop */}
                    <div className="absolute inset-0" onClick={(e) => {
                        e.stopPropagation();
                        if (!isCancelling) {
                            setShowCancelModal(false);
                            setCancelReason("");
                        }
                    }}></div>
                    {/* Modal Content */}
                    <div className="bg-brand-surface rounded-lg p-6 max-w-md w-full mx-4 shadow-2xl border border-theme relative z-10" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-xl font-bold text-brand-text-main mb-4">Xác nhận hủy giải đấu</h3>
                        <p className="text-brand-text-muted mb-2">
                            Bạn có chắc chắn muốn hủy giải đấu{" "}
                            <span className="font-semibold text-brand-text-main">"{tournament.title}"</span>?
                        </p>
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-brand-text-main mb-2">
                                Lý do hủy <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                placeholder="Nhập lý do hủy giải đấu..."
                                className="w-full px-3 py-2 rounded-lg border border-theme bg-brand-surface text-brand-text-main focus:outline-none focus:ring-2 focus:ring-brand-accent resize-none"
                                rows={3}
                                disabled={isCancelling}
                            />
                        </div>
                        <p className="text-sm text-red-600 dark:text-red-400 mb-6">
                            ⚠️ Hành động này không thể hoàn tác! Giải đấu sẽ chuyển sang trạng thái Đã hủy.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => {
                                    setShowCancelModal(false);
                                    setCancelReason("");
                                }}
                                disabled={isCancelling}
                                className="px-4 py-2 bg-brand-surface-soft hover:bg-brand-surface-hover text-brand-text-main font-semibold rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-theme"
                            >
                                Đóng
                            </button>
                            <button
                                onClick={confirmCancelTournament}
                                disabled={isCancelling || !cancelReason.trim()}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white font-semibold rounded-theme transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isCancelling ? (
                                    <>
                                        <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Đang xử lý...
                                    </>
                                ) : (
                                    'Xác nhận hủy'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CompactTournamentCard;
