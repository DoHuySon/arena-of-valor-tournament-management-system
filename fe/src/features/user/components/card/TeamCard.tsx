import { useState } from 'react';
import { BsGear, BsChevronDown, BsChevronUp } from 'react-icons/bs';

interface TeamMember {
    id: string;
    name: string;
    avatar: string;
    role: 'leader' | 'official' | 'reserve';
}

interface Team {
    id?: string;
    teamName: string;
    teamLogo?: string;
    members: TeamMember[];
}

interface TeamCardProps {
    teamName: string;
    teamLogo?: string;
    members: TeamMember[];
    teamStatus?: string;
    memberCount?: number;
    onSettingsClick?: (team: Team) => void;
}

export default function TeamCard({ teamName, teamLogo, members, teamStatus, memberCount = 0, onSettingsClick }: TeamCardProps) {
    const [isExpanded, setIsExpanded] = useState(false);

    // Sort members to ensure leader is first
    // Sắp xếp members để leader đứng đầu
    const sortedMembers = [...members].sort((a, b) =>
        a.role === 'leader' ? -1 : b.role === 'leader' ? 1 : 0
    );

    return (
        <div className="relative">
            {teamStatus === 'ready' && (
                <span className="absolute top-2 right-2 bg-success-600 text-white text-xs font-semibold px-2 py-1 rounded-theme shadow-theme z-10">
                    Đã sẵn sàng
                </span>
            )}
            {teamStatus === 'not_ready' && (
                <span className="absolute top-2 right-2 bg-warning-600 text-white text-xs font-semibold px-2 py-1 rounded-theme shadow-theme z-10">
                    Chưa sẵn sàng
                </span>
            )}
            <div className="bg-brand-surface-soft border border-theme rounded-theme">
                {/* Main Card Content */}
                <div
                    className="p-5 cursor-pointer hover:bg-brand-surface transition-colors"
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-theme overflow-hidden flex items-center justify-center bg-brand-surface">
                                <img
                                    src={teamLogo ? teamLogo : '/images/teams/teams_Default.jpg'}
                                    className="w-full h-full object-cover"
                                />
                            </div>

                            {/* Team Info */}
                            <div className="flex-1">
                                <h5 className="text-brand-text-main font-semibold text-base mb-2">
                                    {teamName} <span className="text-xs font-normal text-brand-text-muted">({memberCount} thành viên)</span>
                                </h5>
                                <div className="flex items-center gap-2 mt-2">
                                    {/* Hiển thị tối đa 5 avatar, leader có viền xanh lá */}
                                    {sortedMembers.slice(0, 5).map((member, index) => (
                                        <div
                                            key={member.id}
                                            className={`${member.role === 'leader'
                                                ? 'ring-2 ring-success-500'
                                                : 'ring-1 ring-theme'
                                                } rounded-full hover:transform hover:scale-110 hover:z-50 transition-all duration-200 shadow-theme`}
                                            style={{ zIndex: 100 - index }}
                                        >
                                            <img
                                                src={member.avatar}
                                                alt={member.name}
                                                className="w-6 h-6 rounded-full border border-theme object-cover"
                                                title={member.name}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    // Pass team data to parent when settings clicked
                                    if (typeof onSettingsClick === 'function') {
                                        onSettingsClick({
                                            teamName,
                                            teamLogo,
                                            members
                                        });
                                    }
                                }}
                                className="p-2 rounded-theme hover:bg-brand-surface transition-colors"
                            >
                                <BsGear className="w-4 h-4 text-brand-text-muted hover:text-brand-text-main" />
                            </button>

                            <div className="p-1">
                                {isExpanded ? (
                                    <BsChevronUp className="w-4 h-4 text-brand-text-muted" />
                                ) : (
                                    <BsChevronDown className="w-4 h-4 text-brand-text-muted" />
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Expandable Members List - shown below card */}
            {isExpanded && (
                <div className="mt-1 border border-theme bg-brand-surface-soft backdrop-blur-sm rounded-theme shadow-theme overflow-hidden">
                    <div className="p-5 pt-4">
                        <div className="space-y-3">
                            {sortedMembers.map((member) => (
                                <div
                                    key={member.id}
                                    className="flex items-center gap-3 p-2 rounded-theme hover:bg-brand-surface transition-colors"
                                >
                                    <img
                                        src={member.avatar}
                                        alt={member.name}
                                        className="w-8 h-8 rounded-full object-cover"
                                    />
                                    <div className="flex-1">
                                        <p className={`text-sm font-medium ${member.role === 'leader' ? 'text-success-400' : 'text-brand-text-main'}`}>
                                            {member.name}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
