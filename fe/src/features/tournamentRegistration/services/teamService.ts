import axiosInstance from "../../../api/axios";
import { RestResponse, SentInvitationDTO } from "../../../types/registration";
import { TeamDetailDTO, UpdateTeamInfoDTO, TeamMemberRole } from "../../../types/registration";
import { InviteMemberRequest, TeamInviteDTO } from "../../../types/registration";
const teamService = {
  /**
   * Lấy thông tin chi tiết của một đội
   */
  getTeamDetails: (teamId: number, tournamentId?: number) => {
    return axiosInstance.get<RestResponse<TeamDetailDTO>>(
      `/api/teams/${teamId}`,
      {
        params: tournamentId ? { tournamentId } : undefined,
      }
    );
  },

  /**
   * Tạo team mới (Lazy Creation)
   */
  createTeam: (data: { name: string; logoUrl?: string }) => {
    return axiosInstance.post<RestResponse<TeamDetailDTO>>(`/api/teams`, data);
  },

  /**
   * Cập nhật thông tin cơ bản của đội (tên, logo)
   */
  updateTeamInfo: (teamId: number, data: UpdateTeamInfoDTO) => {
    return axiosInstance.put<RestResponse<void>>(`/api/teams/${teamId}`, data);
  },

  /**
   * Xóa một thành viên khỏi đội
   */
  removeMember: (teamId: number, memberId: number) => {
    return axiosInstance.delete<RestResponse<void>>(
      `/api/teams/${teamId}/member/${memberId}`
    );
  },

  /**
   * Chuyển quyền đội trưởng
   */
  transferLeadership: (teamId: number, newLeaderId: number) => {
    return axiosInstance.post<RestResponse<void>>(
      `/api/teams/${teamId}/transfer-leadership?newLeaderUserId=${newLeaderId}`
    );
  },

  /**
   * Cập nhật vai trò thành viên (đôn/hạ cấp)
   */
  updateMemberRole: (teamId: number, memberRecordId: number, newRole: TeamMemberRole) => {
  // backend expects { members: [{ id, role }] } and role in lowercase ("official"|"reserve")
  const payload = {
    members: [
      { id: memberRecordId, role: String(newRole).toLowerCase() }
    ]
  };
  return axiosInstance.put<RestResponse<void>>(`/api/teams/${teamId}/members/roles`, payload);
},

  inviteMemberToTournament: (teamId: number, tournamentId: number, targetUserId: number) => {
    return axiosInstance.post<RestResponse<void>>(
      `/api/tournament-registrations/teams/${teamId}/tournaments/${tournamentId}/invites`,
      { targetUserId }
    );
  },

  /**
   * Gửi lời mời từ một team đến một người chơi
   */
  sendInvite: (data: InviteMemberRequest) => {
    return axiosInstance.post<RestResponse<TeamInviteDTO>>(
      `/api/interactions/invite`,
      data
    );
  },

  /**
   * Lấy danh sách các lời mời PENDING đã gửi đi của một team trong một giải đấu
   * Matches TeamInteractionController.getSentInvitations
   */
  getSentInvites: (teamId: number, tournamentId: number) => {
    return axiosInstance.get<RestResponse<SentInvitationDTO[]>>(
      `/api/interactions/invites/sent`,
      { params: { teamId, tournamentId } }
    );
  },

  /**
   * Hủy một lời mời đã gửi
   * Matches TeamInteractionController.cancelInvitation
   */
  cancelInvite: (inviteId: number) => {
    return axiosInstance.delete<RestResponse<void>>(
      `/api/interactions/invites/${inviteId}`
    );
  },

  /**
   * ✅ Kiểm tra eligibility của các members trong team
   * API: GET /api/teams/{teamId}/check-eligibility
   */
  checkTeamMemberEligibility: async (teamId: number, tournamentId: number) => {
    const response = await axiosInstance.get(
      `/api/teams/${teamId}/check-eligibility`,
      {
        params: { tournamentId },
      }
    );
    return response.data;
  },

  cancelTournamentInvitation: async (teamId: number, tournamentId: number) => {
    const response = await axiosInstance.post(
      `/api/tournament-invitations/cancel/${teamId}/${tournamentId}`,
      null,
      {
        params: { teamId, tournamentId },
      }
    );
    return response.data;
  },

  /**
   * Get team's tournament registrations
   * @param teamId
   * @param status Optional status filter (e.g., 'PENDING', 'CONFIRMED')
   */
  getRegistrations: (teamId: number, status?: string) => {
    return axiosInstance.get<RestResponse<any[]>>(`/api/teams/${teamId}/registrations`, {
      params: { status }
    });
  },

  /**
   * Get team's matches
   * @param teamId
   * @param status Optional status filter (e.g., 'UPCOMING', 'FINISHED')
   */
  getMatches: (teamId: number, status?: string) => {
    return axiosInstance.get<RestResponse<any[]>>(`/api/teams/${teamId}/upcoming-matches`, {
      params: { status }
    });
  },

  /**
   * Get team's tournament history
   * @param teamId
   */
  getTournamentHistory: (teamId: number) => {
    return axiosInstance.get<RestResponse<any[]>>(`/api/teams/${teamId}/tournament-history`);
  },

  /**
   * Get team statistics (win rate, highest rank)
   * @param teamId
   */
  getStatistics: (teamId: number) => {
    return axiosInstance.get<RestResponse<{
      winRate: number;
      totalWins: number;
      totalMatches: number;
      highestRank: string;
      highestRankTournament: string;
      totalTournaments: number;
    }>>(`/api/teams/${teamId}/statistics`);
  }
};

export default teamService;
