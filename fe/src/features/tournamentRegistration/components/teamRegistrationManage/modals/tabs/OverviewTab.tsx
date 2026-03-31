import { TeamDetailDTO, TournamentRegistrationDTO } from "../../../../../../types/registration";
import TeamInfoHeader from "../common/TeamInfoHeader";
import RosterList from "../common/RosterList";

interface Props {
  team: TeamDetailDTO;
  registrationId: number | null;
  onRefresh: () => void;
  registrationDeadline?: string;
  registration?: TournamentRegistrationDTO | null;
}

export default function OverviewTab({ team, onRefresh, registration, registrationId }: Props) {
  console.log("📄 OverviewTab - Props received:", {
    teamId: team.id,
    registrationId,
    registrationStatus: registration?.status
  });
  
  return (
    <div className="space-y-4 p-4">
      {/* Team Info Card */}
      <div className="bg-gradient-to-br from-[#0a0f1a]/90 to-[#1a1033]/90 rounded-xl border border-cyan-400/30 shadow-lg shadow-cyan-500/10 p-4">
        <TeamInfoHeader team={team} onRefresh={onRefresh} registration={registration} registrationId={registrationId} />
      </div>

      {/* Team Roster */}
      <div className="bg-gradient-to-br from-[#0a0f1a]/90 to-[#1a1033]/90 rounded-xl border border-purple-400/30 shadow-lg shadow-purple-500/10 p-4">
        <RosterList 
          team={team} 
          registrationId={registrationId || undefined} 
          onRefresh={onRefresh} 
        />
      </div>
    </div>
  );
}