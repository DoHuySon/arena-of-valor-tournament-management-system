import axiosInstance from "../../../api/axios";
import { RegistrationInfoRestponse, RestResponse, TeamEligibilityOverviewDTO, UpdateRegistrationTeamInfoRequest } from "../../../types/registration";
const tournamentRegistrationService = {
  registerForPersonal: async (request: any) => {
    const response = await axiosInstance.post(
      `/api/tournaments/register/personal`,
      request
    );
    return response.data;
  },
  getMyTeams: async () => {
    const response = await axiosInstance.get(`/api/teams/my-teams`);
    return response.data;
  },
  checkEligibility: async (request: any) => {
    const response = await axiosInstance.post(
      `/api/tournaments/register/eligible`,
      request
    );
    return response.data.data;
  },
  registerForTeam: async (request: any) => {
    const response = await axiosInstance.post(
      `/api/tournaments/register/team`,
      request
    );
    return response;
  },
  /**
   * Toggle trạng thái tuyển thành viên (API mới)
   */
  toggleRecruitingStatus: async (
    tournamentId: number,
    teamId: number,
    data: { isRecruiting: boolean; positionsNeeded?: string[]; description?: string }
  ) => {
    const response = await axiosInstance.put<RestResponse<{ isRecruiting: boolean }>>(
      `/api/tournament-team-recruiting/${tournamentId}/teams/${teamId}/recruiting-status`,
      data
    );
    return response.data;
  },

  /**
   * Lấy trạng thái recruiting hiện tại
   */
  getRecruitingStatus: async (tournamentId: number, teamId: number) => {
    const response = await axiosInstance.get<RestResponse<{ isRecruiting: boolean }>>(
      `/api/tournament-team-recruiting/${tournamentId}/teams/${teamId}/recruiting-status`
    );
    return response.data;
  },

  getRegistrationInfo: async (userId: number, tournamentId: number) => {
    const response = await axiosInstance.get<
      RestResponse<RegistrationInfoRestponse>
    >(`/api/tournament-registrations/get-registration-info`, {
      params: {
        userId,
        tournamentId,
      },
    });
    return response.data.data;
  },

 
  checkTeamMemberEligibility: async (teamId: number, tournamentId: number) => {
    const response = await axiosInstance.get(
      `/api/teams/${teamId}/check-eligibility`,
      {
        params: {
          tournamentId,
        },
      }
    );
    return response.data;
  },

  checkTeamEligibilityForReview: async (teamId: number, tournamentId: number) => {
    const response = await axiosInstance.get(
      `/api/tournament-registrations/check-team-eligibility`,
      {
        params: {
          teamId,
          tournamentId,
        },
      }
    );
    return response.data;
  },

  checkRegistrationStatus: async (userId: number, tournamentId: number) => {
    const response = await axiosInstance.get(
      `/api/tournaments/${tournamentId}/registration-status/${userId}`
    );
    return response.data.data;
  },

  cancelRegistration: async (tournamentId: number, userId: number) => {
    const response = await axiosInstance.post(
      `/api/tournament-registrations/cancel-registration`,
      null, // không gửi body
      {
        params: {  // gửi qua query params
          tournamentId: tournamentId,
          userId: userId
        }
      }
    );
    return response.data;
},

  getMyTeamsEligibility: (tournamentId: number, page?: number, size?: number) => {
    return axiosInstance.get<RestResponse<{
      content: TeamEligibilityOverviewDTO[];
      totalElements: number;
      totalPages: number;
      number: number;
      size: number;
    }>>(
      `/api/teams/my-teams-eligibility/${tournamentId}`,
      {
        params: {
          page: page ?? 0,
          size: size ?? 10
        }
      }
    );
  },

  updateRegistrationTeamInfo: async (
    registrationId: number,
    data: UpdateRegistrationTeamInfoRequest
  ) => {
    const response = await axiosInstance.put<RestResponse<void>>(
      `/api/tournament-registrations/${registrationId}/team-info`,
      data
    );
    return response.data;
  },

  /**
   * Kiểm tra tên team có khả dụng không (realtime validation)
   */
  checkTeamNameAvailability: async (
    registrationId: number,
    teamName: string
  ) => {
    const response = await axiosInstance.get<RestResponse<boolean>>(
      `/api/tournament-registrations/${registrationId}/check-name`,
      {
        params: { teamName },
      }
    );
    return response.data;
  },

  /**
   * Kiểm tra tên team trong tournament (dùng khi chọn team lần đầu)
   */
  checkTeamNameInTournament: async (
    tournamentId: number,
    teamName: string
  ) => {
    const response = await axiosInstance.get<RestResponse<boolean>>(
      `/api/tournament-registrations/tournament/${tournamentId}/check-team-name`,
      {
        params: { teamName },
      }
    );
    return response.data;
  },

  /**
   * Gửi lời mời tham gia giải đấu cho tất cả thành viên trong team
   */
  sendBulkInvites: async (teamId: number, tournamentId: number) => {
    const response = await axiosInstance.post<RestResponse<void>>(
      `/api/tournament-invitations/bulk-invite`,
      { teamId, tournamentId }
    );
    return response.data;
  },

  /**
   * Tạo đơn đăng ký mới (Step 1 -> Step 2)
   */
  createRegistration: async (teamId: number, tournamentId: number, teamName: string) => {
    const response = await axiosInstance.post<RestResponse<number>>(
      `/api/tournament-registrations`,
      { teamId, tournamentId, teamName }
    );
    return response.data;
  },
};

export default tournamentRegistrationService;
