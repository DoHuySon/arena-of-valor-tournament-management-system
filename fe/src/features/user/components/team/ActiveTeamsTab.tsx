import { useState, useEffect } from "react";
import { BsPlusLg } from "react-icons/bs";
import TeamGroup from "./TeamGroup";
import TeamListItem, { TeamExtraData } from "./TeamListItem";
import userService from "../../services/userService";

interface ActiveTeamsTabProps {
  teams: any[];
  sentRequests: any[];
  onViewDetails: (team: any) => void;
  onLeave: (teamId: number) => void;
  onDisband: (teamId: number) => void;
  onCancelRequest: (requestId: number) => void;
  onCreateTeam: () => void;
  onJoinTeam: () => void;
}

export default function ActiveTeamsTab({
  teams,
  sentRequests,
  onViewDetails,
  onLeave,
  onDisband,
  onCancelRequest,
  onCreateTeam,
}: ActiveTeamsTabProps) {
  const leaderTeams = teams.filter((t) => t.role === "leader");
  const memberTeams = teams.filter((t) => t.role !== "leader");

  const [enrichedLeaderTeams, setEnrichedLeaderTeams] = useState<{team: any, extraData: TeamExtraData}[]>([]);
  const [loadingLeaderTeams, setLoadingLeaderTeams] = useState(false);

  const calculatePriority = (data: TeamExtraData) => {
    if (data.upcomingMatch) return 4;
    if (data.pendingRequestsCount > 0) return 3;
    if (data.currentTournament) {
        // Higher priority if action needed (pending registration with notification)
        if (data.currentTournament.registrationStatus === 'PENDING' && data.currentTournament.notificationMessage) return 2.5;
        return 2;
    }
    if (data.recommendedTournament) return 1;
    return 0;
  };

  useEffect(() => {
    const fetchLeaderTeamsData = async () => {
      if (leaderTeams.length === 0) {
        setEnrichedLeaderTeams([]);
        return;
      }
      
      setLoadingLeaderTeams(true);
      try {
        const promises = leaderTeams.map(async (team) => {
          let extraData: TeamExtraData = {
            upcomingMatch: null,
            pendingRequestsCount: 0,
            currentTournament: null,
            recommendedTournament: null
          };

          try {
            const [matchesRes, countRes, tournamentRes, recommendationsRes] = await Promise.all([
               userService.getUpcomingMatches(team.id, 1).catch(() => null),
               userService.getPendingJoinRequestsCount(team.id).catch(() => null),
               userService.getCurrentTournament(team.id).catch(() => null),
               userService.getRecommendedTournaments(team.id, 1).catch(() => null)
            ]);

            if (matchesRes?.data?.data?.[0]) extraData.upcomingMatch = matchesRes.data.data[0];
            if (countRes?.data?.data) extraData.pendingRequestsCount = countRes.data.data;
            if (tournamentRes?.data?.data) extraData.currentTournament = tournamentRes.data.data;
            if (recommendationsRes?.data?.data?.[0]) extraData.recommendedTournament = recommendationsRes.data.data[0];
          } catch (e) {
            console.error(`Error fetching data for team ${team.id}`, e);
          }
          
          return { team, extraData };
        });

        const results = await Promise.all(promises);
        
        // Sort
        results.sort((a, b) => {
           const priorityA = calculatePriority(a.extraData);
           const priorityB = calculatePriority(b.extraData);
           return priorityB - priorityA;
        });

        setEnrichedLeaderTeams(results);
      } finally {
        setLoadingLeaderTeams(false);
      }
    };

    fetchLeaderTeamsData();
  }, [teams]);

  return (
    <div className="flex flex-col space-y-6 animate-fadeIn">
      
      {/* GROUP 1: Leader Teams - DEFAULT EXPANDED - ALWAYS VISIBLE */}
      <TeamGroup
        title="Đội tôi quản lý "
        count={leaderTeams.length}
        type="leader"
        defaultExpanded={true}
        action={
          <button
            onClick={onCreateTeam}
            className="flex items-center gap-2 px-4 py-2 rounded-theme bg-brand-accent hover:bg-brand-accent/80 text-brand-text-main shadow-theme-md transition-all text-sm font-bold"
          >
            <BsPlusLg /> Tạo Đội
          </button>
        }
      >
        {loadingLeaderTeams ? (
           <div className="flex justify-center py-8 text-brand-text-muted">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-accent"></div>
           </div>
        ) : leaderTeams.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {enrichedLeaderTeams.map(({ team, extraData }) => (
              <TeamListItem
                key={team.id}
                team={team}
                type="leader"
                extraData={extraData}
                onViewDetails={onViewDetails}
                onDisband={onDisband}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-brand-text-muted">
            <p className="text-sm">Bạn chưa tạo đội nào với vai trò quản lý</p>
          </div>
        )}
      </TeamGroup>

      {/* GROUP 2: Member Teams - DEFAULT COLLAPSED */}
      <TeamGroup
        title="Đội tôi tham gia"
        count={memberTeams.length}
        type="member"
        defaultExpanded={false}
      >
        {memberTeams.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {memberTeams.map((team) => (
              <TeamListItem
                key={team.id}
                team={team}
                type="member"
                onViewDetails={onViewDetails}
                onLeave={onLeave}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-brand-text-muted">
            <p className="text-sm">Bạn chưa tham gia đội nào với vai trò thành viên</p>
          </div>
        )}
      </TeamGroup>

      {/* GROUP 3: Pending Requests - DEFAULT COLLAPSED */}
      <TeamGroup
        title="Đội đang gửi yêu cầu tham gia"
        count={sentRequests.length}
        type="pending"
        defaultExpanded={false}
      >
        {sentRequests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {sentRequests.map((req) => (
              <TeamListItem
                key={req.id}
                team={{ ...req, teamName: req.teamName, teamLogo: req.teamLogoUrl }}
                type="pending"
                onCancelRequest={onCancelRequest}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-brand-text-muted">
            <p className="text-sm">Bạn không có yêu cầu tham gia đội nào đang chờ duyệt</p>
          </div>
        )}
      </TeamGroup>
    </div>
  );
}
