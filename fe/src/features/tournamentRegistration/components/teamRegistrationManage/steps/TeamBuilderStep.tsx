import { useState, useEffect, useCallback, useRef, memo } from "react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import {
  FiInfo,
  FiRefreshCw,
  FiFolder,
  FiShield,
  FiPlusCircle,
  FiEdit3,
  FiUsers,
  FiSend,
  FiLock,
  FiCheckCircle,
  FiLoader,
  FiX,
  FiAlertTriangle,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import { GiCrown } from "react-icons/gi";
import teamService from "../../../services/teamService";
import tournamentRegistrationService from "../../../services/tournamentRegistrationService";
import userService from "../../../../user/services/userService";
import { TeamDetailDTO } from "../../../../../types/registration";
import InviteMemberModal from "../modals/InviteMemberModal";
import MyTeamsModal from "../modals/MyTeamsModal";
import EditTeamModal from "../modals/EditTeamModal";
import ChangeTeamNameModal from "../../ChangeTeamNameModal";
import IneligibleMembersWarning from "../../IneligibleMembersWarning";
import RecruitmentSettings from "../modals/common/RecruitmentSettings";

interface Props {
  tournamentId: number;
  teamId: number | null;
  setTeamId: (id: number | null) => void;
  initialMode: "NEW" | "EXISTING";
  onNext: (registrationId: number) => void;
  onBack: () => void;
  userId?: number;
}

interface MemberEligibility {
  userId: number;
  isEligible: boolean;
  ineligibleReason?: string;
}

interface MemberInvitation {
  userId: number;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED" | null;
}

function TeamBuilderStepComponent({
  tournamentId,
  teamId,
  setTeamId,
  initialMode,
  onNext,
  onBack,
  userId,
}: Props) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"NEW" | "EXISTING">(initialMode);
  const [teamName, setTeamName] = useState(
    initialMode === "NEW" ? "SUPER TEAM" : ""
  );
  const [teamData, setTeamData] = useState<TeamDetailDTO | null>(null);
  const [isRecruiting, setIsRecruiting] = useState(false);

  // Modals
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showMyTeamsModal, setShowMyTeamsModal] = useState(false);
  const [showEditTeamModal, setShowEditTeamModal] = useState(false);
  const [activeSlotRole, setActiveSlotRole] = useState<string | null>(null);
  const [showChangeNameModal, setShowChangeNameModal] = useState(false);
  const [showIneligibleWarning, setShowIneligibleWarning] = useState(false);
  const [customTeamName, setCustomTeamName] = useState<string | undefined>(undefined);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isCheckingEligibility, setIsCheckingEligibility] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Data Maps
  const [eligibilityMap, setEligibilityMap] = useState<
    Record<number, MemberEligibility>
  >({});
  const [invitationMap, setInvitationMap] = useState<
    Record<number, MemberInvitation>
  >({});
  const [expandedReasons, setExpandedReasons] = useState<
    Record<number, boolean>
  >({});

  // Polling control (pause when tab hidden)
  const pollingActiveRef = useRef(true);

  // Store fetch functions in refs to avoid dependency issues
  const fetchInvitationsRef = useRef<((id: number) => Promise<void>) | null>(null);
  const fetchTeamDataRef = useRef<((id: number) => Promise<void>) | null>(null);
  const fetchEligibilityRef = useRef<((id: number) => Promise<void>) | null>(null);

  // Shallow equality to prevent redundant state updates/renders
  const shallowEqual = (a: any, b: any) => {
    if (a === b) return true;
    if (!a || !b) return false;
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    if (aKeys.length !== bKeys.length) return false;
    for (const k of aKeys) {
      if (a[k] !== b[k]) return false;
    }
    return true;
  };

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: "DANGER" | "INFO";
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
    type: "INFO",
  });

  type Member = {
    id?: number;
    userId?: number;
    userName?: string;
    name?: string;
    userAvatar?: string;
    role?: 'LEADER' | 'OFFICIAL' | 'RESERVE' | string;
    [key: string]: any;
  };

  // Fetch eligibility
  const fetchEligibility = useCallback(async (id: number) => {
    setIsCheckingEligibility(true);
    try {
      const res = await tournamentRegistrationService.checkTeamMemberEligibility(id, tournamentId);

      const members = res?.data?.members ?? [];

      if (members.length > 0) {
        const map: Record<number, MemberEligibility> = {};
        members.forEach((item: any) => {
          map[item.userId] = {
            userId: item.userId,
            isEligible: item.isEligible,
            ineligibleReason: item.ineligibleReason,
          };
        });
        setEligibilityMap((prev) => (shallowEqual(prev, map) ? prev : map));
      } else {
        setEligibilityMap((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      }
    } catch (err) {
      console.error("Error fetching eligibility:", err);
    } finally {
      setIsCheckingEligibility(false);
    }
  }, [tournamentId]);

  // Store in ref after definition
  fetchEligibilityRef.current = fetchEligibility;

  // Fetch invitations
  const fetchInvitations = useCallback(async (id: number) => {
    try {
      const res = await userService.getTournamentInvitations(id, tournamentId);
      const data = res?.data?.data ?? [];
      const map: Record<number, MemberInvitation> = {};
      data.forEach((item: any) => {
        map[item.userId] = {
          userId: item.userId,
          status: item.status,
        };
      });
      setInvitationMap((prev) => (shallowEqual(prev, map) ? prev : map));
    } catch (err) {
    }
  }, [tournamentId]);

  // Store in ref after definition
  fetchInvitationsRef.current = fetchInvitations;

  // Fetch team detail and related info
  const fetchTeamData = useCallback(async (id: number) => {
    try {
      const res = await teamService.getTeamDetails(id, tournamentId);
      const payload = res?.data?.data ?? res?.data ?? null;
      if (payload) {
        setTeamData(payload);
        if (payload.name) setTeamName(payload.name);
        setIsRecruiting(!!payload.isRecruiting);
        console.log('🔄 fetchTeamData - Updated isRecruiting:', !!payload.isRecruiting);
      }
    } catch (err) {
      toast.error('Không thể tải thông tin đội');
    }
  }, [tournamentId]);

  // Store in ref after definition
  fetchTeamDataRef.current = fetchTeamData;

  // Auto-refresh invitations and team data every 5 seconds for realtime updates (pause when tab hidden)
  useEffect(() => {
    if (!teamId) return;

    // Initial fetch
    fetchInvitations(teamId);
    fetchTeamData(teamId);
    fetchEligibility(teamId);

    // Polling for updates
    let intervalId: any = null;
    const startPolling = () => {
      if (intervalId) return;
      intervalId = setInterval(() => {
        if (!pollingActiveRef.current) return;
        if (fetchInvitationsRef.current) fetchInvitationsRef.current(teamId);
        if (fetchTeamDataRef.current) fetchTeamDataRef.current(teamId);
        if (fetchEligibilityRef.current) fetchEligibilityRef.current(teamId);
      }, 7000);
    };
    const stopPolling = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const onVisibility = () => {
      pollingActiveRef.current = !document.hidden;
      if (document.hidden) {
        stopPolling();
      } else {
        startPolling();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    startPolling();

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stopPolling();
    };
  }, [teamId, tournamentId]); // Only teamId and tournamentId, no callback functions

  useEffect(() => {
    console.log('🔄 TeamBuilderStep useEffect triggered. TeamID:', teamId, 'Mode:', mode);
    if (teamId) {
      // Save teamId to localStorage for persistence (with userId to prevent cross-user data)
      if (userId) {
        localStorage.setItem(`lastTeamId_tournament_${tournamentId}_user_${userId}`, teamId.toString());
      }

      // Don't fetch here - let the WebSocket/polling useEffect handle it
      if (mode !== 'EXISTING') setMode('EXISTING');
    } else {
      // Try to load last teamId from localStorage (only for current user)
      if (userId) {
        const savedTeamId = localStorage.getItem(`lastTeamId_tournament_${tournamentId}_user_${userId}`);
        if (savedTeamId && mode === 'NEW') {
          setTeamId(Number(savedTeamId));
        }
      } else {
        setTeamData(null);
        setIsRecruiting(false);
        if (mode === 'EXISTING') setMode('NEW');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId]);

  // Helper to create team
  const createTeam = async (onSuccess?: (newTeamId: number) => void) => {
    const trimmedName = teamName.trim();
    if (!trimmedName) {
      toast.error('Vui lòng nhập tên đội');
      return;
    }
    try {
      const response = await teamService.createTeam({ name: trimmedName });
      const newTeam = response?.data?.data ?? response?.data ?? null;
      const id = newTeam?.id ?? null;
      if (id) {
        setTeamId(id);
        setTeamData(newTeam);
        setTeamName(trimmedName); // Update local state with trimmed name
        toast.success('Đã tạo đội thành công!');
        if (onSuccess) onSuccess(id);
      } else {
        toast.error('Không thể tạo đội');
      }
    } catch (err) {
      console.error('create team error', err);
      toast.error('Không thể tạo đội');
    }
  };

  // Lazy create draft team on input blur
  const handleNameBlur = async () => {
    if (mode === 'NEW' && !teamId && teamName.trim()) {
       setConfirmModal({
            isOpen: true,
            title: 'Xây Dựng Đội Mới',
            message: `Bạn chưa có đội. Hệ thống sẽ tạo đội mới với tên "${teamName.trim()} để bạn xây dựng đội hình bạn mong muốn". Bạn có muốn tiếp tục?`,
            type: 'INFO',
            onConfirm: () => createTeam()
        });
    }
  };

  const handleSelectExistingTeam = (selectedTeamId: number) => {
    setTeamId(selectedTeamId);
    setMode('EXISTING');
    setShowMyTeamsModal(false);
  };

  const handleResetNew = async () => {
    if (isRecruiting && teamId) {
      try {
        await tournamentRegistrationService.toggleRecruitingStatus(tournamentId, teamId, { isRecruiting: false });
        setIsRecruiting(false);
      } catch (err) {
        console.error('Failed to turn off recruitment', err);
      }
    }
    // Clear localStorage when explicitly resetting
    if (userId) {
      localStorage.removeItem(`lastTeamId_tournament_${tournamentId}_user_${userId}`);
    }

    setTeamId(null);
    setTeamData(null);
    setTeamName('Đội mới');
    setMode('NEW');
    toast.info('Đã chuyển về chế độ tạo mới');
  };

  const handleOpenInvite = (roleKey: string) => {
    if (!teamId) {
        setConfirmModal({
            isOpen: true,
            title: 'Tạo Đội Mới',
            message: `Bạn chưa có đội. Hệ thống sẽ tạo đội mới với tên "${teamName}" để bạn có thể mời thành viên. Bạn có muốn tiếp tục?`,
            type: 'INFO',
            onConfirm: () => createTeam(() => {
                setActiveSlotRole(roleKey);
                setShowInviteModal(true);
            })
        });
    } else {
      setActiveSlotRole(roleKey);
      setShowInviteModal(true);
    }
  };

  const handleInviteSuccess = () => {
    if (teamId) fetchTeamData(teamId);
  };

  const handleManualRefresh = async () => {
    if (!teamId) return;

    setIsRefreshing(true);

    try {
      await Promise.all([
        fetchTeamData(teamId),
        fetchInvitations(teamId),
        fetchEligibility(teamId)
      ]);
    } catch (err) {
      console.error('Manual refresh error:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleRemoveMember = (memberId: number) => {
    if (!teamId) return;
    setConfirmModal({
        isOpen: true,
        title: 'Xóa Thành Viên',
        message: 'Bạn có chắc chắn muốn xóa thành viên này khỏi đội?',
        type: 'DANGER',
        onConfirm: async () => {
            try {
                await teamService.removeMember(teamId, memberId);
                await fetchTeamData(teamId);
                toast.success('Đã xóa thành viên');
            } catch (err) {
                console.error('Failed to remove member', err);
                toast.error('Không thể xóa thành viên');
            }
        }
    });
  };



  const handleEditTeam = () => {
      if (!teamId) {
          setConfirmModal({
            isOpen: true,
            title: 'Tạo Đội Mới',
            message: `Bạn cần tạo đội trước khi chỉnh sửa. Hệ thống sẽ tạo đội mới với tên "${teamName}". Bạn có muốn tiếp tục?`,
            type: 'INFO',
            onConfirm: () => createTeam(() => {
                setShowEditTeamModal(true);
            })
        });
      } else {
          setShowEditTeamModal(true);
      }
  };

  const handleSendTournamentInvite = async (userId: number) => {
      if (!teamId) return;
      // Check if member is eligible
      const isEligible = eligibilityMap[userId]?.isEligible === true;
      if (!isEligible) {
          toast.error('Không thể gửi lời mời cho thành viên không hợp lệ');
          return;
      }
      try {
          await userService.createTournamentInvitation(teamId, userId, tournamentId);
          toast.success('Đã gửi lời mời tham gia giải đấu');
          fetchInvitations(teamId);
      } catch (err: any) {
          toast.error(err?.response?.data?.message || 'Gửi lời mời thất bại');
      }
  };

  const handleUpdateRole = async (memberId: number, newRole: 'OFFICIAL' | 'RESERVE') => {
      if (!teamId) return;
      try {
          await teamService.updateMemberRole(teamId, memberId, newRole);
          toast.success('Đã cập nhật vai trò');
          fetchTeamData(teamId);
      } catch (err: any) {
          toast.error(err?.response?.data?.message || 'Cập nhật vai trò thất bại');
      }
  };

  const handleTransferLeadership = async (memberId: number, memberName: string) => {
      if (!teamId) return;
      setConfirmModal({
          isOpen: true,
          title: 'Chuyển Quyền Đội Trưởng',
          message: `Bạn có chắc chắn muốn chuyển quyền đội trưởng cho "${memberName}"? Sau khi chuyển quyền, bạn sẽ quay lại trang chi tiết giải đấu.`,
          type: 'INFO',
          onConfirm: async () => {
              try {
                  await teamService.transferLeadership(teamId, memberId);
                  toast.success(`Đã chuyển quyền đội trưởng cho ${memberName}`);
                  // Navigate back to tournament detail page
                  navigate(`/tournaments/${tournamentId}`);
              } catch (err: any) {
                  toast.error(err?.response?.data?.message || 'Chuyển quyền thất bại');
              }
          }
      });
  };

  const handleSendBulkInvites = async () => {
    if (!teamId) {
         setConfirmModal({
            isOpen: true,
            title: 'Tạo Đội Mới',
            message: `Bạn cần tạo đội trước khi gửi lời mời hàng loạt. Hệ thống sẽ tạo đội mới với tên "${teamName}". Bạn có muốn tiếp tục?`,
            type: 'INFO',
            onConfirm: () => createTeam(async (id) => {
                 await sendInvitesToAll(id);
            })
        });
        return;
    }
    await sendInvitesToAll(teamId);
  };

  const sendInvitesToAll = async (currentTeamId: number) => {
      const membersToInvite = members.filter(m => {
          const userId = m.userId ?? m.id;
          const status = invitationMap[userId]?.status;
          const isEligible = eligibilityMap[userId]?.isEligible === true;
          // Only send invites to eligible members who haven't been invited or have rejected/expired invites
          return isEligible && (!status || status === 'REJECTED' || status === 'EXPIRED');
      });

      if (membersToInvite.length === 0) {
          toast.info('Tất cả thành viên hợp lệ đã được mời hoặc đã tham gia.');
          return;
      }

      try {
          await Promise.all(membersToInvite.map(m =>
              userService.createTournamentInvitation(currentTeamId, m.userId ?? m.id, tournamentId)
          ));
          toast.success(`Đã gửi lời mời cho ${membersToInvite.length} thành viên hợp lệ!`);
          fetchInvitations(currentTeamId);
      } catch (err: any) {
          console.error('send bulk invites error', err);
          toast.error('Gửi lời mời thất bại. Vui lòng thử lại.');
      }
  };

  const executeRegistration = async (finalName: string) => {
      setIsRegistering(true);
      try {
        const response = await tournamentRegistrationService.registerForTeam({
            tournamentId,
            teamId,
            customTeamName: finalName
        });

        const registrationData = response.data?.data || response.data;
        const registrationId = registrationData?.id || registrationData?.registrationId;

        if (registrationId) {
          onNext(registrationId);
        } else {
          toast.error("Không thể tạo đơn đăng ký");
        }
      } catch (err: any) {
        console.error('create registration error', err);
        toast.error(err?.response?.data?.message || 'Không thể tạo đơn đăng ký');
      } finally {
          setIsRegistering(false);
      }
  };

  const handleConfirmNewName = (newName: string) => {
      setCustomTeamName(newName);
      setShowChangeNameModal(false);

      // Re-check ineligible after name change
      const ineligibleMembers = members.filter(m => {
          const userId = m.userId ?? m.id;
          return eligibilityMap[userId]?.isEligible === false;
      });

      if (ineligibleMembers.length > 0) {
          setShowIneligibleWarning(true);
      } else {
          executeRegistration(newName);
      }
  };

  const handleNext = async () => {
    if (!teamId) return;

    if (eligibleCount < 5) {
        toast.error("Đội cần ít nhất 5 thành viên hợp lệ để đăng ký.");
        return;
    }

    // Check for pending invitations
    const pendingInvitations = members.filter(m => {
        const userId = m.userId ?? m.id;
        const invitation = invitationMap[userId];
        return invitation?.status === 'PENDING';
    });

    // Check for ineligible members
    const ineligibleMembers = members.filter(m => {
        const userId = m.userId ?? m.id;
        return eligibilityMap[userId]?.isEligible === false;
    });

    // If both issues exist, show comprehensive modal
    if (pendingInvitations.length > 0 && ineligibleMembers.length > 0) {
        const issuesList = [
            `• ${pendingInvitations.length} lời mời xác nhận tham gia đang chờ phản hồi (sẽ được hủy tự động)`,
            `• ${ineligibleMembers.length} thành viên không đủ điều kiện (sẽ không được đưa vào danh sách đăng ký)`
        ].join('\n');

        setConfirmModal({
            isOpen: true,
            title: 'Vấn Đề Cần Xử Lý',
            message: `Hệ thống phát hiện các vấn đề sau:\n\n${issuesList}\n\nBạn có muốn tiếp tục tạo đơn đăng ký không?`,
            type: 'INFO',
            onConfirm: async () => {
                await handleIssuesAndProceed(pendingInvitations);
            }
        });
        return;
    }

    // If only pending invitations exist
    if (pendingInvitations.length > 0) {
        setConfirmModal({
            isOpen: true,
            title: 'Lời Mời Đang Chờ Xác Nhận',
            message: `Bạn có ${pendingInvitations.length} lời mời xác nhận tham gia giải đấu đang chờ phản hồi. Hệ thống sẽ tự động hủy các lời mời này. Bạn có muốn tiếp tục tạo đơn đăng ký không?`,
            type: 'INFO',
            onConfirm: async () => {
                await handleIssuesAndProceed(pendingInvitations);
            }
        });
        return;
    }

    // If only ineligible members exist
    if (ineligibleMembers.length > 0) {
        setShowIneligibleWarning(true);
        return;
    }

    // No issues, proceed with name check
    proceedWithNameCheck();
  };

  const handleIssuesAndProceed = async (pendingInvitations: any[]) => {
    if (!teamId) return;

    // Cancel all pending invitations if any
    if (pendingInvitations.length > 0) {
        try {
            // Call the API once to cancel all pending invitations for this team and tournament
            await userService.cancelTournamentInvitation(teamId, tournamentId);
            toast.success(`Đã hủy ${pendingInvitations.length} lời mời đang chờ`);
            // Refresh invitation status
            await fetchInvitations(teamId);
        } catch (err: any) {
            console.error('Cancel invitations error', err);
            toast.error('Không thể hủy lời mời. Vui lòng thử lại.');
            return;
        }
    }

    // Proceed with name check
    proceedWithNameCheck();
  };

  const proceedWithNameCheck = async () => {
    if (!teamId) return;

    // Check name availability
    try {
        const nameToCheck = customTeamName || teamName;
        const checkResponse = await tournamentRegistrationService.checkTeamNameInTournament(tournamentId, nameToCheck);

        if (checkResponse.code === 200 && !checkResponse.data) {
            setShowChangeNameModal(true);
            return;
        }

        // Execute registration directly (ineligible members already handled)
        executeRegistration(nameToCheck);

    } catch (err) {
        console.error('Check name error', err);
        toast.error('Không thể kiểm tra tên đội');
    }
  };

  const members: any[] = teamData?.members ?? [];


  const eligibleCount = members.filter(m => {
      const userId = m.userId ?? m.id;
      const inv = invitationMap[userId];
      return inv?.status === 'ACCEPTED' && eligibilityMap[userId]?.isEligible === true;
  }).length;

  const toggleReason = (userId: number) => {
      setExpandedReasons(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  // Categorize members
  const leader = members.find(m => m.role === 'LEADER');
  const officials = members.filter(m => m.role === 'OFFICIAL');
  const reserves = members.filter(m => m.role === 'RESERVE');

  // Merged Main Roster: Leader + Officials (Total 5 slots)
  const mainRoster: Member[] = [];
  if (leader) mainRoster.push(leader);
  officials.forEach(m => mainRoster.push(m));

  const renderMemberCard = (member: any, roleKey: string, _index: number) => {
    const userId = member.userId ?? member.id;
    const eligibility = eligibilityMap[userId];
    const invitation = invitationMap[userId];
    const isEligible = eligibility?.isEligible === true;
    const isExpanded = expandedReasons[userId];
    const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
      member.userName ?? member.name ?? ""
    )}`;
    const isLeader = roleKey === "LEADER";


    return (
      <div
        key={userId}
        className={`group relative flex flex-col p-2 border rounded transition-all bg-[#0b1426]/40 hover:bg-[#1e282d] hover:shadow-[0_0_10px_rgba(200,170,110,0.15)] overflow-hidden ${
          isCheckingEligibility
            ? "border-slate-700"
            : isEligible
              ? "border-green-500/30 hover:border-[#c8aa6e]"
              : "border-red-500/50 bg-red-900/5"
        }`}
      >
        {/* Hover Glow */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#c8aa6e]/0 via-[#c8aa6e]/5 to-[#c8aa6e]/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none"></div>

        <div className="flex items-center gap-3 relative z-10">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            <img
              src={
                member.userAvatar ??
                member.avatar ??
                member.user?.avatar ??
                member.user?.avatarUrl ??
                fallbackAvatar
              }
              alt={member.userName}
              className={`w-10 h-10 rounded-full border-2 bg-[#010a13] object-cover ${
                isCheckingEligibility
                  ? "border-slate-700"
                  : isEligible
                    ? "border-green-500/30 group-hover:border-[#c8aa6e]"
                    : "border-red-500"
              }`}
            />

            {isLeader && (
              <div className="absolute -top-1 -left-1 text-yellow-500 drop-shadow-md transform -rotate-12">
                <GiCrown className="w-4 h-4 fill-yellow-500" />
              </div>
            )}
            {!isCheckingEligibility && !isEligible && (
              <div className="absolute -bottom-1 -right-1 bg-red-500 text-white rounded-full p-0.5">
                <FiAlertTriangle className="w-2 h-2" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-xs font-bold truncate ${
                  isCheckingEligibility
                    ? "text-slate-400"
                    : isEligible
                      ? "text-slate-300 group-hover:text-[#c8aa6e]"
                      : "text-red-300"
                }`}
              >
                {member.userName ?? member.name}
              </span>
              {isLeader && (
                <span className="text-[8px] px-1 py-0.5 rounded bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 font-bold uppercase">
                  Đội Trưởng
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1">
              {/* Invitation Status */}
              <div className="flex items-center gap-1">
                {invitation?.status === "ACCEPTED" ? (
                  <span className="text-[9px] text-green-400 flex items-center gap-1">
                    <FiCheckCircle className="w-2.5 h-2.5" /> Đã xác nhận
                  </span>
                ) : invitation?.status === "PENDING" ? (
                  <span className="text-[9px] text-yellow-500 flex items-center gap-1">
                    <FiLoader className="w-2.5 h-2.5 animate-spin" /> Đang chờ
                  </span>
                ) : invitation?.status === "REJECTED" ? (
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] text-red-400 flex items-center gap-1">
                      <FiX className="w-2.5 h-2.5" /> Từ chối
                    </span>
                    <button
                      onClick={() => handleSendTournamentInvite(userId)}
                      className="text-[9px] text-blue-400 hover:text-blue-300 flex items-center gap-1 hover:underline"
                      title="Gửi lại"
                    >
                      <FiRefreshCw className="w-2.5 h-2.5" /> Gửi lại
                    </button>
                  </div>
                ) : invitation?.status === "EXPIRED" ? (
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] text-orange-400 flex items-center gap-1">
                      <FiAlertTriangle className="w-2.5 h-2.5" /> Hết hạn
                    </span>
                    <button
                      onClick={() => handleSendTournamentInvite(userId)}
                      className="text-[9px] text-blue-400 hover:text-blue-300 flex items-center gap-1 hover:underline"
                      title="Gửi lại"
                    >
                      <FiRefreshCw className="w-2.5 h-2.5" /> Gửi lại
                    </button>
                  </div>
                ) : isEligible ? (
                  <button
                    onClick={() => handleSendTournamentInvite(userId)}
                    className="text-[9px] text-blue-400 hover:text-blue-300 flex items-center gap-1 hover:underline"
                  >
                    <FiSend className="w-2.5 h-2.5" /> Gửi mời
                  </button>
                ) : (
                  <span className="text-[9px] text-red-400 flex items-center gap-1">
                    <FiAlertTriangle className="w-2.5 h-2.5" /> Không hợp lệ
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            {!isLeader && (
              <>
                <button
                  onClick={() =>
                    handleTransferLeadership(
                      userId,
                      member.userName ?? member.name
                    )
                  }
                  className="p-1 hover:bg-yellow-500/10 rounded text-slate-500 hover:text-yellow-400 transition-colors"
                  title="Chuyển quyền"
                >
                  <GiCrown className="w-3 h-3" />
                </button>
                {/* Only show role change button when team is not full (< 7 members) */}
                {members.length < 7 && (
                  <button
                    onClick={() =>
                      handleUpdateRole(
                        userId,
                        roleKey === "OFFICIAL" ? "RESERVE" : "OFFICIAL"
                      )
                    }
                    className="p-1 hover:bg-white/10 rounded text-slate-500 hover:text-white transition-colors text-[9px] font-bold uppercase"
                    title="Đổi vai trò"
                  >
                    {roleKey === "OFFICIAL" ? "Dự bị" : "Chính thức"}
                  </button>
                )}
              </>
            )}
            <button
              onClick={() => handleRemoveMember(userId)}
              className="p-1 hover:bg-red-500/10 rounded text-slate-500 hover:text-red-400 transition-colors"
            >
              <FiX className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Ineligible Reason */}
        {!isEligible && eligibility?.ineligibleReason && (
          <div className="mt-1 pt-1 border-t border-red-500/10 relative z-10">
            <button
              onClick={() => toggleReason(userId)}
              className="flex items-center gap-0.5 text-[9px] text-red-400 hover:text-red-300 font-medium w-full text-left"
            >
              {isExpanded ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
              Lý do: {isExpanded ? "" : "Chi tiết"}
            </button>
            {isExpanded && (
              <p className="text-[9px] text-red-300/80 mt-0.5 pl-3 italic">
                {eligibility.ineligibleReason}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderEmptySlot = (roleKey: string, label: string, index: number) => (
    <div
      key={`empty-${roleKey}-${index}`}
      onClick={() => handleOpenInvite(roleKey)}
      className="group relative flex items-center gap-3 p-2 border border-white/10 bg-[#0b1426]/40 rounded transition-all hover:shadow-[0_0_10px_rgba(200,170,110,0.15)] hover:border-[#c8aa6e] hover:bg-[#1e282d] overflow-hidden cursor-pointer opacity-60 hover:opacity-100"
    >
      <div className="w-10 h-10 rounded-full bg-slate-800/30 flex items-center justify-center border border-white/5 text-slate-600 group-hover:border-[#c8aa6e] group-hover:text-[#c8aa6e] transition-colors">
        <FiPlusCircle className="w-4 h-4" />
      </div>
      <div className="flex-1">
        <span className="text-xs font-medium text-slate-400 group-hover:text-[#c8aa6e] transition-colors">
          {label}
        </span>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col animate-fade-in h-full min-h-0 relative">
      {/* TOOLBAR */}
      <div className="flex items-center justify-between px-3 sm:px-4 py-1.5 bg-[#0b1426]/50 border-b border-white/5 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-slate-400 text-[10px] hidden sm:flex">
            <FiInfo className="w-3 h-3" />
            <span>Xây dựng đội hình.</span>
          </div>
        </div>
        <div className="flex gap-1">
          {mode === "EXISTING" && (
            <button
              onClick={handleResetNew}
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-slate-800 border border-slate-600 hover:border-white hover:text-white text-slate-300 rounded text-[9px] sm:text-[10px] font-bold uppercase tracking-wide transition-all"
            >
              <FiRefreshCw className="w-2.5 h-2.5" />{" "}
              <span className="hidden sm:inline">Xây Dựng Đội Mới</span>
            </button>
          )}

          <button
            onClick={() => setShowMyTeamsModal(true)}
            className="flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-[#1e2328] border border-[#c8aa6e] text-[#c8aa6e] hover:bg-[#c8aa6e] hover:text-[#010a13] rounded text-[9px] sm:text-[10px] font-bold uppercase tracking-wide transition-all group shadow-md shadow-[#c8aa6e]/10"
          >
            <FiFolder className="w-3 h-3" />
            <span className="hidden sm:inline">Xây dựng đội từ đội đã tạo</span>
            <span className="sm:hidden">Đội</span>
          </button>
        </div>
      </div>

      {/* MAIN */}
      <div className="p-2 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
        {/* LEFT: Team Info */}
        <div className="lg:col-span-4 flex flex-col items-center pt-0 space-y-2 lg:overflow-y-auto custom-scrollbar">
          <div
            className="relative group cursor-pointer"
            onClick={handleEditTeam}
          >
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-b from-[#1a2c4e] to-[#09101f] border-2 border-[#c8aa6e] flex items-center justify-center shadow-[0_0_20px_rgba(200,170,110,0.15)] relative overflow-hidden">
              {teamData?.logoUrl ? (
                <img
                  src={teamData.logoUrl}
                  alt="team logo"
                  className="w-full h-full object-cover"
                />
              ) : (
                <FiShield className="w-10 h-10 sm:w-12 sm:h-12 text-[#f0e6d2] drop-shadow-md" />
              )}
            </div>
            <div className="absolute bottom-0 right-0 bg-[#1e2328] p-1 rounded-full border border-[#c8aa6e] hover:bg-[#c8aa6e] group-hover:text-black transition-colors">
              <FiEdit3 className="w-2.5 h-2.5 text-[#f0e6d2] group-hover:text-[#09101f]" />
            </div>
          </div>

          <div className="w-full text-center space-y-1">
            {mode === "NEW" ? (
              <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wide bg-blue-500/10 text-blue-400 border border-blue-500/20 mb-0.5">
                <FiPlusCircle className="w-2.5 h-2.5" /> Mới
              </div>
            ) : (
              <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wide bg-green-500/10 text-green-400 border border-green-500/20 mb-0.5">
                <FiCheckCircle className="w-2.5 h-2.5" /> Đã tạo
              </div>
            )}

            <div className="relative group">
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                onBlur={handleNameBlur}
                disabled={mode === "EXISTING"}
                placeholder="Tên đội"
                className="w-full bg-transparent text-center text-lg sm:text-xl font-bold tracking-tight text-[#f0e6d2] focus:outline-none border-b border-white/10 focus:border-[#c8aa6e] pb-1 placeholder-slate-600 uppercase transition-all disabled:opacity-100 disabled:cursor-pointer"
                onClick={mode === "EXISTING" ? handleEditTeam : undefined}
              />
            </div>
          </div>

          <div className="w-full grid grid-cols-2 gap-2 mt-1">
            <div className="bg-[#131c2e] border border-blue-900/30 p-2 rounded text-center">
              <div className="text-[9px] text-slate-500 uppercase tracking-wide mb-0.5">
                Thành viên
              </div>
              <div className="text-base font-bold text-white">
                {members.length}/7
              </div>
            </div>
            <div className="bg-[#131c2e] border border-blue-900/30 p-2 rounded text-center">
              <div className="text-[9px] text-slate-500 uppercase tracking-wide mb-0.5">
                Sẵn sàng
              </div>
              <div
                className={`text-base font-bold ${
                  eligibleCount >= 5 ? "text-green-400" : "text-yellow-500"
                }`}
              >
                {eligibleCount}/5
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Roster List */}
        <div className="lg:col-span-8 flex flex-col h-full min-h-0">
          {mode === 'EXISTING' && (
            <div className="mb-2 p-1.5 bg-orange-900/20 border border-orange-500/30 rounded-lg flex items-start gap-2 animate-fade-in flex-shrink-0">
              <FiInfo className="w-3 h-3 text-orange-400 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-orange-300 font-bold text-[10px] uppercase">Chỉnh sửa</h4>
                <p className="text-[9px] text-orange-200/70 leading-relaxed mt-0.5">
                  Đang chỉnh đội <b>[ {teamName} ]</b>.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/5 pb-2 mb-2 flex-shrink-0 gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#f0e6d2] flex items-center gap-1 tracking-tight">
                <FiUsers className="w-3 h-3 text-[#c8aa6e]" /> Danh sách
              </h3>
              <p className="text-[9px] text-slate-500 mt-0.5">
                Cần 5 thành viên xác nhận.
              </p>
            </div>

            <div className="flex items-center gap-1 w-full sm:w-auto">
              <button
                onClick={handleManualRefresh}
                disabled={isRefreshing || !teamId}
                className={`px-2 py-1 text-white text-[9px] font-bold uppercase tracking-wide rounded transition-all flex items-center gap-1 shadow-md ${
                  isRefreshing || !teamId
                    ? 'bg-slate-600 cursor-not-allowed opacity-50'
                    : 'bg-slate-700 hover:bg-slate-600'
                }`}
              >
                <FiRefreshCw className={`w-2.5 h-2.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Làm mới</span>
              </button>

              <button
                onClick={handleSendBulkInvites}
                className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white text-[9px] font-bold uppercase tracking-wide rounded transition-all flex items-center gap-1 shadow-md"
              >
                <FiSend className="w-2.5 h-2.5" /> Gửi xác nhận
              </button>

              {teamId && (
                <RecruitmentSettings
                  tournamentId={tournamentId}
                  teamId={teamId}
                  initialIsRecruiting={isRecruiting}
                  initialPositions={teamData?.positionsNeeded || []}
                  initialDescription={teamData?.recruitmentMessage || ""}
                  onRefresh={async () => {
                    await fetchTeamData(teamId);
                    console.log('🔄 RecruitmentSettings onRefresh - isRecruiting should be updated');
                  }}
                />
              )}
            </div>
          </div>

          <div className="space-y-2 flex-1 overflow-y-auto custom-scrollbar pr-1 min-h-[250px] pb-20">
            {/* Main Roster Section (Leader + Officials) */}
            <div className="flex items-center gap-1 py-0.5">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-[#c8aa6e]/50 to-transparent" />
              <span className="text-[9px] font-bold text-[#c8aa6e] uppercase tracking-wide">
                Chính (5)
              </span>
              <div className="h-[1px] w-6 bg-[#c8aa6e]/50" />
            </div>

            {[0, 1, 2, 3, 4].map((i) => {
              const member = mainRoster[i];
              const role = member?.role === "LEADER" ? "LEADER" : "OFFICIAL";
              return member
                ? renderMemberCard(member, role, i)
                : renderEmptySlot("OFFICIAL", "Mời chính thức", i);
            })}

            {/* Reserve Section */}
            <div className="flex items-center gap-1 py-0.5 mt-3">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-slate-700 to-transparent" />
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wide">
                Dự bị (2)
              </span>
              <div className="h-[1px] w-6 bg-slate-700" />
            </div>
            {[0, 1].map((i) => {
              const member = reserves[i];
              return member
                ? renderMemberCard(member, "RESERVE", i)
                : renderEmptySlot("RESERVE", "Mời dự bị", i);
            })}
          </div>

          <footer className="sticky bottom-0 left-0 right-0 pt-3 border-t border-white/10 bg-[#0b1426]/95 backdrop-blur flex flex-col sm:flex-row gap-2 justify-between items-stretch sm:items-center mt-auto flex-shrink-0 z-10">
            <button
              onClick={onBack}
              className="flex items-center justify-center gap-1 px-4 py-2 bg-slate-800 border border-slate-600 hover:border-white hover:text-white text-slate-300 rounded text-[10px] font-bold uppercase tracking-wide transition-all"
            >
              Quay lại
            </button>

            <button
              onClick={handleNext}
              disabled={eligibleCount < 5 || isRegistering}
              className={`px-6 py-2 text-[9px] font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-1 shadow-none rounded ${
                eligibleCount >= 5
                  ? "bg-[#c8aa6e] text-[#010a13] border border-[#c8aa6e] hover:bg-white cursor-pointer shadow-[0_0_10px_rgba(200,170,110,0.4)]"
                  : "bg-[#1e282d] text-slate-500 border border-slate-700 cursor-not-allowed"
              }`}
            >
              {isRegistering ? (
                  <>
                    <FiLoader className="w-2.5 h-2.5 animate-spin" /> Xử lý...
                  </>
              ) : (
                  <>
                    <FiLock className="w-2.5 h-2.5" /> Tạo đơn
                  </>
              )}
            </button>
          </footer>
        </div>
      </div>

      {/* Modals */}
      {showInviteModal && teamId && (
        <InviteMemberModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          teamId={teamId!}
          tournamentId={tournamentId}
          onInviteSuccess={handleInviteSuccess}
          roleKey={activeSlotRole ?? undefined}
          members={members}
        />
      )}

      {showMyTeamsModal && (
        <MyTeamsModal
          isOpen={showMyTeamsModal}
          onClose={() => setShowMyTeamsModal(false)}
          onSelectTeam={handleSelectExistingTeam}
          tournamentId={tournamentId}
        />
      )}

      {showEditTeamModal && teamId && teamData && (
        <EditTeamModal
          isOpen={showEditTeamModal}
          onClose={() => setShowEditTeamModal(false)}
          teamId={teamId}
          currentName={teamData.name}
          currentLogo={teamData.logoUrl}
          onSuccess={() => fetchTeamData(teamId)}
        />
      )}

      {showChangeNameModal && (
        <ChangeTeamNameModal
          isOpen={showChangeNameModal}
          tournamentId={tournamentId}
          originalTeamName={customTeamName || teamName}
          teamLogo={teamData?.logoUrl}
          onConfirm={handleConfirmNewName}
          onCancel={() => setShowChangeNameModal(false)}
        />
      )}

      {showIneligibleWarning && (
        <IneligibleMembersWarning
          teamName={customTeamName || teamName}
          ineligibleMembers={members.filter(m => {
             const userId = m.userId ?? m.id;
             return eligibilityMap[userId]?.isEligible === false;
          }).map(m => ({
              userId: m.userId ?? m.id,
              name: m.userName ?? m.name,
              avatar: m.userAvatar,
              isEligible: false,
              ineligibleReason: eligibilityMap[m.userId ?? m.id]?.ineligibleReason
          }))}
          onBack={() => setShowIneligibleWarning(false)}
          onConfirm={() => {
              setShowIneligibleWarning(false);
              executeRegistration(customTeamName || teamName);
          }}
        />
      )}

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#010a13] border border-[#c8aa6e] p-4 max-w-xs w-full shadow-[0_0_20px_rgba(200,170,110,0.2)] relative">
            <div className="absolute -top-1 -left-1 w-2 h-2 border-t border-l border-[#c8aa6e]"></div>
            <div className="absolute -top-1 -right-1 w-2 h-2 border-t border-r border-[#c8aa6e]"></div>
            <div className="absolute -bottom-1 -left-1 w-2 h-2 border-b border-l border-[#c8aa6e]"></div>
            <div className="absolute -bottom-1 -right-1 w-2 h-2 border-b border-r border-[#c8aa6e]"></div>

            <h3
              className={`text-base font-bold uppercase tracking-wide mb-2 ${
                confirmModal.type === "DANGER"
                  ? "text-red-500"
                  : "text-[#c8aa6e]"
              }`}
            >
              {confirmModal.title}
            </h3>
            <p className="text-slate-300 text-xs mb-4 leading-relaxed">
              {confirmModal.message}
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() =>
                  setConfirmModal((prev) => ({ ...prev, isOpen: false }))
                }
                className="px-3 py-1.5 text-[10px] font-bold uppercase text-slate-400 hover:text-white transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal((prev) => ({ ...prev, isOpen: false }));
                }}
                className={`px-4 py-1.5 text-[10px] font-bold uppercase text-[#010a13] transition-all shadow-md hover:shadow-lg ${
                  confirmModal.type === "DANGER"
                    ? "bg-red-500 hover:bg-red-400 shadow-red-900/20"
                    : "bg-[#c8aa6e] hover:bg-[#f0e6d2] shadow-[#c8aa6e]/20"
                }`}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Memoize component to prevent unnecessary re-renders from parent
export default memo(TeamBuilderStepComponent, (prevProps, nextProps) => {
  // Only re-render if these props actually change
  return (
    prevProps.tournamentId === nextProps.tournamentId &&
    prevProps.teamId === nextProps.teamId &&
    prevProps.initialMode === nextProps.initialMode &&
    prevProps.userId === nextProps.userId
    // Skip comparing functions (onNext, onBack, setTeamId) as they should be stable
  );
});
