import { useMemo, useState } from 'react';
import { FaChevronDown, FaChevronUp, FaMedal, FaTrophy } from 'react-icons/fa';
import { useTheme } from '../../../context/ThemeContext';
import { usePublicBracket } from '../contexts/PublicBracketContext';

type TeamRanking = {
    registrationId: number;
    teamName: string;
    logoUrl?: string;
};

type Rankings = {
    champion: TeamRanking | null;
    runnerUp: TeamRanking | null;
    top3_4: TeamRanking[];
    top5_8: TeamRanking[];
    top9_16: TeamRanking[];
    top17_32: TeamRanking[];
    top33_64: TeamRanking[];
};

export default function BracketRankings() {
    const { bracketTree, tournamentMetadata } = usePublicBracket();
    const { theme } = useTheme();
    const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
        top3_4: true,
        top5_8: false,
        top9_16: false,
        top17_32: false,
        top33_64: false,
    });

    // Calculate rankings from bracket tree - single traversal for speed
    const rankings = useMemo((): Rankings | null => {
        if (!bracketTree?.root) return null;

        const result: Rankings = {
            champion: null,
            runnerUp: null,
            top3_4: [],
            top5_8: [],
            top9_16: [],
            top17_32: [],
            top33_64: [],
        };

        // Single traversal - find totalRounds and collect rankings at once
        let totalRounds = 0;
        const allMatches: any[] = [];

        const collectMatches = (node: any) => {
            if (!node) return;
            allMatches.push(node);
            if (node.roundNumber > totalRounds) {
                totalRounds = node.roundNumber;
            }
            collectMatches(node.leftChild);
            collectMatches(node.rightChild);
        };
        collectMatches(bracketTree.root);

        // Process collected matches
        for (const match of allMatches) {
            const isFinished = match.state === 'finished';
            const winnerId = match.winnerId;
            if (!isFinished || !winnerId) continue;

            const loser = match.teamA?.id === winnerId ? match.teamB : match.teamA;
            const winner = match.teamA?.id === winnerId ? match.teamA : match.teamB;

            switch (match.roundNumber) {
                case 1: // Final
                    if (winner) result.champion = { registrationId: winner.id, teamName: winner.name, logoUrl: winner.logoUrl };
                    if (loser) result.runnerUp = { registrationId: loser.id, teamName: loser.name, logoUrl: loser.logoUrl };
                    break;
                case 2: // Semi-finals (Top 3-4)
                    if (loser?.id) result.top3_4.push({ registrationId: loser.id, teamName: loser.name, logoUrl: loser.logoUrl });
                    break;
                case 3: // Quarter-finals (Top 5-8)
                    if (loser?.id) result.top5_8.push({ registrationId: loser.id, teamName: loser.name, logoUrl: loser.logoUrl });
                    break;
                case 4: // Round of 16 (Top 9-16)
                    if (loser?.id) result.top9_16.push({ registrationId: loser.id, teamName: loser.name, logoUrl: loser.logoUrl });
                    break;
                case 5: // Round of 32 (Top 17-32)
                    if (loser?.id) result.top17_32.push({ registrationId: loser.id, teamName: loser.name, logoUrl: loser.logoUrl });
                    break;
                case 6: // Round of 64 (Top 33-64)
                    if (loser?.id) result.top33_64.push({ registrationId: loser.id, teamName: loser.name, logoUrl: loser.logoUrl });
                    break;
            }
        }

        return result;
    }, [bracketTree]);

    const toggleSection = (section: string) => {
        setExpandedSections(prev => ({
            ...prev,
            [section]: !prev[section],
        }));
    };

    // Only show if tournament is finished
    const isTournamentFinished = tournamentMetadata?.tournamentStatus === 'FINISHED';

    if (!isTournamentFinished || !rankings || !rankings.champion) {
        return null;
    }

    const { champion, runnerUp, top3_4, top5_8, top9_16, top17_32, top33_64 } = rankings;

    return (
        <div
            className="h-full flex flex-col border rounded-lg overflow-hidden"
            style={{
                backgroundColor: 'var(--color-brand-surface)',
                borderColor: 'var(--color-brand-border-subtle)',
            }}
        >
            {/* Header */}
            <div
                className="px-4 py-3 border-b flex items-center gap-2"
                style={{ borderColor: 'var(--color-brand-border-subtle)' }}
            >
                <FaTrophy
                    className="text-lg"
                    style={{ color: theme === 'moba' ? '#c8aa6e' : 'var(--color-brand-accent)' }}
                />
                <h3
                    className="font-bold text-sm uppercase tracking-wide"
                    style={{ color: 'var(--color-brand-text-main)' }}
                >
                    Bảng Xếp Hạng
                </h3>
            </div>

            {/* Rankings List */}
            <div className="flex-1 overflow-y-auto">
                {/* Champion */}
                <div
                    className="p-3 border-b"
                    style={{
                        borderColor: 'var(--color-brand-border-subtle)',
                        background: theme === 'moba'
                            ? 'linear-gradient(to right, rgba(200, 170, 110, 0.15), transparent)'
                            : theme === 'light'
                                ? 'linear-gradient(to right, rgba(234, 179, 8, 0.1), transparent)'
                                : 'linear-gradient(to right, rgba(234, 179, 8, 0.15), transparent)',
                    }}
                >
                    <div className="flex items-center gap-2 mb-1">
                        <FaTrophy
                            className="text-sm"
                            style={{ color: theme === 'moba' ? '#c8aa6e' : '#eab308' }}
                        />
                        <span
                            className="text-xs font-bold uppercase"
                            style={{ color: theme === 'moba' ? '#c8aa6e' : '#eab308' }}
                        >
                            Vô Địch
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        {champion.logoUrl ? (
                            <img
                                src={champion.logoUrl}
                                alt={champion.teamName}
                                className="w-10 h-10 rounded-full object-cover border-2"
                                style={{ borderColor: theme === 'moba' ? '#c8aa6e' : '#eab308' }}
                            />
                        ) : (
                            <div
                                className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold border-2"
                                style={{
                                    backgroundColor: theme === 'moba' ? '#c8aa6e' : '#eab308',
                                    borderColor: theme === 'moba' ? '#c8aa6e' : '#eab308',
                                }}
                            >
                                {champion.teamName?.charAt(0) || '?'}
                            </div>
                        )}
                        <span
                            className="font-bold text-sm flex-1"
                            style={{ color: 'var(--color-brand-text-main)' }}
                        >
                            {champion.teamName}
                        </span>
                    </div>
                </div>

                {/* Runner-up */}
                {runnerUp && (
                    <div
                        className="p-3 border-b"
                        style={{ borderColor: 'var(--color-brand-border-subtle)' }}
                    >
                        <div className="flex items-center gap-2 mb-1">
                            <FaMedal className="text-sm text-gray-400" />
                            <span className="text-xs font-bold uppercase text-gray-400">
                                Á Quân
                            </span>
                        </div>
                        <div className="flex items-center gap-3">
                            {runnerUp.logoUrl ? (
                                <img
                                    src={runnerUp.logoUrl}
                                    alt={runnerUp.teamName}
                                    className="w-10 h-10 rounded-full object-cover border-2 border-gray-400"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-full bg-gray-500 flex items-center justify-center text-white text-sm font-bold border-2 border-gray-400">
                                    {runnerUp.teamName?.charAt(0) || '?'}
                                </div>
                            )}
                            <span
                                className="font-bold text-sm flex-1"
                                style={{ color: 'var(--color-brand-text-main)' }}
                            >
                                {runnerUp.teamName}
                            </span>
                        </div>
                    </div>
                )}

                {/* Top 3-4 */}
                {top3_4.length > 0 && (
                    <div
                        className="border-b"
                        style={{ borderColor: 'var(--color-brand-border-subtle)' }}
                    >
                        <button
                            onClick={() => toggleSection('top3_4')}
                            className="w-full px-3 py-2 flex items-center justify-between hover:bg-opacity-50 transition-colors"
                            style={{ backgroundColor: 'var(--color-brand-surface-soft)' }}
                        >
                            <div className="flex items-center gap-2">
                                <FaMedal className="text-sm text-orange-400" />
                                <span className="text-xs font-bold uppercase text-orange-400">
                                    Hạng 3-4 ({top3_4.length})
                                </span>
                            </div>
                            {expandedSections.top3_4 ? (
                                <FaChevronUp className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            ) : (
                                <FaChevronDown className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            )}
                        </button>
                        {expandedSections.top3_4 && (
                            <div className="px-3 py-2 space-y-2">
                                {top3_4.map((team: TeamRanking, idx: number) => (
                                    <div key={idx} className="flex items-center gap-2" title={team.teamName}>
                                        {team.logoUrl ? (
                                            <img
                                                src={team.logoUrl}
                                                alt={team.teamName}
                                                className="w-8 h-8 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs font-bold">
                                                {team.teamName?.charAt(0)}
                                            </div>
                                        )}
                                        <span
                                            className="text-sm flex-1 truncate"
                                            style={{ color: 'var(--color-brand-text-main)' }}
                                        >
                                            {team.teamName}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Top 5-8 */}
                {top5_8.length > 0 && (
                    <div
                        className="border-b"
                        style={{ borderColor: 'var(--color-brand-border-subtle)' }}
                    >
                        <button
                            onClick={() => toggleSection('top5_8')}
                            className="w-full px-3 py-2 flex items-center justify-between hover:bg-opacity-50 transition-colors"
                            style={{ backgroundColor: 'var(--color-brand-surface-soft)' }}
                        >
                            <div className="flex items-center gap-2">
                                <FaMedal className="text-sm text-blue-400" />
                                <span className="text-xs font-bold uppercase text-blue-400">
                                    Hạng 5-8 ({top5_8.length})
                                </span>
                            </div>
                            {expandedSections.top5_8 ? (
                                <FaChevronUp className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            ) : (
                                <FaChevronDown className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            )}
                        </button>
                        {expandedSections.top5_8 && (
                            <div className="px-3 py-2 space-y-2">
                                {top5_8.map((team: TeamRanking, idx: number) => (
                                    <div key={idx} className="flex items-center gap-2" title={team.teamName}>
                                        {team.logoUrl ? (
                                            <img
                                                src={team.logoUrl}
                                                alt={team.teamName}
                                                className="w-8 h-8 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">
                                                {team.teamName?.charAt(0)}
                                            </div>
                                        )}
                                        <span
                                            className="text-sm flex-1 truncate"
                                            style={{ color: 'var(--color-brand-text-main)' }}
                                        >
                                            {team.teamName}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Top 9-16 - Compact size */}
                {top9_16.length > 0 && (
                    <div className="border-b" style={{ borderColor: 'var(--color-brand-border-subtle)' }}>
                        <button
                            onClick={() => toggleSection('top9_16')}
                            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-opacity-50 transition-colors"
                            style={{ backgroundColor: 'var(--color-brand-surface-soft)' }}
                        >
                            <div className="flex items-center gap-1.5">
                                <FaMedal className="text-xs text-purple-400" />
                                <span className="text-xs font-bold uppercase text-purple-400">
                                    Hạng 9-16 ({top9_16.length})
                                </span>
                            </div>
                            {expandedSections.top9_16 ? (
                                <FaChevronUp className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            ) : (
                                <FaChevronDown className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            )}
                        </button>
                        {expandedSections.top9_16 && (
                            <div className="px-2 py-1.5 grid grid-cols-2 gap-1">
                                {top9_16.map((team: TeamRanking, idx: number) => (
                                    <div key={idx} className="flex items-center gap-1.5 py-0.5" title={team.teamName}>
                                        {team.logoUrl ? (
                                            <img src={team.logoUrl} alt={team.teamName} className="w-5 h-5 rounded-full object-cover" />
                                        ) : (
                                            <div className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center text-white text-[10px] font-bold">
                                                {team.teamName?.charAt(0)}
                                            </div>
                                        )}
                                        <span className="text-xs flex-1 truncate" style={{ color: 'var(--color-brand-text-main)' }}>
                                            {team.teamName}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Top 17-32 - More compact */}
                {top17_32.length > 0 && (
                    <div className="border-b" style={{ borderColor: 'var(--color-brand-border-subtle)' }}>
                        <button
                            onClick={() => toggleSection('top17_32')}
                            className="w-full px-3 py-1 flex items-center justify-between hover:bg-opacity-50 transition-colors"
                            style={{ backgroundColor: 'var(--color-brand-surface-soft)' }}
                        >
                            <div className="flex items-center gap-1.5">
                                <FaMedal className="text-xs text-gray-400" />
                                <span className="text-xs font-bold uppercase text-gray-400">
                                    Hạng 17-32 ({top17_32.length})
                                </span>
                            </div>
                            {expandedSections.top17_32 ? (
                                <FaChevronUp className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            ) : (
                                <FaChevronDown className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            )}
                        </button>
                        {expandedSections.top17_32 && (
                            <div className="px-2 py-1 grid grid-cols-2 gap-0.5">
                                {top17_32.map((team: TeamRanking, idx: number) => (
                                    <div key={idx} className="flex items-center gap-1 py-0.5" title={team.teamName}>
                                        <div className="w-4 h-4 rounded-full bg-gray-500 flex items-center justify-center text-white text-[8px] font-bold flex-shrink-0">
                                            {team.teamName?.charAt(0)}
                                        </div>
                                        <span className="text-[10px] flex-1 truncate" style={{ color: 'var(--color-brand-text-muted)' }}>
                                            {team.teamName}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Top 33-64 - Most compact */}
                {top33_64.length > 0 && (
                    <div>
                        <button
                            onClick={() => toggleSection('top33_64')}
                            className="w-full px-3 py-1 flex items-center justify-between hover:bg-opacity-50 transition-colors"
                            style={{ backgroundColor: 'var(--color-brand-surface-soft)' }}
                        >
                            <div className="flex items-center gap-1.5">
                                <FaMedal className="text-xs text-gray-500" />
                                <span className="text-xs font-bold uppercase text-gray-500">
                                    Hạng 33-64 ({top33_64.length})
                                </span>
                            </div>
                            {expandedSections.top33_64 ? (
                                <FaChevronUp className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            ) : (
                                <FaChevronDown className="text-xs" style={{ color: 'var(--color-brand-text-muted)' }} />
                            )}
                        </button>
                        {expandedSections.top33_64 && (
                            <div className="px-2 py-1 grid grid-cols-3 gap-0.5">
                                {top33_64.map((team: TeamRanking, idx: number) => (
                                    <span key={idx} className="text-[9px] truncate py-0.5" style={{ color: 'var(--color-brand-text-muted)' }} title={team.teamName}>
                                        {team.teamName}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
