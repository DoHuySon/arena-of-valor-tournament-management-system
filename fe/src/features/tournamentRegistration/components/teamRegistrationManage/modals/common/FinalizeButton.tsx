import { toast } from "react-toastify";

interface Props {
  isValid: boolean;
  registrationId: number | null;
  teamId: number | null;
  tournamentId: number;
  onOpenFinalize: () => void;
}

export default function FinalizeButton({
  isValid,
  registrationId,
  teamId,
  onOpenFinalize,
}: Props) {
  // --- LOGIC GIỮ NGUYÊN ---
  const handleFinalizeClick = () => {
    if (!isValid) {
      toast.warn(
        "Vui lòng hoàn thiện đội hình theo checklist trước khi tiếp tục."
      );
      return;
    }

    if (!registrationId || !teamId) {
      toast.error("Không tìm thấy thông tin đăng ký.");
      return;
    }
    
    onOpenFinalize();
  };

  // --- LAYOUT ĐÃ CẬP NHẬT ---
  return (
    <button
      onClick={handleFinalizeClick}
      disabled={!isValid}
      className={`w-full p-4 rounded-lg text-white font-bold text-lg transition-all duration-300 ease-in-out transform hover:scale-[1.02]
        ${
          !isValid
            ? "bg-gray-700 cursor-not-allowed opacity-50"
            : "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg shadow-green-500/30"
        }`}
    >
      <div className="flex items-center justify-center gap-3">
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <span>Chốt Đội hình & Tiếp tục</span>
      </div>
    </button>
  );
}

