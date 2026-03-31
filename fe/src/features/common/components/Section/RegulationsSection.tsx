import React from 'react';
import type { TournamentRegulation } from '../../hooks/useTournamentDetail';

interface RegulationsSectionProps {
    regulations: TournamentRegulation[];
}

/**
 * Tournament regulations/notes section
 * Displays a list of tournament rules and notes
 */
export const RegulationsSection: React.FC<RegulationsSectionProps> = ({ regulations }) => {
    return (
        <>
            <h2 className="text-lg font-bold text-brand-text-main mb-3 mt-4">
                II. LƯU Ý
            </h2>

            <div className="space-y-1">
                {regulations && regulations.length > 0 ? (
                    <ul className="space-y-1">
                        {regulations.map((regulation, index) => (
                            <li key={index} className="flex items-start gap-2 text-brand-text-muted text-sm">
                                <span className="text-brand-accent mt-0.5">•</span>
                                <div className="flex-1">
                                    <span className="text-brand-text-main font-semibold">{regulation.ruleTitle}:</span>
                                    <div 
                                        className="ml-1 inline text-brand-text-muted"
                                        dangerouslySetInnerHTML={{ __html: regulation.ruleContent }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-brand-text-muted text-sm">
                        Chưa có lưu ý nào cho giải đấu này
                    </p>
                )}
            </div>
        </>
    );
};
