import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import {
  getTeamsForCheckIn,
  getTeamsForCheckInByDate,
  TeamCheckIn,
  getTeamMembersForCheckIn,
  MemberCheckIn,
} from "../../../api/refereeAPI";

export const useRefereeTeams = (filterByDate = false, selectedDate?: string) => {
  const [teams, setTeams] = useState<TeamCheckIn[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<TeamCheckIn | null>(null);
  const [members, setMembers] = useState<MemberCheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoadedTeams, setHasLoadedTeams] = useState(false);

  const loadTeams = async (force = false) => {
    if (hasLoadedTeams && !force) return;
    
    if (force) {
      setHasLoadedTeams(false); // Reset flag để force reload
    }
    
    setLoading(true);
    setHasLoadedTeams(true);
    try {
      // Use date-filtered API if enabled and date provided
      const data = filterByDate && selectedDate
        ? await getTeamsForCheckInByDate(selectedDate)
        : await getTeamsForCheckIn();
      
      // Load banned count cho tất cả các team
      const teamsWithBannedCount = await Promise.all(
        data.map(async (team) => {
          try {
            const members = await getTeamMembersForCheckIn(team.registrationId);
            const mappedMembers = members.map((member: any) => ({
              ...member,
              isBanned: member.banned ?? member.isBanned ?? false,
            }));
            const bannedCount = mappedMembers.filter(m => m.isBanned).length;
            return { ...team, bannedCount };
          } catch (error) {
            console.error(`Failed to load members for team ${team.registrationId}:`, error);
            return { ...team, bannedCount: 0 };
          }
        })
      );
      
      setTeams(teamsWithBannedCount);
    } catch (error) {
      console.error("Failed to load teams:", error);
      toast.error("Không thể tải danh sách đội");
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async (registrationId: number) => {
    try {
      const data = await getTeamMembersForCheckIn(registrationId);
      // Map backend response (banned/checkedIn) to frontend interface (isBanned/isCheckedIn)
      const mappedData = data.map((member: any) => ({
        ...member,
        isBanned: member.banned ?? member.isBanned ?? false,
        isCheckedIn: member.checkedIn ?? member.isCheckedIn ?? false,
      }));
      
      // Đếm số thành viên bị cấm
      const bannedCount = mappedData.filter(m => m.isBanned).length;
      
      // Cập nhật team với bannedCount
      setTeams(prevTeams => 
        prevTeams.map(t => 
          t.registrationId === registrationId 
            ? { ...t, bannedCount } 
            : t
        )
      );
      
      setMembers(mappedData);
    } catch (error) {
      console.error("Failed to load members:", error);
      toast.error("Không thể tải danh sách thành viên");
    }
  };

  useEffect(() => {
    loadTeams();
  }, []);

  return {
    teams,
    selectedTeam,
    setSelectedTeam,
    members,
    loading,
    loadTeams,
    loadTeamMembers,
  };
};
