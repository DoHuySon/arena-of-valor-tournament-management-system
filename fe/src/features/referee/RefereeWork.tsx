import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import { useRefereeMatches } from "./hooks/useRefereeMatches";
import { useRefereeTeams } from "./hooks/useRefereeTeams";
import { useImageModal } from "./hooks/useImageModal";
import { useBanModal } from "./hooks/useBanModal";
import { MatchCard } from "./components/MatchCard";
import { TeamCard } from "./components/TeamCard";
import { MemberCard } from "./components/MemberCard";
import { ImageModal } from "./components/ImageModal";
import { BanModal } from "./components/BanModal";
import { MatchDetailModal } from "./components/MatchDetailModal";
import { TeamCheckInModal } from "./components/TeamCheckInModal";
import { RefereeMatch, checkInTeam, disqualifyTeam, TeamCheckIn } from "../../api/refereeAPI";
import { translateRound } from "./utils/formatters";
import { toast } from "react-toastify";

const RefereeWork: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activePageParam = searchParams.get("page");
  const teamIdParam = searchParams.get("teamId");
  const highlightMatchId = searchParams.get("highlight");

  // Selected date for check-in (format: YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    console.log('🔵 Initial selectedDate:', dateStr, 'Browser time:', today.toString());
    return dateStr;
  });

  // Set default page to matches if no page in URL
  useEffect(() => {
    if (!activePageParam) {
      setSearchParams({ page: "matches" });
    }
  }, [activePageParam, setSearchParams]);

  const activePage = (activePageParam as "matches" | "check-in") || "matches";
  
  // Remove highlight param after 5 seconds and scroll to highlighted match
  useEffect(() => {
    if (highlightMatchId) {
      // Scroll to the highlighted match
      const timer = setTimeout(() => {
        const matchElement = document.querySelector(`[data-match-id="${highlightMatchId}"]`);
        if (matchElement) {
          matchElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100); // Small delay to ensure DOM is ready

      const removeTimer = setTimeout(() => {
        const params = new URLSearchParams(searchParams);
        params.delete('highlight');
        setSearchParams(params);
      }, 20000); 
      
      return () => {
        clearTimeout(timer);
        clearTimeout(removeTimer);
      };
    }
  }, [highlightMatchId, searchParams, setSearchParams]);

  // Match detail modal state
  const [selectedMatch, setSelectedMatch] = useState<RefereeMatch | null>(null);
  const [showMatchModal, setShowMatchModal] = useState(false);

  // Check-in from match card modal state
  const [showCheckInFromMatchModal, setShowCheckInFromMatchModal] = useState(false);
  const [checkInTeamFromMatch, setCheckInTeamFromMatch] = useState<{ registrationId: number; matchId?: number; teamName: string; checkInStatus?: string; checkInBy?: string; checkInTime?: string } | null>(null);
  const [checkInMembersFromMatch, setCheckInMembersFromMatch] = useState<any[]>([]);
  const [loadingCheckInMembers, setLoadingCheckInMembers] = useState(false);

  // Check-in modal state
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [checkInAction, setCheckInAction] = useState<"checkin" | "disqualify">("checkin");
  const [disqualifyReason, setDisqualifyReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Use custom hooks - Enable date filtering for check-in tab
  const { matches, loading: matchesLoading, loadMatches } = useRefereeMatches();
  const {
    teams,
    selectedTeam,
    setSelectedTeam,
    members,
    loading: teamsLoading,
    loadTeams,
    loadTeamMembers
  } = useRefereeTeams(true, selectedDate); // Enable date filtering
  const { imageModal, openImageModal, closeImageModal } = useImageModal();
  const {
    banModal,
    openBanModal,
    closeBanModal,
    handleBanReasonChange,
    handleEvidenceFileChange,
    handleBanSubmit,
  } = useBanModal({
    tournamentRegistrationId: selectedTeam?.registrationId || checkInTeamFromMatch?.registrationId,
    matchId: undefined, // Check-in flow doesn't have matchId
    onSuccess: async () => {
      if (selectedTeam) {
        await loadTeamMembers(selectedTeam.registrationId);
      }
      if (checkInTeamFromMatch) {
        // Reload members from match card modal
        try {
          const { getTeamMembersForCheckIn, getTeamsForCheckIn } = await import("../../api/refereeAPI");
          const members = await getTeamMembersForCheckIn(checkInTeamFromMatch.registrationId);
          setCheckInMembersFromMatch(members);

          // Reload check-in status
          const teams = await getTeamsForCheckIn();
          const team = teams.find(t => t.registrationId === checkInTeamFromMatch.registrationId);

          setCheckInTeamFromMatch({
            ...checkInTeamFromMatch,
            checkInStatus: team?.checkInStatus,
            checkInBy: team?.checkInByName,
            checkInTime: team?.checkInTime
          });
        } catch (error) {
          console.error("Error reloading team:", error);
        }
      }
    }
  });

  const loading = activePage === "matches" ? matchesLoading : teamsLoading;

  // Reload teams when selectedDate changes
  useEffect(() => {
    console.log('🔵 selectedDate changed to:', selectedDate);
    if (activePage === "check-in") {
      console.log('🔵 Reloading teams for date:', selectedDate);
      loadTeams(true);
    }
  }, [selectedDate, activePage]);

  // Auto-switch to next day at midnight
  useEffect(() => {
    const updateToCurrentDate = () => {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const currentDate = `${year}-${month}-${day}`;
      setSelectedDate(currentDate);

      // Reload teams with new date
      if (activePage === "check-in") {
        loadTeams(true);
      }
    };

    const checkMidnight = () => {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      const timeUntilMidnight = tomorrow.getTime() - now.getTime();

      return setTimeout(() => {
        // Update to new day
        updateToCurrentDate();

        // Schedule next check
        checkMidnight();
      }, timeUntilMidnight);
    };

    // Initial update to ensure we have today's date
    updateToCurrentDate();

    const timeoutId = checkMidnight();

    return () => clearTimeout(timeoutId);
  }, [activePage]);

  useEffect(() => {
    // Restore state from URL params
    if (activePageParam === "check-in" && teamIdParam && teams.length > 0 && !selectedTeam) {
      const team = teams.find(t => t.registrationId === Number(teamIdParam));
      if (team) {
        setSelectedTeam(team);
        loadTeamMembers(team.registrationId);
      }
    }
  }, [activePageParam, teamIdParam, teams.length]);

  const handleTeamClick = async (team: any) => {
    setSelectedTeam(team);
    setSearchParams({ page: "check-in", teamId: team.registrationId.toString() });
    await loadTeamMembers(team.registrationId);
  };

  const handleBackToTeams = () => {
    setSelectedTeam(null);
    setSearchParams({ page: "check-in" });
  };

  const handleMatchClick = (match: RefereeMatch) => {
    setSelectedMatch(match);
    setShowMatchModal(true);
  };

  const handleViewTeamFromMatch = async (registrationId: number, matchId: number, teamName: string) => {
    // Open modal immediately
    setCheckInTeamFromMatch({
      registrationId,
      matchId,
      teamName,
      checkInStatus: undefined,
      checkInBy: undefined,
      checkInTime: undefined
    });
    setShowCheckInFromMatchModal(true);
    setLoadingCheckInMembers(true);

    try {
      // Import APIs
      const { getTeamMembersForCheckIn, getTeamsForCheckIn } = await import("../../api/refereeAPI");

      // Load data in parallel
      const [members, teams] = await Promise.all([
        getTeamMembersForCheckIn(registrationId),
        getTeamsForCheckIn()
      ]);

      setCheckInMembersFromMatch(members);

      // Find team to get check-in status
      const team = teams.find(t => t.registrationId === registrationId);
      
      console.log("DEBUG handleViewTeamFromMatch:", {
        registrationId,
        teamName,
        foundTeam: team,
        checkInStatus: team?.checkInStatus
      });

      setCheckInTeamFromMatch({
        registrationId,
        matchId,
        teamName,
        checkInStatus: team?.checkInStatus,
        checkInBy: team?.checkInByName,
        checkInTime: team?.checkInTime
      });
    } catch (error) {
      console.error("Error loading team:", error);
      toast.error("Không thể tải thông tin đội");
      setShowCheckInFromMatchModal(false);
    } finally {
      setLoadingCheckInMembers(false);
    }
  };

  const handleCloseMatchModal = () => {
    setShowMatchModal(false);
    setSelectedMatch(null);
  };

  const handleMatchSuccess = async () => {
    await loadMatches();
  };

  const handleOpenCheckInModal = (action: "checkin" | "disqualify") => {
    if (!selectedTeam) return;

    // Cho phép check-in nếu status là PENDING, undefined, hoặc null
    if (selectedTeam.checkInStatus && selectedTeam.checkInStatus !== "PENDING") {
      toast.warning("Đội này đã được xử lý");
      return;
    }

    setCheckInAction(action);
    setDisqualifyReason("");
    setShowCheckInModal(true);
  };

  const handleCheckInSubmit = async () => {
    if (!selectedTeam) return;

    if (checkInAction === "disqualify" && !disqualifyReason.trim()) {
      toast.error("Vui lòng nhập lý do bỏ giải");
      return;
    }

    setSubmitting(true);
    try {
      let updatedTeam: TeamCheckIn;

      if (checkInAction === "checkin") {
        updatedTeam = await checkInTeam({
          registrationId: selectedTeam.registrationId,
          matchId: checkInTeamFromMatch?.matchId
        });
        toast.success("Check-in thành công!");
      } else {
        updatedTeam = await disqualifyTeam({
          registrationId: selectedTeam.registrationId,
          matchId: checkInTeamFromMatch?.matchId,
          reason: disqualifyReason.trim()
        });
        toast.success("Đã xác nhận đội này bỏ giải !");
      }

      setShowCheckInModal(false);

      // Sử dụng data trực tiếp từ response
      setSelectedTeam(updatedTeam);

      // Force reload teams list trong hook
      await loadTeams(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể thực hiện thao tác");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportPlayerFromCheckIn = (userId: number, userName: string) => {
    if (!checkInTeamFromMatch) return;

    // Open ban modal with player info
    openBanModal(userId, userName);
  };

  // Filter out bye matches
  const activeMatches = matches.filter(match => !match.isBye);

  // Group matches by roundName (để gộp các trận cùng vòng)
  const groupedMatches = activeMatches.reduce((acc, match) => {
    const roundKey = match.roundName;
    if (!acc[roundKey]) {
      acc[roundKey] = [];
    }
    acc[roundKey].push(match);
    return acc;
  }, {} as Record<string, RefereeMatch[]>);

  // Sort rounds by bracketRoundId (descending - giữ nguyên thứ tự hiện tại)
  // Lấy bracketRoundId của trận đầu tiên trong mỗi vòng để sort
  const sortedRounds = Object.keys(groupedMatches).sort((a, b) => {
    const matchesA = groupedMatches[a];
    const matchesB = groupedMatches[b];
    const idA = matchesA[0]?.bracketRoundId || 0;
    const idB = matchesB[0]?.bracketRoundId || 0;
    return idB - idA;
  });

  // Sort matches within each round by matchId
  sortedRounds.forEach(round => {
    groupedMatches[round].sort((a, b) => {
      // Sắp xếp theo matchId từ bé đến lớn
      return a.matchId - b.matchId;
    });
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-surface via-brand-surface-soft to-brand-surface p-6">
      {/* Content */}
      {activePage === "matches" ? (
        // MATCHES TAB
        matches.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 text-center border border-gray-200 dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-300 text-lg">
              Bạn chưa được phân công trận đấu nào
            </p>
          </div>
        ) : (
          <div>
            {/* Tournament Title - Centered at top */}
            {matches.length > 0 && (
              <div className="text-center mb-8 bg-gradient-to-r from-brand-accent/10 via-brand-accent/5 to-brand-accent/10 rounded-theme p-6 border border-brand-accent/20">
                <h1 className="text-5xl font-bold bg-gradient-to-r from-brand-accent via-purple-500 to-brand-accent bg-clip-text text-transparent">
                  Giải đấu: {matches[0].tournamentTitle}
                </h1>
              </div>
            )}

            <div className="overflow-x-auto">
              {/* Schedule Layout: Vòng ngang, trận dọc */}
              <div className="inline-flex gap-4 min-w-full pb-4">{sortedRounds.map((roundKey, roundIndex) => {
                const round = groupedMatches[roundKey];
                const firstMatch = round[0];
                return (
                <div key={roundKey} className="flex-shrink-0" style={{ minWidth: '200px', maxWidth: '250px' }}>
                  {/* Round Header - Header cố định */}
                  <div className="sticky top-0 bg-gradient-to-br from-brand-accent via-purple-600 to-brand-accent z-10 pb-3 pt-2 mb-3 rounded-theme shadow-theme-lg">
                    <h2 className="text-base font-bold text-white text-center">
                      {translateRound(firstMatch.roundName)}
                    </h2>
                    <p className="text-xs text-white/80 text-center">
                      {round.length} trận
                    </p>
                  </div>

                  {/* Matches - Xếp dọc */}
                  <div className="space-y-2">
                    {round.map((match) => (
                      <div key={match.matchId} data-match-id={match.matchId}>
                        <MatchCard
                          match={match}
                          onClick={() => handleMatchClick(match)}
                          onMatchStarted={loadMatches}
                          onViewTeam={handleViewTeamFromMatch}
                          isHighlighted={highlightMatchId === String(match.matchId)}
                        />
                      </div>
                    ))}
                  </div>

                  {/* Vertical separator between rounds (except last one) */}
                  {roundIndex < sortedRounds.length - 1 && (
                    <div className="absolute top-0 right-0 h-full border-r-2 border-dashed border-gray-300 dark:border-gray-600"></div>
                  )}
                </div>
              );
              })}
            </div>
            </div>
          </div>
        )
      ) : (
        // CHECK-IN TAB
        selectedTeam ? (
          // Team Members List
          <div>
            <button
              onClick={handleBackToTeams}
              className="flex items-center gap-2 px-4 py-2 bg-brand-surface border border-brand-border rounded-theme hover:bg-brand-surface-soft hover:border-brand-accent transition-all mb-4 text-brand-text-main font-medium shadow-theme-sm"
            >
              <ArrowBackIcon />
              <span>Quay lại danh sách đội</span>
            </button>

            <div className="bg-gradient-to-br from-brand-surface to-brand-surface-soft rounded-theme shadow-theme-xl p-6 border-2 border-brand-accent/30 mb-6">
              <div className="flex items-start justify-between gap-6">
                <div className="flex items-center gap-4">
                  {selectedTeam.teamLogo && (
                    <img
                      src={selectedTeam.teamLogo}
                      alt={selectedTeam.teamName}
                      className="w-24 h-24 rounded-full object-cover border-4 border-brand-accent shadow-theme-lg ring-4 ring-brand-accent/20"
                    />
                  )}
                  <div>
                    <h2 className="text-3xl font-bold text-brand-text-main">{selectedTeam.teamName}</h2>
                    <p className="text-brand-text-muted mt-2 text-lg">{selectedTeam.tournamentTitle}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="px-3 py-1 bg-brand-accent/10 text-brand-accent rounded-full text-sm font-semibold border border-brand-accent/30">
                        {selectedTeam.memberCount} thành viên
                      </span>
                    </div>
                  </div>
                </div>

                {/* Check-in Status and Actions */}
                <div className="flex flex-col items-end gap-3">
                  {(!selectedTeam.checkInStatus || selectedTeam.checkInStatus === "PENDING") ? (
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleOpenCheckInModal("checkin")}
                        className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-600 to-green-500 text-white rounded-theme hover:from-green-700 hover:to-green-600 transition-all font-bold shadow-theme-lg hover:shadow-theme-xl transform hover:scale-105"
                      >
                        <CheckCircleIcon />
                        Xác nhận Check-in
                      </button>
                      <button
                        onClick={() => handleOpenCheckInModal("disqualify")}
                        className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-red-600 to-red-500 text-white rounded-theme hover:from-red-700 hover:to-red-600 transition-all font-bold shadow-theme-lg hover:shadow-theme-xl transform hover:scale-105"
                      >
                        <CancelIcon />
                        Bỏ giải
                      </button>
                    </div>
                  ) : selectedTeam.checkInStatus === "CHECKED_IN" ? (
                    <div className="flex items-start gap-3 px-5 py-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-800/20 border-2 border-green-500 rounded-theme shadow-theme-md">
                      <CheckCircleIcon className="text-green-600 text-3xl" />
                      <div>
                        <span className="text-green-700 dark:text-green-300 font-bold text-lg block">Đã check-in</span>
                        {selectedTeam.checkInTime && (
                          <p className="text-sm text-green-600 dark:text-green-400 mt-1 font-medium">
                            {new Date(selectedTeam.checkInTime).toLocaleString("vi-VN")}
                          </p>
                        )}
                        {selectedTeam.checkInByName && (
                          <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                            Bởi: {selectedTeam.checkInByName}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : selectedTeam.checkInStatus === "DISQUALIFIED" ? (
                    <div className="flex items-start gap-3 px-5 py-4 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/30 dark:to-red-800/20 border-2 border-red-500 rounded-theme shadow-theme-md">
                      <CancelIcon className="text-red-600 text-3xl" />
                      <div>
                        <span className="text-red-700 dark:text-red-300 font-bold text-lg block">Đã bỏ giải</span>
                        {selectedTeam.disqualifyReason && (
                          <p className="text-sm text-red-600 dark:text-red-400 mt-1 font-medium">
                            Lý do: {selectedTeam.disqualifyReason}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {members.map((member) => (
                <MemberCard
                  key={member.rosterId}
                  member={member}
                  onBanClick={openBanModal}
                  onImageClick={openImageModal}
                />
              ))}
            </div>
          </div>
        ) : (
          // Teams List
          <div>
            {/* Current Date Display */}
            <div className="mb-6 bg-gradient-to-r from-brand-accent via-purple-600 to-brand-accent rounded-theme p-4 shadow-theme-xl border-2 border-brand-accent/50">
              <div className="text-center">
                <span className="text-lg font-semibold text-white/90">Hôm nay: </span>
                <span className="text-2xl font-bold text-white">
                  {new Date(selectedDate + 'T00:00:00').toLocaleDateString('vi-VN', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </span>
              </div>
            </div>

            {teams.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 text-center border border-gray-200 dark:border-gray-700">
                <p className="text-gray-600 dark:text-gray-300 text-lg">
                  Không có đội nào có trận đấu trong ngày {new Date(selectedDate + 'T00:00:00').toLocaleDateString('vi-VN')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {teams.map((team) => (
                  <TeamCard key={team.registrationId} team={team} onClick={handleTeamClick} />
                ))}
              </div>
            )}
          </div>
        )
      )}

      {/* Modals */}
      <ImageModal imageModal={imageModal} onClose={closeImageModal} />
      <BanModal
        banModal={banModal}
        onClose={closeBanModal}
        onReasonChange={handleBanReasonChange}
        onFileChange={handleEvidenceFileChange}
        onSubmit={handleBanSubmit}
      />
      {selectedMatch && (
        <MatchDetailModal
          match={selectedMatch}
          isOpen={showMatchModal}
          onClose={handleCloseMatchModal}
          onSuccess={handleMatchSuccess}
        />
      )}

      {/* Check-in Confirmation Modal */}
      {showCheckInModal && selectedTeam && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-brand-surface to-brand-surface-soft rounded-theme shadow-2xl p-8 max-w-md w-full border-2 border-brand-accent/30">
            <h2 className="text-2xl font-bold mb-6 text-brand-text-main">
              {checkInAction === "checkin" ? "Xác nhận Check-in" : "Xác nhận Bỏ giải"}
            </h2>

            <div className="mb-4 space-y-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Đội:</strong> {selectedTeam.teamName}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Giải đấu:</strong> {selectedTeam.tournamentTitle}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Số thành viên:</strong> {selectedTeam.memberCount}
              </p>
            </div>

            {checkInAction === "disqualify" && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Lý do bỏ giải <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={disqualifyReason}
                  onChange={(e) => setDisqualifyReason(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Ví dụ: Quá thời gian check-in, thiếu thành viên..."
                />
              </div>
            )}

            <div
              className={`p-3 rounded-lg mb-4 ${
                checkInAction === "checkin"
                  ? "bg-green-50 dark:bg-green-900/20"
                  : "bg-red-50 dark:bg-red-900/20"
              }`}
            >
              <p
                className={`text-sm font-medium ${
                  checkInAction === "checkin"
                    ? "text-green-800 dark:text-green-200"
                    : "text-red-800 dark:text-red-200"
                }`}
              >
                {checkInAction === "checkin"
                  ? "Đội này sẽ được check-in và có thể tham gia giải đấu"
                  : "Đội này sẽ bị loại khỏi giải đấu"}
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowCheckInModal(false)}
                disabled={submitting}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
              >
                Hủy
              </button>
              <button
                onClick={handleCheckInSubmit}
                disabled={submitting}
                className={`px-4 py-2 text-white rounded-lg flex items-center gap-2 ${
                  checkInAction === "checkin"
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-red-600 hover:bg-red-700"
                } ${submitting ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {submitting && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Team Check-in Modal from Match Card */}
      {checkInTeamFromMatch && (
        <TeamCheckInModal
          isOpen={showCheckInFromMatchModal}
          onClose={() => {
            setShowCheckInFromMatchModal(false);
            setCheckInTeamFromMatch(null);
            setCheckInMembersFromMatch([]);
          }}
          registrationId={checkInTeamFromMatch.registrationId}
          teamName={checkInTeamFromMatch.teamName}
          members={checkInMembersFromMatch}
          loading={loadingCheckInMembers}
          onSuccess={async () => {
            await loadMatches();
            await loadTeams();
          }}
          onReportPlayer={handleReportPlayerFromCheckIn}
          checkInStatus={checkInTeamFromMatch.checkInStatus}
          checkInBy={checkInTeamFromMatch.checkInBy}
          checkInTime={checkInTeamFromMatch.checkInTime}
        />
      )}
    </div>
  );
};

export default RefereeWork;
