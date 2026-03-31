// src/tournamentLeader/components/tournament/steps/Step6Summary.tsx
import { useEffect, useState } from 'react';
import { FaTrophy, FaMapMarkerAlt, FaCalendarAlt, FaFileAlt, FaUsers, FaDollarSign } from 'react-icons/fa';
import CreateTournamentService, { SeasonDTO } from '../../../services/createTournamentService';

interface Props {
    watch: any;
    bannerPreview: string | null;
}

export const Step6Summary = ({ watch }: Props) => {
    const data = watch();

    const [seasons, setSeasons] = useState<SeasonDTO[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        CreateTournamentService.getSeasons()
            .then((data) => {
                setSeasons(data);
            })
            .catch((err) => {
                console.error('Lỗi tải mùa giải ở Step 6:', err);
            })
            .finally(() => setLoading(false));
    }, []);

    const getSeasonName = (seasonId: string | number) => {
        if (!seasonId) return 'Chưa chọn';
        if (loading) return 'Đang tải...';
        const season = seasons.find(s => s.id === Number(seasonId));
        return season ? season.name : `Mùa ID: ${seasonId}`;
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return 'Chưa xác định';
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const formatCurrency = (amount: number | null) => {
        if (amount === null || amount === undefined || amount === 0) return 'Không có';
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
    };

    return (
        <div className="space-y-8">
            {/* Tiêu đề */}
            <h3 className="text-2xl font-bold text-brand-text-main flex items-center gap-3">
                <FaTrophy className="text-brand-accent text-3xl" />
                Tóm Tắt Giải Đấu
            </h3>

            {/* Thông tin cơ bản */}
            <div className="bg-brand-surface-soft p-6 rounded-theme border border-theme space-y-6">
                {/* Banner */}
                {data.bannerUrl && (
                    <div>
                        <p className="text-sm text-brand-text-muted font-medium mb-2">Banner Giải Đấu</p>
                        <img
                            src={data.bannerUrl}
                            alt="Banner giải đấu"
                            className="w-full h-64 object-cover rounded-theme shadow-theme border border-theme"
                        />
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <p className="text-sm text-brand-text-muted font-medium">Tên Giải Đấu</p>
                        <p className="text-lg font-bold text-brand-text-main">{data.title || 'Chưa nhập'}</p>
                    </div>
                    <div>
                        <p className="text-sm text-brand-text-muted font-medium">Đơn Vị Tổ Chức</p>
                        <p className="text-lg font-semibold text-brand-text-main">{data.organizationUnit || 'Chưa nhập'}</p>
                    </div>
                <div>
                    <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2">
                        <FaCalendarAlt className="text-brand-accent" /> Ngày Công Bố
                    </p>
                    <p className="text-base text-brand-text-main">{formatDate(data.publishDate)}</p>
                </div>
                <div>
                    <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2">
                        <FaCalendarAlt className="text-brand-accent" /> Thời Gian Mở Đăng Ký
                    </p>
                    <p className="text-base text-brand-text-main">{formatDate(data.registrationOpenDate)}</p>
                </div>
                <div>
                    <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2">
                        <FaCalendarAlt className="text-warning-400" /> Thời Gian Đóng Đăng Ký
                    </p>
                    <p className="text-base text-brand-text-main">{formatDate(data.registrationCloseDate)}</p>
                </div>
                <div>
                    <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2">
                        <FaCalendarAlt className="text-success-400" /> Ngày Bắt Đầu Thi Đấu
                    </p>
                    <p className="text-base text-brand-text-main">{formatDate(data.ongoingStartDate)}</p>
                </div>
                <div>
                    <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2">
                        <FaCalendarAlt className="text-error-400" /> Ngày Kết Thúc Giải Đấu
                    </p>
                    <p className="text-base text-brand-text-main">{formatDate(data.endDate)}</p>
                </div>
                <div>
                    <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2">
                        <FaUsers className="text-brand-accent" /> Số Đội
                    </p>
                    <p className="text-base text-brand-text-main">{data.numberOfTeam ? `${data.numberOfTeam} đội` : 'Chưa chọn'}</p>
                </div>
                <div>
                    <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2">
                        <FaCalendarAlt className="text-brand-accent" /> Mùa Giải
                    </p>
                    <p className="text-base font-bold text-brand-accent">
                        {getSeasonName(data.season)}
                    </p>
                </div>
                <div>
                    <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2">
                        <FaDollarSign className="text-brand-accent" /> Phí Tham Gia
                    </p>
                    <p className="text-base font-bold text-brand-text-main">
                        {data.isRegistrationFeeEnabled
                            ? formatCurrency(data.registrationFee)
                            : 'Miễn phí'}
                    </p>
                </div>
                    <div>
                        <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2">
                            <FaMapMarkerAlt className="text-brand-accent" /> Địa Điểm Thi Đấu
                        </p>
                        <p className="text-base text-brand-text-main">{data.competitionLocation || 'Chưa nhập'}</p>
                    </div>
                </div>

                {/* Mô tả giải đấu */}
                {data.description && (
                    <div>
                        <p className="text-sm text-brand-text-muted font-medium flex items-center gap-2 mb-2">
                            <FaFileAlt className="text-brand-accent" /> Mô Tả Giải Đấu
                        </p>
                        <p className="text-base text-brand-text-main whitespace-pre-wrap">{data.description}</p>
                    </div>
                )}
            </div>

            {/* Giải thưởng */}
            {data.prizes && data.prizes.length > 0 && (
                <div className="bg-warning-500/10 p-6 rounded-theme border border-warning-500/30">
                    <h4 className="text-lg font-bold text-brand-text-main mb-4 flex items-center gap-2">
                        <FaTrophy className="text-warning-400" /> Giải Thưởng
                    </h4>
                    <div className="grid gap-4">
                        {data.prizes.map((prize: any, index: number) => (
                            <div
                                key={index}
                                className="bg-brand-surface p-4 rounded-theme shadow-sm border border-theme flex justify-between items-center"
                            >
                                <div>
                                    <p className="font-semibold text-brand-text-main">
                                        Hạng {prize.rank}: {prize.prizeName}
                                    </p>
                                    {prize.amount !== null && prize.amount !== undefined && (
                                        <p className="text-sm text-warning-300 font-medium">
                                            {formatCurrency(prize.amount)}
                                        </p>
                                    )}
                                    {prize.description && (
                                        <p className="text-sm text-brand-text-muted italic">{prize.description}</p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Lịch trình */}
            {data.timelines && data.timelines.length > 0 && (
                <div className="bg-brand-accent-soft p-6 rounded-theme border border-brand-accent/30">
                    <h4 className="text-lg font-bold text-brand-text-main mb-4 flex items-center gap-2">
                        <FaCalendarAlt className="text-brand-accent" /> Lịch Trình
                    </h4>
                    <div className="space-y-3">
                        {data.timelines.map((t: any, index: number) => (
                            <div
                                key={index}
                                className="bg-brand-surface p-4 rounded-theme shadow-sm border border-theme"
                            >
                                <p className="font-semibold text-brand-text-main">{t.title}</p>
                                <p className="text-sm text-brand-text-muted">
                                    {formatDate(t.startDate)}
                                    {t.endDate && ` → ${formatDate(t.endDate)}`}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Điều lệ */}
            {data.regulations && data.regulations.length > 0 && (
                <div className="bg-brand-accent-soft p-6 rounded-theme border border-brand-accent/30">
                    <h4 className="text-lg font-bold text-brand-text-main mb-4 flex items-center gap-2">
                        <FaFileAlt className="text-brand-accent" /> Điều Lệ Giải Đấu
                    </h4>
                    <div className="space-y-4">
                        {data.regulations.map((reg: any, index: number) => (
                            <details
                                key={index}
                                className="bg-brand-surface p-4 rounded-theme shadow-sm border border-theme cursor-pointer"
                            >
                                <summary className="font-semibold text-brand-text-main list-none flex justify-between items-center">
                                    {reg.ruleTitle}
                                    <span className="text-brand-accent text-xl">Chi tiết</span>
                                </summary>
                                <p className="mt-3 text-sm text-brand-text-main whitespace-pre-wrap pl-4 border-l-4 border-brand-accent">
                                    {reg.ruleContent}
                                </p>
                            </details>
                        ))}
                    </div>
                </div>
            )}

            {/* Quy tắc */}
            {data.rules && data.rules.length > 0 && (
                <div className="bg-brand-accent-soft p-6 rounded-theme border border-brand-accent/30">
                    <h4 className="text-lg font-bold text-brand-text-main mb-4 flex items-center gap-2">
                        <FaFileAlt className="text-brand-accent" /> Quy Tắc Thi Đấu
                    </h4>
                    <div className="grid gap-4">
                        {data.rules.map((rule: any, index: number) => {
                            const ruleLabel = [
                                { value: 'min_age', label: 'Độ tuổi nhỏ nhất' },
                                { value: 'max_age', label: 'Độ tuổi lớn nhất' },
                                { value: 'gender', label: 'Giới tính' },
                                { value: 'residence', label: 'Nơi cư trú' },
                                { value: 'refund', label: 'Hoàn tiền trước thi đấu' },
                                { value: 'ban', label: 'Cấm tuyển thủ vi phạm' },
                                { value: 'min_team', label: 'Số lượng đội tối thiểu'},
                            ].find(r => r.value === rule.ruleKey)?.label || rule.ruleKey;

                            const formatValue = () => {
                                if (rule.ruleType === 'BOOLEAN') return rule.value ? 'Có' : 'Không';
                                if (rule.ruleType === 'ENUM') {
                                    const map = { male: 'Nam', female: 'Nữ', any: 'Bất kỳ' };
                                    return map[rule.value as keyof typeof map] || rule.value;
                                }
                                if (rule.ruleType === 'ARRAY') return (rule.value || '').split(',').map((v: string) => v.trim()).join(', ');
                                if (rule.ruleType === 'NUMBER' && rule.ruleKey === 'refund') return `${rule.value}%`;
                                if (rule.ruleType === 'NUMBER' && rule.ruleKey === 'min_team') return `${rule.value} đội`;
                                if (rule.ruleType === 'NUMBER' && (rule.ruleKey === 'min_age' || rule.ruleKey === 'max_age')) return `${rule.value} tuổi`;
                                return rule.value || '—';
                            };

                            return (
                                <div
                                    key={index}
                                    className="bg-brand-surface p-4 rounded-theme shadow-sm border border-theme"
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-semibold text-brand-text-main">{ruleLabel}</p>
                                            <p className="text-sm text-brand-accent font-medium">
                                                Giá trị: <span className="font-bold">{formatValue()}</span>
                                                {rule.isRequired && (
                                                    <span className="ml-2 text-xs bg-error-500/20 text-error-300 px-2 py-1 rounded-full border border-error-500/30">Bắt buộc</span>
                                                )}
                                            </p>
                                            {rule.description && (
                                                <p className="text-sm text-brand-text-muted mt-1 italic">{rule.description}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};