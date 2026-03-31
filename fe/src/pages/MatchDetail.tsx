import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  getMyMatches,
  RefereeMatch,
  updateMatchResult,
  getTeamRoster,
  TeamRosterMember,
} from "../api/refereeAPI";
import { toast } from "react-toastify";
import TeamRosterModal from "../features/referee/TeamRosterModal";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import GroupsIcon from "@mui/icons-material/Groups";
import UploadIcon from "@mui/icons-material/Upload";
import EventIcon from "@mui/icons-material/Event";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import AccessTimeIcon from "@mui/icons-material/AccessTime";

const MatchDetail: React.FC = () => {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const [match, setMatch] = useState<RefereeMatch | null>(null);
  const [loading, setLoading] = useState(true);
  const [scoreA, setScoreA] = useState<number>(0);
  const [scoreB, setScoreB] = useState<number>(0);
  const [winnerId, setWinnerId] = useState<number | null>(null);
  const [refereeNote, setRefereeNote] = useState("");
  const [resultImageUrl, setResultImageUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Team Roster Modal
  const [showRosterModal, setShowRosterModal] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [selectedTeamName, setSelectedTeamName] = useState("");
  const [roster, setRoster] = useState<TeamRosterMember[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);

  useEffect(() => {
    loadMatch();
  }, [matchId]);

  const loadMatch = async () => {
    try {
      const matches = await getMyMatches();
      const foundMatch = matches.find((m) => m.matchId === Number(matchId));
      if (!foundMatch) {
        toast.error("Không tìm thấy trận đấu");
        navigate("/referee/work");
        return;
      }
      setMatch(foundMatch);

      // Set initial winner if already completed
      if (foundMatch.winnerId) {
        setWinnerId(foundMatch.winnerId);
      }
    } catch (error) {
      console.error("Failed to load match:", error);
      toast.error("Không thể tải thông tin trận đấu");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!match) return;

    if (scoreA === 0 && scoreB === 0) {
      toast.error("Vui lòng nhập điểm số");
      return;
    }

    if (!winnerId) {
      toast.error("Vui lòng chọn đội thắng");
      return;
    }

    try {
      setSubmitting(true);
      await updateMatchResult({
        matchId: match.matchId,
        scoreA,
        scoreB,
        winnerId,
        resultImageUrl: resultImageUrl || undefined,
        refereeNote: refereeNote || undefined,
      });

      toast.success("Đã cập nhật kết quả trận đấu");
      navigate("/referee/work");
    } catch (error) {
      console.error("Failed to update match result:", error);
      toast.error("Không thể cập nhật kết quả");
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewRoster = async (teamId: number, teamName: string) => {
    setSelectedTeamId(teamId);
    setSelectedTeamName(teamName);
    setLoadingRoster(true);
    setShowRosterModal(true);

    try {
      const data = await getTeamRoster(teamId);
      setRoster(data);
    } catch (error) {
      console.error("Failed to load roster:", error);
      toast.error("Không thể tải danh sách thành viên");
    } finally {
      setLoadingRoster(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!match) {
    return null;
  }

  const isCompleted = match.matchStatus === "COMPLETED";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-5xl mx-auto">
        {/* Back Button */}
        <button
          onClick={() => navigate("/referee/work")}
          className="mb-6 flex items-center gap-2 text-white hover:text-purple-400 transition-all"
        >
          <ArrowBackIcon />
          <span>Quay lại</span>
        </button>

        {/* Match Info Card */}
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 mb-6">
          <h1 className="text-3xl font-bold text-white mb-4">
            {match.tournamentTitle}
          </h1>
          <p className="text-gray-300 mb-4">
            {match.roundName} - Trận {match.matchId}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2 text-gray-300">
              <EventIcon className="text-purple-400" />
              <span>{match.matchDate}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-300">
              <AccessTimeIcon className="text-purple-400" />
              <span>
                {match.startTime} - {match.endTime}
              </span>
            </div>
            {match.venueName && (
              <div className="flex items-center gap-2 text-gray-300">
                <LocationOnIcon className="text-purple-400" />
                <span>{match.venueName}</span>
              </div>
            )}
          </div>
        </div>

        {/* Teams and Score */}
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Team A */}
            <div className="text-center">
              <div className="mb-4">
                {match.teamALogo ? (
                  <img
                    src={match.teamALogo}
                    alt={match.teamAName}
                    className="w-24 h-24 mx-auto rounded-full object-cover border-4 border-blue-500"
                  />
                ) : (
                  <div className="w-24 h-24 mx-auto rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-3xl">
                    {match.teamAName.charAt(0)}
                  </div>
                )}
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {match.teamAName}
              </h2>
              <button
                onClick={() =>
                  match.teamAId &&
                  handleViewRoster(match.teamAId, match.teamAName)
                }
                disabled={!match.teamAId}
                className="flex items-center gap-2 mx-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <GroupsIcon />
                <span>Xem roster</span>
              </button>

              {/* Score Input */}
              {!isCompleted && (
                <div className="mt-4">
                  <label className="text-white font-semibold mb-2 block">
                    Điểm số
                  </label>
                  <input
                    type="number"
                    value={scoreA}
                    onChange={(e) => setScoreA(Number(e.target.value))}
                    min="0"
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white text-center text-2xl font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              {/* Winner Selection */}
              {!isCompleted && match.teamAId && (
                <div className="mt-4">
                  <label className="flex items-center justify-center gap-2 text-white cursor-pointer">
                    <input
                      type="radio"
                      name="winner"
                      checked={winnerId === match.teamAId}
                      onChange={() => setWinnerId(match.teamAId)}
                      className="w-5 h-5"
                    />
                    <span className="font-semibold">Đội thắng</span>
                  </label>
                </div>
              )}

              {winnerId === match.teamAId && (
                <span className="inline-block mt-2 text-4xl">👑</span>
              )}
            </div>

            {/* VS */}
            <div className="text-center">
              <div className="text-white text-5xl font-bold">VS</div>
            </div>

            {/* Team B */}
            <div className="text-center">
              <div className="mb-4">
                {match.teamBLogo ? (
                  <img
                    src={match.teamBLogo}
                    alt={match.teamBName}
                    className="w-24 h-24 mx-auto rounded-full object-cover border-4 border-red-500"
                  />
                ) : (
                  <div className="w-24 h-24 mx-auto rounded-full bg-red-500 flex items-center justify-center text-white font-bold text-3xl">
                    {match.teamBName.charAt(0)}
                  </div>
                )}
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {match.teamBName}
              </h2>
              <button
                onClick={() =>
                  match.teamBId &&
                  handleViewRoster(match.teamBId, match.teamBName)
                }
                disabled={!match.teamBId}
                className="flex items-center gap-2 mx-auto px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <GroupsIcon />
                <span>Xem roster</span>
              </button>

              {/* Score Input */}
              {!isCompleted && (
                <div className="mt-4">
                  <label className="text-white font-semibold mb-2 block">
                    Điểm số
                  </label>
                  <input
                    type="number"
                    value={scoreB}
                    onChange={(e) => setScoreB(Number(e.target.value))}
                    min="0"
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white text-center text-2xl font-bold focus:outline-none focus:border-red-500"
                  />
                </div>
              )}

              {/* Winner Selection */}
              {!isCompleted && match.teamBId && (
                <div className="mt-4">
                  <label className="flex items-center justify-center gap-2 text-white cursor-pointer">
                    <input
                      type="radio"
                      name="winner"
                      checked={winnerId === match.teamBId}
                      onChange={() => setWinnerId(match.teamBId)}
                      className="w-5 h-5"
                    />
                    <span className="font-semibold">Đội thắng</span>
                  </label>
                </div>
              )}

              {winnerId === match.teamBId && (
                <span className="inline-block mt-2 text-4xl">👑</span>
              )}
            </div>
          </div>
        </div>

        {/* Additional Info */}
        {!isCompleted && (
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 mb-6">
            <div className="space-y-4">
              {/* Result Image URL */}
              <div>
                <label className="text-white font-semibold mb-2 block flex items-center gap-2">
                  <UploadIcon />
                  Link hình ảnh kết quả
                </label>
                <input
                  type="text"
                  value={resultImageUrl}
                  onChange={(e) => setResultImageUrl(e.target.value)}
                  placeholder="https://example.com/result-image.jpg"
                  className="w-full px-4 py-2 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Referee Note */}
              <div>
                <label className="text-white font-semibold mb-2 block">
                  Ghi chú của trọng tài
                </label>
                <textarea
                  value={refereeNote}
                  onChange={(e) => setRefereeNote(e.target.value)}
                  placeholder="Nhập ghi chú về trận đấu (tùy chọn)..."
                  rows={4}
                  className="w-full px-4 py-2 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Submit Button */}
        {!isCompleted && (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl font-bold text-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <SaveIcon />
            {submitting ? "Đang lưu..." : "Lưu kết quả"}
          </button>
        )}

        {isCompleted && (
          <div className="bg-green-500/20 border-2 border-green-500 rounded-xl p-6 text-center">
            <p className="text-green-300 text-xl font-bold">
              Trận đấu đã hoàn thành
            </p>
            <p className="text-gray-300 mt-2">
              Đội thắng: {match.winnerName || "Chưa xác định"}
            </p>
          </div>
        )}
      </div>

      {/* Team Roster Modal */}
      {showRosterModal && selectedTeamId && (
        <TeamRosterModal
          isOpen={showRosterModal}
          onClose={() => setShowRosterModal(false)}
          teamName={selectedTeamName}
          roster={loadingRoster ? [] : roster}
          matchId={match.matchId}
          tournamentRegistrationId={selectedTeamId}
          onReportSuccess={() => {
            // Reload roster after ban
            if (selectedTeamId) {
              handleViewRoster(selectedTeamId, selectedTeamName);
            }
          }}
        />
      )}
    </div>
  );
};

export default MatchDetail;
