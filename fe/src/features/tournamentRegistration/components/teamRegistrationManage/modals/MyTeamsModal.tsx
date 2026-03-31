import React, { useEffect, useState, useMemo, useRef } from 'react';
import { FiX, FiUsers, FiStar, FiAward, FiTrendingUp, FiChevronRight, FiChevronDown, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { createPortal } from 'react-dom';
import tournamentRegistrationService from '../../../services/tournamentRegistrationService';
import { TeamEligibilityOverviewDTO } from '../../../../../types/registration';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelectTeam: (teamId: number) => void;
  tournamentId: number;
}

type TabType = 'ALL' | 'RELIABLE' | 'EXPERIENCED' | 'NEW';
type Category = 'RELIABLE' | 'EXPERIENCED' | 'NEW';

export default function MyTeamsModal({ isOpen, onClose, onSelectTeam, tournamentId }: Props) {
  const [teams, setTeams] = useState<TeamEligibilityOverviewDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('ALL');
  const [currentPage, setCurrentPage] = useState(0); // 0-indexed for backend
  const itemsPerPage = 10;
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  // Cache members data cho từng team - chỉ fetch khi expand
  const [teamMembersCache, setTeamMembersCache] = useState<Record<number, any[]>>({});
  const [loadingMembers, setLoadingMembers] = useState<Record<number, boolean>>({});
  
  // Cache API response để tránh re-fetch không cần thiết
  const hasLoadedRef = useRef(false);
  const lastTournamentIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Chỉ fetch khi chưa load hoặc tournamentId thay đổi
      if (!hasLoadedRef.current || lastTournamentIdRef.current !== tournamentId) {
        setCurrentPage(0);
        fetchTeams(0);
        hasLoadedRef.current = true;
        lastTournamentIdRef.current = tournamentId;
      }
    }
  }, [isOpen, tournamentId]);

  // Fetch lại khi đổi trang
  useEffect(() => {
    if (isOpen && hasLoadedRef.current) {
      fetchTeams(currentPage);
    }
  }, [currentPage]);

  const fetchTeams = async (page: number = currentPage) => {
    setIsLoading(true);
    try {
      const response = await tournamentRegistrationService.getMyTeamsEligibility(tournamentId, page, itemsPerPage);
      const pageData = response?.data?.data;
      const teamsData = pageData?.content ?? [];
      setTeams(teamsData);
      setTotalElements(pageData?.totalElements ?? 0);
      setTotalPages(pageData?.totalPages ?? 0);
      
      // Không populate cache từ API ban đầu - sẽ lazy load khi expand
      // Giúp giảm payload và tăng tốc độ load trang
    } catch (error) {
      console.error("Failed to fetch teams", error);
      setTeams([]);
      setTotalElements(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch members chi tiết khi expand (lazy load)
  const fetchTeamMembers = async (teamId: number) => {
    // Nếu đã có cache thì không fetch lại
    if (teamMembersCache[teamId]) {
      return;
    }

    setLoadingMembers(prev => ({ ...prev, [teamId]: true }));
    try {
      const response = await tournamentRegistrationService.checkTeamMemberEligibility(teamId, tournamentId);
      if (response.code === 200 && response.data) {
        const eligibilityData = response.data;
        
        // Map members từ backend response
        const allMembers = (eligibilityData.members || []).map((member: any) => ({
          userId: member.userId,
          name: member.userName, // Backend trả về userName
          avatar: member.userAvatar, // Backend trả về userAvatar
          role: member.role,
          isEligible: member.isEligible,
          ineligibleReason: member.ineligibleReason,
        }));

        setTeamMembersCache(prev => ({ ...prev, [teamId]: allMembers }));
      }
    } catch (error) {
      console.error(`Failed to fetch members for team ${teamId}`, error);
    } finally {
      setLoadingMembers(prev => ({ ...prev, [teamId]: false }));
    }
  };

  // Toggle expand và fetch members nếu chưa có
  const handleToggleExpand = async (teamId: number) => {
    const isExpanding = expandedTeamId !== teamId;
    setExpandedTeamId(prev => (prev === teamId ? null : teamId));
    
    // Chỉ fetch khi đang expand và chưa có cache
    if (isExpanding && !teamMembersCache[teamId]) {
      await fetchTeamMembers(teamId);
    }
  };

  const getTeamCategory = (team: TeamEligibilityOverviewDTO): Category => {
    const completionRate = team.registrationCompletionRate ?? 0;
    const totalJoined = team.totalTournamentsJoined ?? 0;
    const canRegister = !!team.canRegister;

    if (completionRate >= 80 && totalJoined > 0 && canRegister) {
      return "RELIABLE";
    } else if (totalJoined > 0) {
      return "EXPERIENCED";
    }
    return "NEW";
  };

  const getTeamStatus = (team: TeamEligibilityOverviewDTO) => {
    const eligibleCount = team.eligibleMembers ?? 0;
    const ineligibleMembers = team.ineligibleMembers ?? 0;
    const canRegister = !!team.canRegister;

    if (canRegister) {
      if (ineligibleMembers === 0) {
        return { color: "bg-green-500/20 border-green-500/50" };
      } else {
        return { color: "bg-yellow-500/20 border-yellow-500/50" };
      }
    }

    if (eligibleCount >= 2) {
      return { color: "bg-yellow-500/20 border-yellow-500/50" };
    }

    return { color: "bg-red-500/20 border-red-500/50" };
  };

  // 🚀 DATA PRE-PROCESSING LAYER - Tính toán 1 lần duy nhất khi teams thay đổi
  const teamsWithMeta = useMemo(() => {
    return teams.map(team => ({
      ...team,
      category: getTeamCategory(team),
      statusColor: getTeamStatus(team).color
    }));
  }, [teams]);

  // Đếm số lượng teams theo category - chỉ tính 1 lần
  const categoryCounts = useMemo(() => {
    const counts = { RELIABLE: 0, EXPERIENCED: 0, NEW: 0 };
    teamsWithMeta.forEach(team => {
      counts[team.category]++;
    });
    return counts;
  }, [teamsWithMeta]);

  // Filter teams dựa trên activeTab - client-side filtering trên page hiện tại
  const filteredTeams = useMemo(() => {
    if (activeTab === "ALL") return teamsWithMeta;
    return teamsWithMeta.filter(team => team.category === activeTab);
  }, [activeTab, teamsWithMeta]);

  // Hiển thị teams đã filter (trong page hiện tại từ server)
  const paginatedTeams = filteredTeams;

  // Reset to page 0 when changing tabs (không cần fetch lại vì tab filter ở client)
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    // Không reset page vì filter ở client-side
  };

  // tránh tạo portal khi SSR
  if (!isOpen) return null;
  if (typeof document === 'undefined') return null;

  const categoryInfo: Record<Category, { title: string; subtitle: string; icon: React.ReactNode }> = {
    RELIABLE: { title: "Đội Uy Tín", subtitle: "Luôn hoàn thành đăng ký ≥ 80%", icon: <FiStar className="w-4 h-4 text-amber-400" /> },
    EXPERIENCED: { title: "Đội Có Kinh Nghiệm", subtitle: "Đã tham gia các giải đấu trước đó", icon: <FiAward className="w-4 h-4 text-blue-400" /> },
    NEW: { title: "Đội Mới", subtitle: "Chưa tham gia giải đấu nào", icon: <FiUsers className="w-4 h-4 text-gray-400" /> },
  };

  // render
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#020617]/80 backdrop-blur-md p-4 animate-fade-in">
      <div className="bg-[#0b101b] border border-[#c8aa6e]/30 rounded-xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl relative overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-[#c8aa6e]/30 bg-[#0b1426]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#1e2328] border border-[#c8aa6e] rounded flex items-center justify-center text-[#c8aa6e]">
              <FiUsers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#f0e6d2] uppercase tracking-wide">Đội Hình Đã Xây Dựng</h3>
              <p className="text-[10px] text-slate-400">Chọn một đội để tự động điền thông tin đội hình vào màn xây dựng</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-1">
            <FiX className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-3 border-b border-white/5 bg-[#0b1426]/50 flex gap-2 overflow-x-auto">
          <button
            onClick={() => handleTabChange("ALL")}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === "ALL"
                ? "bg-white/10 text-white"
                : "text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            Tất cả ({teams.length})
          </button>
          <button
            onClick={() => handleTabChange("RELIABLE")}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap flex items-center gap-2 ${
              activeTab === "RELIABLE"
                ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300 border border-amber-500/30"
                : "text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            <FiStar className="w-3 h-3" />
            Đội Uy Tín ({categoryCounts.RELIABLE})
          </button>
          <button
            onClick={() => handleTabChange("EXPERIENCED")}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === "EXPERIENCED"
                ? "bg-white/10 text-white"
                : "text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            Có Kinh Nghiệm ({categoryCounts.EXPERIENCED})
          </button>
          <button
            onClick={() => handleTabChange("NEW")}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === "NEW"
                ? "bg-white/10 text-white"
                : "text-white/60 hover:text-white hover:bg-white/5"
            }`}
          >
            Đội Mới ({categoryCounts.NEW})
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto custom-scrollbar flex-1 bg-[#010a13]/50 space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-40">
              <div className="w-8 h-8 border-2 border-[#c8aa6e] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <>
              {paginatedTeams.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">Không tìm thấy đội nào phù hợp.</div>
              ) : (
                (() => {
                  let lastCategory: Category | null = null;
                  return paginatedTeams.map((team) => {
                    const showHeader = activeTab === "ALL" && team.category !== lastCategory;
                    lastCategory = team.category;

                    return (
                      <div key={team.teamId}>
                        {showHeader && (
                          <div className="flex items-center gap-2 mb-3 mt-6 first:mt-0">
                            {categoryInfo[team.category].icon}
                            <div>
                              <h2 className="text-sm font-semibold text-white">{categoryInfo[team.category].title}</h2>
                              <p className="text-[10px] text-white/50">{categoryInfo[team.category].subtitle}</p>
                            </div>
                          </div>
                        )}

                        <div className={`border-2 rounded-xl overflow-hidden transition-all ${team.statusColor}`}>
                          <div className="flex items-center gap-4 p-4 cursor-pointer hover:bg-white/5 transition-colors" onClick={() => handleToggleExpand(team.teamId)}>
                            <div className="text-white">
                              {expandedTeamId === team.teamId ? <FiChevronDown className="w-5 h-5" /> : <FiChevronRight className="w-5 h-5" />}
                            </div>

                            <div
                              className="w-12 h-12 rounded-lg flex-shrink-0 flex items-center justify-center bg-[#09101f] border border-white/10 shadow-lg"
                              style={{
                                backgroundImage: team.teamLogo ? `url(${team.teamLogo})` : undefined,
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                              }}
                            >
                              {!team.teamLogo && <span className="text-lg font-bold text-slate-500">{(team.teamName || '').charAt(0).toUpperCase()}</span>}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-white font-bold text-base truncate" title={team.teamName}>{team.teamName}</h3>
                                {team.category === "RELIABLE" && (
                                  <span className="flex-shrink-0 px-1.5 py-0.5 bg-amber-500/20 text-amber-300 text-[9px] font-bold uppercase rounded-full border border-amber-500/30">Uy Tín</span>
                                )}
                              </div>

                              <div className="flex items-center gap-4 text-[10px] text-slate-400">
                                {(team.totalTournamentsJoined ?? 0) > 0 && (
                                  <div className="flex items-center gap-1">
                                    <FiAward className="w-3 h-3" />
                                    <span>{team.totalTournamentsJoined} giải</span>
                                  </div>
                                )}
                                {team.registrationCompletionRate !== undefined && (team.totalTournamentsJoined ?? 0) > 0 && (
                                  <div className="flex items-center gap-1">
                                    <FiTrendingUp className={`w-3 h-3 ${team.registrationCompletionRate >= 80 ? 'text-green-400' : 'text-yellow-400'}`} />
                                    <span className={team.registrationCompletionRate >= 80 ? 'text-green-400' : 'text-yellow-400'}>{team.registrationCompletionRate.toFixed(0)}%</span>
                                  </div>
                                )}
                                <div className="flex items-center gap-1">
                                  <span className={`${team.canRegister ? 'text-green-400' : 'text-slate-500'} font-bold`}>
                                    {team.eligibleMembers ?? 0} Hợp lệ
                                  </span>
                                  <span>•</span>
                                  <span>{team.totalMembers ?? 0} Thành viên</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 pl-2 border-l border-white/5">
                              <button
                                onClick={(e) => { e.stopPropagation(); onSelectTeam(team.teamId); }}
                                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white text-[10px] font-bold uppercase tracking-wider shadow-lg transition-all"
                              >
                                CHỌN
                              </button>
                            </div>
                          </div>

                          {expandedTeamId === team.teamId && (
                            <div className="border-t border-white/5 bg-black/20 p-4 animate-fade-in">
                              {loadingMembers[team.teamId] ? (
                                <div className="flex items-center justify-center py-8">
                                  <div className="w-6 h-6 border-2 border-[#c8aa6e] border-t-transparent rounded-full animate-spin"></div>
                                  <span className="ml-3 text-xs text-slate-400">Đang tải thành viên...</span>
                                </div>
                              ) : teamMembersCache[team.teamId] && teamMembersCache[team.teamId].length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {teamMembersCache[team.teamId].map(member => (
                                    <div key={member.userId} className={`flex items-center gap-2 p-2 rounded border ${member.isEligible ? 'border-white/5 bg-white/5' : 'border-red-500/20 bg-red-500/5'}`}>
                                      <img 
                                        src={member.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}`} 
                                        className="w-8 h-8 rounded border border-white/10 bg-slate-800" 
                                        alt={member.name}
                                        loading="lazy"
                                      />
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1">
                                          <span className="text-[11px] font-bold text-white truncate" title={member.name}>{member.name}</span>
                                          {member.role === 'LEADER' && <span className="text-[9px] text-yellow-500">👑</span>}
                                        </div>
                                        <div className="flex items-center gap-1">
                                          <span className="text-[9px] text-slate-400 uppercase">{member.role}</span>
                                          {!member.isEligible && <span className="text-[9px] text-red-400 truncate">- {member.ineligibleReason}</span>}
                                        </div>
                                      </div>
                                      {member.isEligible ? <FiCheckCircle className="w-3 h-3 text-green-500" /> : <FiXCircle className="w-3 h-3 text-red-500" />}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-center text-xs text-slate-400 py-4">Không có thành viên để hiển thị</div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()
              )}
              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6 pt-4 border-t border-white/5">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
                    disabled={currentPage === 0}
                    className="px-3 py-1.5 bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg text-xs text-white transition-all"
                  >
                    ‹ Trước
                  </button>
                  
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                      // Hiển thị tối đa 7 trang với logic smart pagination
                      let pageNum;
                      if (totalPages <= 7) {
                        pageNum = i;
                      } else if (currentPage < 4) {
                        pageNum = i;
                      } else if (currentPage > totalPages - 5) {
                        pageNum = totalPages - 7 + i;
                      } else {
                        pageNum = currentPage - 3 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                            currentPage === pageNum
                              ? 'bg-[#c8aa6e] text-[#0b101b]'
                              : 'bg-white/5 text-white hover:bg-white/10'
                          }`}
                        >
                          {pageNum + 1}
                        </button>
                      );
                    })}
                  </div>
                  
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
                    disabled={currentPage === totalPages - 1}
                    className="px-3 py-1.5 bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed rounded-lg text-xs text-white transition-all"
                  >
                    Sau ›
                  </button>
                  
                  <span className="ml-2 text-xs text-slate-400">
                    Trang {currentPage + 1}/{totalPages} • {totalElements} đội
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
