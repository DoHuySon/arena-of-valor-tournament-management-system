import React, { useState } from 'react';
import type { NodeProps } from 'reactflow';

type RoundLabelNodeData = {
    label: string;
    roundNumber: number;
    color: string;
    onHover?: (roundNumber: number | null) => void;
};

export const RoundLabelNode: React.FC<NodeProps<RoundLabelNodeData>> = ({ data }) => {
    const { label, roundNumber, color, onHover } = data;
    const [isHovered, setIsHovered] = useState(false);

    const handleMouseEnter = () => {
        setIsHovered(true);
        onHover?.(roundNumber);
    };

    const handleMouseLeave = () => {
        setIsHovered(false);
        onHover?.(null);
    };

    return (
        <div
            className="select-none"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{ pointerEvents: 'auto' }}
        >
            <div
                className="z-[10] px-4 py-2 rounded-lg shadow-md text-center text-md font-semibold uppercase tracking-wide transition-all duration-200 min-w-[220px] max-w-[300px]"
                style={{
                    backgroundColor: isHovered ? color : `${color}CC`,
                    color: 'white',
                    border: `2px solid ${color}`,
                    boxShadow: isHovered ? `0 4px 12px ${color}80` : `0 2px 6px ${color}40`,
                    transform: isHovered ? 'scale(1.05)' : 'scale(1)',
                }}
            >
                {label}
            </div>
        </div>
    );
};

