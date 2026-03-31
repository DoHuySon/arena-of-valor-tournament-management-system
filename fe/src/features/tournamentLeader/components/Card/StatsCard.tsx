import React from "react";

interface StatsCardProps {
    title: string;
    count: number;
    bgColor: string;
    textColor: string;
    borderColor: string;
    onClick: () => void;
}

const StatsCard: React.FC<StatsCardProps> = ({ 
    title,
    count,
    bgColor,
    textColor,
    borderColor,
    onClick
}) => {
    return (
        <div
            className={`${bgColor} p-2 rounded border ${borderColor} cursor-pointer hover:opacity-80 transition-all`}
            onClick={onClick}
        >
            <h3 className={`${textColor} text-[10px] font-medium leading-tight`}>{title}</h3>
            <p className={`text-xl font-bold ${textColor.replace('text-', 'text-').replace('-700', '-900')} mt-0.5`}>{count}</p>
        </div>
    );
};

export default StatsCard;
