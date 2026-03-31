import React from 'react';
import type { TournamentRule } from '../../hooks/useTournamentDetail';

interface RulesSectionProps {
    rules: TournamentRule[];
}

const getRuleKeyText = (ruleKey: string): string => {
    const keyMap: Record<string, string> = {
        'gender': 'Giới tính',
        'min_age': 'Tuổi tối thiểu',
        'max_age': 'Tuổi tối đa',
        'residence': 'Nơi cư trú',
        'ban': 'Xử phạt vi phạm',
        'refund': 'Hoàn tiền (%)',
        'min_team': 'Số đội tối thiểu'
    };
    return keyMap[ruleKey] || ruleKey;
};

const formatRuleValue = (ruleKey: string, value: string): string => {
    if (ruleKey === 'gender') {
        const normalizedValue = value?.trim().toLowerCase();
        const genderMap: Record<string, string> = {
            'male': 'Nam',
            'female': 'Nữ',
            'any': 'Bất kỳ'
        };
        return genderMap[normalizedValue] || value;
    }
    return value;
};

/**
 * Tournament rules section
 * Displays required tournament rules with formatted labels
 */
export const RulesSection: React.FC<RulesSectionProps> = ({ rules }) => {
    const requiredRules = rules?.filter(rule => rule.isRequired) || [];

    return (
        <>
            <h2 className="text-lg font-bold text-brand-text-main mb-3 mt-4">
                III. ĐIỀU LỆ GIẢI
            </h2>

            <div className="space-y-1">
                {requiredRules.length > 0 ? (
                    <ul className="space-y-2">
                        {requiredRules.map((rule, index) => (
                            <li key={index} className="flex items-start gap-2 text-brand-text-muted text-sm">
                                <span className="text-brand-accent mt-0.5">•</span>
                                <div className="flex-1">
                                    <div className="text-brand-text-main font-semibold">
                                        {getRuleKeyText(rule.ruleKey)}:
                                    </div>
                                    {rule.value && (
                                        <div className="mt-1 text-brand-text-muted">
                                            {formatRuleValue(rule.ruleKey, rule.value)}
                                        </div>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-brand-text-muted text-sm">
                        Chưa có điều lệ cho giải đấu này
                    </p>
                )}
            </div>
        </>
    );
};
