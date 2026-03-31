import { useEffect, useState } from "react";
import { getMyMatches, getTeamsForCheckIn, RefereeMatch, TeamCheckIn } from "../../api/refereeAPI";
import { Link } from "react-router-dom";

interface DashboardStats {
  totalMatches: number;
  completedMatches: number;
  pendingMatches: number;
  runningMatches: number;
  completionRate: number;
  
  totalTeams: number;
  checkedInTeams: number;
  pendingTeams: number;
  disqualifiedTeams: number;
}

const RefereeDashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalMatches: 0,
    completedMatches: 0,
    pendingMatches: 0,
    runningMatches: 0,
    completionRate: 0,
    totalTeams: 0,
    checkedInTeams: 0,
    pendingTeams: 0,
    disqualifiedTeams: 0,
  });
  const [loading, setLoading] = useState(true);
  const [upcomingMatches, setUpcomingMatches] = useState<RefereeMatch[]>([]);
  const [allMatches, setAllMatches] = useState<RefereeMatch[]>([]);
  const [allTeams, setAllTeams] = useState<TeamCheckIn[]>([]);
  
  // Expand states
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load matches (exclude bye matches)
      const matches = await getMyMatches();
      const nonByeMatches = matches.filter((m: RefereeMatch) => !m.isBye);
      setAllMatches(nonByeMatches);

      const totalMatches = nonByeMatches.length;
      const completedMatches = nonByeMatches.filter((m: RefereeMatch) => m.matchStatus?.toLowerCase() === "finished" || m.matchStatus?.toLowerCase() === "completed").length;
      const pendingMatches = nonByeMatches.filter((m: RefereeMatch) => m.matchStatus?.toLowerCase() === "pending" || m.matchStatus?.toLowerCase() === "waiting" || m.matchStatus?.toUpperCase() === "SCHEDULED").length;
      const runningMatches = nonByeMatches.filter((m: RefereeMatch) => m.matchStatus?.toLowerCase() === "running" || m.matchStatus?.toUpperCase() === "IN_PROGRESS").length;
      const completionRate = totalMatches > 0 ? (completedMatches / totalMatches) * 100 : 0;

      // Load teams for check-in
      const teams = await getTeamsForCheckIn();
      setAllTeams(teams);
      
      console.log("Dashboard DEBUG: Loaded teams:", teams);
      console.log("Dashboard DEBUG: Total teams:", teams.length);
      
      const totalTeams = teams.length;
      const checkedInTeams = teams.filter((t: TeamCheckIn) => t.checkInStatus === "CHECKED_IN").length;
      const pendingTeams = teams.filter((t: TeamCheckIn) => t.checkInStatus === "PENDING" || !t.checkInStatus).length;
      const disqualifiedTeams = teams.filter((t: TeamCheckIn) => t.checkInStatus === "DISQUALIFIED").length;
      
      console.log("Dashboard DEBUG: Counts - CHECKED_IN:", checkedInTeams, "PENDING:", pendingTeams, "DISQUALIFIED:", disqualifiedTeams);

      setStats({
        totalMatches,
        completedMatches,
        pendingMatches,
        runningMatches,
        completionRate,
        totalTeams,
        checkedInTeams,
        pendingTeams,
        disqualifiedTeams,
      });

      // Get upcoming matches (pending + running, sorted by date, exclude bye)
      const upcoming = nonByeMatches
        .filter((m: RefereeMatch) => {
          const status = m.matchStatus?.toLowerCase();
          return (status === "pending" || status === "waiting" || status === "running" || m.matchStatus?.toUpperCase() === "SCHEDULED" || m.matchStatus?.toUpperCase() === "IN_PROGRESS") && m.matchDate;
        })
        .sort((a: RefereeMatch, b: RefereeMatch) => new Date(a.matchDate).getTime() - new Date(b.matchDate).getTime())
        .slice(0, 5);
      setUpcomingMatches(upcoming);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (cardType: string) => {
    setExpandedCard(expandedCard === cardType ? null : cardType);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-brand-text-main">Bảng điều khiển của trọng tài </h1>
        <p className="text-brand-text-muted mt-2">Tổng quan công việc và thống kê</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Matches */}
        <div className="bg-brand-surface border border-brand-border rounded-theme shadow-theme-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-brand-text-muted uppercase tracking-wider">
                Tổng Trận Đấu
              </p>
              <p className="text-3xl font-bold text-brand-text-main mt-2">{stats.totalMatches}</p>
            </div>
            <div className="h-12 w-12 bg-brand-accent/20 rounded-full flex items-center justify-center">
              <svg className="h-6 w-6 text-brand-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
        </div>

        {/* Completed Matches - Expandable */}
        <div 
          className="bg-brand-surface border border-brand-border rounded-theme shadow-theme-md overflow-hidden cursor-pointer hover:border-green-500/50 transition-colors"
          onClick={() => toggleExpand('completed')}
        >
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-brand-text-muted uppercase tracking-wider">
                  Đã Hoàn Thành
                </p>
                <p className="text-3xl font-bold text-green-500 mt-2">{stats.completedMatches}</p>
              </div>
              <div className="h-12 w-12 bg-green-500/20 rounded-full flex items-center justify-center">
                <svg className="h-6 w-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="mt-4">
              <div className="w-full bg-brand-surface-soft rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${stats.completionRate}%` }}
                ></div>
              </div>
              <p className="text-xs text-brand-text-muted mt-1">
                {stats.completionRate.toFixed(1)}% hoàn thành
              </p>
            </div>
          </div>
          {expandedCard === 'completed' && (
            <div className="border-t border-brand-border p-4 bg-brand-surface-soft/50 max-h-60 overflow-y-auto">
              {allMatches.filter(m => m.matchStatus?.toLowerCase() === 'finished' || m.matchStatus?.toLowerCase() === 'completed').length === 0 ? (
                <p className="text-sm text-brand-text-muted text-center py-2">Chưa có trận nào hoàn thành</p>
              ) : (
                <div className="space-y-2">
                  {allMatches.filter(m => m.matchStatus?.toLowerCase() === 'finished' || m.matchStatus?.toLowerCase() === 'completed').slice(0, 5).map(match => (
                    <Link
                      key={match.matchId}
                      to={`/referee/work?page=matches&highlight=${match.matchId}`}
                      className="block text-sm hover:bg-brand-surface p-2 rounded transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-brand-text-main font-medium truncate">{match.teamAName === 'TBD' ? 'Đang chờ đội' : (match.teamAName || 'Đang chờ đội')}</span>
                        <span className="text-green-500 font-bold text-xs">{match.scoreA}-{match.scoreB}</span>
                        <span className="text-brand-text-main font-medium truncate">{match.teamBName === 'TBD' ? 'Đang chờ đội' : (match.teamBName || 'Đang chờ đội')}</span>
                      </div>
                      <p className="text-xs text-brand-text-muted mt-1">
                        {match.matchDate && new Date(match.matchDate).toLocaleDateString("vi-VN")}
                        {match.startTime && ` • ${match.startTime.substring(0, 5)}`}
                        {match.endTime && ` - ${match.endTime.substring(0, 5)}`}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Running Matches - Expandable */}
        <div 
          className="bg-brand-surface border border-brand-border rounded-theme shadow-theme-md overflow-hidden cursor-pointer hover:border-blue-500/50 transition-colors"
          onClick={() => toggleExpand('running')}
        >
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-brand-text-muted uppercase tracking-wider">
                  Đang Diễn Ra
                </p>
                <p className="text-3xl font-bold text-blue-500 mt-2">{stats.runningMatches}</p>
              </div>
              <div className="h-12 w-12 bg-blue-500/20 rounded-full flex items-center justify-center">
                <svg className="h-6 w-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
          </div>
          {expandedCard === 'running' && (
            <div className="border-t border-brand-border p-4 bg-brand-surface-soft/50 max-h-60 overflow-y-auto">
              {allMatches.filter(m => m.matchStatus?.toLowerCase() === 'running' || m.matchStatus?.toUpperCase() === 'IN_PROGRESS').length === 0 ? (
                <p className="text-sm text-brand-text-muted text-center py-2">Không có trận đang diễn ra</p>
              ) : (
                <div className="space-y-2">
                  {allMatches.filter(m => m.matchStatus?.toLowerCase() === 'running' || m.matchStatus?.toUpperCase() === 'IN_PROGRESS').map(match => (
                    <Link
                      key={match.matchId}
                      to={`/referee/work?page=matches&highlight=${match.matchId}`}
                      className="block text-sm hover:bg-brand-surface p-2 rounded transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                        </span>
                        <span className="text-brand-text-main font-medium">{match.teamAName === 'TBD' ? 'Đang chờ đội' : (match.teamAName || 'Đang chờ đội')} vs {match.teamBName === 'TBD' ? 'Đang chờ đội' : (match.teamBName || 'Đang chờ đội')}</span>
                      </div>
                      <p className="text-xs text-brand-text-muted mt-1 ml-4">
                        {match.matchDate && new Date(match.matchDate).toLocaleDateString("vi-VN")}
                        {match.startTime && ` • ${match.startTime.substring(0, 5)}`}
                        {match.endTime && ` - ${match.endTime.substring(0, 5)}`}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pending Matches - Expandable */}
        <div 
          className="bg-brand-surface border border-brand-border rounded-theme shadow-theme-md overflow-hidden cursor-pointer hover:border-yellow-500/50 transition-colors"
          onClick={() => toggleExpand('pending')}
        >
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-brand-text-muted uppercase tracking-wider">
                  Đang Chờ
                </p>
                <p className="text-3xl font-bold text-yellow-500 mt-2">{stats.pendingMatches}</p>
              </div>
              <div className="h-12 w-12 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <svg className="h-6 w-6 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
          </div>
          {expandedCard === 'pending' && (
            <div className="border-t border-brand-border p-4 bg-brand-surface-soft/50 max-h-60 overflow-y-auto">
              {allMatches.filter(m => m.matchStatus?.toLowerCase() === 'pending' || m.matchStatus?.toLowerCase() === 'waiting' || m.matchStatus?.toUpperCase() === 'SCHEDULED').length === 0 ? (
                <p className="text-sm text-brand-text-muted text-center py-2">Không có trận đang chờ</p>
              ) : (
                <div className="space-y-2">
                  {allMatches.filter(m => m.matchStatus?.toLowerCase() === 'pending' || m.matchStatus?.toLowerCase() === 'waiting' || m.matchStatus?.toUpperCase() === 'SCHEDULED').slice(0, 5).map(match => (
                    <Link
                      key={match.matchId}
                      to={`/referee/work?page=matches&highlight=${match.matchId}`}
                      className="block text-sm hover:bg-brand-surface p-2 rounded transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-brand-text-main font-medium truncate">{match.teamAName === 'TBD' ? 'Đang chờ đội' : (match.teamAName || 'Đang chờ đội')}</span>
                        <span className="text-yellow-500 font-bold text-xs">VS</span>
                        <span className="text-brand-text-main font-medium truncate">{match.teamBName === 'TBD' ? 'Đang chờ đội' : (match.teamBName || 'Đang chờ đội')}</span>
                      </div>
                      <p className="text-xs text-brand-text-muted mt-1">
                        {match.matchDate && new Date(match.matchDate).toLocaleDateString("vi-VN")}
                        {match.startTime && ` • ${match.startTime.substring(0, 5)}`}
                        {match.endTime && ` - ${match.endTime.substring(0, 5)}`}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Team Check-in Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Teams */}
        <div className="bg-brand-surface border border-brand-border rounded-theme shadow-theme-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-brand-text-muted uppercase tracking-wider">
                Tổng Đội
              </p>
              <p className="text-3xl font-bold text-brand-text-main mt-2">{stats.totalTeams}</p>
            </div>
            <div className="h-12 w-12 bg-purple-500/20 rounded-full flex items-center justify-center">
              <svg className="h-6 w-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Checked-in Teams - Expandable */}
        <div 
          className="bg-brand-surface border border-brand-border rounded-theme shadow-theme-md overflow-hidden cursor-pointer hover:border-green-500/50 transition-colors"
          onClick={() => toggleExpand('checked-in')}
        >
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-brand-text-muted uppercase tracking-wider">
                  Đã Check-in
                </p>
                <p className="text-3xl font-bold text-green-500 mt-2">{stats.checkedInTeams}</p>
              </div>
              <div className="h-12 w-12 bg-green-500/20 rounded-full flex items-center justify-center">
                <svg className="h-6 w-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
          {expandedCard === 'checked-in' && (
            <div className="border-t border-brand-border p-4 bg-brand-surface-soft/50 max-h-60 overflow-y-auto">
              {allTeams.filter(t => t.checkInStatus === 'CHECKED_IN').length === 0 ? (
                <p className="text-sm text-brand-text-muted text-center py-2">Chưa có đội check-in</p>
              ) : (
                <div className="space-y-2">
                  {allTeams.filter(t => t.checkInStatus === 'CHECKED_IN').slice(0, 5).map(team => {
                    // Find match for this team
                    const teamMatch = allMatches.find(m => 
                      m.teamARegistrationId === team.registrationId || 
                      m.teamBRegistrationId === team.registrationId
                    );
                    
                    return teamMatch ? (
                      <Link
                        key={team.registrationId}
                        to={`/referee/work?page=matches&highlight=${teamMatch.matchId}`}
                        className="block text-sm hover:bg-brand-surface p-2 rounded transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {team.teamLogo ? (
                            <img src={team.teamLogo} alt="" className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center text-green-500 text-xs font-bold">
                              {team.teamName.charAt(0)}
                            </div>
                          )}
                          <span className="text-brand-text-main font-medium truncate">{team.teamName}</span>
                        </div>
                        <p className="text-xs text-brand-text-muted mt-1 ml-8">{team.tournamentTitle}</p>
                      </Link>
                    ) : (
                      <div
                        key={team.registrationId}
                        className="block text-sm hover:bg-brand-surface p-2 rounded transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {team.teamLogo ? (
                            <img src={team.teamLogo} alt="" className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center text-green-500 text-xs font-bold">
                              {team.teamName.charAt(0)}
                            </div>
                          )}
                          <span className="text-brand-text-main font-medium truncate">{team.teamName}</span>
                        </div>
                        <p className="text-xs text-brand-text-muted mt-1 ml-8">{team.tournamentTitle}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pending Teams - Expandable */}
        <div 
          className="bg-brand-surface border border-brand-border rounded-theme shadow-theme-md overflow-hidden cursor-pointer hover:border-yellow-500/50 transition-colors"
          onClick={() => toggleExpand('pending-teams')}
        >
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-brand-text-muted uppercase tracking-wider">
                  Chưa Check-in
                </p>
                <p className="text-3xl font-bold text-yellow-500 mt-2">{stats.pendingTeams}</p>
              </div>
              <div className="h-12 w-12 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <svg className="h-6 w-6 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
          {expandedCard === 'pending-teams' && (
            <div className="border-t border-brand-border p-4 bg-brand-surface-soft/50 max-h-60 overflow-y-auto">
              {allTeams.filter(t => t.checkInStatus === 'PENDING' || !t.checkInStatus).length === 0 ? (
                <p className="text-sm text-brand-text-muted text-center py-2">Không có đội chưa check-in</p>
              ) : (
                <div className="space-y-2">
                  {allTeams.filter(t => t.checkInStatus === 'PENDING' || !t.checkInStatus).slice(0, 5).map(team => {
                    // Find match for this team
                    const teamMatch = allMatches.find(m => 
                      m.teamARegistrationId === team.registrationId || 
                      m.teamBRegistrationId === team.registrationId
                    );
                    
                    return teamMatch ? (
                      <Link
                        key={team.registrationId}
                        to={`/referee/work?page=matches&highlight=${teamMatch.matchId}`}
                        className="block text-sm hover:bg-brand-surface p-2 rounded transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {team.teamLogo ? (
                            <img src={team.teamLogo} alt="" className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-yellow-500/20 flex items-center justify-center text-yellow-500 text-xs font-bold">
                              {team.teamName.charAt(0)}
                            </div>
                          )}
                          <span className="text-brand-text-main font-medium truncate">{team.teamName}</span>
                        </div>
                        <p className="text-xs text-brand-text-muted mt-1 ml-8">{team.tournamentTitle}</p>
                      </Link>
                    ) : (
                      <div
                        key={team.registrationId}
                        className="block text-sm hover:bg-brand-surface p-2 rounded transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {team.teamLogo ? (
                            <img src={team.teamLogo} alt="" className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-yellow-500/20 flex items-center justify-center text-yellow-500 text-xs font-bold">
                              {team.teamName.charAt(0)}
                            </div>
                          )}
                          <span className="text-brand-text-main font-medium truncate">{team.teamName}</span>
                        </div>
                        <p className="text-xs text-brand-text-muted mt-1 ml-8">{team.tournamentTitle}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Disqualified Teams - Expandable */}
        <div 
          className="bg-brand-surface border border-brand-border rounded-theme shadow-theme-md overflow-hidden cursor-pointer hover:border-red-500/50 transition-colors"
          onClick={() => toggleExpand('disqualified')}
        >
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-brand-text-muted uppercase tracking-wider">
                  Bỏ Giải
                </p>
                <p className="text-3xl font-bold text-red-500 mt-2">{stats.disqualifiedTeams}</p>
              </div>
              <div className="h-12 w-12 bg-red-500/20 rounded-full flex items-center justify-center">
                <svg className="h-6 w-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
              </div>
            </div>
          </div>
          {expandedCard === 'disqualified' && (
            <div className="border-t border-brand-border p-4 bg-brand-surface-soft/50 max-h-60 overflow-y-auto">
              {allTeams.filter(t => t.checkInStatus === 'DISQUALIFIED').length === 0 ? (
                <p className="text-sm text-brand-text-muted text-center py-2">Không có đội bỏ giải</p>
              ) : (
                <div className="space-y-2">
                  {allTeams.filter(t => t.checkInStatus === 'DISQUALIFIED').map(team => {
                    // Find match for this team
                    const teamMatch = allMatches.find(m => 
                      m.teamARegistrationId === team.registrationId || 
                      m.teamBRegistrationId === team.registrationId
                    );
                    
                    return teamMatch ? (
                      <Link
                        key={team.registrationId}
                        to={`/referee/work?page=matches&highlight=${teamMatch.matchId}`}
                        className="block text-sm hover:bg-brand-surface p-2 rounded transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {team.teamLogo ? (
                            <img src={team.teamLogo} alt="" className="w-6 h-6 rounded-full object-cover opacity-50" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center text-red-500 text-xs font-bold opacity-50">
                              {team.teamName.charAt(0)}
                            </div>
                          )}
                          <span className="text-brand-text-main font-medium truncate opacity-75">{team.teamName}</span>
                        </div>
                        <p className="text-xs text-brand-text-muted mt-1 ml-8 truncate">{team.tournamentTitle}</p>
                        {team.disqualifyReason && (
                          <p className="text-xs text-red-400 mt-1 ml-8 truncate">Lý do: {team.disqualifyReason}</p>
                        )}
                      </Link>
                    ) : (
                      <div
                        key={team.registrationId}
                        className="block text-sm hover:bg-brand-surface p-2 rounded transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {team.teamLogo ? (
                            <img src={team.teamLogo} alt="" className="w-6 h-6 rounded-full object-cover opacity-50" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center text-red-500 text-xs font-bold opacity-50">
                              {team.teamName.charAt(0)}
                            </div>
                          )}
                          <span className="text-brand-text-main font-medium truncate opacity-75">{team.teamName}</span>
                        </div>
                        <p className="text-xs text-brand-text-muted mt-1 ml-8 truncate">{team.tournamentTitle}</p>
                        {team.disqualifyReason && (
                          <p className="text-xs text-red-400 mt-1 ml-8 truncate">Lý do: {team.disqualifyReason}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Matches */}
      <div className="bg-brand-surface border border-brand-border rounded-theme shadow-theme-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-brand-text-main">Trận Đấu Sắp Tới</h2>
          <Link
            to="/referee/work?page=matches"
            className="text-sm text-brand-accent hover:text-brand-accent-hover transition-colors"
          >
            Xem tất cả →
          </Link>
        </div>

        {upcomingMatches.length === 0 ? (
          <div className="text-center py-8">
            <svg
              className="mx-auto h-12 w-12 text-brand-text-muted"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
            <p className="mt-2 text-sm text-brand-text-muted">Không có trận đấu sắp tới</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {upcomingMatches.map((match) => (
              <Link
                key={match.matchId}
                to={`/referee/work?page=matches&highlight=${match.matchId}`}
                className="block bg-brand-surface-soft/50 border border-brand-border-subtle rounded-theme p-4 hover:bg-brand-surface-soft hover:border-brand-border transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4">
                      <div className="flex-1 text-right flex items-center justify-end gap-2">
                        {match.teamALogo && (
                          <img src={match.teamALogo} alt="" className="w-6 h-6 rounded-full object-cover" />
                        )}
                        <p className="font-medium text-brand-text-main truncate">{match.teamAName === 'TBD' ? 'Đang chờ đội' : (match.teamAName || 'Đang chờ đội')}</p>
                      </div>
                      <div className="px-3 py-1 bg-brand-accent/20 text-brand-accent font-bold rounded-theme text-sm">
                        VS
                      </div>
                      <div className="flex-1 flex items-center gap-2">
                        <p className="font-medium text-brand-text-main truncate">{match.teamBName === 'TBD' ? 'Đang chờ đội' : (match.teamBName || 'Đang chờ đội')}</p>
                        {match.teamBLogo && (
                          <img src={match.teamBLogo} alt="" className="w-6 h-6 rounded-full object-cover" />
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-brand-text-muted mt-2">
                      {match.matchDate && new Date(match.matchDate).toLocaleDateString("vi-VN")}
                      {match.startTime && ` • ${match.startTime.substring(0, 5)}`}
                      {match.endTime && ` - ${match.endTime.substring(0, 5)}`}
                    </p>
                  </div>
                  <svg
                    className="h-5 w-5 text-brand-text-muted flex-shrink-0 ml-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RefereeDashboard;
