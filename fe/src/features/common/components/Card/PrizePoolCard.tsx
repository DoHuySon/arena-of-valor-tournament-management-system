import React from 'react';
import { BsTrophy } from 'react-icons/bs';

interface PrizeDistribution {
    position: string;
    amount: number;
    percentage: number;
}

interface PrizePoolCardProps {
    totalPrize: number;
    prizeDistribution: PrizeDistribution[];
    formatCurrency: (amount: number) => string;
}

/**
 * Prize pool card component
 * Displays total prize and distribution breakdown
 */
export const PrizePoolCard: React.FC<PrizePoolCardProps> = ({
    totalPrize,
    prizeDistribution,
    formatCurrency
}) => {
    return (
        <div className="bg-brand-surface backdrop-blur-xl border border-theme rounded-theme shadow-theme p-4">
            <div className="flex items-center gap-2 mb-3">
                <BsTrophy className="text-lg text-warning-400" />
                <h3 className="text-base font-bold text-brand-text-main">Tổng giải thưởng</h3>
            </div>

            <div className="text-center mb-4">
                <div className="text-xl font-bold text-warning-400 mb-1">
                    {formatCurrency(totalPrize)}
                </div>
                <p className="text-brand-text-muted text-sm">Tổng giá trị giải thưởng</p>
            </div>

            <div className="space-y-2">
                {prizeDistribution.map((prize, index) => (
                    <div
                        key={index}
                        className="flex justify-between items-center py-1 border-b border-theme last:border-b-0"
                    >
                        <div className="flex items-center gap-2">
                            <div
                                className={`w-3 h-3 rounded-full ${
                                    index === 0
                                        ? 'bg-warning-400'
                                        : index === 1
                                        ? 'bg-brand-text-muted'
                                        : index === 2
                                        ? 'bg-warning-500'
                                        : 'bg-brand-accent'
                                }`}
                            />
                            <span className="text-brand-text-main font-medium text-sm">{prize.position}</span>
                        </div>
                        <div className="text-right">
                            <div className="text-brand-text-main font-semibold text-sm">
                                {formatCurrency(prize.amount)}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
