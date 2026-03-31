import React, { useState } from 'react';
import { RecruitingTeam } from '../types/teamFinder.types';

// Position display mapping với icons
const POSITION_DISPLAY: Record<string, { label: string; icon: string }> = {
    TOP: { label: 'Đường trên', icon: '/positions/Top.png' },
    JUNGLE: { label: 'Rừng', icon: '/positions/Jungle.png' },
    MID: { label: 'Đường giữa', icon: '/positions/Mid.png' },
    ADC: { label: 'Xạ thủ', icon: '/positions/AD.png' },
    SUPPORT: { label: 'Hỗ trợ', icon: '/positions/Support.png' },
    ALL: { label: 'Tất cả', icon: '/positions/All.png' },
};

interface TeamCardProps {
    team: RecruitingTeam;
    onJoinRequest: () => Promise<void>;
}


export const TeamCard: React.FC<TeamCardProps> = ({
    team,
    onJoinRequest,
}) => {
    const [isSending, setIsSending] = useState(false);

    const handleJoinRequest = async () => {
        setIsSending(true);
        try {
            await onJoinRequest();
        } finally {
            setIsSending(false);
        }
    };

    const canSendRequest = () => {
        if (team.members >= team.totalSlots) return false;

        // Nếu user đang là member của team này → KHÔNG cho gửi
        if (team.requestStatus === 'ALREADY_MEMBER') return false;

        // Nếu bị BLOCKED → không cho gửi
        if (team.requestStatus === 'BLOCKED') return false;

        // Nếu chưa có request hoặc hasRequestSent = false → cho phép gửi
        return !team.hasRequestSent;
    };

    const getButtonText = () => {
        if (team.members >= team.totalSlots) return 'Đã đủ';
        if (isSending) return 'Đang gửi...';

        // Xử lý theo requestStatus
        switch (team.requestStatus) {
            case 'ALREADY_MEMBER':
                return 'Đã trong đội';
            case 'PENDING':
                return 'Đã gửi';
            case 'BLOCKED':
                return 'Bị chặn';
            case 'ACCEPTED':
                return 'Gửi lại'; // Đã được chấp nhận trước đó nhưng đã rời team
            case 'DECLINED':
                return 'Gửi lại'; // Đã bị từ chối, có thể gửi lại
            case 'EXPIRED':
                return 'Gửi lại'; // Đã hết hạn, có thể gửi lại
            case 'CANCELLED':
                return 'Gửi lại'; // Đã hủy, có thể gửi lại
            default:
                return 'Gửi yêu cầu';
        }
    };

    const getButtonStyle = () => {
        if (!canSendRequest() || isSending) {
            return 'bg-gray-600/50 text-gray-400 cursor-not-allowed border border-gray-600/50';
        }

        // Nếu có requestStatus khác PENDING (nghĩa là đã từng gửi) → màu cam để highlight
        if (team.requestStatus && team.requestStatus !== 'PENDING' && team.requestStatus !== 'BLOCKED' && team.requestStatus !== 'ALREADY_MEMBER') {
            return 'bg-gradient-to-r from-orange-500 to-red-500 text-white hover:from-orange-600 hover:to-red-600 shadow-lg hover:shadow-orange-500/25 transform hover:scale-105';
        }

        // Nút gửi mới - sử dụng theme style
        return 'btn-primary-theme shadow-[0_0_10px_var(--color-brand-glow)] hover:shadow-[0_0_15px_var(--color-brand-glow)] transform hover:scale-105';
    };

    return (
        <div className={"border rounded-xl p-3 hover:shadow-lg transition-all duration-200 bg-white/5 backdrop-blur-sm border-white/10 hover:border-white/20 text-xs"}>
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start space-x-3 flex-1 min-w-0">
                    {/* Team Logo */}
                    <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-lg bg-gradient-to-br from-purple-500 to-blue-500 flex-shrink-0"
                        style={{
                            backgroundImage: team.logoUrl ? `url(${team.logoUrl})` : undefined,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center'
                        }}
                    >
                        {!team.logoUrl && team.name.charAt(0)}
                    </div>

                    <div className="flex-1 min-w-0">
                        {/* Team Name & Member Count */}
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-sm text-white truncate">{team.name}</h3>
                            <span className="text-[10px] text-gray-400 bg-white/5 px-1.5 py-0.5 rounded">
                                {team.members}/{team.totalSlots}
                            </span>
                            <div className={`w-2 h-2 rounded-full flex-shrink-0 ${team.members < team.totalSlots ? 'bg-green-400 shadow-lg shadow-green-400/50' : 'bg-red-400 shadow-lg shadow-red-400/50'
                                }`}></div>
                        </div>

                        {/* Description */}
                        {team.description && (
                            <p className="text-[11px] text-gray-400 mt-1 line-clamp-2">
                                {team.description}
                            </p>
                        )}

                        {/* Positions Needed */}
                        {team.positionsNeeded && team.positionsNeeded.length > 0 && (
                            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                <span className="text-[10px] text-gray-500">Đang tuyển:</span>
                                {team.positionsNeeded.map((pos) => {
                                    const posInfo = POSITION_DISPLAY[pos] || {
                                        label: pos,
                                        icon: '/positions/All.png'
                                    };
                                    return (
                                        <div
                                            key={pos}
                                            title={posInfo.label}
                                            className="w-7 h-7 rounded border border-[#c8aa6e]/50 bg-[#010a13] flex items-center justify-center"
                                        >
                                            <img
                                                src={posInfo.icon}
                                                alt={posInfo.label}
                                                className="w-5 h-5 object-contain"
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Captain Info */}
                        <div className="flex items-center space-x-2 mt-2 p-1.5 bg-white/5 rounded-lg border border-white/10 w-fit">
                            <div className="w-5 h-5 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                                <span className="text-white text-[10px] font-bold">C</span>
                            </div>
                            <span className="text-xs font-medium text-white">{team.captain.name}</span>
                        </div>
                    </div>
                </div>

                {/* Action Button */}
                <div className="flex flex-col items-end flex-shrink-0">
                    <button
                        onClick={handleJoinRequest}
                        disabled={!canSendRequest() || isSending}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 whitespace-nowrap ${getButtonStyle()}`}
                    >
                        {getButtonText()}
                    </button>
                </div>
            </div>
        </div>
    );
};
