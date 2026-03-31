import { useEffect, useState } from "react";
import { useModal } from "../../../hooks/useModal";
import userService from "../services/userService";
import { Team } from "../../../types/registration";
import TeamDetails from "./TeamDetails";

import { toast } from "react-toastify";
import Swal from "sweetalert2";
import AddTeamModal from "./modals/AddTeamModal";
import { useAuth } from "../../../context/AuthContext";
import { BsSearch, BsEnvelopeOpen, BsClockHistory, BsShieldCheck } from "react-icons/bs";
import { FaUsers } from "react-icons/fa";
import ActiveTeamsTab from "./team/ActiveTeamsTab";
import InvitationsTab from "./team/InvitationsTab";
import HistoryTeamsTab from "./team/HistoryTeamsTab";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";

export default function TeamTab() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isOpen: isAddTeamOpen,
    openModal: openAddTeamModal,
    closeModal: closeAddTeamModal,
  } = useModal();

  // Lấy view từ URL query param (invites, active, history)
  const viewFromUrl = searchParams.get("view") as "active" | "invites" | "history" | null;
  const [activeTab, setActiveTab] = useState<"active" | "invites" | "history">(viewFromUrl || "active");
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [tournamentInvitations, setTournamentInvitations] = useState<any[]>([]);
  const [sentRequests, setSentRequests] = useState<any[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [historyTeams, setHistoryTeams] = useState<any[]>([]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const teamsRes = await userService.getMyTeams();
      if (teamsRes?.data?.data) {
        const sortedTeams = teamsRes.data.data.sort((a: any, b: any) => {
          if (a.role === "leader" && b.role !== "leader") return -1;
          if (a.role !== "leader" && b.role === "leader") return 1;
          return 0;
        });
        setTeams(sortedTeams);
      }

      const invitesRes = await userService.getPendingInvites();
      if (invitesRes?.data?.data) {
        setInvitations(invitesRes.data.data);
      }

      try {
        const tournamentInvitesRes = await userService.getPendingTournamentInvites();
        if (tournamentInvitesRes?.data?.data) {
          setTournamentInvitations(tournamentInvitesRes.data.data);
        } else {
          setTournamentInvitations([]);
        }
      } catch (e) {
        console.error("Error fetching tournament invites", e);
      }

      try {
        const historyRes = await userService.getMyTeamHistory();
        if (historyRes?.data?.data) {
          setHistoryTeams(historyRes.data.data);
        } else {
          setHistoryTeams([]);
        }
      } catch (e) {
        console.error("Error fetching team history", e);
      }

      const requestsRes = await userService.getAllMyJoinRequests(Number(user.id));
      if (requestsRes?.data?.data) {
        const pending = requestsRes.data.data.filter((r: any) => r.status === "PENDING");
        setSentRequests(pending);
      }

    } catch (error) {
      console.error("Error fetching team data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Update activeTab when URL view param changes
  useEffect(() => {
    const view = searchParams.get("view") as "active" | "invites" | "history" | null;
    if (view && (view === "active" || view === "invites" || view === "history")) {
      setActiveTab(view);
    }
  }, [searchParams]);

  const handleCreateTeamSuccess = () => {
    fetchData();
    closeAddTeamModal();
    toast.success("Tạo đội thành công!");
  };

  const handleLeaveTeam = async (teamId: number) => {
    const result = await Swal.fire({
      title: 'Rời đội?',
      text: 'Bạn có chắc chắn muốn rời đội này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Rời đội',
      cancelButtonText: 'Hủy',
      background: 'var(--color-brand-surface)',
      color: 'var(--color-brand-text-main)',
    });
    if (!result.isConfirmed) return;
    try {
      await userService.leaveTeam(teamId);
      toast.success("Đã rời đội thành công");
      fetchData();
    } catch (error) {
      toast.error("Rời đội thất bại");
    }
  };

  const handleDisbandTeam = async (teamId: number) => {
    const result = await Swal.fire({
      title: 'Giải tán đội?',
      text: 'Hành động này không thể hoàn tác. Tất cả thành viên sẽ bị xóa khỏi đội.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Giải tán',
      cancelButtonText: 'Hủy',
      background: 'var(--color-brand-surface)',
      color: 'var(--color-brand-text-main)',
    });
    if (!result.isConfirmed) return;
    try {
      await userService.deleteTeam(teamId);
      toast.success("Đã giải tán đội thành công");
      fetchData();
    } catch (error) {
      toast.error("Giải tán đội thất bại");
    }
  };

  const handleAcceptInvite = async (inviteId: number) => {
    try {
      await userService.respondToInvite(inviteId, 'accept');
      toast.success("Đã tham gia đội thành công");
      fetchData();
    } catch (error) {
      toast.error("Tham gia đội thất bại");
    }
  };

  const handleDeclineInvite = async (inviteId: number) => {
    const result = await Swal.fire({
      title: 'Từ chối lời mời?',
      text: 'Bạn có chắc chắn muốn từ chối lời mời này?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Từ chối',
      cancelButtonText: 'Hủy',
      background: 'var(--color-brand-surface)',
      color: 'var(--color-brand-text-main)',
    });
    if (!result.isConfirmed) return;
    try {
      await userService.respondToInvite(inviteId, 'decline');
      toast.success("Đã từ chối lời mời");
      fetchData();
    } catch (error) {
      toast.error("Lỗi khi từ chối lời mời");
    }
  };

  const handleAcceptTournamentInvite = async (inviteId: number) => {
     try {
       await userService.respondToTournamentInvite(inviteId, 'accept');
       toast.success("Đã chấp nhận lời mời tham gia giải đấu");
       fetchData();
     } catch (error) {
       toast.error("Không thể chấp nhận lời mời");
     }
  };

  const handleDeclineTournamentInvite = async (inviteId: number) => {
      try {
        await userService.respondToTournamentInvite(inviteId, 'decline');
        toast.success("Đã từ chối lời mời tham gia giải đấu");
        fetchData();
      } catch (error) {
        toast.error("Không thể từ chối lời mời");
      }
  };

  const handleCancelRequest = async (_requestId: number) => {
      const result = await Swal.fire({
        title: 'Hủy yêu cầu?',
        text: 'Bạn có chắc chắn muốn hủy yêu cầu tham gia này?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Hủy yêu cầu',
        cancelButtonText: 'Đóng',
        background: 'var(--color-brand-surface)',
        color: 'var(--color-brand-text-main)',
      });
      if (!result.isConfirmed) return;
      try {
          toast.info("Vui lòng thực hiện trong trang chi tiết giải đấu (tạm thời)");
      } catch (error) {
          toast.error("Lỗi");
      }
  };

  const handleViewDetails = (team: Team) => {
    console.log('🔍 Viewing team details:', team.id);
    setSelectedTeam(team);
    // Keep existing params (like tab=team) and add teamId
    const params = new URLSearchParams(location.search);
    params.set('teamId', team.id.toString());
    const newUrl = `${location.pathname}?${params.toString()}`;
    console.log('🔗 Navigating to:', newUrl);
    navigate(newUrl, { replace: false });
  };

  const filteredTeams = teams.filter(t =>
    t.teamName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Load team from URL on mount
  useEffect(() => {
    const teamIdFromUrl = searchParams.get("teamId");
    if (teamIdFromUrl && teams.length > 0) {
      const team = teams.find(t => t.id.toString() === teamIdFromUrl);
      if (team) {
        setSelectedTeam(team);
      }
    }
  }, [searchParams, teams]);


  if (selectedTeam) {
    return (
      <TeamDetails
        team={selectedTeam}
        onBack={() => {
          setSelectedTeam(null);
          // Remove teamId param but keep other params like tab=team
          const params = new URLSearchParams(location.search);
          params.delete('teamId');
          navigate(`${location.pathname}?${params.toString()}`, { replace: false });
        }}
        onUpdateSuccess={fetchData}
      />
    );
  }

  return (
    <div className="flex-1 bg-brand-surface border border-theme rounded-theme flex flex-col overflow-hidden shadow-theme-lg">

      {/* HEADER */}
      <header className="h-20 shrink-0 border-b border-theme flex items-center justify-between px-8 bg-brand-surface-soft z-10">
          <div>
              <h1 className="font-header text-2xl text-brand-text-main tracking-wide uppercase flex items-center gap-2">
                  <BsShieldCheck className="text-brand-accent" /> Quản lý Đội
              </h1>
          </div>
      </header>

      {/* SCROLLABLE CONTENT AREA */}
      <div className="flex-1 overflow-y-auto custom-scroll p-4 md:p-8 space-y-8">

        <div className="min-h-[500px]">

          {/* TOOLBAR */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between mb-8 gap-2 bg-brand-surface-soft p-4 rounded-theme border border-theme">

              {/* GROUP A: VIEW MODES */}
              <div className="flex items-center gap-1 p-1 rounded-xl self-start xl:self-auto overflow-x-auto no-scrollbar w-full md:w-auto">
                  <button
                    onClick={() => setActiveTab("active")}
                    className={`px-4 py-2.5 rounded-theme text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap flex-shrink-0 ${
                      activeTab === "active"
                        ? "bg-brand-accent text-brand-text-main shadow-theme-md"
                        : "text-brand-text-muted hover:text-brand-text-main hover:bg-brand-surface-soft"
                    }`}
                  >
                      <FaUsers /> Đội hoạt động
                      <span className="bg-brand-accent/30 px-1.5 py-0.5 rounded text-[10px] min-w-[20px] text-center">{teams.length}</span>
                  </button>

                  <button
                    onClick={() => setActiveTab("invites")}
                    className={`px-4 py-2.5 rounded-theme text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap flex-shrink-0 ${
                      activeTab === "invites"
                        ? "bg-brand-accent text-brand-text-main shadow-theme-md"
                        : "text-brand-text-muted hover:text-brand-text-main hover:bg-brand-surface-soft"
                    }`}
                  >
                      <BsEnvelopeOpen /> Lời mời
                      {(invitations.length > 0 || tournamentInvitations.length > 0) && (
                        <span className="bg-error-500 text-white px-1.5 py-0.5 rounded-theme text-[10px] min-w-[20px] text-center animate-pulse">
                          {invitations.length + tournamentInvitations.length}
                        </span>
                      )}
                  </button>

                  <button
                    onClick={() => setActiveTab("history")}
                    className={`px-4 py-2.5 rounded-theme text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap flex-shrink-0 ${
                      activeTab === "history"
                        ? "bg-brand-accent text-brand-text-main shadow-theme-md"
                        : "text-brand-text-muted hover:text-brand-text-main hover:bg-brand-surface-soft"
                    }`}
                  >
                      <BsClockHistory /> Lịch sử
                  </button>
              </div>

              <div className="flex items-center gap-3 w-full xl:w-auto px-2 border-t xl:border-t-0 border-theme pt-3 xl:pt-0">
                  <div className="relative group flex-1 xl:w-48">
                      <BsSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-text-muted group-focus-within:text-brand-accent transition-colors z-10" />
                      <input
                        type="text"
                        placeholder="Tìm kiếm team..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-brand-surface border border-theme rounded-theme text-brand-text-main text-sm py-2.5 pl-10 pr-4 focus:outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20 transition-all"
                      />
                  </div>
              </div>
          </div>

          {/* CONTENT */}
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-accent" />
            </div>
          ) : (
            <>
              {activeTab === "active" && (
                <ActiveTeamsTab
                  teams={filteredTeams}
                  sentRequests={sentRequests}
                  onViewDetails={handleViewDetails}
                  onLeave={handleLeaveTeam}
                  onDisband={handleDisbandTeam}
                  onCancelRequest={handleCancelRequest}
                  onCreateTeam={openAddTeamModal}
                  onJoinTeam={() => toast.info("Vui lòng tham gia đội thông qua trang giải đấu")}
                />
              )}
              {activeTab === "invites" && (
                <InvitationsTab
                  invitations={invitations}
                  tournamentInvitations={tournamentInvitations}
                  onAcceptInvite={handleAcceptInvite}
                  onDeclineInvite={handleDeclineInvite}
                  onAcceptTournamentInvite={handleAcceptTournamentInvite}
                  onDeclineTournamentInvite={handleDeclineTournamentInvite}
                />
              )}
              {activeTab === "history" && <HistoryTeamsTab historyTeams={historyTeams} />}
            </>
          )}
        </div>

        {/* <TournamentsSection /> */}
      </div>

      <AddTeamModal
        isOpen={isAddTeamOpen}
        onClose={closeAddTeamModal}
        onCreateTeam={async (teamData) => {
          try {
            await userService.createTeam(teamData);
            handleCreateTeamSuccess();
          } catch (error: any) {
            toast.error(error?.response?.data?.message || "Tạo đội thất bại");
          }
        }}
      />
    </div>
  );
}
