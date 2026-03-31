import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useAuth } from "../../../../../../context/AuthContext";
import tournamentRegistrationService from "../../../../services/tournamentRegistrationService";

interface Props {
  tournamentId: number;
  teamId: number;
  initialIsRecruiting: boolean;
  onRefresh: () => void;
}

export default function RecruitmentToggle({
  tournamentId,
  teamId,
  initialIsRecruiting,
  onRefresh,
}: Props) {
  const { user } = useAuth();
  const [isRecruiting, setIsRecruiting] = useState(initialIsRecruiting);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Chỉ update từ server, không tự động bật
    setIsRecruiting(initialIsRecruiting);
  }, [initialIsRecruiting]);

  useEffect(() => {
    console.log("🔍 RecruitmentToggle mounted - Current user:", user);
  }, [user]);

  const handleToggle = async () => {
    if (!user) {
      console.error("❌ User not found - cannot toggle recruiting status");
      toast.error("Không tìm thấy thông tin người dùng. Vui lòng đăng nhập lại.");
      return;
    }

    console.log("✅ Current user:", user);
    setIsLoading(true);
    try {
      const newStatus = !isRecruiting;
      console.log(`🔄 Toggling recruiting status to: ${newStatus}`);
      
      await tournamentRegistrationService.toggleRecruitingStatus(
        tournamentId,
        teamId,
        { isRecruiting: newStatus }
      );
      
      setIsRecruiting(newStatus);
      toast.success(`Đã ${newStatus ? "mở" : "đóng"} trạng thái tuyển thành viên.`);
      onRefresh();
    } catch (error: any) {
      console.error("❌ Toggle recruiting failed:", error);
      toast.error(error?.response?.data?.message || "Cập nhật thất bại.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-800/40 border border-gray-700/40 rounded-lg p-3 flex items-center justify-between">
      <div>
        <h4 className="font-semibold text-white text-sm">
          Trạng thái Tuyển Thành Viên
        </h4>
        <p className="text-xs text-gray-400 mt-0.5">
          Bật để đội hiển thị công khai cho người chơi khác
        </p>
      </div>
      <button
        onClick={handleToggle}
        disabled={isLoading}
        type="button"
        className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 ${
          isRecruiting ? "bg-green-500" : "bg-gray-600"
        }`}
        role="switch"
        aria-checked={isRecruiting}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            isRecruiting ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

