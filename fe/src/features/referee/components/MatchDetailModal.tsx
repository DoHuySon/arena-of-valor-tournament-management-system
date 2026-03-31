import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ArrowBackIosIcon from "@mui/icons-material/ArrowBackIos";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import CloseIcon from "@mui/icons-material/Close";
import EventIcon from "@mui/icons-material/Event";
import ImageIcon from "@mui/icons-material/Image";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PeopleIcon from "@mui/icons-material/People";
import ReportIcon from "@mui/icons-material/Report";
import SaveIcon from "@mui/icons-material/Save";
import StopIcon from "@mui/icons-material/Stop";
import UploadIcon from "@mui/icons-material/Upload";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  finishMatch,
  getMatchResults,
  getMyMatches,
  getTeamRoster,
  MatchResultList,
  RefereeMatch,
  saveMatchResult,
  updateMatchResult,
} from "../../../api/refereeAPI";
import { isConflictError } from "../../../utils/conflictHandler";
import { createTeamReport } from "../../../api/reportAPI";
import { formatDate, formatTime, getStatusColor, translateMatchStatus, translatePosition, translateRole, translateRound } from "../utils/formatters";

interface MatchDetailModalProps {
  match: RefereeMatch;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const MatchDetailModal: React.FC<MatchDetailModalProps> = ({
  match,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [scoreA, setScoreA] = useState<number>(match.scoreA || 0);
  const [scoreB, setScoreB] = useState<number>(match.scoreB || 0);
  const [finishing, setFinishing] = useState(false);
  const [previousResults, setPreviousResults] = useState<MatchResultList[]>([]);
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null);
  const [selectedImageUrls, setSelectedImageUrls] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);

  // Score entry modal state
  const [showScoreEntryModal, setShowScoreEntryModal] = useState(false);
  const [evidenceText, setEvidenceText] = useState("");
  const [evidenceImages, setEvidenceImages] = useState<File[]>([]);
  const [selectedWinner, setSelectedWinner] = useState<"A" | "B" | null>(null);
  const [submittingScore, setSubmittingScore] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [finishType, setFinishType] = useState<"NORMAL" | "DOUBLE_FORFEIT" | "KNOCKOUT">("NORMAL");
  const [showTeamMembers, setShowTeamMembers] = useState(false);
  const [selectedTeamName, setSelectedTeamName] = useState<string>("");
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [selectedTeamForReport, setSelectedTeamForReport] = useState<{ registrationId: number; teamName: string; memberCount: number } | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportDescription, setReportDescription] = useState("");
  const [reportEvidence, setReportEvidence] = useState<File | null>(null);
  const [submittingReport, setSubmittingReport] = useState(false);

  // Sync scores when match prop changes
  useEffect(() => {
    setScoreA(match.scoreA || 0);
    setScoreB(match.scoreB || 0);
  }, [match.scoreA, match.scoreB]);

  // Load previous results when modal opens
  useEffect(() => {
    if (isOpen) {
      loadPreviousResults();
    }
  }, [isOpen, match.matchId]);

  const loadPreviousResults = async () => {
    try {
      const results = await getMatchResults(match.matchId);
      setPreviousResults(results);
    } catch (error) {
      console.error("Failed to load previous results:", error);
    }
  };

  const handleEvidenceImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setEvidenceImages(prevImages => [...prevImages, ...filesArray]);
    }
  };

  const handleRemoveImage = (index: number) => {
    setEvidenceImages(prevImages => prevImages.filter((_, i) => i !== index));
  };

  const handleSubmitScoreEntry = async () => {
    if (!selectedWinner) {
      toast.error("Vui lòng chọn đội được ghi điểm");
      return;
    }

    if (!evidenceText.trim() && evidenceImages.length === 0) {
      toast.error("Vui lòng cung cấp kết quả trận đấu (văn bản hoặc hình ảnh)");
      return;
    }

    try {
      setSubmittingScore(true);

      // Assign score to selected team (CUMULATIVE - add 1 point to current score)
      const newScoreA = selectedWinner === "A" ? scoreA + 1 : scoreA;
      const newScoreB = selectedWinner === "B" ? scoreB + 1 : scoreB;

      // Update scores in main state
      setScoreA(newScoreA);
      setScoreB(newScoreB);

      // Update match result (cumulative scores)
      // KHÔNG gửi winnerId khi chỉ ghi điểm - winner chỉ được xác định khi finish match
      await updateMatchResult({
        matchId: match.matchId,
        scoreA: newScoreA,
        scoreB: newScoreB,
      });

      // Save match result with all images in ONE request
      const note = evidenceText.trim() || (evidenceImages.length > 0 ? `Kết quả trận đấu: ${evidenceImages.length} ảnh` : "");

      await saveMatchResult({
        matchId: match.matchId,
        resultImages: evidenceImages.length > 0 ? evidenceImages : undefined,
        refereeNote: note,
      });

      toast.success("Đã ghi điểm kèm kết quả trận đấu.");

      // Reload previous results to show new entries
      await loadPreviousResults();

      setShowScoreEntryModal(false);

      // Reset form
      setEvidenceText("");
      setEvidenceImages([]);
      setSelectedWinner(null);

      if (onSuccess) {
        await onSuccess();
      }

      // Close the main modal after successful submission with delay to show toast
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (error: any) {
      console.error("Failed to submit score:", error);
      if (isConflictError(error)) {
        // Refresh match data khi có conflict
        try {
          const updatedMatches = await getMyMatches();
          const updatedMatch = updatedMatches.find(m => m.matchId === match.matchId);
          if (updatedMatch) {
            setScoreA(updatedMatch.scoreA || 0);
            setScoreB(updatedMatch.scoreB || 0);
            toast.warning(error?.response?.data?.message ||
              "Tỉ số đã được cập nhật. Đã tự động làm mới dữ liệu. Vui lòng kiểm tra lại.");
          }
        } catch (refreshError) {
          console.error("Failed to refresh match data:", refreshError);
        }
      } else {
        toast.error(error?.response?.data?.message || "Không thể cập nhật tỉ số");
      }
    } finally {
      setSubmittingScore(false);
    }
  };

  const handleViewTeam = async (registrationId: number, teamName: string) => {
    setSelectedTeamName(teamName);
    setShowTeamMembers(true);
    setLoadingMembers(true);

    try {
      const members = await getTeamRoster(registrationId);
      setTeamMembers(members);
    } catch (error: any) {
      toast.error("Không thể tải danh sách thành viên");
      console.error(error);
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleOpenReportModal = (registrationId: number, teamName: string) => {
    setSelectedTeamForReport({ registrationId, teamName, memberCount: 0 });
    setReportDescription("");
    setReportEvidence(null);
    setShowReportModal(true);
  };

  const handleSubmitTeamReport = async () => {
    if (!selectedTeamForReport) return;

    if (!reportDescription.trim()) {
      toast.error("Vui lòng nhập mô tả vi phạm");
      return;
    }

    if (!reportEvidence) {
      toast.error("Vui lòng upload Kết quả trận đấu (hình ảnh)");
      return;
    }

    try {
      setSubmittingReport(true);

      await createTeamReport(
        {
          registrationId: selectedTeamForReport.registrationId,
          matchId: match.matchId,
          type: "IN_MATCH",
          reason: reportDescription,
        },
        reportEvidence
      );

      toast.success(`Đã gửi báo cáo vi phạm của đội ${selectedTeamForReport.teamName}`);
      setShowReportModal(false);
      setReportDescription("");
      setReportEvidence(null);
    } catch (error: any) {
      console.error("Failed to submit team report:", error);
      toast.error(error?.response?.data?.message || "Không thể gửi báo cáo");
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleFinishMatch = async () => {
    const statusLower = match.matchStatus?.toLowerCase();
    const isRunning = statusLower === "running";

    // Determine winner and finish type based on match state and check-in status
    let winnerId = 0;
    

    if (isRunning) {
      // Match is running - normal finish
      if (scoreA > scoreB && match.teamARegistrationId) {
        winnerId = match.teamARegistrationId;
      } else if (scoreB > scoreA && match.teamBRegistrationId) {
        winnerId = match.teamBRegistrationId;
      }

      if (winnerId === 0) {
        toast.error("Không thể xác định đội thắng. Vui lòng nhập tỉ số trước.");
        return;
      }
      
      setFinishType("NORMAL");
    } else {
      // Match not running - check disqualification status first
      const teamADisqualified = match.teamACheckInStatus === 'DISQUALIFIED';
      const teamBDisqualified = match.teamBCheckInStatus === 'DISQUALIFIED';
      const teamAChecked = match.teamACheckedIn;
      const teamBChecked = match.teamBCheckedIn;

      if (teamADisqualified && teamBDisqualified) {
        // Both teams disqualified - double forfeit with no winner
        winnerId = 0;
        setFinishType("DOUBLE_FORFEIT");
        setScoreA(0);
        setScoreB(0);
      } else if (teamADisqualified) {
        // Only team A disqualified - team B wins 2-0
        winnerId = match.teamBRegistrationId || 0;
        setFinishType("KNOCKOUT");
        setScoreA(0);
        setScoreB(2);
      } else if (teamBDisqualified) {
        // Only team B disqualified - team A wins 2-0
        winnerId = match.teamARegistrationId || 0;
        setFinishType("KNOCKOUT");
        setScoreA(2);
        setScoreB(0);
      } else if (teamAChecked && !teamBChecked) {
        // Only team A checked in - team A wins
        winnerId = match.teamARegistrationId || 0;
        setFinishType("KNOCKOUT");
        setScoreA(2);
        setScoreB(0);
      } else if (!teamAChecked && teamBChecked) {
        // Only team B checked in - team B wins
        winnerId = match.teamBRegistrationId || 0;
        setFinishType("KNOCKOUT");
        setScoreA(0);
        setScoreB(2);
      } else if (!teamAChecked && !teamBChecked) {
        // Neither team checked in - double forfeit
        winnerId = 0;
        setFinishType("DOUBLE_FORFEIT");
        setScoreA(0);
        setScoreB(0);
      } else {
        // Both checked in but match not started - manual selection needed
        if (scoreA > scoreB && match.teamARegistrationId) {
          winnerId = match.teamARegistrationId;
        } else if (scoreB > scoreA && match.teamBRegistrationId) {
          winnerId = match.teamBRegistrationId;
        }

        if (winnerId === 0) {
          toast.error("Không thể xác định đội thắng. Vui lòng nhập tỉ số trước.");
          return;
        }

        // Default to KNOCKOUT, but allow changing in modal
        setFinishType("KNOCKOUT");
      }
    }

    // Show confirmation dialog
    setShowFinishConfirm(true);
  };

  const handleConfirmFinish = async () => {
    try {
      setFinishing(true);

      // Determine winner - use REGISTRATION ID not team ID
      // For DOUBLE_FORFEIT, winnerId should be 0 (no winner)
      let winnerId = 0;
      if (finishType === "DOUBLE_FORFEIT") {
        winnerId = 0;
      } else if (scoreA > scoreB && match.teamARegistrationId) {
        winnerId = match.teamARegistrationId;
      } else if (scoreB > scoreA && match.teamBRegistrationId) {
        winnerId = match.teamBRegistrationId;
      }

      await finishMatch(match.matchId, {
        winnerId,
        finishType,
        scoreA,
        scoreB,
      });

      toast.success("Đã kết thúc trận đấu thành công");

      // Delay closing modal to allow toast to display
      setTimeout(() => {
        setShowFinishConfirm(false);
      }, 1500);

      if (onSuccess) {
        await onSuccess();
      }

      onClose();
    } catch (error: any) {
      if (isConflictError(error)) {
        // Refresh match data khi có conflict
        try {
          const updatedMatches = await getMyMatches();
          const updatedMatch = updatedMatches.find(m => m.matchId === match.matchId);
          if (updatedMatch) {
            setScoreA(updatedMatch.scoreA || 0);
            setScoreB(updatedMatch.scoreB || 0);
            toast.warning(error?.response?.data?.message ||
              "Trận đấu đã được cập nhật. Đã tự động làm mới dữ liệu. Vui lòng kiểm tra lại.");
            setShowFinishConfirm(false);
          }
        } catch (refreshError) {
          console.error("Failed to refresh match data:", refreshError);
          toast.error("Không thể làm mới dữ liệu. Vui lòng refresh trang.");
        }
      } else {
        console.error("Failed to finish match:", error);
        toast.error(error?.response?.data?.message || "Không thể kết thúc trận đấu");
      }
    } finally {
      setFinishing(false);
    }
  };

  if (!isOpen) return null;

  const statusLower = match.matchStatus?.toLowerCase();
  const isCompleted = statusLower === "completed" || statusLower === "finished";
  const isRunning = statusLower === "running";

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 overflow-y-auto">
        <div
          className="bg-brand-surface rounded-xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-brand-border"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 bg-brand-surface-dark/95 backdrop-blur-sm border-b border-brand-border p-3 flex items-center justify-between z-10">
            <div className="flex-1">
              <h2 className="text-xl font-bold text-white">{match.tournamentTitle}</h2>
              <p className="text-gray-300 text-xs">
                {translateRound(match.roundName)} - Trận {match.matchId}
              </p>
            </div>

            {/* Status Badge - Nhấp nháy */}
            <div className="mx-3">
              <span
                className={`inline-block px-2.5 py-1 rounded-full text-white text-xs font-semibold ${getStatusColor(
                  match.matchStatus
                )} ${match.matchStatus === "RUNNING" || match.matchStatus === "IN_PROGRESS"
                    ? "animate-pulse shadow-lg"
                    : ""
                  }`}
              >
                {translateMatchStatus(match.matchStatus)}
              </span>
            </div>

            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <CloseIcon className="text-white" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 space-y-3">
            {/* Teams and Score */}
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                {/* Team A */}
                <div className="text-center">
                  <div className="mb-2">
                    {match.teamALogo ? (
                      <img
                        src={match.teamALogo}
                        alt={match.teamAName}
                        className="w-12 h-12 mx-auto rounded-full object-cover border-2 border-blue-500"
                      />
                    ) : (
                      <div className="w-12 h-12 mx-auto rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-base">
                        {match.teamAName.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <h3 className="text-base font-bold text-white">{match.teamAName}</h3>
                  </div>

                  {match.teamAId && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleViewTeam(match.teamARegistrationId!, match.teamAName)}
                        className="flex-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs flex items-center gap-1 justify-center transition-colors"
                      >
                        <PeopleIcon sx={{ fontSize: 14 }} />
                        Xem thành viên
                      </button>
                      {isRunning && (
                        <button
                          onClick={() => handleOpenReportModal(match.teamARegistrationId!, match.teamAName)}
                          className="flex-1 px-3 py-1 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg text-xs flex items-center gap-1 justify-center transition-colors"
                        >
                          <ReportIcon sx={{ fontSize: 14 }} />
                          Báo cáo đội
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* VS + Date & Time */}
                <div className="text-center">
                  {/* Score Display */}
                  <div className="text-white text-3xl font-bold mb-1">
                    {scoreA} - {scoreB}
                  </div>
                  <div className="text-white text-xl font-bold mb-2">VS</div>
                  <div className="space-y-1 text-xs text-gray-300">
                    <div className="flex items-center justify-center gap-1.5">
                      <AccessTimeIcon className="text-purple-400" sx={{ fontSize: 14 }} />
                      <span>
                        {formatTime(match.startTime)} - {formatTime(match.endTime)}
                      </span>
                    </div>
                    <div className="flex items-center justify-center gap-1.5">
                      <EventIcon className="text-purple-400" sx={{ fontSize: 14 }} />
                      <span>{formatDate(match.matchDate)}</span>
                    </div>
                    {match.venueName && (
                      <div className="flex items-center justify-center gap-1.5">
                        <LocationOnIcon className="text-purple-400" sx={{ fontSize: 14 }} />
                        <span className="truncate">{match.venueName}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Team B */}
                <div className="text-center">
                  <div className="mb-2">
                    {match.teamBLogo ? (
                      <img
                        src={match.teamBLogo}
                        alt={match.teamBName}
                        className="w-12 h-12 mx-auto rounded-full object-cover border-2 border-red-500"
                      />
                    ) : (
                      <div className="w-12 h-12 mx-auto rounded-full bg-red-500 flex items-center justify-center text-white font-bold text-base">
                        {match.teamBName.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <h3 className="text-base font-bold text-white">{match.teamBName}</h3>
                  </div>

                  {match.teamBId && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleViewTeam(match.teamBRegistrationId!, match.teamBName)}
                        className="flex-1 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs flex items-center gap-1 justify-center transition-colors"
                      >
                        <PeopleIcon sx={{ fontSize: 14 }} />
                        Xem thành viên
                      </button>
                      {isRunning && (
                        <button
                          onClick={() => handleOpenReportModal(match.teamBRegistrationId!, match.teamBName)}
                          className="flex-1 px-3 py-1 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg text-xs flex items-center gap-1 justify-center transition-colors"
                        >
                          <ReportIcon sx={{ fontSize: 14 }} />
                          Báo cáo đội
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Previous Results */}
            {previousResults.length > 0 && (
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 border border-white/20">
                <h3 className="text-white text-sm font-semibold mb-2">
                  Lịch sử cập nhật ({previousResults.length} trận)
                </h3>
                <div className="space-y-1.5">
                  {previousResults.map((result) => (
                    <div
                      key={result.id}
                      className="flex items-center justify-between bg-white/5 rounded-lg p-2 border border-white/10"
                    >
                      <div className="flex-1">
                        <p className="text-white text-xs font-semibold">
                          Trận {result.gameNumber}
                        </p>
                        <p className="text-gray-400 text-[10px]">
                          {new Date(result.submittedAt).toLocaleString("vi-VN")}
                        </p>
                        {result.refereeNote && (
                          <p className="text-gray-300 text-[10px] mt-0.5 italic">
                            {result.refereeNote}
                          </p>
                        )}
                      </div>
                      {(result.resultImageUrls && result.resultImageUrls.length > 0) || result.resultImageUrl ? (
                        <button
                          onClick={() => {
                            if (result.resultImageUrls && result.resultImageUrls.length > 0) {
                              // Multiple images
                              setSelectedImageUrls(result.resultImageUrls);
                              setCurrentImageIndex(0);
                              setSelectedImageUrl(result.resultImageUrls[0]);
                            } else if (result.resultImageUrl) {
                              // Single image
                              setSelectedImageUrls([result.resultImageUrl]);
                              setCurrentImageIndex(0);
                              setSelectedImageUrl(result.resultImageUrl);
                            }
                          }}
                          className="ml-2 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] flex items-center gap-1 transition-colors"
                        >
                          <ImageIcon sx={{ fontSize: 12 }} />
                          {result.resultImageUrls && result.resultImageUrls.length > 1 ? (
                            <span>Xem ảnh ({result.resultImageUrls.length})</span>
                          ) : (
                            <span>Xem ảnh</span>
                          )}
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-1.5">
              {isRunning && (
                <>
                  <button
                    onClick={() => {
                      setShowScoreEntryModal(true);
                    }}
                    className="flex-1 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg font-semibold transition-all flex items-center justify-center gap-1.5 text-xs"
                  >
                    <SaveIcon sx={{ fontSize: 14 }} />
                    Ghi Điểm
                  </button>
                  <button
                    onClick={handleFinishMatch}
                    disabled={finishing}
                    className="flex-1 py-2 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-xs"
                  >
                    <StopIcon sx={{ fontSize: 14 }} />
                    {finishing ? "Đang kết thúc..." : "Kết thúc trận đấu"}
                  </button>
                </>
              )}
              {!isRunning && !isCompleted && (() => {
                const teamAHasAction = match.teamACheckedIn || match.teamACheckInStatus === 'DISQUALIFIED';
                const teamBHasAction = match.teamBCheckedIn || match.teamBCheckInStatus === 'DISQUALIFIED';
                const bothTeamsHaveAction = teamAHasAction && teamBHasAction;

                // Chỉ hiện nút khi có ít nhất 1 đội bỏ giải
                // Nếu cả 2 đều check-in thì phải bắt đầu trận đấu trước
                const hasDisqualification = match.teamACheckInStatus === 'DISQUALIFIED' || match.teamBCheckInStatus === 'DISQUALIFIED';

                return bothTeamsHaveAction && hasDisqualification;
              })() && (
                <button
                  onClick={handleFinishMatch}
                  disabled={finishing}
                  className="flex-1 py-2 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 text-xs"
                >
                  <StopIcon sx={{ fontSize: 14 }} />
                  {finishing ? "Đang kết thúc..." :
                    (match.teamACheckInStatus === 'DISQUALIFIED' && match.teamBCheckInStatus === 'DISQUALIFIED') ? "Kết thúc (Cả 2 bỏ giải)" :
                    (match.teamACheckInStatus === 'DISQUALIFIED' || match.teamBCheckInStatus === 'DISQUALIFIED') ? "Kết thúc (1 đội bỏ giải)" :
                    (!match.teamACheckedIn && !match.teamBCheckedIn) ? "Kết thúc (Cả 2 bỏ giải)" :
                    (!match.teamACheckedIn || !match.teamBCheckedIn) ? "Kết thúc (1 đội bỏ giải)" :
                    "Kết thúc trận đấu (Xử thua)"}
                </button>
              )}
              {isCompleted && (
                <div className="flex-1 bg-green-500/20 border border-green-500 rounded-lg py-2 text-center">
                  <p className="text-green-300 font-semibold text-xs">
                    Trận đấu đã kết thúc.
                  </p>
                </div>
              )}
              {!isRunning && !isCompleted &&
                !(match.teamACheckedIn || match.teamBCheckedIn) &&
                !(match.teamACheckInStatus === 'DISQUALIFIED' || match.teamBCheckInStatus === 'DISQUALIFIED') && (
                <div className="flex-1 bg-yellow-500/20 border border-yellow-500 rounded-lg py-2 text-center">
                  <p className="text-yellow-300 font-semibold text-xs">
                    Vui lòng bắt đầu trận đấu trước
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Image Viewer Modal */}
      {selectedImageUrl && (
        <>
          <div
            className="fixed inset-0 bg-black/80 z-[60]"
            onClick={() => {
              setSelectedImageUrl(null);
              setSelectedImageUrls([]);
              setCurrentImageIndex(0);
            }}
          />
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div className="relative max-w-4xl max-h-[90vh] bg-white rounded-lg overflow-hidden">
              <button
                onClick={() => {
                  setSelectedImageUrl(null);
                  setSelectedImageUrls([]);
                  setCurrentImageIndex(0);
                }}
                className="absolute top-2 right-2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors z-10"
              >
                <CloseIcon />
              </button>

              {/* Image Counter */}
              {selectedImageUrls.length > 1 && (
                <div className="absolute top-2 left-2 px-3 py-1 bg-black/70 text-white rounded-full text-sm z-10">
                  {currentImageIndex + 1} / {selectedImageUrls.length}
                </div>
              )}

              {/* Previous Button */}
              {selectedImageUrls.length > 1 && currentImageIndex > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const newIndex = currentImageIndex - 1;
                    setCurrentImageIndex(newIndex);
                    setSelectedImageUrl(selectedImageUrls[newIndex]);
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors z-10"
                >
                  <ArrowBackIosIcon sx={{ fontSize: 20, marginLeft: '4px' }} />
                </button>
              )}

              {/* Next Button */}
              {selectedImageUrls.length > 1 && currentImageIndex < selectedImageUrls.length - 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const newIndex = currentImageIndex + 1;
                    setCurrentImageIndex(newIndex);
                    setSelectedImageUrl(selectedImageUrls[newIndex]);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors z-10"
                >
                  <ArrowForwardIosIcon sx={{ fontSize: 20 }} />
                </button>
              )}

              <img
                src={selectedImageUrl}
                alt="Kết quả trận đấu"
                className="max-w-full max-h-[90vh] object-contain"
              />
            </div>
          </div>
        </>
      )}

      {/* Finish Match Confirmation Modal */}
      {showFinishConfirm && (
        <>
          <div className="fixed inset-0 bg-black/80 z-[60]" />
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div className="bg-brand-surface rounded-xl max-w-md w-full p-6 shadow-2xl border border-brand-border">
              <h3 className="text-xl font-bold text-white mb-4">Xác nhận kết thúc trận đấu</h3>

              {/* Winner Display */}
              <div className="bg-white/10 rounded-lg p-4 mb-4">
                <p className="text-gray-300 mb-2">
                  {finishType === "DOUBLE_FORFEIT" ? "Kết quả:" : "Đội thắng:"}
                </p>
                <p className="text-white font-bold text-lg">
                  {finishType === "DOUBLE_FORFEIT" ? (
                    <span className="text-red-400">Cả hai đội bỏ giải</span>
                  ) : (
                    <>
                      {scoreA > scoreB ? match.teamAName : match.teamBName}
                      <span className="text-green-400 ml-2">({scoreA > scoreB ? scoreA : scoreB} - {scoreA > scoreB ? scoreB : scoreA})</span>
                    </>
                  )}
                </p>
              </div>

              {/* Finish Type Display/Dropdown */}
              {isRunning ? (
                <div className="mb-6 bg-blue-500/20 border border-blue-500/30 rounded-lg p-4">
                  <p className="text-blue-300 text-sm font-medium">
                    Kết thúc bình thường
                  </p>
                </div>
              ) : (match.teamACheckedIn && match.teamBCheckedIn) && (
                <div className="mb-6">
                  <label className="block text-gray-300 mb-2 text-sm font-medium">
                    Loại kết thúc trận đấu
                  </label>
                  <select
                    value={finishType}
                    onChange={(e) => setFinishType(e.target.value as any)}
                    className="w-full bg-white/10 border border-purple-500/30 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="KNOCKOUT" className="bg-slate-800">Xử thua (phạm quy / bỏ cuộc)</option>
                    <option value="DOUBLE_FORFEIT" className="bg-slate-800">Xử thua cả hai đội</option>
                  </select>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowFinishConfirm(false)}
                  disabled={finishing}
                  className="flex-1 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  onClick={handleConfirmFinish}
                  disabled={finishing}
                  className="flex-1 py-2 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {finishing ? "Đang xử lý..." : "Xác nhận"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Team Members Modal */}
      {showTeamMembers && (
        <>
          <div className="fixed inset-0 bg-black/80 z-[60]" onClick={() => setShowTeamMembers(false)} />
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div className="bg-brand-surface rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-2xl border border-brand-border">
              <div className="sticky top-0 bg-brand-surface-dark/95 backdrop-blur-sm border-b border-brand-border p-4 flex items-center justify-between">
                <h3 className="text-xl font-bold text-white">Thành viên - {selectedTeamName}</h3>
                <button
                  onClick={() => setShowTeamMembers(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <CloseIcon className="text-white" />
                </button>
              </div>

              <div className="p-4">
                {loadingMembers ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : teamMembers.length === 0 ? (
                  <p className="text-gray-400 text-center py-8">Không có thành viên nào</p>
                ) : (
                  <div className="space-y-3">
                    {teamMembers.map((member) => (
                      <div
                        key={member.rosterId}
                        className="bg-white/5 backdrop-blur-sm rounded-lg p-4 border border-white/20"
                      >
                        <div className="flex items-center gap-4">
                          {member.userAvatar ? (
                            <img
                              src={member.userAvatar}
                              alt={member.realName}
                              className="w-12 h-12 rounded-full object-cover border-2 border-purple-500"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-purple-500 flex items-center justify-center text-white font-bold">
                              {member.realName.charAt(0)}
                            </div>
                          )}

                          <div className="flex-1">
                            <h4 className="text-white font-bold">{member.realName}</h4>
                            <p className="text-gray-400 text-sm">{member.inGameName}</p>
                            <p className="text-gray-500 text-xs">{translatePosition(member.position)} • {translateRole(member.role)}</p>
                          </div>

                          {/* Ban Status Badge - Only show ACTIVE */}
                          {member.banStatus === 'ACTIVE' && (
                            <div className="flex-shrink-0">
                              <div className="px-3 py-1.5 bg-red-600 text-white rounded-lg font-semibold text-xs">
                                Đang cấm
                              </div>
                            </div>
                          )}
                        </div>

                        {member.banStatus === 'ACTIVE' && member.banReason && (
                          <div className="mt-2 p-2 bg-red-500/20 border border-red-500 rounded text-xs">
                            <p className="text-red-300 font-semibold">⚠️ Thông tin cấm</p>
                            <p className="text-gray-400 mt-1">Lý do: {member.banReason}</p>
                            {member.banEndDate && (
                              <p className="text-gray-400">Hết hạn: {new Date(member.banEndDate).toLocaleDateString('vi-VN')}</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Report Modal (IN_MATCH) */}
      {showReportModal && selectedTeamForReport && (
        <>
          <div className="fixed inset-0 bg-black/90 z-[80]" onClick={() => setShowReportModal(false)} />
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <div className="bg-brand-surface rounded-xl max-w-md w-full p-6 shadow-2xl border border-red-500/30">
              <h3 className="text-xl font-bold text-white mb-4">Báo cáo vi phạm trong thi đấu</h3>

              <div className="bg-white/10 rounded-lg p-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white font-bold text-lg">
                    {selectedTeamForReport.teamName.charAt(0)}
                  </div>
                  <div>
                    <p className="text-white font-bold text-lg">{selectedTeamForReport.teamName}</p>
                    <p className="text-gray-400 text-sm">Báo cáo toàn đội</p>
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-gray-300 mb-2 text-sm font-medium">
                  Loại vi phạm
                </label>
                <input
                  type="text"
                  value="Vi phạm trong thi đấu"
                  disabled
                  className="w-full bg-white/5 border border-red-500/30 rounded-lg px-4 py-2 text-white"
                />
              </div>

              <div className="mb-4">
                <label className="block text-gray-300 mb-2 text-sm font-medium">
                  Mô tả vi phạm <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  rows={4}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                  placeholder="Mô tả chi tiết hành vi vi phạm của đội (ví dụ: sử dụng phần mềm hack, gian lận, hành vi phi thể thao...)"
                />
              </div>

              <div className="mb-6">
                <label className="block text-gray-300 mb-2 text-sm font-medium">
                  Kết quả trận đấu (hình ảnh) <span className="text-red-400">*</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setReportEvidence(e.target.files?.[0] || null)}
                  className="w-full px-2 py-2 bg-white/5 border border-white/20 rounded-lg text-white text-xs file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:bg-red-600 file:text-white hover:file:bg-red-700"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowReportModal(false)}
                  disabled={submittingReport}
                  className="flex-1 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Hủy
                </button>
                <button
                  onClick={handleSubmitTeamReport}
                  disabled={submittingReport}
                  className="flex-1 py-2 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submittingReport ? "Đang gửi..." : "Gửi báo cáo"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Score Entry Modal */}
      {showScoreEntryModal && (
        <>
          <div className="fixed inset-0 bg-black/90 z-[80]" onClick={() => setShowScoreEntryModal(false)} />
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
            <div className="bg-brand-surface rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-brand-border">
              <div className="sticky top-0 bg-brand-surface-dark/95 backdrop-blur-sm border-b border-brand-border p-4 flex items-center justify-between z-10">
                <h3 className="text-xl font-bold text-white">
                  Chọn Đội Và Xác Nhận
                </h3>
                <button
                  onClick={() => {
                    setShowScoreEntryModal(false);
                    setEvidenceText("");
                    setEvidenceImages([]);
                    setSelectedWinner(null);
                  }}
                  disabled={submittingScore}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <CloseIcon className="text-white" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {/* Winner Selection */}
                <div>
                  <label className="block text-white font-semibold mb-2">
                    Chọn Đội Được Ghi Điểm <span className="text-red-400">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setSelectedWinner("A")}
                      className={`flex flex-col items-center gap-3 p-4 rounded-lg border-2 transition-all ${selectedWinner === "A"
                          ? "bg-blue-600 border-blue-400 text-white"
                          : "bg-white/5 border-white/20 text-gray-300 hover:border-blue-400"
                        }`}
                      disabled={submittingScore}
                    >
                      {match.teamALogo ? (
                        <img src={match.teamALogo} alt={match.teamAName} className="w-16 h-16 rounded-full object-cover" />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-2xl">
                          {match.teamAName.charAt(0)}
                        </div>
                      )}
                      <span className="font-bold text-lg">{match.teamAName}</span>
                    </button>
                    <button
                      onClick={() => setSelectedWinner("B")}
                      className={`flex flex-col items-center gap-3 p-4 rounded-lg border-2 transition-all ${selectedWinner === "B"
                          ? "bg-red-600 border-red-400 text-white"
                          : "bg-white/5 border-white/20 text-gray-300 hover:border-red-400"
                        }`}
                      disabled={submittingScore}
                    >
                      {match.teamBLogo ? (
                        <img src={match.teamBLogo} alt={match.teamBName} className="w-16 h-16 rounded-full object-cover" />
                      ) : (
                        <div className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center text-white font-bold text-2xl">
                          {match.teamBName.charAt(0)}
                        </div>
                      )}
                      <span className="font-bold text-lg">{match.teamBName}</span>
                    </button>
                  </div>
                </div>

                {/* Evidence Text */}
                <div>
                  <label className="block text-white font-semibold mb-2">Kết quả trận đấu (văn bản)</label>
                  <textarea
                    value={evidenceText}
                    onChange={(e) => setEvidenceText(e.target.value)}
                    placeholder="Mô tả chi tiết về kết quả trận đấu, các sự kiện quan trọng..."
                    rows={3}
                    className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-none"
                    disabled={submittingScore}
                  />
                </div>

                {/* Evidence Images */}
                <div>
                  <label className="block text-white font-semibold mb-2">Kết quả trận đấu (hình ảnh)</label>
                  <div className="space-y-2">
                    <label className="flex items-center justify-center gap-2 px-4 py-3 bg-white/10 border-2 border-dashed border-white/20 rounded-lg cursor-pointer hover:border-purple-500 transition-all">
                      <UploadIcon className="text-purple-400" />
                      <span className="text-white font-semibold">Chọn nhiều ảnh</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleEvidenceImagesChange}
                        disabled={submittingScore}
                        className="hidden"
                      />
                    </label>

                    {/* Display selected images */}
                    {evidenceImages.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {evidenceImages.map((file, index) => (
                          <div key={index} className="relative group">
                            <img
                              src={URL.createObjectURL(file)}
                              alt={`Evidence ${index + 1}`}
                              className="w-full h-24 object-cover rounded-lg border border-white/20"
                            />
                            <button
                              onClick={() => handleRemoveImage(index)}
                              disabled={submittingScore}
                              className="absolute top-1 right-1 p-1 bg-red-600 hover:bg-red-700 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <CloseIcon sx={{ fontSize: 16 }} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <p className="text-gray-400 text-xs mt-1">* Cần cung cấp ít nhất văn bản hoặc hình ảnh</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="sticky bottom-0 bg-brand-surface-dark/95 backdrop-blur-sm border-t border-brand-border p-4 flex justify-end gap-3">
                <button
                  onClick={handleSubmitScoreEntry}
                  disabled={submittingScore}
                  className="px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submittingScore ? "Đang lưu..." : "Xác Nhận Ghi Điểm"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};
