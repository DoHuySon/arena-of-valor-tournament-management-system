package com.g96.base.config;

import com.g96.base.enums.*;
import com.g96.base.model.*;
import com.g96.base.model.TournamentInvitation.InvitationStatus;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Configuration
@RequiredArgsConstructor
@Profile({ "dev", "local" }) // Chỉ chạy ở local/dev, tránh prod
public class MockDataConfig {

    private static final int MAX_USERS = 150;
    private static final int MAX_TEAMS = 50;
    private static final int MAX_SEASONS = 5;
    private static final int MAX_TOURNAMENTS_PER_SEASON = 8;
    private static final int MAX_REGISTRATIONS_PER_TOURNAMENT = 32;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final SeasonRepository seasonRepository;
    private final TournamentRepository tournamentRepository;
    private final TournamentRegistrationRepository registrationRepository;
    private final TournamentRosterRepository rosterRepository;
    private final TournamentPrizeRepository prizeRepository;
    private final TournamentRegulationRepository regulationRepository;
    private final TournamentTimelineRepository timelineRepository;
    private final TournamentInvitationRepository invitationRepository;
    private final TournamentWaitingListRepository waitingListRepository;
    private final TournamentFeedbackRepository feedbackRepository;
    private final TransactionRepository transactionRepository;
    private final PasswordEncoder passwordEncoder;

    private final Random random = new Random();

    private static final String ROLE_ADMIN = "ADMIN";
    private static final String ROLE_TOURNAMENT_LEADER = "TOURNAMENT_LEADER";
    private static final String ROLE_REFEREE = "REFEREE";
    private static final String ROLE_PLAYER = "PLAYER"; // Một số DB dùng PLAYER thay cho USER

    @Bean
    CommandLineRunner mockData() {
        return args -> {
            if (userRepository.count() < MAX_USERS) {
                System.out.println(
                        "\u001B[33m=== Generating Mock Data for Arena of Valor Tournament System ===\u001B[0m");
                makeMockData();
                System.out.println("\u001B[32m=== Mock Data Generated Successfully ===\u001B[0m");
            } else {
                System.out.println("\u001B[32m=== Mock Data Already Exists ===\u001B[0m");
            }
        };
    }

    private int between(int x, int y) {
        return random.nextInt(y - x + 1) + x;
    }

    private String removeVietnameseAccents(String str) {
        String nfdNormalizedString = Normalizer.normalize(str, Normalizer.Form.NFD);
        Pattern pattern = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
        String result = pattern.matcher(nfdNormalizedString).replaceAll("");
        result = result.replaceAll("đ", "d").replaceAll("Đ", "D");
        return result.toLowerCase().replaceAll("\\s+", "");
    }

    private long between(long x, long y) {
        return random.nextLong(y - x + 1) + x;
    }

    private LocalDateTime randomPastDateTime(int daysBack) {
        return LocalDateTime.now().minusDays(between(1, daysBack));
    }

    private LocalDate randomPastDate(int daysBack) {
        return LocalDate.now().minusDays(between(1, daysBack));
    }

    private void makeMockData() {
        System.out.println("📌 Step 1: Creating Player Role...");
        Role playerRole = createPlayerRole();

        System.out.println("👥 Step 2: Creating Players...");
        List<User> users = createPlayers(playerRole, MAX_USERS);

        System.out.println("🛡️ Step 3: Creating Teams...");
        List<Team> teams = createTeams(users, MAX_TEAMS);

        System.out.println("👤 Step 4: Adding Team Members...");
        List<TeamMember> teamMembers = createTeamMembers(teams, users);

        System.out.println("\u001B[32m✅ Mock Data Created Successfully!\u001B[0m");
    }

    private Role createPlayerRole() {
        // Tìm hoặc tạo role PLAYER với ID = 1
        return roleRepository.findById(1L)
                .orElseGet(() -> {
                    Role playerRole = Role.builder()
                            .name(ROLE_PLAYER)
                            .build();
                    return roleRepository.save(playerRole);
                });
    }

    private List<User> createPlayers(Role playerRole, int count) {
        List<User> users = new ArrayList<>();
        String password = passwordEncoder.encode("123456");
        Set<String> usedEmails = new HashSet<>();

        for (int i = 0; i < count; i++) {
            String name = generateRandomName();
            String baseEmail = removeVietnameseAccents(name);
            String email = baseEmail + "@aov.com";
            int counter = 1;
            while (usedEmails.contains(email)) {
                email = baseEmail + counter + "@aov.com";
                counter++;
            }
            usedEmails.add(email);

            User user = User.builder()
                    .name(name)
                    .email(email)
                    .password(password)
                    .phoneNumber(generatePhoneNumber())
                    .gender(Gender.values()[between(0, Gender.values().length - 1)])
                    .dateOfBirth(LocalDate.now().minusYears(between(18, 40)).minusDays(between(0, 364)))
                    .role(playerRole)
                    .isEnabled(true)
                    .isAccountNonExpired(true)
                    .isAccountNonLocked(true)
                    .isCredentialsNonExpired(true)
                    .avatarUrl("https://i.pravatar.cc/150?img=" + ((i % 70) + 1))
                    .build();

            users.add(user);
        }

        return userRepository.saveAll(users);
    }

    private List<Team> createTeams(List<User> users, int count) {
        List<Team> teams = new ArrayList<>();

        for (int i = 0; i < count; i++) {
            User creator = users.get(random.nextInt(users.size()));
            LocalDateTime createdAt = randomPastDateTime(365);

            Team team = new Team();
            team.setName(generateTeamName());
            team.setDescription("Team chuyên nghiệp tham gia các giải đấu Arena of Valor");
            team.setCreatedBy(creator);
            team.setCreatedAt(createdAt);
            team.setUpdatedAt(createdAt);
            team.setStatus(TeamStatus.ACTIVE);
            team.setLogoUrl("https://picsum.photos/seed/team" + i + "/200");
            team.setMaxMember(between(5, 7));

            teams.add(team);
        }

        return teamRepository.saveAll(teams);
    }

    private List<TeamMember> createTeamMembers(List<Team> teams, List<User> users) {
        List<TeamMember> members = new ArrayList<>();
        Set<String> uniquePairs = new HashSet<>();

        // Teams already saved, IDs are available
        for (Team team : teams) {
            int memberCount = between(5, Math.min(team.getMaxMember(), 7)); // Min 5 for tournament
            Set<User> teamUsers = new HashSet<>();

            // Add team creator as captain
            TeamMember captain = new TeamMember();
            captain.setTeam(team);
            captain.setUser(team.getCreatedBy());
            captain.setRole(TeamMemberRole.LEADER);
            captain.setJoinedAt(team.getCreatedAt());
            captain.setStatus(TeamMemberStatus.ACTIVE);
            captain.setPosition(Position.values()[between(0, Position.values().length - 1)]);
            members.add(captain);
            teamUsers.add(team.getCreatedBy());
            uniquePairs.add(team.getId() + "-" + team.getCreatedBy().getId());

            // Add other members
            for (int i = 1; i < memberCount; i++) {
                User user = users.get(random.nextInt(users.size()));
                String pair = team.getId() + "-" + user.getId();

                if (!uniquePairs.contains(pair) && !teamUsers.contains(user)) {
                    TeamMember member = new TeamMember();
                    member.setTeam(team);
                    member.setUser(user);
                    member.setRole(i < 5 ? TeamMemberRole.OFFICIAL : TeamMemberRole.RESERVE);
                    member.setJoinedAt(team.getCreatedAt().plusDays(between(1, 30)));
                    member.setStatus(TeamMemberStatus.ACTIVE);
                    member.setPosition(Position.values()[between(0, Position.values().length - 1)]);

                    members.add(member);
                    teamUsers.add(user);
                    uniquePairs.add(pair);
                }
            }
        }

        return teamMemberRepository.saveAll(members);
    }

    private List<Season> createSeasons(int count) {
        List<Season> seasons = new ArrayList<>();
        LocalDate baseDate = LocalDate.now().minusYears(2);

        for (int i = 0; i < count; i++) {
            LocalDate startDate = baseDate.plusMonths(i * 3);
            LocalDate endDate = startDate.plusMonths(3).minusDays(1);

            Season season = Season.builder()
                    .name("Mùa giải " + (i + 1) + "/2023-2025")
                    .startDate(startDate)
                    .endDate(endDate)
                    .build();

            seasons.add(season);
        }

        return seasonRepository.saveAll(seasons);
    }

    private List<Tournament> createTournaments(List<Season> seasons, List<User> users) {
        List<Tournament> tournaments = new ArrayList<>();
        List<User> organizers = users.stream()
                .filter(u -> {
                    String rn = u.getRole() != null ? u.getRole().getName() : null;
                    return ROLE_ADMIN.equals(rn) || ROLE_TOURNAMENT_LEADER.equals(rn);
                })
                .collect(Collectors.toList());

        if (organizers.isEmpty()) {
            organizers = users.subList(0, Math.min(5, users.size()));
        }

        for (Season season : seasons) {
            int tournamentCount = between(3, MAX_TOURNAMENTS_PER_SEASON);

            for (int i = 0; i < tournamentCount; i++) {
                User creator = organizers.get(random.nextInt(organizers.size()));
                LocalDate startDate = season.getStartDate().plusDays(between(0, 60));
                LocalDate endDate = startDate.plusDays(between(7, 14)); // Min 7 days for proper flow
                LocalDateTime createdAt = startDate.atStartOfDay().minusDays(between(30, 60));

                Tournament tournament = Tournament.builder()
                        .title(generateTournamentName())
                        .ongoingStartDate(startDate)
                        .endDate(endDate)
                        .season(season)
                        .organizationUnit("Arena of Valor VN")
                        .bannerUrl("https://picsum.photos/seed/tournament" + tournaments.size() + "/1200/400")
                        .description(generateTournamentDescription())
                        .numberOfTeam(between(8, 32))
                        .competitionLocation(generateVenue())
                        .registrationFee((long) between(100000, 1000000))
                        .status(TournamentStatus.values()[between(0, TournamentStatus.values().length - 1)])
                        .createdBy(creator)
                        .publishDate(createdAt)
                        .registrationOpenDate(createdAt.plusDays(1))
                        .registrationCloseDate(startDate.atStartOfDay().minusDays(5))
                        .build();

                tournaments.add(tournament);
            }
        }

        return tournamentRepository.saveAll(tournaments);
    }

    private List<TournamentRegistration> createRegistrations(List<Tournament> tournaments, List<Team> teams) {
        List<TournamentRegistration> registrations = new ArrayList<>();
        Set<String> uniquePairs = new HashSet<>();

        for (Tournament tournament : tournaments) {
            // Chỉ tạo registration cho tournament đang mở đăng ký hoặc đã đóng/đang thi
            // đấu/kết thúc
            if (tournament.getStatus() == TournamentStatus.PLANNING ||
                    tournament.getStatus() == TournamentStatus.CANCELLED) {
                continue;
            }

            int regCount = Math.min(between(4, MAX_REGISTRATIONS_PER_TOURNAMENT),
                    Math.min(tournament.getNumberOfTeam(), teams.size()));

            for (int i = 0; i < regCount; i++) {
                Team team = teams.get(random.nextInt(teams.size()));
                String pair = tournament.getId() + "-" + team.getId();

                if (!uniquePairs.contains(pair)) {
                    // Smart status based on tournament state
                    RegistrationStatus status;
                    if (tournament.getStatus() == TournamentStatus.FINISHED ||
                            tournament.getStatus() == TournamentStatus.ONGOING) {
                        status = RegistrationStatus.CONFIRMED;
                    } else if (tournament.getStatus() == TournamentStatus.REGISTRATION_OPEN) {
                        status = between(0, 1) == 0 ? RegistrationStatus.PENDING : RegistrationStatus.RECRUITING;
                    } else {
                        // REGISTRATION_CLOSE, UPCOMING
                        int rand = between(0, 4);
                        if (rand == 0)
                            status = RegistrationStatus.REJECTED;
                        else if (rand == 1)
                            status = RegistrationStatus.CANCELLED;
                        else
                            status = RegistrationStatus.CONFIRMED;
                    }

                    TournamentRegistration registration = TournamentRegistration.builder()
                            .tournament(tournament)
                            .team(team)
                            .teamName(team.getName())
                            .teamLogoUrl(team.getLogoUrl())
                            .registrationDate(tournament.getRegistrationOpenDate().plusHours(between(1, 120)))
                            .status(status)
                            .registrationFee(tournament.getRegistrationFee())
                            .adminNotes(status == RegistrationStatus.REJECTED
                                    ? "Không đủ điều kiện tham gia"
                                    : null)
                            .build();

                    registrations.add(registration);
                    uniquePairs.add(pair);
                }
            }
        }

        return registrationRepository.saveAll(registrations);
    }

    private List<Transaction> createTransactions(List<TournamentRegistration> registrations) {
        List<Transaction> transactions = new ArrayList<>();

        for (TournamentRegistration registration : registrations) {
            if (registration.getStatus() == RegistrationStatus.CONFIRMED) {
                // Payment transaction
                Transaction payment = new Transaction();
                payment.setTournamentRegistration(registration);
                payment.setAmount(registration.getRegistrationFee());
                payment.setVnpTxnRef("PAYOS" + UUID.randomUUID().toString().replace("-", "").substring(0, 16));
                payment.setVnpTransactionNo(String.valueOf(between(10000000000L, 99999999999L)));
                payment.setOrderCode(between(100000L, 999999L));
                payment.setVnpResponseCode(VNPayResponseCode.SUCCESS);
                payment.setCreatedAt(registration.getRegistrationDate());
                payment.setPayDate(registration.getRegistrationDate().plusMinutes(between(1, 30)));
                payment.setStatus(Transaction.TransactionStatus.SUCCESS);
                payment.setTransactionType(Transaction.TransactionType.PAYMENT);
                payment.setDescription(
                        "Thanh toán phí đăng ký giải đấu qua PayOS - " + registration.getTournament().getTitle());

                transactions.add(payment);
            }
        }

        return transactionRepository.saveAll(transactions);
    }

    private List<TournamentRoster> createRosters(List<TournamentRegistration> registrations,
            List<TeamMember> allMembers) {
        List<TournamentRoster> rosters = new ArrayList<>();

        for (TournamentRegistration registration : registrations) {
            if (registration.getStatus() == RegistrationStatus.PENDING ||
                    registration.getStatus() == RegistrationStatus.REJECTED) {
                continue;
            }

            List<TeamMember> teamMembers = allMembers.stream()
                    .filter(m -> m.getTeam().getId().equals(registration.getTeam().getId())
                            && m.getStatus() == TeamMemberStatus.ACTIVE)
                    .collect(Collectors.toList());

            for (TeamMember member : teamMembers.subList(0, Math.min(5, teamMembers.size()))) {
                TournamentRoster roster = TournamentRoster.builder()
                        .tournamentRegistration(registration)
                        .user(member.getUser())
                        .realName(member.getUser().getName())
                        .position(member.getPosition())
                        .role(member.getRole())
                        .gameId("AOV" + between(100000, 999999))
                        .inGameName(generateGameName())
                        .build();

                rosters.add(roster);
            }
        }

        return rosterRepository.saveAll(rosters);
    }

    private List<TournamentPrize> createPrizes(List<Tournament> tournaments) {
        List<TournamentPrize> prizes = new ArrayList<>();

        for (Tournament tournament : tournaments) {
            if (tournament.getStatus() == TournamentStatus.PLANNING)
                continue;

            // First prize
            prizes.add(TournamentPrize.builder()
                    .tournament(tournament)
                    .rank(1)
                    .prizeName("Vô địch")
                    .amount((long) between(10000000, 50000000))
                    .description("Giải nhất + cúp vô địch + huy chương vàng")
                    .build());

            // Second prize
            prizes.add(TournamentPrize.builder()
                    .tournament(tournament)
                    .rank(2)
                    .prizeName("Á quân")
                    .amount((long) between(5000000, 20000000))
                    .description("Giải nhì + huy chương bạc")
                    .build());

            // Third prize
            prizes.add(TournamentPrize.builder()
                    .tournament(tournament)
                    .rank(3)
                    .prizeName("Hạng ba")
                    .amount((long) between(2000000, 10000000))
                    .description("Giải ba + huy chương đồng")
                    .build());
        }

        return prizeRepository.saveAll(prizes);
    }

    private List<TournamentRegulation> createRegulations(List<Tournament> tournaments) {
        List<TournamentRegulation> regulations = new ArrayList<>();
        String[] regulationTitles = {
                "Quy định về trang phục",
                "Quy định về thiết bị thi đấu",
                "Quy định về hành vi người chơi",
                "Quy định về thời gian thi đấu"
        };
        String[] ruleContents = {
                "Người chơi phải mặc trang phục đồng đội, gọn gàng lịch sự",
                "Thiết bị phải đảm bảo cấu hình tối thiểu, không sử dụng phần mềm gian lận",
                "Nghiêm cấm sử dụng ngôn từ thô tục, spam chat, toxic",
                "Đúng giờ có mặt, trễ quá 15 phút sẽ bị tước quyền thi đấu"
        };

        for (Tournament tournament : tournaments) {
            if (tournament.getStatus() == TournamentStatus.PLANNING)
                continue;

            for (int i = 0; i < regulationTitles.length; i++) {
                TournamentRegulation regulation = TournamentRegulation.builder()
                        .tournament(tournament)
                        .ruleTitle(regulationTitles[i])
                        .ruleContent(ruleContents[i])
                        .build();

                regulations.add(regulation);
            }
        }

        return regulationRepository.saveAll(regulations);
    }

    private List<TournamentTimeline> createTimelines(List<Tournament> tournaments) {
        List<TournamentTimeline> timelines = new ArrayList<>();

        for (Tournament tournament : tournaments) {
            if (tournament.getStatus() == TournamentStatus.PLANNING)
                continue;

            LocalDateTime baseStartDate = tournament.getOngoingStartDate().atTime(8, 0);
            LocalDateTime tournamentEnd = tournament.getEndDate().atTime(18, 0);

            // Guard: ensure tournament duration is at least 3 days
            if (java.time.Duration.between(baseStartDate, tournamentEnd).toDays() < 3) {
                continue; // Skip tournaments with invalid duration
            }

            // Registration period
            timelines.add(TournamentTimeline.builder()
                    .tournament(tournament)
                    .title("Mở đăng ký")
                    .startDate(tournament.getRegistrationOpenDate())
                    .endDate(tournament.getRegistrationCloseDate())
                    .build());

            // Tournament start
            timelines.add(TournamentTimeline.builder()
                    .tournament(tournament)
                    .title("Khai mạc giải đấu")
                    .startDate(baseStartDate)
                    .endDate(baseStartDate.plusHours(2))
                    .build());

            // Group stage - ensure positive duration
            LocalDateTime groupStageEnd = tournamentEnd.minusDays(2);
            if (groupStageEnd.isAfter(baseStartDate.plusHours(3))) {
                timelines.add(TournamentTimeline.builder()
                        .tournament(tournament)
                        .title("Vòng bảng")
                        .startDate(baseStartDate.plusHours(3))
                        .endDate(groupStageEnd)
                        .build());
            }

            // Finals
            timelines.add(TournamentTimeline.builder()
                    .tournament(tournament)
                    .title("Chung kết")
                    .startDate(tournament.getEndDate().atTime(14, 0).minusDays(1))
                    .endDate(tournament.getEndDate().atTime(18, 0).minusDays(1))
                    .build());

            // Award ceremony
            timelines.add(TournamentTimeline.builder()
                    .tournament(tournament)
                    .title("Trao giải")
                    .startDate(tournament.getEndDate().atTime(18, 0))
                    .endDate(tournament.getEndDate().atTime(20, 0))
                    .build());
        }

        return timelineRepository.saveAll(timelines);
    }

    private List<TournamentInvitation> createInvitations(List<TournamentRegistration> registrations,
            List<User> users) {
        List<TournamentInvitation> invitations = new ArrayList<>();

        for (TournamentRegistration registration : registrations) {
            if (registration.getStatus() != RegistrationStatus.RECRUITING)
                continue;

            int inviteCount = between(1, 3);
            Set<User> invitedUsers = new HashSet<>();

            for (int i = 0; i < inviteCount; i++) {
                User user = users.get(random.nextInt(users.size()));

                if (!invitedUsers.contains(user)) {
                    LocalDateTime sentDate = LocalDateTime.now().minusDays(between(1, 10));
                    TournamentInvitation invitation = TournamentInvitation.builder()
                            .team(registration.getTeam())
                            .user(user)
                            .tournament(registration.getTournament())
                            .status(InvitationStatus.values()[between(0, InvitationStatus.values().length - 1)])
                            .sentDate(sentDate)
                            .expiredDate(sentDate.plusDays(7))
                            .invitedBy(registration.getTeam().getCreatedBy().getName())
                            .build();

                    invitations.add(invitation);
                    invitedUsers.add(user);
                }
            }
        }

        return invitationRepository.saveAll(invitations);
    }

    private List<TournamentWaitingList> createWaitingLists(List<Tournament> tournaments, List<User> users) {
        List<TournamentWaitingList> waitingLists = new ArrayList<>();
        Set<String> uniquePairs = new HashSet<>();

        for (Tournament tournament : tournaments) {
            if (tournament.getStatus() != TournamentStatus.REGISTRATION_OPEN)
                continue;

            int waitingCount = between(5, 15);

            for (int i = 0; i < waitingCount; i++) {
                User user = users.get(random.nextInt(users.size()));
                String pair = tournament.getId() + "-" + user.getId();

                if (!uniquePairs.contains(pair)) {
                    TournamentWaitingList waiting = TournamentWaitingList.builder()
                            .user(user)
                            .tournament(tournament)
                            .mainPosition(Position.values()[between(0, Position.values().length - 1)])
                            .subPosition(Position.values()[between(0, Position.values().length - 1)])
                            .isSeeking(random.nextBoolean())
                            .createdDate(LocalDateTime.now().minusDays(between(1, 20)))
                            .description("Tìm đội chuyên nghiệp, có kinh nghiệm thi đấu")
                            .build();

                    waitingLists.add(waiting);
                    uniquePairs.add(pair);
                }
            }
        }

        return waitingListRepository.saveAll(waitingLists);
    }

    private List<TournamentFeedback> createFeedbacks(List<TournamentRegistration> registrations, List<User> users) {
        List<TournamentFeedback> feedbacks = new ArrayList<>();
        Set<String> uniquePairs = new HashSet<>();

        for (TournamentRegistration registration : registrations) {
            if (registration.getStatus() != RegistrationStatus.CONFIRMED)
                continue;
            if (registration.getTournament().getStatus() != TournamentStatus.FINISHED)
                continue;

            User user = registration.getTeam().getCreatedBy();
            String pair = user.getId() + "-" + registration.getTournament().getId();

            if (uniquePairs.contains(pair))
                continue;
            uniquePairs.add(pair);

            TournamentFeedback feedback = TournamentFeedback.builder()
                    .user(user)
                    .tournament(registration.getTournament())
                    .tournamentRegistration(registration)
                    .teamName(registration.getTeamName())
                    .playerName(user.getName())
                    .overallRating(between(3, 5))
                    .organizationRating(between(3, 5))
                    .systemRating(between(3, 5))
                    .prizeRating(between(3, 5))
                    .experienceRating(between(3, 5))
                    .comments(
                            "Giải đấu tổ chức rất chuyên nghiệp, trọng tài công bằng. Sẽ tham gia các mùa giải tiếp theo!")
                    .submittedAt(registration.getTournament().getEndDate().atTime(18, 0).plusDays(between(1, 5)))
                    .feedbackToken(UUID.randomUUID().toString().substring(0, 32))
                    .isViewed(random.nextBoolean())
                    .build();

            feedbacks.add(feedback);
        }

        return feedbackRepository.saveAll(feedbacks);
    }

    // Helper methods for generating realistic data
    private String generateRandomName() {
        String[] firstNames = { "Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Võ", "Đặng", "Bùi", "Đỗ", "Ngô",
                "Dương", "Vũ", "Mai", "Đinh", "Phan" };
        String[] middleNames = { "Văn", "Thị", "Đức", "Minh", "Quang", "Anh", "Hồng", "Thanh", "Hữu", "Công" };
        String[] lastNames = { "Anh", "Bình", "Cường", "Dũng", "Hoa", "Khoa", "Lan", "Tuấn", "Nam", "Oanh",
                "Phúc", "Quân", "Sơn", "Thắng", "Trung", "Vinh", "Long", "Hải", "Hùng", "Kiên" };
        return firstNames[random.nextInt(firstNames.length)] + " " +
                middleNames[random.nextInt(middleNames.length)] + " " +
                lastNames[random.nextInt(lastNames.length)];
    }

    private String generatePhoneNumber() {
        return "0" + between(3, 9) + between(10000000, 99999999);
    }

    private String generateTeamName() {
        String[] prefixes = { "Dragon", "Phoenix", "Tiger", "Lion", "Wolf", "Eagle", "Falcon", "Thunder" };
        String[] suffixes = { "Esports", "Gaming", "Elite", "Pro", "Warriors", "Legends", "Champions", "Squad" };
        return prefixes[random.nextInt(prefixes.length)] + " " +
                suffixes[random.nextInt(suffixes.length)];
    }

    private String generateTournamentName() {
        String[] types = { "Giải đấu", "Cúp", "Championship", "League", "Open" };
        String[] themes = { "Mùa Xuân", "Mùa Hè", "Mùa Thu", "Mùa Đông", "Toàn Quốc", "Miền Bắc", "Miền Nam" };
        return types[random.nextInt(types.length)] + " " +
                themes[random.nextInt(themes.length)] + " Arena of Valor";
    }

    private String generateTournamentDescription() {
        return "Giải đấu Arena of Valor chuyên nghiệp với hệ thống thi đấu bài bản, " +
                "trọng tài được đào tạo chuyên nghiệp, giải thưởng hấp dẫn. " +
                "Đây là cơ hội tuyệt vời để các đội tuyển thể hiện kỹ năng và giành được vinh quang!";
    }

    private String generateVenue() {
        String[] venues = {
                "Nhà thi đấu Phú Thọ, Hà Nội",
                "Cung Văn hóa Lao động, TP.HCM",
                "Sân vận động Hòa Xuân, Đà Nẵng",
                "Trung tâm Hội nghị Quốc gia, Hà Nội",
                "Arena Gaming Center, TP.HCM"
        };
        return venues[random.nextInt(venues.length)];
    }

    private String generateGameName() {
        String[] prefixes = { "Pro", "King", "Dark", "Light", "Shadow", "Fire", "Ice", "Storm" };
        String[] suffixes = { "Slayer", "Master", "Hunter", "Knight", "Assassin", "Mage", "Warrior", "Legend" };
        return prefixes[random.nextInt(prefixes.length)] +
                suffixes[random.nextInt(suffixes.length)] +
                between(1, 999);
    }
}
