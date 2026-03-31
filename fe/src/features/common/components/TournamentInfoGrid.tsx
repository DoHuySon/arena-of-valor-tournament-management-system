import React from 'react';

interface InfoCardProps {
    label: string;
    value: string;
}

const InfoCard: React.FC<InfoCardProps> = ({ label, value }) => (
    <div className="bg-brand-surface-soft border border-theme rounded-theme p-3">
        <h3 className="text-brand-text-main font-semibold mb-1 text-xs">{label}</h3>
        <p className="text-brand-text-muted text-xs">{value}</p>
    </div>
);

interface TournamentInfoGridProps {
    organizationUnit: string;
    gameMode: string;
    numberOfTeam: number;
    competitionLocation: string;
    registrationFee?: number;
}

/**
 * Tournament basic information grid
 * Displays 4 key tournament details in a responsive grid
 */
export const TournamentInfoGrid: React.FC<TournamentInfoGridProps> = ({
    organizationUnit,
    gameMode,
    numberOfTeam,
    competitionLocation,
    registrationFee
}) => {

    const isFree = registrationFee === 0 || registrationFee === undefined;

    const feeDisplay = isFree 
        ? "Miễn phí" 
        : `${registrationFee.toLocaleString('vi-VN')} VNĐ`;

    return (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-4">
            <InfoCard label="Đơn vị tổ chức" value={organizationUnit || "Chưa có"} />
            <InfoCard label="Bộ môn thi đấu" value={gameMode || "Liên Quân Mobile"} />
            <InfoCard label="Tổng số đội tham gia" value={`${numberOfTeam} đội`} />
            <InfoCard 
                label="Lệ phí tham gia" 
                value={isFree ? feeDisplay : `${feeDisplay} /1 đội`} 
            />
            <InfoCard label="Địa điểm thi đấu" value={competitionLocation || "Chưa có"} />
        </div>
    );
};
