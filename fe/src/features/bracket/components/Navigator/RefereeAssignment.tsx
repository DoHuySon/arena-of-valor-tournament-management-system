import React, { useMemo, useState } from 'react';
import { FiRefreshCw, FiUserCheck, FiUsers } from 'react-icons/fi';
import clsx from 'clsx';
import { toast } from 'react-toastify';
import { useBracket, useReferee, useSchedule } from '../../contexts';
import { TournamentRefereeDTO } from '../../types';

const formatTeamLabel = (team?: { name?: string | null } | null) => {
    return team?.name ?? 'TBD';
};

const formatScheduleLabel = (
    date?: string | null,
    time?: string | null,
    location?: string | null
) => {
    if (!date && !time && !location) return 'Chưa lên lịch';
    const dateLabel = date
        ? new Date(date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
        : '???';
    const timeLabel = time ? new Date(`1970-01-01T${time}`).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '--:--';
    const locationLabel = location || 'Chưa có sân';
    return `${dateLabel} • ${timeLabel} • ${locationLabel}`;
};

export const RefereeAssignment: React.FC = () => {
    const { matches, tournamentStatus } = useBracket();
    const { schedules } = useSchedule();
    const {
        referees,
        matchReferees,
        isAssignDirty,
        isLoadingAssignments,
        isLoadingReferees,
        isPreviewingAssignments,
        showRefereesOnCanvas,
        toggleRefereeCanvasVisibility,
        assignReferee,
        reloadAssignments,
        reloadReferees,
        saveAssignments,
        previewAssignments,
    } = useReferee();

    const [roundFilter, setRoundFilter] = useState<string>('all');
    const [searchTerm, setSearchTerm] = useState('');

    const roundOptions = useMemo(() => {
        const rounds = Array.from(new Set(matches.map((match: any) => match.round))).filter(
            (value) => typeof value === 'number'
        );
        return rounds.sort((a, b) => a - b);
    }, [matches]);

    const filteredMatches = useMemo(() => {
        return matches.filter((match: any) => {
            if (match.isBye === true) return false;
            if (roundFilter !== 'all' && String(match.round) !== roundFilter) {
                return false;
            }
            if (searchTerm.trim()) {
                const term = searchTerm.toLowerCase();
                const hasTeam =
                    match.teamA?.name?.toLowerCase().includes(term) ||
                    match.teamB?.name?.toLowerCase().includes(term);
                if (!hasTeam) return false;
            }
            return true;
        });
    }, [matches, roundFilter, searchTerm]);

    const getAssignmentName = (matchId: number) => {
        const entry = matchReferees.get(matchId);
        return entry?.refereeName ?? '';
    };

    const handleSelectReferee = (matchId: number, refereeId: string) => {
        if (!refereeId) {
            assignReferee(matchId, null);
            return;
        }
        const selected = referees.find((ref) => String(ref.id) === refereeId) ?? null;
        assignReferee(matchId, selected);
    };

    const handleReloadData = async () => {
        await Promise.all([reloadAssignments(), reloadReferees()]);
        toast.success('Đã tải lại danh sách trọng tài và phân công.');
    };

    const handlePreviewClick = async () => {
        const preview = await previewAssignments();
        if (!preview.length) {
            toast.info('Không có đề xuất mới khi preview.');
        } else {
            toast.success(`Đã áp dụng ${preview.length} gợi ý trọng tài.`);
        }
    };

    const handleSaveClick = async () => {
        const success = await saveAssignments();
        if (success) {
            toast.success('Lưu phân công trọng tài thành công.');
        } else {
            toast.error('Không thể lưu phân công. Vui lòng thử lại.');
        }
    };

    return (
        <div className="flex flex-col h-full bg-brand-surface-soft border-l border-theme shadow-2xl">
            <div className="px-5 py-4 border-b-2 border-theme bg-brand-surface shadow-md flex-shrink-0">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                    <h2 className="text-base font-bold text-brand-text-main flex items-center gap-2">
                        <FiUsers /> Phân công trọng tài
                    </h2>
                    {(isLoadingAssignments || isLoadingReferees) && (
                        <span className="text-xs text-brand-text-muted font-medium">Đang tải dữ liệu...</span>
                    )}
                </div>
                <div className="flex flex-wrap gap-2.5 items-center">
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-brand-text-muted">Vòng</label>
                        <select
                            value={roundFilter}
                            onChange={(e) => setRoundFilter(e.target.value)}
                            className="px-3 py-1.5 text-sm border-2 border-theme rounded-theme bg-brand-surface focus:outline-none focus:ring-2 focus:ring-brand-accent-soft focus:border-brand-accent shadow-sm text-brand-text-main"
                        >
                            <option value="all">Tất cả</option>
                            {roundOptions.map((round) => (
                                <option key={round} value={String(round)}>
                                    Vòng {round}
                                </option>
                            ))}
                        </select>
                    </div>
                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Tìm theo tên đội..."
                        className="input-theme flex-1 min-w-[160px] text-sm"
                    />
                    <button
                        onClick={handleReloadData}
                        className="flex items-center gap-1.5 text-sm px-3 py-1.5 border-2 border-theme rounded-theme text-brand-text-main hover:bg-brand-surface-soft font-medium shadow-sm transition-all"
                        title="Tải lại danh sách trọng tài và phân công"
                    >
                        <FiRefreshCw size={14} /> Tải lại
                    </button>
                    <label className="flex items-center gap-2 text-xs font-semibold text-brand-text-main">
                        <span>Hiển thị trên canvas</span>
                        <button
                            type="button"
                            onClick={() => toggleRefereeCanvasVisibility()}
                            className={clsx(
                                'relative inline-flex h-5 w-9 items-center rounded-full transition shadow-sm',
                                showRefereesOnCanvas ? 'bg-brand-accent' : 'bg-brand-surface'
                            )}
                        >
                            <span
                                className={clsx(
                                    'inline-block h-4 w-4 transform rounded-full bg-brand-surface-soft transition shadow-sm border border-theme',
                                    showRefereesOnCanvas ? 'translate-x-4' : 'translate-x-1'
                                )}
                            />
                        </button>
                    </label>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar bg-brand-bg-main p-3">
                {filteredMatches.length === 0 ? (
                    <div className="h-full flex flex-col gap-2 items-center justify-center text-sm text-brand-text-muted bg-brand-surface rounded-xl border-2 border-dashed border-theme p-6">
                        <FiUserCheck size={32} className="text-brand-text-muted" />
                        <p className="font-medium">Không tìm thấy trận đấu phù hợp với bộ lọc.</p>
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {filteredMatches.map((match: any) => {
                            const schedule = schedules.get(match.id);
                            const assignment = matchReferees.get(match.id);
                            const matchState = match.state; // 'pending' | 'waiting' | 'running' | 'finished'
                            const canAssignReferee = matchState === 'pending' || matchState === 'waiting'; // Cho phép gán khi pending hoặc waiting
                            return (
                                <div
                                    key={match.id}
                                    className="px-4 py-3 bg-brand-surface hover:bg-brand-surface-soft transition-all flex flex-col gap-2.5 rounded-theme border-2 border-theme shadow-md hover:shadow-lg hover:border-brand-accent"
                                >
                                    <div className="flex flex-wrap justify-between gap-2">
                                        <div>
                                            <p className="text-xs uppercase text-brand-text-muted font-bold mb-1">
                                                Vòng {match.round}
                                            </p>
                                            <p className="text-sm font-bold text-brand-text-main">
                                                {formatTeamLabel(match.teamA)} vs {formatTeamLabel(match.teamB)}
                                            </p>
                                            <p className="text-xs text-brand-text-muted font-medium mt-0.5">
                                                {formatScheduleLabel(
                                                    schedule?.date,
                                                    schedule?.time,
                                                    schedule?.location
                                                )}
                                            </p>
                                            {matchState !== 'pending' && matchState !== 'waiting' && (
                                                <span className={clsx(
                                                    'inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1',
                                                    matchState === 'running' && 'bg-brand-accent-soft text-brand-accent border border-brand-accent/40',
                                                    matchState === 'finished' && 'bg-success-500/20 text-success-300 border border-success-500/40'
                                                )}>
                                                    {matchState === 'running' ? 'Đang thi đấu' : 'Đã kết thúc'}
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-right text-xs text-brand-text-muted font-semibold">
                                            #{match.id}
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <label className="text-xs font-semibold text-brand-text-muted">
                                            Chọn trọng tài
                                        </label>
                                        <select
                                            className={clsx(
                                                'flex-1 min-w-[180px] px-3 py-2 text-sm border-2 rounded-theme focus:outline-none focus:ring-2 shadow-sm transition-all',
                                                assignment?.tournamentRefereeId
                                                    ? 'border-brand-accent focus:ring-brand-accent-soft focus:border-brand-accent bg-brand-surface text-brand-text-main'
                                                    : 'border-theme focus:ring-brand-accent-soft focus:border-brand-accent bg-brand-surface text-brand-text-main',
                                                !canAssignReferee && 'opacity-50 cursor-not-allowed bg-brand-surface-soft'
                                            )}
                                            value={assignment?.tournamentRefereeId ?? ''}
                                            onChange={(e) => handleSelectReferee(match.id, e.target.value)}
                                            disabled={!canAssignReferee}
                                            title={!canAssignReferee ? 'Không thể thay đổi trọng tài cho trận đang thi đấu hoặc đã kết thúc' : ''}
                                        >
                                            <option value="">Chưa gán</option>
                                            {referees.map((ref: TournamentRefereeDTO) => (
                                                <option key={ref.id} value={ref.id}>
                                                    {ref.name} ({ref.phoneNumber})
                                                </option>
                                            ))}
                                        </select>
                                        {getAssignmentName(match.id) && (
                                            <span className="text-xs text-success-300 font-bold bg-success-500/20 px-2 py-1 rounded-theme border border-success-500/40">
                                                {getAssignmentName(match.id)}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            <div className="flex flex-wrap gap-2.5 px-5 py-4 border-t-2 border-theme bg-brand-surface shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1),0_-2px_4px_-1px_rgba(0,0,0,0.06)] flex-shrink-0 z-10">
                <button
                    onClick={handlePreviewClick}
                    disabled={isPreviewingAssignments || matches.length === 0 || tournamentStatus === 'ONGOING'}
                    className="flex-1 min-w-[160px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold border-2 border-brand-accent text-brand-accent rounded-theme hover:bg-brand-accent-soft hover:border-brand-accent transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                    title={tournamentStatus === 'ONGOING' ? 'Không thể xếp tự động khi giải đang diễn ra' : 'Xếp trọng tài tự động'}
                >
                    {isPreviewingAssignments ? 'Đang xếp...' : 'Xếp tự động'}
                </button>
                <button
                    onClick={handleSaveClick}
                    disabled={!isAssignDirty || isLoadingAssignments}
                    className="flex-1 min-w-[160px] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold bg-brand-accent text-brand-text-main rounded-theme hover:bg-brand-accent-hover transition-all shadow-lg hover:shadow-xl active:scale-95 disabled:opacity-50"
                >
                    {isLoadingAssignments ? 'Đang lưu...' : 'Lưu phân công'}
                </button>
            </div>
        </div>
    );
};

