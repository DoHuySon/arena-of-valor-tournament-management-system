import { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { TeamMemberDTO, TournamentRosterDTO } from "../../../../../../types/registration";
import teamService from "../../../../services/teamService";
import { useAuth } from "../../../../../../context/AuthContext";

interface Props {
  member?: TeamMemberDTO;
  rosterMember?: TournamentRosterDTO;
  teamId: number;
  teamLeaderId: number | string | null;
  onRefresh: () => void;
}

export default function RosterMemberCard({
  member,
  rosterMember,
  teamId,
  teamLeaderId,
  onRefresh,
}: Props) {
  const { user } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showReason, setShowReason] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isRosterMode = !!rosterMember;

  const memberId = isRosterMode
    ? rosterMember.userId
    : (member as any)?.userId ?? (member as any)?.id ?? (member as any)?.user?.id ?? null;

  const memberName = isRosterMode
    ? rosterMember.realName || rosterMember.userName
    : (member as any)?.userName ?? (member as any)?.displayName ?? (member as any)?.username ?? (member as any)?.name ?? "Không rõ tên";

  const memberAvatar = isRosterMode
    ? rosterMember.userAvatar || "/images/user/user-01.jpg"
    : (member as any)?.userAvatar ?? (member as any)?.avatar ?? (member as any)?.user?.avatar ?? "/images/user/user-01.jpg";

  const memberRole = isRosterMode
    ? rosterMember.role
    : (member as any)?.role ?? (member as any)?.memberRole ?? "OFFICIAL";

  const isCurrentUserLeader = Number(user?.id) === Number(teamLeaderId);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (isMenuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMenuOpen]);

  const handleRemove = async () => {
    if (!memberId) {
      toast.error("Không tìm thấy ID thành viên");
      return;
    }
    const result = await Swal.fire({
      title: 'Xóa thành viên?',
      text: `Bạn có chắc muốn xóa ${memberName} khỏi đội?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Xóa',
      cancelButtonText: 'Hủy',
      background: '#1f2937',
      color: '#fff',
    });
    if (result.isConfirmed) {
      try {
        await teamService.removeMember(teamId, memberId);
        toast.success(`${memberName} đã bị xóa khỏi đội.`);
        onRefresh();
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "Xóa thành viên thất bại.");
      }
    }
  };

  const handleUpdateRole = async (newRole: "OFFICIAL" | "RESERVE") => {
    if (!memberId) {
      toast.error("Không tìm thấy ID thành viên");
      return;
    }
    setIsProcessing(true);
    setIsMenuOpen(false);
    try {
      await teamService.updateMemberRole(teamId, memberId, newRole);
      toast.success(`Đã cập nhật vai trò cho ${memberName}.`);
      onRefresh();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Không thể cập nhật vai trò.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTransferLeadership = async () => {
    if (!memberId) {
      toast.error("Không tìm thấy ID thành viên");
      return;
    }
    setIsMenuOpen(false);
    const confirmation = prompt(
      `Để xác nhận chuyển quyền đội trưởng cho "${memberName}", vui lòng gõ lại tên người này:`
    );
    if (confirmation === memberName) {
      setIsProcessing(true);
      try {
        await teamService.transferLeadership(teamId, memberId);
        toast.success(`Đã chuyển quyền đội trưởng cho ${memberName}.`);
        onRefresh();
        setTimeout(() => window.location.reload(), 1000);
      } catch (error: any) {
        toast.error(error?.response?.data?.message || "Không thể chuyển quyền đội trưởng.");
      } finally {
        setIsProcessing(false);
      }
    } else if (confirmation !== null) {
      toast.warn("Tên xác nhận không trùng khớp.");
    }
  };

  // Determine border/background based on eligibility and reason
  const getBorderStyle = () => {
    if (isProcessing) return "border-gray-600";
    if (member?.isEligible === false) return "border-red-500/50 bg-red-900/10";
    if (member?.isEligible === true && member?.ineligibleReason) return "border-yellow-500/50 bg-yellow-900/10";
    if (member?.isEligible === true) return "border-green-500/30 bg-green-900/5";
    return "border-white/10 hover:border-purple-500/50";
  };

  const getAvatarBorder = () => {
    if (member?.isEligible === false) return "border-red-500/70 opacity-70";
    if (member?.isEligible === true && member?.ineligibleReason) return "border-yellow-500/70";
    if (member?.isEligible === true) return "border-green-500/70";
    return "border-purple-500/40";
  };

  const getStatusBadge = () => {
    if (member?.isEligible === false) {
      return <span className="px-2 py-0.5 bg-red-500/20 text-red-300 border border-red-500/40 rounded text-[10px] font-medium">Không hợp lệ</span>;
    }
    if (member?.isEligible === true && member?.ineligibleReason) {
      return <span className="px-2 py-0.5 bg-yellow-500/20 text-yellow-300 border border-yellow-500/40 rounded text-[10px] font-medium">Cảnh báo</span>;
    }
    if (member?.isEligible === true) {
      return <span className="px-2 py-0.5 bg-green-500/20 text-green-300 border border-green-500/40 rounded text-[10px] font-medium">Hợp lệ</span>;
    }
    return null;
  };

  return (
    <div className={`p-2.5 rounded-lg transition-all duration-300 border ${isProcessing ? "bg-gray-800 opacity-60" : `bg-white/5 ${getBorderStyle()}`}`}> 
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <div className="relative flex-shrink-0">
            <img
              src={memberAvatar}
              className={`w-10 h-10 rounded-full object-cover border-2 transition-all ${getAvatarBorder()}`}
            />
            {/* Status icons */}
            {member?.isEligible === false && (
              <div className="absolute -bottom-0.5 -right-0.5 bg-red-500 rounded-full p-0.5">
                <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
            )}
            {member?.isEligible === true && member?.ineligibleReason && (
              <div className="absolute -bottom-0.5 -right-0.5 bg-yellow-500 rounded-full p-0.5">
                <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9a1 1 0 112 0 1 1 0 01-2 0zM10 13a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1 mb-0.5">
              <h5 className={`font-semibold text-xs ${member?.isEligible === false ? "text-gray-400" : "text-white"} truncate`}>{memberName}</h5>
              {getStatusBadge()}
            </div>
            {member?.ineligibleReason && (
              <button
                onClick={() => setShowReason(!showReason)}
                className="flex-shrink-0 text-red-400 hover:text-red-300 transition-colors"
                title="Xem lý do"
              >
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            )}
            <div className="flex items-center gap-1">
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-semibold whitespace-nowrap ${memberRole === "LEADER" ? "bg-yellow-500/90 text-black" : memberRole === "OFFICIAL" ? "bg-blue-500/90 text-white" : "bg-gray-600/90 text-white"}`}>{
                memberRole === "LEADER"
                  ? "Đội trưởng"
                  : memberRole === "OFFICIAL"
                  ? "Chính thức"
                  : "Dự bị"
              }</span>
              {(isRosterMode ? rosterMember?.position : member?.position) && (
                <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold bg-purple-500/90 text-white whitespace-nowrap">
                  {isRosterMode ? rosterMember?.position : member?.position}
                </span>
              )}
            </div>
          </div>
        </div>
        {isCurrentUserLeader && Number(user?.id) !== Number(memberId) && (
          <div className="relative flex-shrink-0" ref={menuRef}>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-400 hover:text-white p-1 rounded transition-colors"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
            {isMenuOpen && (
              <div className="absolute right-0 mt-1 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-20">
                <ul className="py-1 text-xs">
                  <li>
                    <button onClick={handleRemove} className="w-full flex items-center gap-2 text-left px-3 py-1.5 text-red-400 hover:bg-red-500/20 rounded-md mx-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Xóa khỏi đội
                    </button>
                  </li>
                  {memberRole !== "LEADER" && (
                    <li>
                      {memberRole === "OFFICIAL" ? (
                        <button onClick={() => handleUpdateRole("RESERVE")} className="w-full flex items-center gap-2 text-left px-3 py-1.5 text-blue-400 hover:bg-blue-500/20 rounded-md mx-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                          Đổi thành dự bị
                        </button>
                      ) : (
                        <button onClick={() => handleUpdateRole("OFFICIAL")} className="w-full flex items-center gap-2 text-left px-3 py-1.5 text-blue-400 hover:bg-blue-500/20 rounded-md mx-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                          </svg>
                          Đổi thành chính thức
                        </button>
                      )}
                    </li>
                  )}
                  {member?.isEligible !== false && (
                    <li>
                      <button onClick={handleTransferLeadership} className="w-full flex items-center gap-2 text-left px-3 py-1.5 text-yellow-400 hover:bg-yellow-500/20 rounded-md mx-1">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
                        </svg>
                        Chuyển làm đội trưởng
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
      {member?.ineligibleReason && showReason && (
        <div className="mt-2 pt-2 border-t border-red-500/20">
          <p className="text-red-400 text-[10px] italic">
            <span className="font-semibold">Lý do không hợp lệ:</span> {member.ineligibleReason}
          </p>
        </div>
      )}
    </div>
  );
}
