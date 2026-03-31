import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ComponentCard from "../../../components/common/ComponentCard";
import {
  getTeamsForCheckIn,
  checkInTeam,
  disqualifyTeam,
  TeamCheckInDTO,
  CheckInRequest,
  DisqualifyRequest,
} from "../../../api/checkInAPI";
import { toast } from "react-toastify";

const RefereeCheckInPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [teams, setTeams] = useState<TeamCheckInDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<TeamCheckInDTO | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState<"checkin" | "disqualify">("checkin");
  const [disqualifyReason, setDisqualifyReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const tournamentId = searchParams.get("tournamentId");
  const matchId = searchParams.get("matchId");

  useEffect(() => {
    loadTeams();
  }, [tournamentId, matchId]);

  const loadTeams = async () => {
    setLoading(true);
    try {
      const data = await getTeamsForCheckIn(
        tournamentId ? parseInt(tournamentId) : undefined,
        matchId ? parseInt(matchId) : undefined
      );
      setTeams(data);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể tải danh sách đội");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (team: TeamCheckInDTO, action: "checkin" | "disqualify") => {
    if (team.checkInStatus !== "PENDING") {
      toast.warning("Đội này đã được xử lý");
      return;
    }

    // Check if past deadline for check-in
    const now = new Date();
    const deadline = new Date(team.checkInDeadline);
    
    if (action === "checkin" && now > deadline) {
      toast.error("Đã quá thời gian check-in. Vui lòng chọn 'Bỏ giải'");
      return;
    }

    setSelectedTeam(team);
    setModalAction(action);
    setDisqualifyReason("");
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!selectedTeam) return;

    if (modalAction === "disqualify" && !disqualifyReason.trim()) {
      toast.error("Vui lòng nhập lý do bỏ giải");
      return;
    }

    setSubmitting(true);
    try {
      if (modalAction === "checkin") {
        const request: CheckInRequest = {
          teamId: selectedTeam.teamId,
          matchId: selectedTeam.matchId,
        };
        await checkInTeam(request);
        toast.success("Check-in thành công!");
      } else {
        const request: DisqualifyRequest = {
          teamId: selectedTeam.teamId,
          matchId: selectedTeam.matchId,
          reason: disqualifyReason.trim(),
        };
        await disqualifyTeam(request);
        toast.success("Đã bỏ giải đội này");
      }

      setShowModal(false);
      loadTeams();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Không thể thực hiện thao tác");
    } finally {
      setSubmitting(false);
    }
  };

  const getCardColor = (status: string) => {
    switch (status) {
      case "CHECKED_IN":
        return "border-green-500 bg-green-50 dark:bg-green-900/20";
      case "DISQUALIFIED":
        return "border-red-500 bg-red-50 dark:bg-red-900/20";
      default:
        return "border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "CHECKED_IN":
        return (
          <span className="px-3 py-1 text-sm font-medium bg-green-100 text-green-800 rounded-full">
            Đã check-in
          </span>
        );
      case "DISQUALIFIED":
        return (
          <span className="px-3 py-1 text-sm font-medium bg-red-100 text-red-800 rounded-full">
            Bỏ giải
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 text-sm font-medium bg-yellow-100 text-yellow-800 rounded-full">
            ⏳ Đang chờ
          </span>
        );
    }
  };

  const isDeadlinePassed = (deadline: string) => {
    return new Date() > new Date(deadline);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Quản lý Check-in
        </h1>
        <button
          onClick={loadTeams}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          {loading && (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          )}
          Làm mới
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
            {teams.length}
          </div>
          <div className="text-sm text-blue-700 dark:text-blue-300">Tổng số đội</div>
        </div>
        <div className="p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
          <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
            {teams.filter((t) => t.checkInStatus === "PENDING").length}
          </div>
          <div className="text-sm text-yellow-700 dark:text-yellow-300">Đang chờ</div>
        </div>
        <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
          <div className="text-2xl font-bold text-green-900 dark:text-green-100">
            {teams.filter((t) => t.checkInStatus === "CHECKED_IN").length}
          </div>
          <div className="text-sm text-green-700 dark:text-green-300">Đã check-in</div>
        </div>
        <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <div className="text-2xl font-bold text-red-900 dark:text-red-100">
            {teams.filter((t) => t.checkInStatus === "DISQUALIFIED").length}
          </div>
          <div className="text-sm text-red-700 dark:text-red-300">Bỏ giải</div>
        </div>
      </div>

      {/* Teams Grid */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : teams.length === 0 ? (
        <ComponentCard title="Không có đội nào" className="text-center">
          <p className="text-gray-500 dark:text-gray-400">
            Chưa có đội nào cần check-in
          </p>
        </ComponentCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((team) => (
            <div
              key={team.id}
              className={`p-6 rounded-2xl border-2 transition-all ${getCardColor(
                team.checkInStatus
              )}`}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                    {team.teamName}
                  </h3>
                  {getStatusBadge(team.checkInStatus)}
                </div>
              </div>

              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
                <div>
                  <strong>Trận đấu:</strong> {team.matchInfo}
                </div>
                <div>
                  <strong>Đội trưởng:</strong> {team.teamLeaderName}
                </div>
                <div>
                  <strong>Thời gian thi đấu:</strong>{" "}
                  {new Date(team.scheduledTime).toLocaleString("vi-VN")}
                </div>
                <div className={isDeadlinePassed(team.checkInDeadline) ? "text-red-600 font-semibold" : ""}>
                  <strong>Hạn check-in:</strong>{" "}
                  {new Date(team.checkInDeadline).toLocaleString("vi-VN")}
                  {isDeadlinePassed(team.checkInDeadline) && " ⚠️"}
                </div>

                {team.checkInStatus === "CHECKED_IN" && team.checkInTime && (
                  <div className="mt-3 p-3 bg-green-100 dark:bg-green-800/30 rounded">
                    <div>
                      <strong>Đã check-in lúc:</strong>{" "}
                      {new Date(team.checkInTime).toLocaleString("vi-VN")}
                    </div>
                    {team.checkInByName && (
                      <div>
                        <strong>Trọng tài:</strong> {team.checkInByName}
                      </div>
                    )}
                  </div>
                )}

                {team.checkInStatus === "DISQUALIFIED" && team.disqualifyReason && (
                  <div className="mt-3 p-3 bg-red-100 dark:bg-red-800/30 rounded">
                    <div>
                      <strong>Lý do bỏ giải:</strong> {team.disqualifyReason}
                    </div>
                    {team.checkInByName && (
                      <div>
                        <strong>Trọng tài:</strong> {team.checkInByName}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {team.checkInStatus === "PENDING" && (
                <div className="flex gap-2">
                  {!isDeadlinePassed(team.checkInDeadline) && (
                    <button
                      onClick={() => handleOpenModal(team, "checkin")}
                      className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
                    >
                      Check-in
                    </button>
                  )}
                  <button
                    onClick={() => handleOpenModal(team, "disqualify")}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium"
                  >
                    Bỏ giải
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Confirmation Modal */}
      {showModal && selectedTeam && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              {modalAction === "checkin" ? "Xác nhận Check-in" : "Xác nhận Bỏ giải"}
            </h2>

            <div className="mb-4 space-y-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Đội:</strong> {selectedTeam.teamName}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Trận đấu:</strong> {selectedTeam.matchInfo}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>Đội trưởng:</strong> {selectedTeam.teamLeaderName}
              </p>
            </div>

            {modalAction === "disqualify" && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Lý do bỏ giải <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={disqualifyReason}
                  onChange={(e) => setDisqualifyReason(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  placeholder="Ví dụ: Quá thời gian check-in, vi phạm quy định..."
                />
              </div>
            )}

            <div
              className={`p-3 rounded-lg mb-4 ${
                modalAction === "checkin"
                  ? "bg-green-50 dark:bg-green-900/20"
                  : "bg-red-50 dark:bg-red-900/20"
              }`}
            >
              <p
                className={`text-sm font-medium ${
                  modalAction === "checkin"
                    ? "text-green-800 dark:text-green-200"
                    : "text-red-800 dark:text-red-200"
                }`}
              >
                {modalAction === "checkin"
                  ? "Đội này sẽ được check-in và có thể tham gia trận đấu"
                  : "Đội này sẽ bị loại khỏi trận đấu và không thể tham gia"}
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                disabled={submitting}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
              >
                Hủy
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className={`px-4 py-2 text-white rounded-lg flex items-center gap-2 ${
                  modalAction === "checkin"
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
    </div>
  );
};

export default RefereeCheckInPage;
