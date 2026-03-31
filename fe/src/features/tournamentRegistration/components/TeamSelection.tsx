import { useEffect, useState } from "react";
import {
  FiChevronDown,
  FiChevronRight,
  FiCheckCircle,
  FiXCircle,
  FiUsers,
  FiStar,
  FiTrendingUp,
  FiAward,
  FiCalendar,
  FiAlertCircle,
} from "react-icons/fi";
import { useTournamentContext } from "../../../context/TournamentContext";
import tournamentRegistrationService from "../services/tournamentRegistrationService";
import IneligibleMembersWarning from "./IneligibleMembersWarning";
import AddTeamModal from "../../user/components/modals/AddTeamModal";
import teamService from "../../user/services/userService";
import { toast } from "react-toastify";
import RegistrationManagementModal from "./teamRegistrationManage/modals/RegistrationManagementModal";
import TournamentInvitationReview from "./TournamentInvitationReview";
import FinalizeTeamReview from "./teamRegistrationManage/modals/FinalizeTeamReview";

interface MemberDetail {
  userId: number;
  name: string;
  avatar?: string;
  role: string;
  isEligible: boolean;
  ineligibleReason?: string;
}

interface TeamEligibility {
  teamId: number;
  teamName: string;
  teamLogo?: string;
  totalMembers: number;
  eligibleMembers: number;
  ineligibleMembers: number;
  canRegister: boolean;
  members: MemberDetail[];
  
  // Tournament history
  totalTournamentsJoined?: number;
  lastTournamentName?: string;
  lastTournamentDate?: string;
  registrationCompletionRate?: number;
  alreadyRegisteredInSeries?: boolean;
  registeredTournamentName?: string;
  registrationStatus?: string;
  registrationDate?: string;
  cannotRegisterReason?: string;
}

interface Props {
  tournamentId: number;
  onSelectTeam?: (teamId: number, customTeamName?: string) => void;
  onBack: () => void; // Quay về registration type selection
  onClose: () => void; // Đóng hoàn toàn popup
}

export default function TeamEligibilityOverview({
  tournamentId,
  onSelectTeam,
  onBack,
  onClose,
}: Props) {
  const { tournaments } = useTournamentContext();
  const tournament = tournaments.find(t => t.id === tournamentId);
  const tournamentName = tournament?.title || "Giải đấu";
  
  const [teams, setTeams] = useState<TeamEligibility[]>([]);
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [selectedTeamForWarning, setSelectedTeamForWarning] = useState<TeamEligibility | null>(null);
  const [showCreateTeamModal, setShowCreateTeamModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"ALL" | "RELIABLE" | "EXPERIENCED" | "NEW">("ALL");
  const [showBuildModal, setShowBuildModal] = useState(false);
  const [selectedTeamForBuild, setSelectedTeamForBuild] = useState<TeamEligibility | null>(null);
  
  // New states for invitation flow
  const [showInvitationReview, setShowInvitationReview] = useState(false);
  const [selectedTeamForInvitation, setSelectedTeamForInvitation] = useState<TeamEligibility | null>(null);
  
  // State for FinalizeTeamReview
  const [showFinalizeReview, setShowFinalizeReview] = useState(false);
  const [registrationId, setRegistrationId] = useState<number | null>(null);

  useEffect(() => {
    fetchTeamsEligibility();
  }, [tournamentId]);

  const fetchTeamsEligibility = async () => {
    setIsLoading(true);
    try {
      const response =
        await tournamentRegistrationService.getMyTeamsEligibility(tournamentId, 0, 100);
      const data = response.data.data?.content || [];
      
      // Phân loại teams theo lịch sử
      const sortedTeams = data.map((team: TeamEligibility) => {
        // Sắp xếp members theo role
        const sortedMembers = [...team.members].sort((a, b) => {
          const rolePriority = { LEADER: 1, OFFICIAL: 2, RESERVE: 3 };
          return (
            (rolePriority[a.role as keyof typeof rolePriority] || 99) -
            (rolePriority[b.role as keyof typeof rolePriority] || 99)
          );
        });

        // Đếm số người hợp lệ/không hợp lệ dựa trên isEligible
        const eligibleCount = team.members.filter(m => m.isEligible === true).length;
        const ineligibleCount = team.members.filter(m => m.isEligible === false).length;
        
        // Kiểm tra leader có hợp lệ không
        const leader = team.members.find(m => m.role === "LEADER");
        const isLeaderEligible = leader ? leader.isEligible === true : false;

        return {
          ...team,
          eligibleMembers: eligibleCount,
          ineligibleMembers: ineligibleCount,
          canRegister: eligibleCount >= 5 && isLeaderEligible, // Phải có leader hợp lệ
          members: sortedMembers,
        };
      });

      // Sắp xếp: Uy tín > Có kinh nghiệm > Đội mới
      const finalSorted = sortedTeams.sort((a, b) => {
        // Ưu tiên đội uy tín (completion rate >= 80%)
        const aReliable = (a.registrationCompletionRate || 0) >= 80;
        const bReliable = (b.registrationCompletionRate || 0) >= 80;
        if (aReliable !== bReliable) return bReliable ? 1 : -1;
        
        // Sau đó sắp xếp theo số giải đã tham gia
        const aTournaments = a.totalTournamentsJoined || 0;
        const bTournaments = b.totalTournamentsJoined || 0;
        if (aTournaments !== bTournaments) return bTournaments - aTournaments;
        
        // Cuối cùng sắp xếp theo số thành viên hợp lệ
        return b.eligibleMembers - a.eligibleMembers;
      });
      
      setTeams(finalSorted);
    } catch (error) {
      console.error("Failed to fetch teams eligibility:", error);
      setTeams([]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTeam = (teamId: number) => {
    setExpandedTeamId(expandedTeamId === teamId ? null : teamId);
  };

  const handleTeamClick = (team: TeamEligibility) => {
    // Kiểm tra có ineligible members không
    if (team.ineligibleMembers > 0) {
      setSelectedTeamForWarning(team);
      setShowWarningModal(true);
    } else {
      // Team hoàn toàn hợp lệ -> chuyển sang màn gửi lời mời
      setSelectedTeamForInvitation(team);
      setShowInvitationReview(true);
    }
  };

  const handleConfirmWithIneligibleMembers = () => {
    if (selectedTeamForWarning) {
      setShowWarningModal(false);
      // Chuyển sang màn gửi lời mời với các thành viên hợp lệ
      setSelectedTeamForInvitation(selectedTeamForWarning);
      setShowInvitationReview(true);
    }
  };

  const handleInvitationComplete = (registrationId: number) => {
    // Close invitation review and show finalize review
    setShowInvitationReview(false);
    setRegistrationId(registrationId);
    setShowFinalizeReview(true);
  };

  const handleFinalizeComplete = () => {
    // Close all modals and refresh
    setShowFinalizeReview(false);
    setRegistrationId(null);
    setSelectedTeamForInvitation(null);
    fetchTeamsEligibility();
    onClose();
  };

  const handleCreateTeam = async (teamData: { name: string; logo?: File; inviteEmails: string[] }) => {
    try {
      const response = await teamService.createTeam(teamData);
      if (response.data.code === 200) {
        toast.success('Tạo team thành công!');
        setShowCreateTeamModal(false);
        // Refresh danh sách team
        await fetchTeamsEligibility();
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Không thể tạo team. Vui lòng thử lại.');
      throw error;
    }
  };

  const handleBuildRoster = (team: TeamEligibility) => {
    setSelectedTeamForBuild(team);
    setShowBuildModal(true);
  };

  const getTeamCategory = (team: TeamEligibility): "RELIABLE" | "EXPERIENCED" | "NEW" => {
    const completionRate = team.registrationCompletionRate || 0;
    const totalJoined = team.totalTournamentsJoined || 0;
    
    if (completionRate >= 80 && totalJoined > 0 && team.canRegister) {
      return "RELIABLE";
    } else if (totalJoined > 0) {
      return "EXPERIENCED";
    }
    return "NEW";
  };

  const getFilteredTeams = () => {
    if (activeTab === "ALL") return teams;
    return teams.filter(team => getTeamCategory(team) === activeTab);
  };

  const getCategoryCount = (category: "RELIABLE" | "EXPERIENCED" | "NEW") => {
    return teams.filter(team => getTeamCategory(team) === category).length;
  };

  const getRoleDisplay = (role: string) => {
    const roleMap: Record<string, { text: string; color: string }> = {
      LEADER: { text: "Leader", color: "bg-purple-500/80 text-purple-100" },
      OFFICIAL: { text: "Official", color: "bg-blue-500/80 text-blue-100" },
      RESERVE: { text: "Reserve", color: "bg-gray-500/80 text-gray-100" },
    };
    return roleMap[role] || roleMap.OFFICIAL;
  };

  const getTeamStatus = (team: TeamEligibility) => {
    // Kiểm tra leader có hợp lệ không
    const leader = team.members.find(m => m.role === "LEADER");
    const isLeaderEligible = leader ? leader.isEligible : false;
    const eligibleCount = team.eligibleMembers;

    // Case 1: Leader không hợp lệ -> BLOCK hoàn toàn, chỉ cho "Xây dựng đội hình"
    if (!isLeaderEligible) {
      return {
        color: "bg-red-500/20 border-red-500/50",
        icon: <FiXCircle className="w-6 h-6 text-red-400" />,
        label: "Đội trưởng không hợp lệ",
        message: leader?.ineligibleReason || "Đội trưởng không đủ điều kiện",
        canSelectTeam: false,
        canBuildRoster: true,
        warningType: "danger" as const,
      };
    }

    // Case 2: ≥5 thành viên hợp lệ (có leader hợp lệ) -> Có thể "Chọn" HOẶC "Xây dựng"
    if (eligibleCount >= 5 && isLeaderEligible) {
      if (team.ineligibleMembers === 0) {
        return {
          color: "bg-green-500/20 border-green-500/50",
          icon: <FiCheckCircle className="w-6 h-6 text-green-400" />,
          label: "Sẵn sàng tham gia",
          message: "Đội đủ điều kiện để tham gia giải đấu",
          canSelectTeam: true,
          canBuildRoster: true,
          warningType: null,
        };
      } else {
        return {
          color: "bg-yellow-500/20 border-yellow-500/50",
          icon: (
            <div className="relative">
              <FiCheckCircle className="w-6 h-6 text-yellow-400" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
            </div>
          ),
          label: "Đủ điều kiện",
          message: `Có ${team.ineligibleMembers} thành viên không hợp lệ sẽ không được đưa vào roster`,
          canSelectTeam: true,
          canBuildRoster: true,
          warningType: "warning" as const,
        };
      }
    }

    // Case 3: 2-4 thành viên hợp lệ (có leader) -> Chỉ "Xây dựng", cảnh báo vàng
    if (eligibleCount >= 2 && eligibleCount < 5 && isLeaderEligible) {
      return {
        color: "bg-yellow-500/20 border-yellow-500/50",
        icon: <FiUsers className="w-6 h-6 text-yellow-400" />,
        label: "Đang thiếu người",
        message: `Cần bổ sung thêm ${5 - eligibleCount} thành viên để đủ điều kiện thi đấu`,
        canSelectTeam: false,
        canBuildRoster: true,
        warningType: "warning" as const,
      };
    }

    // Case 4: <2 thành viên hợp lệ -> Chỉ "Xây dựng", cảnh báo đỏ
    return {
      color: "bg-red-500/20 border-red-500/50",
      icon: <FiXCircle className="w-6 h-6 text-red-400" />,
      label: "Thiếu thành viên",
      message: "Cần tối thiểu 2 thành viên hợp lệ (bao gồm leader)",
      canSelectTeam: false,
      canBuildRoster: true,
      warningType: "danger" as const,
    };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div
          className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin"
          role="status"
        >
          <span className="sr-only">Đang tải...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-h-[85vh] relative bg-gray-900/95 backdrop-blur-sm border border-white/10 rounded-2xl shadow-2xl
                        p-6 w-full max-w-3xl max-h-[92vh] overflow-y-auto
                        transform transition-all duration-300 ease-out
                        animate-[modalSlideIn_0.3s_ease-out]">
     {/* Header - Sticky */}
<div className="sticky top-0 z-50 flex-shrink-0 -mx-6 px-6 pt-6 pb-8 bg-gradient-to-b from-gray-900/98 via-gray-900/95 to-transparent backdrop-blur-xl">
  <div className="relative">
     <button
          onClick={onBack}
          className="absolute -top-13 -left-6 w-10 h-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white transition-all duration-200 group mt-1"
          title="Quay lại"
        >
          <svg className="w-5 h-5 transform group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
    {/* Main header content */}
    <div className="flex items-start justify-between">
      
      {/* Left side: Back button + Title */}
      <div className="flex items-start gap-3">
       

        <div className="min-w-0">
          <h2 className="text-2xl font-bold text-white leading-tight">
            Chọn đội để tham gia giải đấu
          </h2>
          <p className="text-white/60 text-sm mt-0.5">
            Các đội bạn quản lý • {teams.length} team
          </p>
        </div>
      </div>

      {/* Right side: Nút tạo đội mới */}
      <button
        onClick={() => setShowCreateTeamModal(true)}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 border border-purple-400/30 text-white font-medium transition-all duration-200 shadow-lg hover:shadow-xl group z-10"
        title="Tạo đội mới"
      >
        <svg className="w-5 h-5 transform group-hover:rotate-90 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        <span className="hidden sm:inline">Tạo đội mới</span>
      </button>
    </div>

    {/* Nút X – nằm ngoài cùng góc phải trên, tâm X chạm góc modal */}
    <button
      onClick={onClose}
      className="absolute -top-12 -right-6 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white flex items-center justify-center transition-all duration-200 group z-50"
      aria-label="Đóng"
    >
      <svg className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  </div>
</div>

      {/* Body - Scrollable Content */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-4 py-0">
        {/* Filter Tabs */}
        <div className="flex items-center gap-2 p-1 bg-white/5 rounded-xl border border-white/10 overflow-x-auto">
          <button
            onClick={() => setActiveTab("ALL")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
              activeTab === "ALL"
                ? "bg-white/10 text-white"
                : "text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            Tất cả ({teams.length})
          </button>
          <button
            onClick={() => setActiveTab("RELIABLE")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex items-center gap-2 ${
              activeTab === "RELIABLE"
                ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300 border border-amber-500/30"
                : "text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            <FiStar className="w-4 h-4" />
            Đội Uy Tín ({getCategoryCount("RELIABLE")})
          </button>
          <button
            onClick={() => setActiveTab("EXPERIENCED")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
              activeTab === "EXPERIENCED"
                ? "bg-white/10 text-white"
                : "text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            Có Kinh Nghiệm ({getCategoryCount("EXPERIENCED")})
          </button>
          <button
            onClick={() => setActiveTab("NEW")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
              activeTab === "NEW"
                ? "bg-white/10 text-white"
                : "text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            Đội Mới ({getCategoryCount("NEW")})
          </button>
        </div>

        {/* Legend */}
        <div className="p-4 bg-white/5 rounded-xl border border-white/10 text-sm shadow-lg">
          <h4 className="text-white font-semibold mb-3">Trạng thái</h4>
          <div className="flex flex-col sm:flex-row gap-x-6 gap-y-3">
            <div className="flex items-center gap-2">
              <FiCheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
              <span className="text-gray-300">Đủ 5 người - Có thể đăng ký ngay</span>
            </div>
            <div className="flex items-center gap-2">
              <FiAlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0" />
              <span className="text-gray-300">Còn thiếu người - Cần bổ sung thêm</span>
            </div>
            <div className="flex items-center gap-2">
              <FiXCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <span className="text-gray-300">Chưa đủ điều kiện tối thiểu</span>
            </div>
          </div>
        </div>

        {/* Teams List */}
        <div className="space-y-4">
        {(() => {
          const filteredTeams = getFilteredTeams();
          let lastCategory: string | null = null;
          
          return filteredTeams.map((team) => {
            const category = getTeamCategory(team);
            const showHeader = activeTab === "ALL" && category !== lastCategory;
            lastCategory = category;
            
            const categoryInfo = {
              RELIABLE: { title: "Đội Uy Tín", subtitle: "Luôn hoàn thành đăng ký ≥ 80%", icon: <FiStar className="w-5 h-5 text-amber-400" /> },
              EXPERIENCED: { title: "Đội Có Kinh Nghiệm", subtitle: "Đã tham gia các giải đấu trước đó", icon: <FiAward className="w-5 h-5 text-blue-400" /> },
              NEW: { title: "Đội Mới", subtitle: "Chưa tham gia giải đấu nào", icon: <FiUsers className="w-5 h-5 text-gray-400" /> },
            };
            
            // Calculate team status and members
            const status = getTeamStatus(team);
            const ineligibleMembersList = team.members.filter((m) => !m.isEligible);
            
            return (
              <div key={team.teamId}>
                {showHeader && (
                  <div className="flex items-center gap-2 mb-3 mt-6 first:mt-0">
                    {categoryInfo[category].icon}
                    <div>
                      <h2 className="text-lg font-semibold text-white">{categoryInfo[category].title}</h2>
                      <p className="text-xs text-white/50">{categoryInfo[category].subtitle}</p>
                    </div>
                  </div>
                )}
                
                {/* Team Card */}
                <div
                  className={`border-2 rounded-xl overflow-hidden transition-all ${status.color}`}
                >
              {/* Team Header */}
              <div
                className="flex items-center gap-4 p-4 cursor-pointer hover:bg-white/5 transition-colors"
                onClick={() => toggleTeam(team.teamId)}
              >
                <div className="text-white">
                  {expandedTeamId === team.teamId ? (
                    <FiChevronDown className="w-5 h-5" />
                  ) : (
                    <FiChevronRight className="w-5 h-5" />
                  )}
                </div>

                <div
                  className="w-12 h-12 rounded-lg flex-shrink-0 flex items-center justify-center text-white font-bold text-lg shadow-lg bg-gray-700"
                  style={{
                    backgroundImage: team.teamLogo
                      ? `url(${team.teamLogo})`
                      : undefined,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                >
                  {!team.teamLogo && team.teamName.charAt(0).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-white font-bold text-lg truncate" title={team.teamName}>
                      {team.teamName}
                    </h3>
                    {/* Badge Đội Uy Tín */}
                    {getTeamCategory(team) === "RELIABLE" && (
                      <span className="flex-shrink-0 px-2 py-0.5 bg-amber-500/20 text-amber-300 text-xs font-semibold rounded-full border border-amber-500/30">
                        Uy Tín
                      </span>
                    )}
                  </div>
                  
                  {/* Tournament History & Stats */}
                  <div className="flex items-center gap-4 mb-2 text-sm flex-wrap">
                    {team.totalTournamentsJoined != null && team.totalTournamentsJoined > 0 && (
                      <>
                        <div className="flex items-center gap-1.5 text-white/70">
                          <FiAward className="w-4 h-4" />
                          <span>{team.totalTournamentsJoined} giải</span>
                        </div>
                        
                        {team.registrationCompletionRate != null && (
                          <div className="flex items-center gap-1.5">
                            <FiTrendingUp className={`w-4 h-4 ${
                              team.registrationCompletionRate >= 80 ? 'text-green-400' :
                              team.registrationCompletionRate >= 50 ? 'text-yellow-400' :
                              'text-red-400'
                            }`} />
                            <span className={`font-semibold ${
                              team.registrationCompletionRate >= 80 ? 'text-green-400' :
                              team.registrationCompletionRate >= 50 ? 'text-yellow-400' :
                              'text-red-400'
                            }`}>
                              {team.registrationCompletionRate.toFixed(0)}%
                            </span>
                            <span className="text-white/50 text-xs">độ tin cậy</span>
                          </div>
                        )}
                        
                        {team.lastTournamentName && (
                          <div className="flex items-center gap-1.5 text-white/50 text-xs">
                            <FiCalendar className="w-3.5 h-3.5" />
                            <span className="truncate max-w-[150px]" title={team.lastTournamentName}>
                              {team.lastTournamentName}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-3 flex-wrap">
                    {/* Avatar hợp lệ */}
                    {team.eligibleMembers > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-2">
                          {team.members
                            .filter((m) => m.isEligible)
                            .slice(0, 5)
                            .map((member) => (
                              <div
                                key={member.userId}
                                className="inline-block h-7 w-7 rounded-full ring-2 ring-green-500/50 overflow-hidden bg-gray-600"
                                title={`${member.name} - Hợp lệ`}
                              >
                                {member.avatar ? (
                                  <img
                                    src={member.avatar}
                                    alt={member.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-white text-xs font-bold bg-green-600">
                                    {member.name.charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </div>
                            ))}
                          {team.eligibleMembers > 5 && (
                            <div className="inline-block h-7 w-7 rounded-full ring-2 ring-green-500/50 bg-green-600/80 flex items-center justify-center text-white text-xs font-bold">
                              +{team.eligibleMembers - 5}
                            </div>
                          )}
                        </div>
                        <span className="text-green-400 text-xs font-medium">
                          {team.eligibleMembers} hợp lệ
                        </span>
                      </div>
                    )}

                    {/* Avatar không hợp lệ */}
                    {team.ineligibleMembers > 0 && (
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-2">
                          {ineligibleMembersList.slice(0, 4).map((member) => (
                            <div
                              key={member.userId}
                              className="inline-block h-7 w-7 rounded-full ring-2 ring-red-500/50 overflow-hidden bg-gray-600"
                              title={`${member.name} - Không hợp lệ`}
                            >
                              {member.avatar ? (
                                <img
                                  src={member.avatar}
                                  alt={member.name}
                                  className="w-full h-full object-cover opacity-60"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-white text-xs font-bold bg-red-600">
                                  {member.name.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                          ))}
                          {team.ineligibleMembers > 4 && (
                            <div className="inline-block h-7 w-7 rounded-full ring-2 ring-red-500/50 bg-red-600/80 flex items-center justify-center text-white text-xs font-bold">
                              +{team.ineligibleMembers - 4}
                            </div>
                          )}
                        </div>
                        <span className="text-red-400 text-xs font-medium">
                          {team.ineligibleMembers} không hợp lệ
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-2">
                  {status.icon}
                  <div className="flex flex-col gap-2">
                    {/* Nút Chọn - chỉ hiện khi >=5 thành viên hợp lệ */}
                    {status.canSelectTeam && onSelectTeam && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTeamClick(team);
                        }}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white text-sm font-medium transition-colors shadow-lg whitespace-nowrap"
                      >
                        Chọn
                      </button>
                    )}
                    
                    {/* Nút Xây dựng đội hình - luôn hiển thị */}
                    {status.canBuildRoster && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBuildRoster(team);
                        }}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white text-sm font-medium transition-colors shadow-lg whitespace-nowrap"
                      >
                        Xây dựng đội hình
                      </button>
                    )}
                    
                    {/* Hiển thị status label nếu không thể chọn */}
                    {!status.canSelectTeam && (
                      <div className="text-right">
                        <span className={`text-xs font-medium ${
                          status.warningType === 'danger' ? 'text-red-400' : 'text-yellow-400'
                        }`}>{status.label}</span>
                        {status.message && (
                          <p className={`text-xs mt-1 ${
                            status.warningType === 'danger' ? 'text-red-300/80' : 'text-yellow-300/80'
                          }`}>{status.message}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Expanded members */}
              {expandedTeamId === team.teamId && (
                <div className="border-t border-white/10 bg-black/20 p-4 md:p-6">
                  {/* Cảnh báo theo loại */}
                  {status.warningType && status.message && (
                    <div className={`mb-6 p-4 border-2 rounded-xl ${
                      status.warningType === 'danger' 
                        ? 'bg-red-500/10 border-red-500/50' 
                        : status.warningType === 'warning'
                        ? 'bg-yellow-500/10 border-yellow-500/50'
                        : 'bg-blue-500/10 border-blue-500/50'
                    }`}>
                      <div className="flex items-start gap-3">
                        {status.warningType === 'danger' ? (
                          <FiXCircle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" />
                        ) : (
                          <FiAlertCircle className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-0.5" />
                        )}
                        <div>
                          <h4 className={`font-bold text-sm mb-1 ${
                            status.warningType === 'danger' ? 'text-red-300' : 'text-yellow-300'
                          }`}>
                            {status.warningType === 'danger' ? 'Đội chưa đủ điều kiện' : 'Cần thêm người vào đội'}
                          </h4>
                          <p className={`text-sm leading-relaxed ${
                            status.warningType === 'danger' ? 'text-red-200' : 'text-yellow-200'
                          }`}>
                            {status.message}
                          </p>
                          {status.warningType === 'danger' && status.label === "Đội trưởng không hợp lệ" && (
                            <p className="text-red-300/80 text-xs mt-2 italic">
                              Chuyển chức vụ đội trưởng cho thành viên hợp lệ để tiếp tục đăng ký tham gia giải đấu 
                            </p>
                          )}
                          {status.warningType === 'warning' && (
                            <p className="text-yellow-300/80 text-xs mt-2 italic">
                              Mời thêm thành viên để đủ 5 người và có thể đăng ký thi đấu
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Danh sách KHÔNG HỢP LỆ (Ưu tiên hiển thị) */}
                  {team.members.filter((m) => !m.isEligible).length > 0 && (
                    <div className="mb-6">
                      <h4 className="text-red-300 font-semibold mb-3 text-sm uppercase tracking-wide flex items-center gap-2">
                        <FiXCircle className="w-4 h-4" />
                        Không hợp lệ ({team.ineligibleMembers})
                      </h4>
                      <div className="space-y-3">
                        {team.members
                          .filter((m) => !m.isEligible)
                          .map((member) => (
                            <div
                              key={member.userId}
                              className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30"
                            >
                              <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-600 flex-shrink-0">
                                {member.avatar ? (
                                  <img
                                    src={member.avatar}
                                    alt={member.name}
                                    className="w-full h-full object-cover opacity-60"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-white font-bold bg-red-700">
                                    {member.name.charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <span className="text-white font-medium block truncate" title={member.name}>
                                  {member.name}
                                </span>
                                <span
                                  className={`inline-block text-xs px-2 py-0.5 rounded-full ${
                                    getRoleDisplay(member.role).color
                                  } mt-1`}
                                >
                                  {getRoleDisplay(member.role).text}
                                </span>
                                {member.ineligibleReason && (
                                  <p className="text-red-300 text-sm mt-2 leading-relaxed">
                                    <FiXCircle className="w-4 h-4 inline mr-1.5 align-text-bottom" />
                                    {member.ineligibleReason}
                                  </p>
                                )}
                              </div>

                              <FiXCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-1" />
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Danh sách HỢP LỆ */}
                  {team.members.filter((m) => m.isEligible).length > 0 && (
                    <div>
                      <h4 className="text-green-300 font-semibold mb-3 text-sm uppercase tracking-wide flex items-center gap-2">
                        <FiCheckCircle className="w-4 h-4" />
                        Hợp lệ ({team.eligibleMembers})
                      </h4>
                      <div className="space-y-3">
                        {team.members
                          .filter((m) => m.isEligible)
                          .map((member) => (
                            <div
                              key={member.userId}
                              className="flex items-start gap-3 p-3 rounded-lg bg-green-500/10 border border-green-500/30"
                            >
                              <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-600 flex-shrink-0">
                                {member.avatar ? (
                                  <img
                                    src={member.avatar}
                                    alt={member.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-white font-bold">
                                    {member.name.charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <span className="text-white font-medium block truncate" title={member.name}>
                                  {member.name}
                                </span>
                                <span
                                  className={`inline-block text-xs px-2 py-0.5 rounded-full ${
                                    getRoleDisplay(member.role).color
                                  } mt-1`}
                                >
                                  {getRoleDisplay(member.role).text}
                                </span>
                              </div>

                              <FiCheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-1" />
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
            );
          });
        })()}
        
        {getFilteredTeams().length === 0 && (
          <div className="text-center py-12">
            <FiUsers className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white">Không tìm thấy đội</h3>
            <p className="text-gray-300 mt-1">
              {teams.length === 0 
                ? "Bạn chưa có đội nào do bạn quản lý hãy tạo đội ngay"
                : "Không có đội nào trong danh mục này"}
            </p>
          </div>
        )}
        </div>
      </div>

      {/* Warning Modal for Ineligible Members */}
      {showWarningModal && selectedTeamForWarning && (
        <IneligibleMembersWarning
          teamName={selectedTeamForWarning.teamName}
          ineligibleMembers={selectedTeamForWarning.members.filter((m) => !m.isEligible)}
          onBack={() => {
            setShowWarningModal(false);
            setSelectedTeamForWarning(null);
          }}
          onConfirm={handleConfirmWithIneligibleMembers}
        />
      )}

      {/* Add Team Modal */}
      <AddTeamModal
        isOpen={showCreateTeamModal}
        onClose={() => setShowCreateTeamModal(false)}
        onCreateTeam={handleCreateTeam}
      />

      {/* Build Roster Modal */}
      {showBuildModal && selectedTeamForBuild && (
        <RegistrationManagementModal
          isOpen={showBuildModal}
          onClose={() => {
            setShowBuildModal(false);
            setSelectedTeamForBuild(null);
            // Refresh teams sau khi đóng modal
            fetchTeamsEligibility();
          }}
          onCloseAll={onClose}
          teamId={selectedTeamForBuild.teamId}
          registrationId={null}
          tournamentId={tournamentId}
        />
      )}

        {/* Tournament Invitation Review Modal */}
        {showInvitationReview && selectedTeamForInvitation && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[70] p-4">
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl max-w-4xl w-full border border-purple-500/30 p-6 max-h-[90vh] overflow-y-auto">
              <TournamentInvitationReview
                tournamentId={tournamentId}
                teamId={selectedTeamForInvitation.teamId}
                teamName={selectedTeamForInvitation.teamName}
                tournamentName={tournamentName}
                eligibleMembers={selectedTeamForInvitation.members.filter(m => m.isEligible)}
                onBack={() => {
                  setShowInvitationReview(false);
                  setSelectedTeamForInvitation(null);
                }}
                onComplete={handleInvitationComplete}
                onClose={onClose}
              />
            </div>
          </div>
        )}

        {/* Finalize Team Review Modal */}
        {showFinalizeReview && registrationId && selectedTeamForInvitation && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[80] p-4">
            <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl max-w-6xl w-full border border-purple-500/30 max-h-[90vh] overflow-hidden">
              <FinalizeTeamReview
                tournamentId={tournamentId}
                teamId={selectedTeamForInvitation.teamId}
                registrationId={registrationId}
                teamName = {selectedTeamForInvitation.teamName}
                onBack={() => {
                  setShowFinalizeReview(false);
                  setShowInvitationReview(true);
                }}
                onPaymentCreated={(payUrl: string) => {
                  // Handle payment URL if needed
                  window.open(payUrl, '_blank');
                }}
                onClose={handleFinalizeComplete}
              />
            </div>
          </div>
        )}

      {/* Add Team Modal */}
      <AddTeamModal
        isOpen={showCreateTeamModal}
        onClose={() => setShowCreateTeamModal(false)}
        onCreateTeam={handleCreateTeam}
      />
    </div>
  );
}
