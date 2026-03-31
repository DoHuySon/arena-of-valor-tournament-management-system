package com.g96.base.service.Impl;

import com.cloudinary.provisioning.Account;
import com.g96.base.dto.ValidationResult;
import com.g96.base.enums.Gender;
import com.g96.base.enums.RuleType;
import com.g96.base.model.Ban;
import com.g96.base.model.TeamMember;
import com.g96.base.model.TournamentRule;
import com.g96.base.model.User;
import com.g96.base.repository.*;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.Period;
import java.util.List;

@Service
public class TournamentRuleService  {  
    private final TournamentRuleRepository tournamentRuleRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final BanRepository banRepository;
    private final UserRepository userRepository;
    public TournamentRuleService(TournamentRuleRepository tournamentRuleRepository,
                                 TournamentRepository tournamentRepository,
                                 TeamMemberRepository teamMemberRepository,
                                 BanRepository banRepository,
                                 UserRepository userRepository) {
        this.tournamentRuleRepository = tournamentRuleRepository;
        this.teamMemberRepository = teamMemberRepository;
        this.banRepository = banRepository;
        this.userRepository = userRepository;
    }
    public ValidationResult validateInformationPlayer(long playerId) {
        User user = userRepository.findById(playerId).get();
        if (user == null) {
            return new ValidationResult(false, "Không tìm thấy người chơi");
        }
        if (user.getRole().getId() != 1) {
            return new ValidationResult(false, "Không phải là người chơi");
        }
        if (user.getIdentityCardBackImage() == null || user.getIdentityCardBackImage().isEmpty()
                || user.getIdentityCardFrontImage() == null || user.getIdentityCardFrontImage().isEmpty()
                || user.getStudentCardImage() == null || user.getStudentCardImage().isEmpty()
                || user.getPhoneNumber() == null || user.getPhoneNumber().isEmpty()){
            return new ValidationResult(false, "Vui lòng điền đầy đủ thông tin cá nhân");
        }
        return new ValidationResult(true, "Thông tin cá nhân đầy đủ");
    }
    public ValidationResult ruleTeam(int tournamentId, int teamId){
        List<TournamentRule> tournamentRules = tournamentRuleRepository.findByTournamentId((long)tournamentId);
        if(tournamentRules.size() == 0){
            return new ValidationResult(false, "Giải đấu không có điều lệ.");
        }
        List<TeamMember> teamMembers = teamMemberRepository.findByTeamId((long) teamId);
        if (teamMembers.size() == 0){
            return new ValidationResult(false, "Không có thành viên nào trong đội");
        }
        int currentYear = LocalDate.now().getYear();
        for (TournamentRule tournamentRule : tournamentRules) {
            if (tournamentRule == null || tournamentRule.getRuleKey() == null || tournamentRule.getRuleType() == null) {
                continue;
            }
            // kiểm tra giới tính
            if (tournamentRule.getRuleKey().equals("gender") && tournamentRule.getRuleType() == RuleType.ENUM && tournamentRule.getIsRequired() == true) {
                for(TeamMember teamMember : teamMembers){
                    try{
                        Gender requiredGender = Gender.valueOf(tournamentRule.getValue().trim().toUpperCase());
                        if (teamMember.getUser().getGender() != requiredGender) {
                            return new ValidationResult(false, "Giới tính của người dùng (" + teamMember.getUser().getName() + ") không khớp với yêu cầu: " + requiredGender);
                        }
                    }catch (Exception e){
                        continue;
                    }
                }
            }
            // Kiểm tra min_age
            if (tournamentRule.getRuleKey().equals("min_age") && tournamentRule.getRuleType() == RuleType.NUMBER && tournamentRule.getIsRequired() == true) {
                if (tournamentRule.getValue() == null) {
                    continue;
                }
                try {
                    int minAge = Integer.parseInt(tournamentRule.getValue());
                    for (TeamMember teamMember : teamMembers) {
                        if (teamMember == null || teamMember.getUser() == null || teamMember.getUser().getDateOfBirth() == null) {
                            return new ValidationResult(false, "Thông tin người dùng hoặc ngày sinh không hợp lệ.");
                        }
                        int age = Period.between(teamMember.getUser().getDateOfBirth(), LocalDate.now()).getYears();
                        if (age < minAge) {
                            return new ValidationResult(false, "Độ tuổi tối thiểu " + minAge + " tuổi. Người chơi" +teamMember.getUser().getName() +" vi phạm");
                        }
                    }
                } catch (NumberFormatException e) {
                    continue;
                }
            }

            // Kiểm tra max_age
            if (tournamentRule.getRuleKey().equals("max_age") && tournamentRule.getRuleType() == RuleType.NUMBER && tournamentRule.getIsRequired() == true) {
                if (tournamentRule.getValue() == null) {
                    continue;
                }
                try {
                    int maxAge = Integer.parseInt(tournamentRule.getValue());
                    for (TeamMember teamMember : teamMembers) {
                        if (teamMember == null || teamMember.getUser() == null || teamMember.getUser().getDateOfBirth() == null) {
                            return new ValidationResult(false, "Thông tin người dùng hoặc ngày sinh không hợp lệ.");
                        }
                        int age = Period.between(teamMember.getUser().getDateOfBirth(), LocalDate.now()).getYears();
                        if (age > maxAge) {
                            return new ValidationResult(false, "Độ tuổi phải ít hơn " + maxAge + " tuổi. Người chơi" + teamMember.getUser().getName() + "Vi phạm");
                        }
                    }
                } catch (NumberFormatException e) {
                    continue;
                }
            }
//            if (tournamentRule.getRuleKey().equals("residence") && tournamentRule.getRuleType() == RuleType.ARRAY && tournamentRule.getIsRequired() == true) {
//                if (tournamentRule.getValue() == null) {
//                    return new ValidationResult(false, "Giá trị của residence rule là null.");
//                }
//                Set<String> allowedResidences = Arrays.stream(tournamentRule.getValue().split(","))
//                        .map(String::trim)
//                        .collect(Collectors.toSet());
//
//                for (TeamMember teamMember : teamMembers) {
//                    if (teamMember == null || teamMember.getUser() == null || teamMember.getUser().getResidence() == null) {
//                        return new ValidationResult(false, "Thông tin người dùng hoặc nơi cư trú không hợp lệ.");
//                    }
//                    String userResidence = teamMember.getUser().getResidence().trim();
//                    if (!allowedResidences.contains(userResidence)) {
//                        return new ValidationResult(false, "Nơi cư trú của người dùng (" + userResidence + ") không nằm trong danh sách cho phép: " + allowedResidences);
//                    }
//                }
//            }
            if (tournamentRule.getRuleKey().equals("ban") && tournamentRule.getRuleType() == RuleType.BOOLEAN && tournamentRule.getIsRequired() == true){
                try{
                    boolean isUserBan = Boolean.parseBoolean(tournamentRule.getValue());
                    for(TeamMember teamMember : teamMembers){
                        long userId = teamMember.getUser().getId();
                        List<Ban> userBanByIdUser = banRepository.findBanByUserId(userId);
                        if (isUserBan == true){
                            for (Ban ban : userBanByIdUser){
                                if (ban.getStatus() == Ban.BanStatus.ACTIVE){
                                    return new ValidationResult(false,"Người chơi " + ban.getUser().getName() + " đang bị cấm thi đấu");
                                }
                            }
                        }
                    }
                }catch (Exception e){
                    continue;
                }
            }
        }
        return new ValidationResult(true, "Điều kiện thi đấu hợp lệ");
    }

    public long ruleRefunded(long tournamentId){
        List<TournamentRule> tournamentRules = tournamentRuleRepository.findByTournamentId((long)tournamentId);
        for (TournamentRule tournamentRule : tournamentRules) {
            if (tournamentRule.getIsRequired() == true) {
                if (tournamentRule.getRuleKey().equals("refund") && tournamentRule.getRuleType() == RuleType.NUMBER) {
                    try {
                        long refund = Long.parseLong(tournamentRule.getValue());
                        if (refund > 0 && refund <= 100) {
                            return refund;
                        }
                    } catch (Exception e) {
                    }
                }
            }
        }
        return 100;
    }
    public boolean ruleMinTeamExist(long tournamentId){
        List<TournamentRule> tournamentRules = tournamentRuleRepository.findByTournamentId(tournamentId);
        for (TournamentRule tournamentRule : tournamentRules) {
            if (tournamentRule.getIsRequired() == true) {
                if (tournamentRule.getRuleKey().equals("min_team") && tournamentRule.getRuleType() == RuleType.NUMBER) {
                    return true;
                }
            }
        }
        return false;
    }
    public long ruleMinTeam(long tournamentId){
        List<TournamentRule> tournamentRules = tournamentRuleRepository.findByTournamentId(tournamentId);
        for (TournamentRule tournamentRule : tournamentRules) {
            if (tournamentRule.getIsRequired() == true) {
                if (tournamentRule.getRuleKey().equals("min_team") && tournamentRule.getRuleType() == RuleType.NUMBER) {
                    try {
                        long minTeam = Long.parseLong(tournamentRule.getValue());
                        if (minTeam > 0) {
                            return minTeam;
                        }
                    } catch (Exception e) {
                    }
                }
            }
        }
        return 2;
    }
}
