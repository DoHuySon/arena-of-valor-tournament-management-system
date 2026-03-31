package com.g96.base.dto;

import java.time.LocalDateTime;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeamEligibilityOverviewDTO {
    private Long teamId;
    private String teamName;
    private String teamLogo;
    private int totalMembers;
    private int eligibleMembers;
    private int ineligibleMembers;
    private boolean canRegister; 
    private List<MemberEligibilityDetailDTO> members;
    
    // ========================================
    // NEW FIELDS - Tournament history
    // ========================================
    
    /**
     * Số lần đội đã tham gia tournament (bất kỳ series nào)
     * VD: 5 (đã tham gia 5 tournaments)
     */
    private Integer totalTournamentsJoined;
    
    /**
     * Tên tournament cuối cùng mà team tham gia
     * VD: "Spring Championship 2024"
     */
    private String lastTournamentName;
    
    /**
     * Ngày đăng ký tournament cuối cùng
     */
    private LocalDateTime lastTournamentDate;
    
    /**
     * Tỷ lệ hoàn tất đăng ký (%) = (Số lần CONFIRMED / Tổng số lần đăng ký) * 100
     * 
     * Ý nghĩa:
     * - 100%: Team luôn hoàn thành thủ tục và tham gia đầy đủ (Uy tín cao)
     * - < 50%: Team không ổn định, thường xuyên hủy/bị từ chối
     * 
     * NULL nếu team chưa tham gia giải nào
     */
    private Double registrationCompletionRate;
    
    /**
     * TRUE nếu team đã đăng ký tournament KHÁC trong cùng series
     * (Mỗi series chỉ được đăng ký 1 tournament)
     * 
     * NOTE: Hiện tại chưa có TournamentSeries trong database
     * Field này sẽ được sử dụng khi có series
     */
    private Boolean alreadyRegisteredInSeries;
    
    /**
     * Tên tournament mà team đã đăng ký (nếu alreadyRegisteredInSeries = true)
     */
    private String registeredTournamentName;
    
    /**
     * Trạng thái đăng ký hiện tại với tournament này (nếu có)
     */
    private String registrationStatus;
    
    /**
     * Ngày đăng ký tournament hiện tại (nếu có)
     */
    private LocalDateTime registrationDate;
    
    /**
     * Lý do không thể đăng ký (nếu có)
     */
    private String cannotRegisterReason;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MemberEligibilityDetailDTO {
        private Long userId;
        private String name;
        private String avatar;
        private String role; 
        private Boolean isEligible;
        private String ineligibleReason;
    }
}