export const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "N/A";
  try {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateString;
  }
};

export const formatTime = (timeString: string | null | undefined): string => {
  if (!timeString) return "N/A";
  try {
    // Nếu timeString là dạng HH:MM:SS thì cắt bỏ giây
    const parts = timeString.split(':');
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}`;
    }
    return timeString;
  } catch {
    return timeString;
  }
};

export const translateGender = (gender: string | null): string => {
  if (!gender) return "N/A";
  const genderMap: { [key: string]: string } = {
    "MALE": "Nam",
    "FEMALE": "Nữ",
    "OTHER": "Khác"
  };
  return genderMap[gender.toUpperCase()] || gender;
};

export const translatePosition = (position: string): string => {
  const positionMap: { [key: string]: string } = {
    "TOP": "Đường trên",
    "JUNGLE": "Đường rừng",
    "MID": "Đường giữa",
    "ADC": "Sát thủ",
    "SUPPORT": "Trợ thủ",
    "ALL": "Tất cả vị trí"
  };
  return positionMap[position.toUpperCase()] || position;
};

export const translateRole = (role: string): string => {
  const roleMap: { [key: string]: string } = {
    "LEADER": "Đội trưởng",
    "VICE_LEADER": "Đội phó",
    "MEMBER": "Thành viên",
    "RESERVE": "Dự bị",
    "OFFICIAL": "Chính thức"
  };
  return roleMap[role.toUpperCase()] || role;
};

export const getStatusColor = (status: string | null | undefined): string => {
  if (!status) return "bg-gray-400";
  const upperStatus = status.toUpperCase();
  switch (upperStatus) {
    case "SCHEDULED":
    case "WAITING":
      return "bg-blue-500";
    case "IN_PROGRESS":
    case "RUNNING":
      return "bg-green-500";
    case "COMPLETED":
    case "FINISHED":
      return "bg-gray-500";
    case "CANCELLED":
      return "bg-red-500";
    case "PENDING":
      return "bg-yellow-500";
    default:
      return "bg-gray-400";
  }
};

export const getStatusText = (status: string): string => {
  switch (status) {
    case "SCHEDULED":
      return "Đã lên lịch";
    case "IN_PROGRESS":
      return "Đang thi đấu";
    case "COMPLETED":
      return "Đã kết thúc";
    case "CANCELLED":
      return "Đã hủy";
    default:
      return status;
  }
};

export const translateRound = (round: string | null): string => {
  if (!round) return "N/A";
  
  const upperRound = round.toUpperCase();
  
  // Định nghĩa theo số đội (giống BracketTreeCanvas)
  const roundLabelByTeams: { [key: string]: string } = {
    "ROUND_OF_64": "Vòng 64 đội",
    "ROUND_OF_32": "Vòng 32 đội",
    "ROUND_OF_16": "Vòng 16 đội",
    "ROUND_OF_8": "Vòng 8 đội",
    "QUARTER_FINAL": "Tứ kết",
    "ROUND_OF_4": "Vòng 4 đội",
    "SEMI_FINAL": "Bán kết",
    "ROUND_OF_2": "Vòng 2 đội",
    "FINAL": "Chung kết",
    "THIRD_PLACE": "Tranh hạng 3",
    "GROUP_STAGE": "Vòng bảng",
  };
  
  // Kiểm tra theo tên round chuẩn
  if (roundLabelByTeams[upperRound]) {
    return roundLabelByTeams[upperRound];
  }
  
  // Xử lý pattern "ROUND X"
  const roundMatch = round.match(/ROUND\s*(\d+)/i);
  if (roundMatch) {
    const roundNumber = parseInt(roundMatch[1]);
    const teamsCount = Math.pow(2, roundNumber);
    
    // Áp dụng logic giống BracketTreeCanvas
    if (teamsCount === 2) return "Chung kết";
    if (teamsCount === 4) return "Bán kết";
    if (teamsCount === 8) return "Tứ kết";
    if (teamsCount > 4) return `Vòng ${teamsCount} đội`;
    
    return `Vòng ${roundNumber}`;
  }
  
  return round;
};

export const translateMatchStatus = (status: string | null): string => {
  if (!status) return "N/A";
  const statusMap: { [key: string]: string } = {
    "FINISHED": "Đã kết thúc",
    "PENDING": "Sắp diễn ra",
    "RUNNING": "Đang thi đấu",
    "WAITING": "Đang chờ"
  };
  return statusMap[status.toUpperCase()] || status;
};

export const translateScheduleStatus = (status: string | null): string => {
  if (!status) return "N/A";
  const statusMap: { [key: string]: string } = {
    "ONGOING": "Đang thi đấu",
    "FINISHED": "Đã kết thúc",
    "CANCELLED": "Đã hủy",
    "PENDING": "Chờ xử lý"
  };
  return statusMap[status.toUpperCase()] || status;
};
