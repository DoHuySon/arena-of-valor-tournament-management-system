import { useState, useEffect } from "react";
import { TeamDetailDTO, TournamentRosterDTO } from "../../../../../../types/registration";
import RosterMemberCard from "./RosterMemberCard";
import tournamentRosterService from "../../../../services/tournamentRosterService";

interface Props {
    team: TeamDetailDTO;
    registrationId?: number;
    onRefresh: () => void;
}

export default function RosterList({ team, registrationId, onRefresh }: Props) {
    const [roster, setRoster] = useState<TournamentRosterDTO[]>([]);
    const [loading, setLoading] = useState(false);
    
    // Find the leader's user ID from the members list with fallbacks
    const leader = team.members.find(m => (m as any).role === 'LEADER' || (m as any).role === 'leader');
    const leaderId = (leader as any)?.userId ?? (leader as any)?.id ?? (leader as any)?.user?.id ?? null;

    // Fetch roster if registrationId exists
    useEffect(() => {
        if (!registrationId) return;
        
        console.log("🔥 Fetching roster for registrationId:", registrationId);
        setLoading(true);
        
        tournamentRosterService
            .getRosterByRegistration(registrationId)
            .then((response) => {
                console.log("✅ API Response:", response);
                if (response.code === 200 && response.data) {
                    console.log("📋 Roster data count:", response.data.length);
                    setRoster(response.data);
                } else {
                    console.warn("⚠️ Unexpected response:", response);
                }
            })
            .catch((error) => {
                console.error("❌ Error:", error);
            })
            .finally(() => {
                setLoading(false);
            });
    }, [registrationId]);

    // Show loading
    if (loading) {
        return (
            <div>
                <h4 className="font-semibold text-white mb-3 text-lg">Loading Roster...</h4>
                <p className="text-gray-400 text-center py-4">⏳ Loading...</p>
            </div>
        );
    }

    // If registrationId exists, show TournamentRoster
    if (registrationId) {
        return (
            <div>
                <h4 className="font-semibold text-white mb-3 text-lg">
                    Tournament Roster ({roster.length}/7)
                </h4>
                <div className="space-y-3">
                    {roster.length === 0 ? (
                        <p className="text-gray-400 text-center py-4">No roster members yet</p>
                    ) : (
                        roster.map((member) => (
                            <RosterMemberCard
                                key={member.id}
                                rosterMember={member}
                                teamId={team.id}
                                teamLeaderId={leaderId}
                                onRefresh={onRefresh}
                            />
                        ))
                    )}
                </div>
            </div>
        );
    }

    const sortedMembers = team.members;

    // Phân loại thành viên để hiển thị headers
    const ineligibleMembers = sortedMembers.filter(m => (m as any).isEligible === false);

    return (
        <div className="space-y-2">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-sm">Danh sách thành viên</h4>
                <span className="text-[10px] font-semibold text-gray-300 bg-white/10 px-1.5 py-0.5 rounded-full">
                    {team.members.length}/7
                </span>
            </div>

            {/* Hiển thị thông báo nếu có thành viên không hợp lệ */}
            {ineligibleMembers.length > 0 && (
                <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-lg px-2 py-1">
                    <span className="text-sm">⚠️</span>
                    <div>
                        <h5 className="font-bold text-red-300 text-[10px]">
                            Có {ineligibleMembers.length} thành viên không hợp lệ
                        </h5>
                    </div>
                </div>
            )}

            {/* Hiển thị tất cả thành viên theo đúng thứ tự đã được sắp xếp từ parent */}
            <div className="space-y-1.5">
                {sortedMembers.map(member => {
                    const key = (member as any).userId ?? (member as any).id ?? (member as any).user?.id ?? `${team.id}-${Math.random()}`;
                    return (
                        <RosterMemberCard 
                            key={key} 
                            member={member} 
                            teamId={team.id}
                            teamLeaderId={leaderId}
                            onRefresh={onRefresh} 
                        />
                    );
                })}
            </div>
        </div>
    );
}

