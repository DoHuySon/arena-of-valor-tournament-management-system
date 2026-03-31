import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FaCrown } from "react-icons/fa";
import { 
  BsArrowLeft, 
  BsTrash, 
  BsPencil, 
  BsShield, 
  BsTrophy,
  BsBroadcast,
  BsCheck,
  BsX,
  BsCaretDown,
  BsThreeDotsVertical,
  BsSend,
  BsExclamationCircle,
  BsClock,
  BsCalendarEvent,
  BsPersonX,
  BsArrowUpCircle,
  BsArrowDownCircle,
  BsChevronDown,
  BsListUl
} from "react-icons/bs";
import { Team } from "../../../types/registration";
import AddMemberModal from "./modals/AddMemberModal";
import EditTeamModal from "../../tournamentRegistration/components/teamRegistrationManage/modals/EditTeamModal";
import teamService from "../../tournamentRegistration/services/teamService";
import tournamentService from "../../common/services/tournamentService";
import userService from "../services/userService";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

interface TeamDetailsProps {
  team: Team;
  onBack?: () => void;
  onUpdateSuccess?: () => void;
}

export default function TeamDetails({ team, onBack, onUpdateSuccess }: TeamDetailsProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"dashboard" | "roster" | "tournaments">("dashboard");
  const [activeMembersExpanded, setActiveMembersExpanded] = useState(false);
  const [inactiveMembersExpanded, setInactiveMembersExpanded] = useState(false);
  const [pendingRequestsExpanded, setPendingRequestsExpanded] = useState(false);
  const [sentInvitationsExpanded, setSentInvitationsExpanded] = useState(false);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [isEditTeamModalOpen, setIsEditTeamModalOpen] = useState(false);
  const [activeMenuMemberId, setActiveMenuMemberId] = useState<number | null>(null);

  // Real Data State
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [recommendedTournaments, setRecommendedTournaments] = useState<any[]>([]);
  const [sentInvitations, setSentInvitations] = useState<any[]>([]);
  const [expandedTournaments, setExpandedTournaments] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  
  // Statistics State
  const [statistics, setStatistics] = useState<{
    winRate: number;
    totalWins: number;
    totalMatches: number;
    highestRank: string;
    highestRankTournament: string;
    totalTournaments: number;
  } | null>(null);

  useEffect(() => {
    if (team?.id) {
      fetchDashboardData();
      fetchStatistics();
    }
  }, [team?.id]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (activeMenuMemberId !== null && !(event.target as Element).closest('.member-menu-container')) {
        setActiveMenuMemberId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [activeMenuMemberId]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [regsRes, matchesRes, historyRes, recommendedRes, sentInvitesRes] = await Promise.all([
        teamService.getRegistrations(team.id),
        teamService.getMatches(team.id, 'UPCOMING'),
        teamService.getTournamentHistory(team.id),
        tournamentService.getRecommendedForTeam(team.id),
        isLeader ? userService.getSentInvitations(team.id) : Promise.resolve({ data: { data: [] } })
      ]);

      const registrationsData = regsRes.data?.data || [];
      
      setRegistrations(registrationsData);
      setMatches(matchesRes.data?.data || []);
      setHistory(historyRes.data?.data || []);
      setRecommendedTournaments(recommendedRes.data?.data || []);
      setSentInvitations(sentInvitesRes.data?.data || []);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const statsRes = await teamService.getStatistics(team.id);
      setStatistics(statsRes.data?.data || null);
    } catch (error) {
      console.error("Error fetching statistics:", error);
    }
  };

  const handleAddMember = async (email: string) => {
    await userService.inviteTeamMember(team.id, email);
  };

  const handleRemoveMember = async (memberId: number) => {
    const result = await Swal.fire({
      title: 'Xóa thành viên?',
      text: 'Bạn có chắc chắn muốn xóa thành viên này khỏi đội?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      background: 'var(--color-brand-surface)',
      color: 'var(--color-brand-text-main)',
    });
    if (result.isConfirmed) {
      try {
        await teamService.removeMember(team.id, memberId);
        toast.success("Đã xóa thành viên thành công");
        if (onUpdateSuccess) onUpdateSuccess();
      } catch (error) {
        console.error("Failed to remove member:", error);
        toast.error("Không thể xóa thành viên");
      }
    }
    setActiveMenuMemberId(null);
  };

  const handleChangeRole = async (memberId: number, currentRole: string) => {
    const newRole = currentRole === 'official' ? 'reserve' : 'official';
    try {
      // Note: teamService.updateMemberRole expects 'OFFICIAL' or 'RESERVE' (uppercase in some contexts, but let's check service)
      // The service implementation converts to lowercase, but let's send what the service expects.
      // Based on service code: updateMemberRole(teamId, memberRecordId, newRole)
      await teamService.updateMemberRole(team.id, memberId, newRole.toUpperCase() as any);
      toast.success(`Đã thay đổi vai trò thành ${newRole === 'official' ? 'Chính thức' : 'Dự bị'}`);
      if (onUpdateSuccess) onUpdateSuccess();
    } catch (error) {
      console.error("Failed to change role:", error);
      toast.error("Không thể thay đổi vai trò");
    }
    setActiveMenuMemberId(null);
  };

  const handleTransferLeadership = async (memberId: number, memberName: string) => {
    const confirmation = prompt(`Để xác nhận chuyển quyền đội trưởng cho "${memberName}", vui lòng gõ lại tên người này:`);
    if (confirmation === memberName) {
      try {
        await teamService.transferLeadership(team.id, memberId);
        toast.success(`Đã chuyển quyền đội trưởng cho ${memberName}`);
        if (onUpdateSuccess) onUpdateSuccess();
      } catch (error) {
        console.error("Failed to transfer leadership:", error);
        toast.error("Chuyển quyền thất bại");
      }
    } else if (confirmation !== null) {
      toast.warn("Tên xác nhận không trùng khớp");
    }
    setActiveMenuMemberId(null);
  };

  // Helper for countdown
  const calculateTimeRemaining = (deadline: string) => {
    if (!deadline) return "Không xác định";
    const now = new Date().getTime();
    const endDate = new Date(deadline).getTime();
    const distance = endDate - now;

    if (distance < 0) return "Đã kết thúc";

    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));

    return `${days} ngày ${hours}:${minutes < 10 ? '0' + minutes : minutes}`;
  };

  if (loading && !team) {
    return <div className="flex items-center justify-center h-full text-white">Đang tải...</div>;
  }

  // Check user role
  const currentUserRole = team.role || 'member';
  const isLeader = currentUserRole === 'leader';

  // Get team members by role
  const leader = team.members?.find((m: any) => m.role === "leader");
  const officialMembers = team.members?.filter((m: any) => m.role === "official") || [];
  const reserveMembers = team.members?.filter((m: any) => m.role === "reserve") || [];
  const allActiveMembers = team.members?.filter((m: any) => m.role !== "leader") || [];

  // Mock data for pending requests and inactive members
  const pendingRequests: any[] = [];
  const inactiveMembers: any[] = [];

  const handleDeleteTeam = async () => {
    const result = await Swal.fire({
      title: 'Giải tán đội?',
      text: 'Hành động này không thể hoàn tác. Tất cả dữ liệu đội sẽ bị xóa vĩnh viễn.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Giải tán',
      cancelButtonText: 'Hủy',
      background: 'var(--color-brand-surface)',
      color: 'var(--color-brand-text-main)',
    });
    if (result.isConfirmed) {
      console.log("Giải tán đội");
      if (onUpdateSuccess) onUpdateSuccess();
      if (onBack) onBack();
    }
  };

  const handleLeaveTeam = async () => {
    const result = await Swal.fire({
      title: 'Rời đội?',
      text: 'Bạn có chắc chắn muốn rời khỏi đội này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Rời đội',
      cancelButtonText: 'Hủy',
      background: 'var(--color-brand-surface)',
      color: 'var(--color-brand-text-main)',
    });
    if (result.isConfirmed) {
      try {
        await userService.leaveTeam(team.id);
        toast.success("Đã rời khỏi đội thành công");
        if (onUpdateSuccess) onUpdateSuccess();
        if (onBack) onBack();
      } catch (error) {
        console.error("Failed to leave team:", error);
        toast.error("Không thể rời đội");
      }
    }
  };

  return (
    <main className="flex-1 bg-brand-surface rounded-theme flex flex-col overflow-hidden relative shadow-theme-lg border border-theme">
      {/* HEADER BREADCRUMB & ACTIONS */}
      <header className="h-20 shrink-0 border-b border-theme flex items-center justify-between px-8 bg-brand-surface-soft">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="w-8 h-8 rounded-full bg-brand-surface-soft hover:bg-brand-accent/20 flex items-center justify-center text-brand-text-muted hover:text-brand-accent transition-colors border border-theme"
            >
              <BsArrowLeft />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2 text-xs text-brand-text-muted">
              <span>Quản lý đội</span>
              <span className="text-[10px]">›</span>
              <span className="text-brand-accent">Chi tiết</span>
            </div>
            <h1 className="text-xl font-bold text-brand-text-main truncate max-w-[200px] md:max-w-none hover:text-brand-accent cursor-pointer transition-colors group flex items-center gap-2" title="Bấm để sửa tên">
              {team.teamName} [{team.teamShortName || team.teamName.substring(0, 3).toUpperCase()}]
            </h1>
          </div>
        </div>

        <div className="flex gap-3">
          {isLeader ? (
            <button
              onClick={handleDeleteTeam}
              className="w-8 h-8 rounded-full bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all flex items-center justify-center shadow-lg shadow-red-500/20"
              title="Giải tán đội"
            >
              <BsTrash />
            </button>
          ) : (
            <button
              onClick={handleLeaveTeam}
              className="px-4 py-2 rounded-lg bg-orange-500/10 hover:bg-orange-500 text-orange-500 hover:text-white transition-all flex items-center gap-2 text-sm font-bold shadow-lg shadow-orange-500/20"
              title="Rời đội"
            >
              <BsPersonX /> Rời đội
            </button>
          )}
        </div>
      </header>

      {/* NỘI DUNG CUỘN (SCROLLABLE AREA) */}
      <div className="flex-1 overflow-y-auto custom-scroll p-4 md:p-8">
        
        {/* HERO CARD */}
        <div className="relative rounded-theme overflow-hidden p-6 mb-8 border border-theme group">
          <div className="absolute inset-0 bg-gradient-to-r from-brand-accent/20 to-brand-surface"></div>
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-brand-accent/20 rounded-full blur-[60px]"></div>

          <div className="relative z-10">
            {/* SINGLE ROW: Logo, Members, and Stats */}
            <div className="flex items-center justify-between gap-6 w-full">
              
              {/* LEFT: Logo */}
              <div className="flex flex-col gap-2 shrink-0">
                <div className="relative group/avatar cursor-pointer w-fit">
                  <div className="w-16 h-16 rounded-xl bg-brand-surface-soft border-2 border-theme flex items-center justify-center shadow-theme-lg shrink-0 overflow-hidden">
                    {team.teamLogo ? (
                      <img src={team.teamLogo} alt={team.teamName} className="w-full h-full object-cover" />
                    ) : (
                      <BsShield className="text-3xl text-brand-accent group-hover/avatar:opacity-50 transition-opacity" />
                    )}
                  </div>
                  {isLeader && (
                    <button 
                      onClick={() => setIsEditTeamModalOpen(true)}
                      className="absolute -bottom-2 -right-2 w-8 h-8 bg-brand-accent hover:bg-brand-accent/80 rounded-full flex items-center justify-center text-brand-text-main shadow-theme-md transition-all z-20 border-2 border-brand-surface"
                      title="Chỉnh sửa thông tin đội"
                    >
                      <BsPencil className="text-xs" />
                    </button>
                  )}
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-green-500/20 text-green-400 border border-green-500/20 w-fit">
                  Hoạt động
                </span>
              </div>

              {/* CENTER: Members (flex-1 with scrolling) */}
              <div className="flex-1 overflow-x-auto custom-scroll">
                <div className="flex items-center justify-center gap-4 min-w-max">
                  
                  {/* Add Button (Only for leaders) */}
                  {isLeader && (
                    <div className="flex flex-col items-center gap-1 group/add cursor-pointer">
                      <button 
                        onClick={() => setIsAddMemberModalOpen(true)}
                        className="w-12 h-12 rounded-full border border-dashed border-theme flex items-center justify-center text-brand-text-muted hover:text-brand-text-main hover:border-brand-accent hover:bg-brand-surface-soft transition-all shadow-theme-md"
                      >
                        <span className="text-lg">+</span>
                      </button>
                      <div className="text-[10px] font-bold text-brand-text-muted group-hover/add:text-brand-text-main transition-colors">Mời</div>
                    </div>
                  )}

                  {/* Leader */}
                  {leader && (
                    <div className="flex flex-col items-center gap-1 group/member cursor-pointer">
                      <div className="relative w-12 h-12">
                        <div className="w-full h-full rounded-full p-0.5 bg-gradient-to-tr from-yellow-500 to-orange-500 shadow-lg shadow-yellow-500/20">
                          <img
                            src={leader.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(leader.name)}&background=0f172a&color=fff`}
                            className="w-full h-full rounded-full border-2 border-[#1a103c]"
                            alt={leader.name}
                          />
                        </div>
                        <div className="absolute -top-1 -right-1 bg-yellow-500 text-[#1a103c] rounded-full p-0.5 border-2 border-[#1a103c]">
                          <FaCrown className="text-[9px]" />
                        </div>
                      </div>
                      <div className="text-[10px] font-bold text-brand-text-main truncate max-w-[50px] group-hover/member:text-yellow-400 transition-colors" title={leader.name}>
                        {leader.name}
                      </div>
                    </div>
                  )}

                  {/* Other Members (Official + Reserve) */}
                  {[...officialMembers, ...reserveMembers].slice(0, 6).map((member: any) => (
                    <div key={member.id} className="flex flex-col items-center gap-1 group/member cursor-pointer">
                      <div className="relative w-12 h-12">
                        <img
                          src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=0f172a&color=fff`}
                          className="w-full h-full rounded-full border-2 border-theme group-hover/member:border-brand-accent transition-colors"
                          alt={member.name}
                        />
                      </div>
                      <div className="text-[10px] font-bold text-brand-text-main truncate max-w-[50px] group-hover/member:text-brand-accent transition-colors" title={member.name}>
                        {member.name}
                      </div>
                    </div>
                  ))}

                </div>
              </div>

              {/* RIGHT: Stats */}
              <div className="flex gap-6 shrink-0">
                <div className="text-right">
                  <div className="text-2xl font-bold text-brand-text-main">
                    {statistics?.winRate !== undefined ? `${statistics.winRate.toFixed(1)}%` : '--'}
                  </div>
                  <div className="text-[9px] text-brand-text-muted uppercase font-bold tracking-wider mt-1">Tỉ lệ thắng</div>
                  {statistics && statistics.totalMatches > 0 && (
                    <div className="text-[8px] text-brand-text-muted/60 mt-0.5">
                      {statistics.totalWins}/{statistics.totalMatches} trận
                    </div>
                  )}
                </div>
                <div className="text-right border-l border-theme pl-6">
                  <div className="text-2xl font-bold text-brand-text-main">
                    {statistics?.highestRank || '--'}
                  </div>
                  <div className="text-[9px] text-brand-text-muted uppercase font-bold tracking-wider mt-1 whitespace-nowrap">Hạng cao nhất</div>
                  {statistics && statistics.highestRankTournament && (
                    <div className="text-[8px] text-brand-text-muted/60 mt-0.5 truncate max-w-[120px]" title={statistics.highestRankTournament}>
                      {statistics.highestRankTournament}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 no-scrollbar">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-5 py-2 rounded-theme text-xs font-bold transition-all border shrink-0 ${
              activeTab === "dashboard"
                ? "border-transparent bg-brand-accent text-brand-text-main shadow-theme-md"
                : "border-theme text-brand-text-muted hover:text-brand-text-main hover:bg-brand-surface-soft hover:border-brand-accent/30"
            }`}
          >
            Tổng quan hoạt động
          </button>
          <button
            onClick={() => setActiveTab("roster")}
            className={`px-5 py-2 rounded-theme text-xs font-bold transition-all border shrink-0 ${
              activeTab === "roster"
                ? "border-transparent bg-brand-accent text-brand-text-main shadow-theme-md"
                : "border-theme text-brand-text-muted hover:text-brand-text-main hover:bg-brand-surface-soft hover:border-brand-accent/30"
            }`}
          >
            Quản lý thành viên
          </button>
          <button
            onClick={() => setActiveTab("tournaments")}
            className={`px-5 py-2 rounded-theme text-xs font-bold transition-all border shrink-0 ${
              activeTab === "tournaments"
                ? "border-transparent bg-brand-accent text-brand-text-main shadow-theme-md"
                : "border-theme text-brand-text-muted hover:text-brand-text-main hover:bg-brand-surface-soft hover:border-brand-accent/30"
            }`}
          >
            Giải đấu
          </button>
        </div>

        {/* TAB CONTENT */}
        <div>
          
          {/* TAB 1: DASHBOARD */}
          {activeTab === "dashboard" && (
            <div className="animate-fade-in space-y-8">

              {/* 1. Hoạt động sắp tới (Upcoming Activities) - Formerly Upcoming Matches */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-brand-text-main flex items-center gap-2">
                  <BsClock className="text-brand-accent" /> Hoạt động sắp tới
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  {matches.length > 0 ? matches.map((match: any) => (
                    <div 
                      key={match.id} 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (match.tournamentId && match.matchId) {
                          navigate(`/tournaments/${match.tournamentId}/results?matchId=${match.matchId}`);
                        }
                      }}
                      className="bg-gradient-to-r from-brand-accent/10 to-brand-surface border border-theme rounded-theme relative overflow-hidden group hover:border-brand-accent/50 transition-all cursor-pointer"
                    >
                      <div className="absolute top-0 right-0 p-2 bg-brand-accent text-brand-text-main text-[10px] font-bold rounded-bl-xl z-10">
                        {match.roundName || 'TBD'}
                      </div>
                      
                      <div className="p-6">
                        {/* Match Info */}
                        <div className="flex items-center justify-between mb-6">
                          {/* Home Team */}
                          <div className="flex flex-col items-center gap-3 w-1/3">
                            <img src={match.team1Logo || "https://ui-avatars.com/api/?name=Team+A"} className="w-16 h-16 rounded-xl border-2 border-brand-accent shadow-theme-md" alt={match.team1Name} />
                            <span className="text-sm font-bold text-brand-text-main">{match.team1Name || "TBD"}</span>
                          </div>

                          {/* VS Info */}
                          <div className="flex flex-col items-center justify-center w-1/3">
                            <div className="text-4xl font-black text-brand-text-muted/30 group-hover:text-brand-text-muted/50 transition-colors">VS</div>
                            <div className="text-sm font-bold text-brand-accent mt-2">{match.scheduledTime ? new Date(match.scheduledTime).toLocaleString('vi-VN') : "20:00 • Hôm nay"}</div>
                            <div className="text-xs text-brand-text-muted mt-1 text-center">{match.tournamentName || "Tournament"}</div>
                          </div>

                          {/* Away Team */}
                          <div className="flex flex-col items-center gap-3 w-1/3">
                            <img src={match.team2Logo || "https://ui-avatars.com/api/?name=Team+B"} className="w-16 h-16 rounded-xl border-2 border-theme" alt={match.team2Name} />
                            <span className="text-sm font-bold text-brand-text-main">{match.team2Name || "TBD"}</span>
                          </div>
                        </div>

                        {/* Lineup Info */}
                        <div className="pt-4 border-t border-theme flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-brand-text-muted">Đội hình thi đấu:</span>
                            <div className="flex -space-x-2">
                              {match.roster && match.roster.length > 0 ? (
                                match.roster.map((member: any) => (
                                  <img 
                                    key={member.id}
                                    src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=random`} 
                                    className="w-6 h-6 rounded-full border border-brand-surface" 
                                    alt={member.name}
                                    title={member.name}
                                  />
                                ))
                              ) : (
                                <span className="text-[10px] text-brand-text-muted">Chưa cập nhật</span>
                              )}
                            </div>
                          </div>
                          <button className="text-xs text-brand-accent hover:text-brand-accent/80 font-bold">
                            Chi tiết trận đấu ›
                          </button>
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-8 text-brand-text-muted bg-brand-surface-soft rounded-theme border border-theme">
                      Không có hoạt động sắp tới
                    </div>
                  )}
                </div>
              </div>
              
              {/* 2. Đơn đăng ký chưa hoàn thiện (Incomplete Registrations) */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-brand-text-main flex items-center gap-2">
                  <BsExclamationCircle className="text-orange-500" /> Đơn đăng ký chưa hoàn thiện
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  {registrations.filter((r: any) => {
                    // Show incomplete registrations: tournament must be in REGISTRATION_OPEN phase
                    // and registration status must be PENDING (not yet confirmed)
                    return r.tournamentStatus === 'REGISTRATION_OPEN' && r.status === 'PENDING';
                  }).length > 0 ? registrations.filter((r: any) => {
                    return r.tournamentStatus === 'REGISTRATION_OPEN' && r.status === 'PENDING';
                  }).map((reg: any) => (
                    <div key={reg.id} onClick={() => navigate(`/tournaments/${reg.tournamentId}`)} className="bg-orange-500/10 border border-orange-500/20 p-4 rounded-theme flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:bg-orange-500/20 transition-all cursor-pointer">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-brand-surface-soft flex items-center justify-center border border-theme shrink-0">
                          <BsTrophy className="text-yellow-500 text-xl" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-brand-text-main group-hover:text-orange-400 transition-colors">{reg.tournamentName}</div>
                          <div className="text-[10px] text-orange-300 mt-1 flex items-center gap-1">
                            <BsClock className="text-[9px]" />
                            <span>Thời hạn đăng ký còn: <span className="font-bold font-mono">{calculateTimeRemaining(reg.deadline)}</span></span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-6 w-full md:w-auto">
                        {/* Lineup Preview */}
                        <div className="flex flex-col items-end gap-1">
                          <div className="text-[10px] text-brand-text-muted">Đội hình đăng ký</div>
                          <div className="flex -space-x-2">
                            {reg.roster && reg.roster.length > 0 ? (
                              reg.roster.map((member: any) => (
                                <img 
                                  key={member.id}
                                  src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=random`} 
                                  className="w-6 h-6 rounded-full border border-brand-surface" 
                                  alt={member.name}
                                  title={member.name}
                                />
                              ))
                            ) : (
                              <span className="text-[10px] text-brand-text-muted">Chưa có thành viên</span>
                            )}
                          </div>
                        </div>

                        <button className="px-4 py-2 rounded-theme bg-orange-500 text-white text-xs font-bold hover:bg-orange-600 transition-colors shadow-theme-md">
                          Tiếp tục
                        </button>
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-8 text-brand-text-muted bg-brand-surface-soft rounded-theme border border-theme">
                      Không có đơn đăng ký nào chưa hoàn thiện
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Giải đấu đã đăng ký (Registered Tournaments) */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-brand-text-main flex items-center gap-2">
                  <BsCheck className="text-green-400" /> Giải đấu đã đăng ký
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  {(() => {
                    const confirmedRegistrations = registrations.filter((r: any) => {
                      // Show confirmed registrations where tournament is still in REGISTRATION_OPEN phase
                      return r.tournamentStatus === 'REGISTRATION_OPEN' && r.status === 'CONFIRMED';
                    });
                    
                    return confirmedRegistrations.length > 0 ? confirmedRegistrations.map((reg: any) => (
                    <div key={reg.id} onClick={() => navigate(`/tournaments/${reg.tournamentId}`)} className="bg-brand-surface-soft border border-theme p-4 rounded-theme flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:bg-brand-accent/10 transition-all cursor-pointer">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-brand-surface flex items-center justify-center border border-theme shrink-0">
                          <BsTrophy className="text-yellow-500 text-xl" />
                        </div>
                        <div>
                          <div className="text-base font-bold text-brand-text-main group-hover:text-brand-accent transition-colors">{reg.tournamentName}</div>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-theme border border-green-500/20 font-bold">Đã tham gia chờ ngày giải đấu khởi tranh </span>
                            <span className="text-xs text-brand-text-muted flex items-center gap-1">
                              <BsCalendarEvent className="text-[10px]" /> {reg.startDate || "TBD"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <div className="text-[10px] text-brand-text-muted">Đội hình đăng ký</div>
                        <div className="flex -space-x-2">
                          {reg.roster && reg.roster.length > 0 ? (
                            <>
                              {reg.roster.slice(0, 5).map((member: any) => (
                                <img 
                                  key={member.id}
                                  src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=random`} 
                                  className="w-7 h-7 rounded-full border border-brand-surface" 
                                  alt={member.name}
                                  title={member.name}
                                />
                              ))}
                              {reg.roster.length > 5 && (
                                <div className="w-7 h-7 rounded-full bg-brand-surface-soft border border-brand-surface flex items-center justify-center text-[9px] text-brand-text-muted">
                                  +{reg.roster.length - 5}
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-[10px] text-brand-text-muted">Chưa cập nhật</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-8 text-brand-text-muted bg-brand-surface-soft rounded-theme border border-theme">
                      Chưa đăng ký giải đấu nào
                    </div>
                  );
                  })()}
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: ROSTER */}
          {activeTab === "roster" && (
            <div className="animate-fade-in space-y-8">
              {/* 2. Thành viên hiện tại (COLLAPSED DEFAULT) - ALWAYS VISIBLE */}
              <div className="space-y-3">
                <button
                  onClick={() => setActiveMembersExpanded(!activeMembersExpanded)}
                  className="w-full flex items-center justify-between text-left group"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                    <h3 className="text-sm font-bold text-brand-text-main">
                      Thành viên hiện tại <span className="text-brand-text-muted text-xs ml-1">({allActiveMembers.length + (leader ? 1 : 0)})</span>
                    </h3>
                  </div>
                  <BsCaretDown
                    className={`text-brand-text-muted group-hover:text-brand-text-main rotate-icon transition-transform ${
                      activeMembersExpanded ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </button>

                {activeMembersExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Leader Card */}
                    {leader && (
                      <div className="bg-brand-surface-soft border border-theme p-4 rounded-theme flex items-center justify-between group hover:bg-brand-accent/10 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <img
                              src={leader.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(leader.name)}&background=random`}
                              className="w-10 h-10 rounded-full border border-brand-accent/50"
                              alt={leader.name}
                            />
                            <div className="absolute -top-1 -right-1 bg-yellow-500 text-brand-surface rounded-full p-0.5 border border-brand-surface">
                              <FaCrown className="text-[8px]" />
                            </div>
                          </div>
                          <div>
                            <div className="text-sm font-bold text-brand-text-main">{leader.name}</div>
                            <div className="text-[10px] text-brand-text-muted">{leader.email}</div>
                            <div className="text-[10px] text-brand-accent">Đội trưởng</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Other Members */}
                    {allActiveMembers.length > 0 ? allActiveMembers.map((member: any) => {
                      // Calculate total team members (leader + active members)
                      const totalMembers = (leader ? 1 : 0) + allActiveMembers.length;
                      const isTeamFull = totalMembers >= 7;
                      
                      return (
                      <div key={member.id} className="bg-brand-surface-soft border border-theme p-4 rounded-theme flex items-center justify-between group hover:bg-brand-accent/10 transition-colors relative member-menu-container">
                        <div className="flex items-center gap-3">
                          <img
                            src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=random`}
                            className="w-10 h-10 rounded-full"
                            alt={member.name}
                          />
                          <div>
                            <div className="text-sm font-bold text-brand-text-main">{member.name}</div>
                            <div className="text-[10px] text-brand-text-muted">{member.email}</div>
                            <div className="text-[10px] text-brand-text-muted">
                              {member.role === "official" ? "Chính thức" : "Dự bị"}
                            </div>
                          </div>
                        </div>
                        {isLeader && (
                          <div className="relative">
                            <button 
                              onClick={() => setActiveMenuMemberId(activeMenuMemberId === member.id ? null : member.id)}
                              className="w-8 h-8 rounded-lg bg-black/20 text-slate-400 hover:text-white transition-colors flex items-center justify-center"
                            >
                              <BsThreeDotsVertical />
                            </button>
                            
                            {/* Dropdown Menu */}
                            {activeMenuMemberId === member.id && (
                              <div className="absolute right-0 top-full mt-2 w-48 bg-brand-surface border border-theme rounded-theme shadow-theme-lg z-50 overflow-hidden animate-fade-in">
                                <div className="p-1">
                                  <button 
                                    onClick={() => handleTransferLeadership(member.id, member.name)}
                                    className="w-full text-left px-3 py-2 text-xs text-brand-text-muted hover:bg-brand-surface-soft hover:text-brand-text-main rounded-lg flex items-center gap-2 transition-colors"
                                  >
                                    <FaCrown className="text-yellow-500" /> Chuyển quyền đội trưởng
                                  </button>
                                  {!isTeamFull && (
                                    <button 
                                      onClick={() => handleChangeRole(member.id, member.role)}
                                      className="w-full text-left px-3 py-2 text-xs text-brand-text-muted hover:bg-brand-surface-soft hover:text-brand-text-main rounded-lg flex items-center gap-2 transition-colors"
                                    >
                                      {member.role === 'official' ? <BsArrowDownCircle className="text-orange-400" /> : <BsArrowUpCircle className="text-green-400" />}
                                      {member.role === 'official' ? 'Chuyển xuống Dự bị' : 'Chuyển lên Chính thức'}
                                    </button>
                                  )}
                                  <div className="h-px bg-theme my-1"></div>
                                  <button 
                                    onClick={() => handleRemoveMember(member.id)}
                                    className="w-full text-left px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-lg flex items-center gap-2 transition-colors"
                                  >
                                    <BsPersonX /> Xóa thành viên
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                    }) : !leader && (
                      <div className="col-span-full text-center py-4 text-brand-text-muted text-xs italic bg-brand-surface-soft rounded-theme border border-theme">
                        Chưa có thành viên nào
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {/* 1. Yêu cầu tham gia (Pending) - ONLY VISIBLE FOR LEADERS */}
              {isLeader && (
              <div className="space-y-3">
                <button
                  onClick={() => setPendingRequestsExpanded(!pendingRequestsExpanded)}
                  className="w-full flex items-center justify-between text-left group"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                    <h3 className="text-sm font-bold text-brand-text-main">
                      Yêu cầu tham gia <span className="text-brand-text-muted text-xs ml-1">({pendingRequests.length})</span>
                    </h3>
                  </div>
                  <BsCaretDown
                    className={`text-brand-text-muted group-hover:text-brand-text-main rotate-icon transition-transform ${
                      pendingRequestsExpanded ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </button>

                {pendingRequestsExpanded && (
                  <>
                    {pendingRequests.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {pendingRequests.map((req: any) => (
                          <div key={req.id} className="bg-brand-surface-soft border border-yellow-500/20 p-4 rounded-theme flex items-center justify-between group">
                            <div className="flex items-center gap-3">
                              <img
                                src={req.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(req.name)}&background=random`}
                                className="w-10 h-10 rounded-full"
                                alt={req.name}
                              />
                              <div>
                                <div className="text-sm font-bold text-brand-text-main">{req.name}</div>
                                <div className="text-[10px] text-brand-text-muted">{req.position || "Chưa xác định"}</div>
                              </div>
                            </div>
                            {isLeader && (
                              <div className="flex gap-2">
                                <button className="w-8 h-8 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500 hover:text-white transition-colors flex items-center justify-center" title="Chấp nhận">
                                  <BsCheck />
                                </button>
                                <button className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-colors flex items-center justify-center" title="Từ chối">
                                  <BsX />
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-4 text-brand-text-muted text-xs italic bg-brand-surface-soft rounded-theme border border-theme">
                        Không có yêu cầu tham gia nào
                      </div>
                    )}
                  </>
                )}
              </div>
              )}

              

              {/* 3. Lời mời đã gửi - ONLY VISIBLE FOR LEADERS */}
              {isLeader && (
              <div className="space-y-3">
                <button
                  onClick={() => setSentInvitationsExpanded(!sentInvitationsExpanded)}
                  className="w-full flex items-center justify-between text-left group"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    <h3 className="text-sm font-bold text-brand-text-main">
                      Lời mời đã gửi <span className="text-brand-text-muted text-xs ml-1">({sentInvitations.length})</span>
                    </h3>
                  </div>
                  <BsCaretDown
                    className={`text-brand-text-muted group-hover:text-brand-text-main rotate-icon transition-transform ${
                      sentInvitationsExpanded ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </button>

                {sentInvitationsExpanded && (
                  <>
                    {sentInvitations.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {sentInvitations.map((invite: any) => {
                          const statusColors = {
                            PENDING: 'text-yellow-400 bg-yellow-500/20',
                            ACCEPTED: 'text-green-400 bg-green-500/20',
                            DECLINED: 'text-red-400 bg-red-500/20',
                            EXPIRED: 'text-slate-400 bg-slate-500/20',
                            CANCELLED: 'text-orange-400 bg-orange-500/20'
                          };
                          const statusText = {
                            PENDING: 'Chờ phản hồi',
                            ACCEPTED: 'Đã chấp nhận',
                            DECLINED: 'Đã từ chối',
                            EXPIRED: 'Đã hết hạn',
                            CANCELLED: 'Đã hủy'
                          };
                          return (
                            <div key={invite.id} className="bg-brand-surface-soft border border-blue-500/20 p-4 rounded-theme flex items-center justify-between group hover:bg-brand-accent/10 transition-colors">
                              <div className="flex items-center gap-3">
                                <img
                                  src={invite.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(invite.userName || invite.email)}&background=random`}
                                  className="w-10 h-10 rounded-full"
                                  alt={invite.userName || invite.email}
                                />
                                <div>
                                  <div className="text-sm font-bold text-brand-text-main">{invite.userName || invite.email}</div>
                                  <div className="text-[10px] text-brand-text-muted">
                                    {invite.status === 'PENDING' && invite.daysUntilExpiration !== null && invite.daysUntilExpiration !== undefined ? (
                                      invite.daysUntilExpiration > 0 ? (
                                        <span>Còn {invite.daysUntilExpiration} ngày</span>
                                      ) : (
                                        <span className="text-red-400">Đã hết hạn</span>
                                      )
                                    ) : (
                                      <span>{new Date(invite.createdAt).toLocaleDateString('vi-VN')}</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-bold px-2 py-1 rounded ${statusColors[invite.status as keyof typeof statusColors] || 'text-slate-400 bg-slate-500/20'}`}>
                                  {statusText[invite.status as keyof typeof statusText] || invite.status}
                                </span>
                                {invite.status === 'PENDING' && (
                                  <button 
                                    onClick={() => {
                                      // TODO: Implement cancel invitation
                                      console.log('Cancel invitation', invite.id);
                                    }}
                                    className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white transition-colors flex items-center justify-center" 
                                    title="Hủy lời mời"
                                  >
                                    <BsX className="text-lg" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-4 text-brand-text-muted text-xs italic bg-brand-surface-soft rounded-theme border border-theme">
                        Chưa gửi lời mời nào
                      </div>
                    )}
                  </>
                )}
              </div>
              )}

              {/* 4. Không còn hoạt động - ALWAYS VISIBLE */}
              <div className="space-y-3">
                <button
                  onClick={() => setInactiveMembersExpanded(!inactiveMembersExpanded)}
                  className="w-full flex items-center justify-between text-left group"
                >
                  <h3 className="text-sm font-bold text-brand-text-muted flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-brand-text-muted/50"></div>
                    Không còn hoạt động <span className="text-brand-text-muted/60 text-xs ml-1">({inactiveMembers.length})</span>
                  </h3>
                  <BsCaretDown
                    className={`text-brand-text-muted group-hover:text-brand-text-main rotate-icon transition-transform ${
                      inactiveMembersExpanded ? "rotate-0" : "-rotate-90"
                    }`}
                  />
                </button>

                {inactiveMembersExpanded && (
                  <>
                    {inactiveMembers.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 opacity-60 hover:opacity-100 transition-opacity">
                        {inactiveMembers.map((member: any) => (
                          <div key={member.id} className="bg-brand-surface border border-theme p-4 rounded-theme flex items-center justify-between group">
                            <div className="flex items-center gap-3 grayscale group-hover:grayscale-0 transition-all">
                              <img
                                src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=random`}
                                className="w-10 h-10 rounded-full"
                                alt={member.name}
                              />
                              <div>
                                <div className="text-sm font-bold text-brand-text-muted">{member.name}</div>
                                <div className="text-[10px] text-brand-text-muted/60">{member.status}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] bg-brand-surface-soft text-brand-text-muted px-2 py-1 rounded-theme">
                                {member.reason}
                              </span>
                              {isLeader && (
                                <button className="w-8 h-8 rounded-lg bg-brand-accent/20 text-brand-accent hover:bg-brand-accent hover:text-white transition-colors flex items-center justify-center" title="Mời lại">
                                  <BsSend />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-4 text-brand-text-muted text-xs italic bg-brand-surface-soft rounded-theme border border-theme">
                        Không có thành viên nào không hoạt động
                      </div>
                    )}
                  </>
                )}
              </div>

            </div>
          )}

          {/* TAB 3: TOURNAMENTS */}
          {activeTab === "tournaments" && (
            <div className="animate-fade-in space-y-8">
              
              {/* 1. Giải đấu đề xuất (Recommended Tournaments) */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-brand-text-main flex items-center gap-2">
                  <BsBroadcast className="text-brand-accent" /> Giải đấu đề xuất
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {recommendedTournaments.length > 0 ? recommendedTournaments.map((item: any) => (
                    <div key={item.tournamentId} onClick={() => navigate(`/tournaments/${item.tournamentId}`)} className="bg-brand-surface-soft border border-theme p-4 rounded-theme flex items-center justify-between group hover:bg-brand-accent/10 transition-all cursor-pointer">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-brand-surface flex items-center justify-center border border-theme shrink-0">
                          <BsTrophy className="text-yellow-500 text-xl" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-brand-text-main group-hover:text-brand-accent transition-colors">{item.title}</div>
                          <div className="flex items-center gap-3 mt-1">
                            <div className="flex items-center gap-1 text-[10px] text-brand-text-muted">
                              <BsTrophy className="text-yellow-500" />
                              <span className="text-green-400 font-bold">{item.totalPrize || "TBD"}</span>
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-brand-text-muted">
                              <BsShield className="text-blue-400" />
                              <span className="text-brand-text-main">{item.registeredTeams || 0}/{item.maxTeams || 32}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <button className="px-3 py-1.5 rounded-theme bg-brand-surface text-brand-text-main text-[10px] font-bold hover:bg-brand-accent transition-colors">
                        Chi tiết
                      </button>
                    </div>
                  )) : (
                    <div className="text-center py-8 text-brand-text-muted bg-brand-surface-soft rounded-theme border border-theme">
                      Không có giải đấu đề xuất
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Lịch sử tham gia (Participation History) */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-brand-text-main flex items-center gap-2">
                  <BsClock className="text-brand-text-muted" /> Lịch sử tham gia
                </h3>
                <div className="space-y-3">
                  {history.length > 0 ? history.map((item: any) => (
                    <div key={item.tournamentId} className="bg-brand-surface-soft border border-theme rounded-theme overflow-hidden transition-all">
                      {/* Tournament Header - Clickable */}
                      <div 
                        onClick={() => {
                          const newExpanded = new Set(expandedTournaments);
                          if (newExpanded.has(item.tournamentId)) {
                            newExpanded.delete(item.tournamentId);
                          } else {
                            newExpanded.add(item.tournamentId);
                          }
                          setExpandedTournaments(newExpanded);
                        }}
                        className="p-4 flex items-center justify-between group hover:bg-brand-accent/10 transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-4 flex-1">
                          <div className="w-12 h-12 rounded-lg bg-brand-surface flex items-center justify-center border border-theme shrink-0">
                            {item.tournamentBanner ? (
                              <img src={item.tournamentBanner} alt={item.tournamentName} className="w-full h-full object-cover rounded-lg" />
                            ) : (
                              <BsTrophy className="text-yellow-500 text-xl" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="text-sm font-bold text-brand-text-main group-hover:text-brand-accent transition-colors">{item.tournamentName}</div>
                            <div className="text-[10px] text-brand-text-muted mt-1 flex items-center gap-3">
                              <span>Ngày tham gia: {new Date(item.date).toLocaleDateString('vi-VN')}</span>
                              {item.totalMatches > 0 && (
                                <span className="text-brand-text-muted/60">• {item.totalMatches} trận • {item.wins}W-{item.losses}L</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex flex-col items-end">
                            <div className="text-[10px] text-brand-text-muted mb-0.5">Thành tích</div>
                            <div className={`text-sm font-bold ${
                              item.achievement === 'Vô địch' ? 'text-yellow-500' : 
                              item.achievement === 'Á quân' ? 'text-slate-300' : 
                              item.achievement?.startsWith('Top') ? 'text-orange-400' : 
                              'text-brand-text-muted'
                            }`}>
                              {item.achievement || "Tham gia"}
                            </div>
                          </div>
                          <div className={`transition-transform ${expandedTournaments.has(item.tournamentId) ? 'rotate-180' : ''}`}>
                            <BsChevronDown className="text-brand-text-muted" />
                          </div>
                        </div>
                      </div>

                      {/* Match Details - Expandable */}
                      {expandedTournaments.has(item.tournamentId) && item.matches && item.matches.length > 0 && (
                        <div className="border-t border-theme bg-brand-surface">
                          <div className="p-4 space-y-2">
                            <div className="text-xs font-semibold text-brand-text-muted mb-3 flex items-center gap-2">
                              <BsListUl /> Chi tiết các trận đấu
                            </div>
                            {item.matches.map((match: any, idx: number) => (
                              <div 
                                key={match.matchId || idx}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/tournaments/${item.tournamentId}`);
                                }}
                                className="bg-brand-surface-soft border border-theme rounded-lg p-3 hover:bg-brand-accent/10 transition-all cursor-pointer group/match"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3 flex-1">
                                    <div className={`w-2 h-2 rounded-full shrink-0 ${
                                      match.result === 'WIN' ? 'bg-green-500' : 
                                      match.result === 'LOSS' ? 'bg-red-500' : 
                                      'bg-slate-500'
                                    }`} />
                                    
                                    <div className="flex items-center gap-2 flex-1">
                                      {match.opponentLogo && (
                                        <img src={match.opponentLogo} alt={match.opponentName} className="w-6 h-6 rounded object-cover" />
                                      )}
                                      <div>
                                        <div className="text-xs font-semibold text-brand-text-main group-hover/match:text-brand-accent transition-colors">
                                          vs {match.opponentName || 'TBD'}
                                        </div>
                                        <div className="text-[10px] text-brand-text-muted">
                                          {match.roundName}{match.matchTime && ` • ${new Date(match.matchTime).toLocaleDateString('vi-VN')}`}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3">
                                    <div className={`text-xs font-bold px-2 py-1 rounded-theme ${
                                      match.result === 'WIN' ? 'bg-green-500/20 text-green-400' : 
                                      match.result === 'LOSS' ? 'bg-red-500/20 text-red-400' : 
                                      'bg-brand-surface text-brand-text-muted'
                                    }`}>
                                      {match.result === 'WIN' ? 'THẮNG' : match.result === 'LOSS' ? 'THUA' : 'HÒA'}
                                    </div>
                                    <div className="text-sm font-bold text-brand-text-main">
                                      {match.scoreTeam ?? 0} - {match.scoreOpponent ?? 0}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )) : (
                    <div className="text-center py-8 text-brand-text-muted bg-brand-surface-soft rounded-theme border border-theme">
                      Chưa tham gia giải đấu nào
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

      <AddMemberModal
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        teamId={team.id}
        teamName={team.teamName}
        onAddMember={handleAddMember}
        onSuccess={() => {
          if (onUpdateSuccess) onUpdateSuccess();
        }}
      />

      <EditTeamModal
        isOpen={isEditTeamModalOpen}
        onClose={() => setIsEditTeamModalOpen(false)}
        teamId={team.id}
        currentName={team.teamName}
        currentLogo={team.teamLogo}
        onSuccess={() => {
          if (onUpdateSuccess) onUpdateSuccess();
        }}
      />
    </main>
  );
}
