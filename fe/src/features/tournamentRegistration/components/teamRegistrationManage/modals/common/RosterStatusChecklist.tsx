interface Props {
  officialCount: number;
  hasLeader: boolean;
  timeLeft: string;
  eligibleOfficialCount?: number; // Số thành viên chính thức HỢP LỆ
}

// Component con cho từng mục trong checklist
const StatusItem = ({
  isChecked,
  text,
}: {
  isChecked: boolean;
  text: string;
}) => (
  <div className="flex items-center gap-3">
    <div
      className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
        isChecked ? "bg-green-500" : "bg-gray-600"
      }`}
    >
      {isChecked ? (
        <svg
          className="w-4 h-4 text-white"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={3}
            d="M5 13l4 4L19 7"
          />
        </svg>
      ) : (
         <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      )}
    </div>
    <span
      className={`text-sm font-medium transition-colors ${
        isChecked ? "text-gray-200" : "text-gray-400"
      }`}
    >
      {text}
    </span>
  </div>
);


export default function RosterStatusChecklist({
  officialCount,
  hasLeader,
  timeLeft,
  eligibleOfficialCount,
}: Props) {
  // --- LOGIC: Ưu tiên đếm thành viên hợp lệ nếu có ---
  const requiredOfficials = 4; // Yêu cầu 5 thành viên chính thức
  const countToCheck = eligibleOfficialCount !== undefined ? eligibleOfficialCount : officialCount;
  const hasEnoughOfficials = countToCheck >= requiredOfficials;

  // --- LAYOUT ĐÃ ĐƯỢC TÁI CẤU TRÚC ---
  return (
    <div className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-2 border-purple-500/30 rounded-xl p-5 space-y-4 shadow-lg">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h4 className="font-bold text-white text-lg">Checklist Đội hình</h4>
        
        {/* Time Left - Nổi bật hơn */}
        <div className="flex items-center gap-2 bg-gradient-to-r from-orange-500/20 to-red-500/20 border-2 border-orange-500/50 px-4 py-2 rounded-lg shadow-lg">
          <svg className="w-5 h-5 text-orange-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="text-left">
            <p className="text-xs text-orange-200/80 font-medium uppercase tracking-wide">Thời gian còn lại</p>
            <p className="text-base font-bold text-orange-100">{timeLeft || "Đang tải..."}</p>
          </div>
        </div>
      </div>
      
      {/* Divider */}
      <hr className="border-white/20" />

      {/* Checklist Items */}
      <div className="space-y-3 pt-1">
        <StatusItem 
          isChecked={hasLeader} 
          text="Có đội trưởng xác nhận" 
        />
        <StatusItem
          isChecked={hasEnoughOfficials}
          text={`Có đủ ${requiredOfficials + 1} thành viên chính thức${eligibleOfficialCount !== undefined ? ' hợp lệ' : ''}`}
        />
      </div>
    </div>
  );
}
