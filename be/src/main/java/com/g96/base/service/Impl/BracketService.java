package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.bracket.AutoPublishConfigDTO;
import com.g96.base.dto.bracket.BracketConfig;
import com.g96.base.dto.bracket.BracketPreviewResponseDTO;
import com.g96.base.dto.bracket.BracketResponseDTO;
import com.g96.base.dto.bracket.BracketTreeDTO;
import com.g96.base.dto.bracket.BracketVersionDTO;
import com.g96.base.dto.bracket.BracketVersionListDTO;
import com.g96.base.dto.bracket.BracketVersionSaveResponseDTO;
import com.g96.base.dto.bracket.MatchNodeDTO;
import com.g96.base.dto.bracket.TeamNodeDTO;
import com.g96.base.enums.AutoPublishStatus;
import com.g96.base.enums.BracketStatus;
import com.g96.base.enums.ChildPosition;
import com.g96.base.enums.MatchStatus;
import com.g96.base.enums.SeedingMethod;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Bracket;
import com.g96.base.model.BracketRound;
import com.g96.base.model.BracketRule;
import com.g96.base.model.BracketSeedTeam;
import com.g96.base.model.BracketVersion;
import com.g96.base.model.Match;
import com.g96.base.model.MatchRelation;
import com.g96.base.model.ScheduleVersion;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.TournamentRegistration.RegistrationStatus;
import com.g96.base.repository.BracketRepository;
import com.g96.base.repository.BracketRoundRepository;
import com.g96.base.repository.BracketRuleRepository;
import com.g96.base.repository.BracketSeedTeamRepository;
import com.g96.base.repository.BracketVersionRepository;
import com.g96.base.repository.MatchRelationRepository;
import com.g96.base.repository.MatchRepository;
import com.g96.base.repository.ScheduleVersionRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRosterRepository;
import com.g96.base.service.IBracketService;
import com.g96.base.service.IBracketWebSocketService;
import com.g96.base.service.INotificationService;
import com.g96.base.service.IScheduleService;
import com.g96.base.service.IUserService;
import com.g96.base.model.TournamentRoster;
import com.g96.base.util.validation.BracketValidator;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BracketService implements IBracketService {
        private final TournamentRepository tournamentRepository;
        private final TournamentRegistrationRepository registrationRepository;
        private final BracketRepository bracketRepository;
        private final BracketVersionRepository bracketVersionRepository;
        private final BracketRoundRepository bracketRoundRepository;
        private final MatchRepository matchRepository;
        private final MatchRelationRepository matchRelationRepository;
        private final GenerateBracketService generateBracketService;
        private final BracketRuleRepository bracketRuleRepository;
        private final BracketSeedTeamRepository bracketSeedTeamRepository;
        private final ScheduleVersionRepository scheduleVersionRepository;
        private final IScheduleService scheduleService;
        private final BracketValidator bracketValidator;
        private final IBracketWebSocketService bracketWebSocketService;
        private final IUserService userService;
        private final TournamentRosterRepository tournamentRosterRepository;
        private final INotificationService notificationService;

        @Override
        @Transactional(readOnly = true)
        public List<TeamNodeDTO> getRegistrationTeamsForTournament(Long tournamentId) {
                Tournament tournament = tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Tournament not found with ID: " + tournamentId));
                List<TournamentRegistration> confirmedTeams = registrationRepository
                                .findByTournamentAndStatusIn(tournament, Arrays.asList(RegistrationStatus.CONFIRMED));
                List<TeamNodeDTO> tournamentTeams = new ArrayList<>();
                for (TournamentRegistration registration : confirmedTeams) {
                        tournamentTeams.add(TeamNodeDTO.builder()
                                        .id(registration.getId())
                                        .name(registration.getTeamName())
                                        .build());
                }
                return tournamentTeams;
        }

        @Override
        @Transactional(readOnly = true)
        public BracketPreviewResponseDTO previewBracketWithConfig(Long tournamentId, Long versionId,
                        BracketConfig config) {
                BracketVersion version = bracketVersionRepository.findById(versionId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Bracket version not found with ID: " + versionId));

                Bracket bracket = version.getBracket();
                if (bracket == null || !bracket.getTournament().getId().equals(tournamentId)) {
                        throw new IllegalArgumentException("Version does not belong to this tournament");
                }

                BracketTreeDTO baseTree = buildTreeFromDatabase(bracket, version);
                if (baseTree.getRoot() == null) {
                        throw new NotFoundException("No bracket tree found for version: " + versionId);
                }

                // tạo bản sao của tree để thao tác preview mà không ảnh hưởng dữ liệu DB
                MatchNodeDTO previewTree = cloneTreeStructure(baseTree.getRoot());
                clearTeamsFromTree(previewTree);

                List<TeamNodeDTO> allTeams = getRegistrationTeamsForTournament(tournamentId);
                allTeams = applySeedTeams(allTeams, config.getSeedTeams());
                int totalTeams = allTeams.size();

                int leafMatchCount = countLeafMatches(previewTree);
                int targetSlots = leafMatchCount * 2;
                if (totalTeams > targetSlots) {
                        throw new IllegalStateException("Tree structure does not have enough slots for all teams");
                }
                int byeCount = targetSlots - totalTeams;

                MatchNodeDTO filledTree = applySeedingStrategy(previewTree, allTeams, config, totalTeams, byeCount);
                assignPreviewMatchStates(filledTree);

                List<TeamNodeDTO> poolTeams = computePoolTeamsFromTree(allTeams, filledTree);

                BracketTreeDTO treeDTO = BracketTreeDTO.builder()
                                .totalTeams(totalTeams)
                                .totalRounds(baseTree.getTotalRounds())
                                .byeCount(byeCount)
                                .root(filledTree)
                                .build();

                return BracketPreviewResponseDTO.builder()
                                .tree(treeDTO)
                                .poolTeams(poolTeams)
                                .build();
        }

        @Override
        public List<BracketVersionListDTO> getBracketVersions(Long tournamentId) {
                tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Tournament not found with ID: " + tournamentId));

                Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
                if (bracket == null) {
                        throw new NotFoundException("Bracket not found for tournament: " + tournamentId);
                }

                List<BracketVersion> versionEntities = bracketVersionRepository
                                .findByBracket_IdOrderByVersionNumberDesc(bracket.getId());

                // Lấy bracketVersionId từ bracket để xác định version chính thức
                Long currentBracketVersionId = bracket.getBracketVersionId();

                List<BracketVersionListDTO> versions = new ArrayList<>();
                for (BracketVersion v : versionEntities) {
                        int teamCount = countTeamsInVersion(v.getId());

                        // isOfficial = true nếu version này là version được set trong
                        // bracket.bracketVersionId
                        boolean isOfficial = currentBracketVersionId != null
                                        && v.getId() != null
                                        && v.getId().equals(currentBracketVersionId);

                        BracketVersionListDTO dto = BracketVersionListDTO.builder()
                                        .id(v.getId())
                                        .name(v.getBracketRule() != null ? v.getBracketRule().getName() : null)
                                        .teamCount(teamCount)
                                        .rounds(bracket.getTotalRounds() != null ? bracket.getTotalRounds() : 0)
                                        .isOfficial(isOfficial)
                                        .build();
                        versions.add(dto);
                }
                return versions;
        }

        @Override
        public BracketVersionDTO getBracketByVersion(Long tournamentId, Long versionId) {
                BracketVersion version = bracketVersionRepository.findById(versionId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Bracket version not found with ID: " + versionId));

                Bracket bracket = version.getBracket();

                if (!bracket.getTournament().getId().equals(tournamentId)) {
                        throw new NotFoundException("Version does not belong to this tournament");
                }

                BracketTreeDTO treeDTO = buildTreeFromDatabase(bracket, version);
                List<TeamNodeDTO> poolTeams = getPoolTeams(bracket, version);

                BracketConfig config = null;
                if (version.getBracketRule() != null) {
                        BracketRule rule = version.getBracketRule();
                        List<TeamNodeDTO> allTeams = getRegistrationTeamsForTournament(tournamentId);
                        List<TeamNodeDTO> teamsWithSeed = new ArrayList<>();

                        Map<Long, Integer> teamSeedMap = new HashMap<>();
                        if (rule.getBracketSeedTeams() != null) {
                                for (BracketSeedTeam seedTeam : rule.getBracketSeedTeams()) {
                                        if (seedTeam.getTeam() != null) {
                                                teamSeedMap.put(seedTeam.getTeam().getId(), seedTeam.getSeedNumber());
                                        }
                                }
                        }

                        for (TeamNodeDTO team : allTeams) {
                                TeamNodeDTO teamWithSeed = TeamNodeDTO.builder()
                                                .id(team.getId())
                                                .name(team.getName())
                                                .seedNumber(teamSeedMap.get(team.getId()))
                                                .logoUrl(team.getLogoUrl())
                                                .build();
                                teamsWithSeed.add(teamWithSeed);
                        }

                        config = BracketConfig.builder()
                                        .seedingMethod(rule.getSeedingMethod() != null
                                                        ? rule.getSeedingMethod().name()
                                                        : "TOP_SEED_VS_BOTTOM_SEED")
                                        .preferByeForSeededTeams(rule.isPreferByeForSeededTeams())
                                        .randomFactor(rule.getRandomFactor())
                                        .seedTeams(teamsWithSeed)
                                        .name(version.getBracketRule().getName())
                                        .build();
                }

                return BracketVersionDTO.builder()
                                .tree(treeDTO)
                                .poolTeams(poolTeams)
                                .config(config)
                                .build();
        }

        @Override
        @Transactional
        public BracketVersionSaveResponseDTO saveBracketVersion(Long tournamentId,
                        BracketVersionDTO bracketVersionDto) {
                Tournament tournament = tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Tournament not found with ID: " + tournamentId));

                Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
                if (bracket == null) {
                        bracket = Bracket.builder()
                                        .tournament(tournament)
                                        .status(BracketStatus.DRAFT)
                                        .createdAt(LocalDateTime.now())
                                        .updatedAt(LocalDateTime.now())
                                        .build();
                        bracket = bracketRepository.save(bracket);
                }

                BracketVersion latestVersion = bracketVersionRepository
                                .findFirstByBracket_IdOrderByVersionNumberDesc(bracket.getId());
                int newVersionNumber = (latestVersion != null) ? latestVersion.getVersionNumber() + 1 : 1;

                BracketRule rule = createBracketRuleFromConfig(bracketVersionDto.getConfig(), tournamentId);
                rule = bracketRuleRepository.save(rule);

                BracketVersion newVersion = BracketVersion.builder()
                                .bracket(bracket)
                                .versionNumber(newVersionNumber)
                                .bracketRule(rule)
                                .build();
                newVersion = bracketVersionRepository.save(newVersion);

                // Set version đầu tiên làm current version nếu chưa có
                if (bracket.getBracketVersionId() == null) {
                        bracket.setBracketVersionId(newVersion.getId());
                }

                BracketTreeDTO treeDto = bracketVersionDto.getTree();
                if (treeDto == null || treeDto.getRoot() == null) {
                        throw new IllegalArgumentException("Bracket tree with root node is required.");
                }

                bracket.setTotalRounds(treeDto.getTotalRounds());
                bracket.setUpdatedAt(LocalDateTime.now());
                bracket = bracketRepository.save(bracket);

                persistTreeForVersion(bracket, newVersion, treeDto, false);

                BracketTreeDTO treeDTO = buildTreeFromDatabase(bracket, newVersion);
                List<TeamNodeDTO> poolTeams = getPoolTeams(bracket, newVersion);
                int teamCount = countTeamsInVersion(newVersion.getId());

                BracketVersionListDTO versionInfo = BracketVersionListDTO.builder()
                                .id(newVersion.getId())
                                .name(newVersion.getBracketRule() != null ? newVersion.getBracketRule().getName()
                                                : null)
                                .teamCount(teamCount)
                                .rounds(bracket.getTotalRounds() != null ? bracket.getTotalRounds() : 0)
                                .isOfficial(newVersion.getId().equals(bracket.getBracketVersionId()))
                                .build();

                return BracketVersionSaveResponseDTO.builder()
                                .version(versionInfo)
                                .tree(treeDTO)
                                .poolTeams(poolTeams)
                                .currentVersionId(newVersion.getId())
                                .build();
        }

        @Override
        @Transactional
        public BracketVersionSaveResponseDTO updateBracketVersion(Long tournamentId, Long versionId,
                        BracketVersionDTO bracketVersionDto) {
                tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Tournament not found with ID: " + tournamentId));

                BracketVersion version = bracketVersionRepository.findById(versionId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Bracket version not found with ID: " + versionId));

                Bracket bracket = version.getBracket();

                if (!bracket.getTournament().getId().equals(tournamentId)) {
                        throw new IllegalArgumentException("Version does not belong to this tournament");
                }

                BracketRule rule = version.getBracketRule();
                if (rule != null) {
                        bracketSeedTeamRepository.deleteByBracketRule_Id(rule.getId());
                        updateBracketRuleFromConfig(rule, bracketVersionDto.getConfig(), tournamentId);
                        rule = bracketRuleRepository.save(rule);
                } else {
                        rule = createBracketRuleFromConfig(bracketVersionDto.getConfig(), tournamentId);
                        rule = bracketRuleRepository.save(rule);
                        version.setBracketRule(rule);
                }

                version = bracketVersionRepository.save(version);

                BracketTreeDTO treeDto = bracketVersionDto.getTree();
                if (treeDto == null || treeDto.getRoot() == null) {
                        throw new IllegalArgumentException("Bracket tree with root node is required.");
                }

                bracket.setTotalRounds(treeDto.getTotalRounds());
                bracket.setUpdatedAt(LocalDateTime.now());
                bracket = bracketRepository.save(bracket);

                persistTreeForVersion(bracket, version, treeDto, true);

                BracketTreeDTO treeDTO = buildTreeFromDatabase(bracket, version);
                List<TeamNodeDTO> poolTeams = getPoolTeams(bracket, version);
                int teamCount = countTeamsInVersion(version.getId());

                BracketVersionListDTO versionInfo = BracketVersionListDTO.builder()
                                .id(version.getId())
                                .name(version.getBracketRule() != null ? version.getBracketRule().getName() : null)
                                .teamCount(teamCount)
                                .rounds(bracket.getTotalRounds() != null ? bracket.getTotalRounds() : 0)
                                .isOfficial(version.getId().equals(bracket.getBracketVersionId()))
                                .build();

                return BracketVersionSaveResponseDTO.builder()
                                .version(versionInfo)
                                .tree(treeDTO)
                                .poolTeams(poolTeams)
                                .currentVersionId(version.getId())
                                .build();
        }

        @Override
        @Transactional
        public void lockBracketVersion(Long tournamentId, Long versionId) {
                BracketVersion version = bracketVersionRepository.findById(versionId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Bracket version not found with ID: " + versionId));

                Bracket bracket = version.getBracket();
                if (bracket == null || !bracket.getTournament().getId().equals(tournamentId)) {
                        throw new IllegalArgumentException("Version does not belong to this tournament");
                }

                if (Boolean.TRUE.equals(bracket.getIsLockedBracketVersion())) {
                        return; // already locked
                }

                LocalDateTime now = LocalDateTime.now();

                // Set isLockedBracketVersion = true trong Bracket
                bracket.setIsLockedBracketVersion(true);

                if (bracket.getStatus() == null || bracket.getStatus() == BracketStatus.DRAFT
                                || bracket.getStatus() == BracketStatus.EDITING_BRACKET) {
                        bracket.setStatus(BracketStatus.EDITING_SCHEDULE);
                        bracket.setBracketVersionId(version.getId());
                }
                bracket.setUpdatedAt(now);
                bracketRepository.save(bracket);

                // Broadcast bracket locked event
                try {
                        com.g96.base.model.User currentUser = userService.getAuthenticatedUser();
                        bracketWebSocketService.broadcastBracketLocked(tournamentId, bracket, currentUser);
                } catch (Exception e) {
                        // User context not available (e.g., called from scheduler), skip event
                }
        }

        @Override
        @Transactional
        public void publishBracket(Long tournamentId, Long bracketVersionId) {
                Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
                if (bracket == null) {
                        throw new NotFoundException("Bracket not found for tournament: " + tournamentId);
                }

                BracketVersion bracketVersion = bracketVersionRepository.findById(bracketVersionId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Bracket version not found with ID: " + bracketVersionId));

                validateBracketPublish(bracket, bracketVersion);

                LocalDateTime now = LocalDateTime.now();

                if (bracket.getStatus() == BracketStatus.EDITING_BRACKET) {
                        bracket.setStatus(BracketStatus.EDITING_SCHEDULE);
                }

                // Set version làm current và publish
                bracket.setBracketVersionId(bracketVersionId);
                bracket.setIsLockedBracketVersion(true);
                bracket.setIsBracketPublished(true);
                bracket.setUpdatedAt(now);
                bracket.setBracketAutoPublishAt(null);
                bracket.setBracketAutoPublishStatus(AutoPublishStatus.SUCCESS);
                bracket.setBracketAutoPublishMessage(null);
                bracket.setLastBracketAutoPublishAttemptAt(now);

                bracketRepository.save(bracket);

                // Broadcast bracket published event (manual)
                try {
                        com.g96.base.model.User currentUser = userService.getAuthenticatedUser();
                        bracketWebSocketService.broadcastBracketPublished(tournamentId, bracket, bracketVersionId,
                                        currentUser);
                        bracketWebSocketService.broadcastBracketMetadataUpdated(tournamentId, bracket);
                } catch (Exception e) {
                        // User context not available, skip event
                }

                // Send notifications to registered tournament members
                try {
                        Tournament tournament = tournamentRepository.findById(tournamentId)
                                        .orElse(null);
                        if (tournament != null) {
                                sendBracketPublishedNotifications(tournamentId, tournament);
                        }
                } catch (Exception e) {
                        // Log error but don't fail the publish operation
                        System.err.println("Failed to send bracket published notifications: " + e.getMessage());
                        e.printStackTrace();
                }
        }

        @Override
        @Transactional
        public void setCurrentBracketVersion(Long tournamentId, Long bracketVersionId) {
                Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
                if (bracket == null) {
                        throw new NotFoundException("Bracket not found for tournament: " + tournamentId);
                }

                BracketVersion bracketVersion = bracketVersionRepository.findById(bracketVersionId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Bracket version not found with ID: " + bracketVersionId));

                // Validate version belongs to bracket
                if (!bracketVersion.getBracket().getId().equals(bracket.getId())) {
                        throw new IllegalArgumentException("Bracket version does not belong to the specified bracket");
                }

                // Set as current version (only set bracketVersionId, no publish)
                bracket.setBracketVersionId(bracketVersionId);
                bracket.setUpdatedAt(LocalDateTime.now());
                bracketRepository.save(bracket);
        }

        @Override
        @Transactional
        public BracketResponseDTO updateAutoPublishSettings(Long tournamentId, AutoPublishConfigDTO config) {
                if (config == null) {
                        throw new IllegalArgumentException("Auto publish configuration is required");
                }

                Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);
                if (bracket == null) {
                        throw new NotFoundException("Bracket not found for tournament: " + tournamentId);
                }

                boolean updated = false;

                LocalDateTime requestedBracketAutoPublish = convertOffsetToLocal(config.getBracketAutoPublishAt());
                LocalDateTime requestedScheduleAutoPublish = convertOffsetToLocal(config.getScheduleAutoPublishAt());

                if (Boolean.TRUE.equals(config.getClearBracketAutoPublish())) {
                        bracket.setBracketAutoPublishAt(null);
                        bracket.setBracketAutoPublishStatus(null);
                        bracket.setBracketAutoPublishMessage(null);
                        bracket.setLastBracketAutoPublishAttemptAt(null);
                        updated = true;
                } else if (requestedBracketAutoPublish != null) {
                        validateBracketAutoPublishTime(bracket, requestedBracketAutoPublish);
                        bracket.setBracketAutoPublishAt(requestedBracketAutoPublish);
                        bracket.setBracketAutoPublishStatus(AutoPublishStatus.PENDING);
                        bracket.setBracketAutoPublishMessage(null);
                        updated = true;
                }

                // Tính effectiveBracketAutoTime: ưu tiên giá trị mới được request, nếu không
                // thì lấy từ DB
                // Điều này đảm bảo khi set cả 2 cùng lúc, validation sẽ dùng giá trị mới của
                // bracket
                LocalDateTime effectiveBracketAutoTime = requestedBracketAutoPublish != null
                                ? requestedBracketAutoPublish
                                : bracket.getBracketAutoPublishAt();

                // Xử lý clear schedule auto publish - không validate khi clear
                if (Boolean.TRUE.equals(config.getClearScheduleAutoPublish())) {
                        bracket.setScheduleAutoPublishAt(null);
                        bracket.setScheduleAutoPublishStatus(null);
                        bracket.setScheduleAutoPublishMessage(null);
                        bracket.setLastScheduleAutoPublishAttemptAt(null);
                        updated = true;
                }
                // Chỉ validate và set khi không clear và có giá trị mới
                else if (requestedScheduleAutoPublish != null) {
                        validateScheduleAutoPublishTime(bracket, requestedScheduleAutoPublish,
                                        effectiveBracketAutoTime);
                        bracket.setScheduleAutoPublishAt(requestedScheduleAutoPublish);
                        bracket.setScheduleAutoPublishStatus(AutoPublishStatus.PENDING);
                        bracket.setScheduleAutoPublishMessage(null);
                        updated = true;
                }

                if (updated) {
                        bracketRepository.save(bracket);

                        // Broadcast metadata updated event
                        bracketWebSocketService.broadcastBracketMetadataUpdated(tournamentId, bracket);
                }

                return getTournamentBracket(tournamentId);
        }

        @Override
        @Transactional
        public BracketResponseDTO getTournamentBracket(Long tournamentId) {
                Tournament tournament = tournamentRepository.findById(tournamentId)
                                .orElseThrow(() -> new NotFoundException(
                                                "Tournament not found with ID: " + tournamentId));

                Bracket bracket = bracketRepository.findByTournament_Id(tournamentId);

                // Nếu chưa có bracket, kiểm tra xem có team confirmed không
                if (bracket == null) {
                        // Kiểm tra xem có team confirmed không
                        List<TeamNodeDTO> confirmedTeams = getRegistrationTeamsForTournament(tournamentId);
                        if (confirmedTeams == null || confirmedTeams.isEmpty()) {
                                // Không có team confirmed → trả về null/empty
                                return BracketResponseDTO.builder().build();
                        }

                        // Có team confirmed → build empty tree
                        bracket = createNewBracketWithStructure(tournament, tournamentId);
                }

                Long currentVersionId = bracket.getBracketVersionId();

                // Tìm current schedule version
                // Ưu tiên: nếu có scheduleVersionId trong bracket thì dùng
                Long currentScheduleVersionId = bracket.getScheduleVersionId();

                if (currentScheduleVersionId == null && bracket.getStatus() == BracketStatus.EDITING_SCHEDULE) {
                        // Kiểm tra xem đã có schedule version nào chưa trước khi tạo mới
                        ScheduleVersion existingVersion = scheduleVersionRepository
                                        .findFirstByBracket_IdOrderByVersionNumberDesc(bracket.getId());

                        if (existingVersion == null) {
                                // Chưa có version nào, tạo mới
                                ScheduleVersion newScheduleVersion = scheduleService
                                                .createDefaultScheduleVersion(bracket, null);
                                currentScheduleVersionId = newScheduleVersion.getId();
                                // Set scheduleVersionId vào bracket (tương tự như bracket version)
                                bracket.setScheduleVersionId(currentScheduleVersionId);
                                bracket.setUpdatedAt(LocalDateTime.now());
                                bracketRepository.save(bracket);
                        } else {
                                // Đã có version nhưng chưa set vào bracket, set vào bracket và dùng version đã
                                // có
                                currentScheduleVersionId = existingVersion.getId();
                                bracket.setScheduleVersionId(currentScheduleVersionId);
                                bracket.setUpdatedAt(LocalDateTime.now());
                                bracketRepository.save(bracket);
                        }
                }

                return BracketResponseDTO.builder()
                                .bracketId(bracket.getId())
                                .phase(bracket.getStatus() == BracketStatus.DRAFT ? BracketStatus.EDITING_BRACKET
                                                : bracket.getStatus())
                                .currentVersionId(currentVersionId)
                                .currentScheduleVersionId(currentScheduleVersionId)
                                .isBracketPublished(bracket.getIsBracketPublished() != null
                                                ? bracket.getIsBracketPublished()
                                                : false)
                                .isSchedulePublished(bracket.getIsSchedulePublished() != null
                                                ? bracket.getIsSchedulePublished()
                                                : false)
                                .isLockedBracketVersion(bracket.getIsLockedBracketVersion() != null
                                                ? bracket.getIsLockedBracketVersion()
                                                : false)
                                .bracketAutoPublishAt(convertLocalToOffset(bracket.getBracketAutoPublishAt()))
                                .scheduleAutoPublishAt(convertLocalToOffset(bracket.getScheduleAutoPublishAt()))
                                .bracketAutoPublishStatus(bracket.getBracketAutoPublishStatus())
                                .scheduleAutoPublishStatus(bracket.getScheduleAutoPublishStatus())
                                .lastBracketAutoPublishAttemptAt(
                                                convertLocalToOffset(bracket.getLastBracketAutoPublishAttemptAt()))
                                .lastScheduleAutoPublishAttemptAt(
                                                convertLocalToOffset(bracket.getLastScheduleAutoPublishAttemptAt()))
                                .bracketAutoPublishMessage(bracket.getBracketAutoPublishMessage())
                                .scheduleAutoPublishMessage(bracket.getScheduleAutoPublishMessage())
                                .build();
        }

        // phương thức xây dựng cây
        // =====================================================

        // xây dựng cây từ database cho một version cụ thể
        private BracketTreeDTO buildTreeFromDatabase(Bracket bracket, BracketVersion version) {
                // lấy rounds cho version này
                List<BracketRound> rounds = bracketRoundRepository
                                .findByBracketVersion_IdOrderByRoundNumberAsc(version.getId());

                if (rounds.isEmpty()) {
                        return new BracketTreeDTO();
                }

                // lấy root match (round 1 của version này)
                BracketRound firstRound = rounds.get(0);
                List<Match> rootMatches = matchRepository.findByBracketRound_Id(firstRound.getId());

                if (rootMatches.isEmpty()) {
                        return new BracketTreeDTO();
                }

                Match rootMatch = rootMatches.get(0); // root là match duy nhất trong round 1

                // chuyển đổi Match entity thành MatchNodeDTO
                MatchNodeDTO rootNode = convertMatchToNode(rootMatch);

                // tính toán các tham số
                List<TeamNodeDTO> teams = getRegistrationTeamsForTournament(bracket.getTournament().getId());
                int totalTeams = teams.size();
                int roundCount = (int) Math.ceil(Math.log(totalTeams) / Math.log(2));
                int targetSlots = (int) Math.pow(2, roundCount);
                int byeCount = targetSlots - totalTeams;

                return BracketTreeDTO.builder()
                                .totalTeams(totalTeams)
                                .totalRounds(roundCount)
                                .byeCount(byeCount)
                                .root(rootNode)
                                .build();
        }

        private void traverseAndCreateMatches(MatchNodeDTO node, Map<Integer, BracketRound> roundMap,
                        Map<MatchNodeDTO, Match> nodeToMatchMap,
                        Map<Long, TournamentRegistration> registrationCache) {
                if (node == null)
                        return;

                // KHÔNG SKIP bất kỳ match nào - tạo FULL tree
                // post-order: xử lý child trước
                Match leftChildMatch = null;
                Match rightChildMatch = null;

                if (node.getLeftChild() != null) {
                        traverseAndCreateMatches(node.getLeftChild(), roundMap, nodeToMatchMap, registrationCache);
                        leftChildMatch = nodeToMatchMap.get(node.getLeftChild());
                }

                if (node.getRightChild() != null) {
                        traverseAndCreateMatches(node.getRightChild(), roundMap, nodeToMatchMap, registrationCache);
                        rightChildMatch = nodeToMatchMap.get(node.getRightChild());
                }

                // tạo Match cho MỌI node
                BracketRound round = roundMap.get(node.getRoundNumber());

                // xác định status cho match:
                // - leaf match không phải bye → SCHEDULED (sẵn sàng diễn ra)
                // - match có cả 2 child đều bye → SCHEDULED (team tự động advance, có thể
                // schedule)
                // - còn lại → WAITING (chờ match con hoàn thành)
                MatchStatus matchStatus = determineInitialMatchStatus(node, leftChildMatch, rightChildMatch);

                Match match = Match.builder()
                                .bracketRound(round)
                                .status(matchStatus)
                                .teamA(resolveTeamEntity(node.getTeamA(), registrationCache))
                                .teamB(resolveTeamEntity(node.getTeamB(), registrationCache))
                                .isBye(Boolean.TRUE.equals(node.getIsBye())) // lưu isBye từ tree
                                .isPlaceholder(false)
                                .isThirdPlace(false)
                                .createdAt(LocalDateTime.now())
                                .updatedAt(LocalDateTime.now())
                                .build();

                match = matchRepository.save(match);

                // tạo MatchRelation cho leftChild
                if (leftChildMatch != null) {
                        MatchRelation leftRelation = MatchRelation.builder()
                                        .parentMatch(match)
                                        .childMatch(leftChildMatch)
                                        .childPosition(ChildPosition.LEFT)
                                        .build();
                        matchRelationRepository.save(leftRelation);
                }

                // tạo MatchRelation cho rightChild
                if (rightChildMatch != null) {
                        MatchRelation rightRelation = MatchRelation.builder()
                                        .parentMatch(match)
                                        .childMatch(rightChildMatch)
                                        .childPosition(ChildPosition.RIGHT)
                                        .build();
                        matchRelationRepository.save(rightRelation);
                }

                nodeToMatchMap.put(node, match);
        }

        private void validateBracketPublish(Bracket bracket, BracketVersion bracketVersion) {
                if (!bracketVersion.getBracket().getId().equals(bracket.getId())) {
                        throw new IllegalArgumentException("Bracket version does not belong to the specified bracket");
                }

                if (bracketVersion.getBracketRounds() == null || bracketVersion.getBracketRounds().isEmpty()) {
                        throw new IllegalStateException("Bracket version has no rounds to publish");
                }

                // Validate cấu trúc bracket (teams, bye matches, etc.)
                bracketValidator.validateBracketStructure(bracketVersion);
        }

        private void validateBracketAutoPublishTime(Bracket bracket, LocalDateTime targetTime) {
                LocalDateTime now = LocalDateTime.now();
                if (!targetTime.isAfter(now)) {
                        throw new IllegalArgumentException("Thời gian auto publish phải trong tương lai");
                }
        }

        private void validateScheduleAutoPublishTime(Bracket bracket, LocalDateTime targetTime,
                        LocalDateTime effectiveBracketAutoTime) {
                LocalDateTime now = LocalDateTime.now();
                // Check 1: Thời gian phải trong tương lai
                if (!targetTime.isAfter(now)) {
                        throw new IllegalArgumentException("Thời gian auto publish phải trong tương lai");
                }

                // Check 2: Nếu bracket chưa publish, phải có bracket version và bracket auto
                // publish time
                // Lưu ý: Nếu bracket đã publish rồi, không cần check effectiveBracketAutoTime
                // vì bracket đã publish, schedule có thể publish bất cứ lúc nào
                if (!Boolean.TRUE.equals(bracket.getIsBracketPublished())) {
                        if (bracket.getBracketVersionId() == null) {
                                throw new IllegalStateException(
                                                "Bracket version phải được chọn trước khi schedule publish");
                        }

                        // Schedule publish phải sau hoặc cùng lúc với bracket publish
                        // (effectiveBracketAutoTime <= targetTime)
                        // Nếu effectiveBracketAutoTime == null, nghĩa là bracket chưa có auto publish
                        // time
                        if (effectiveBracketAutoTime == null) {
                                throw new IllegalArgumentException(
                                                "Bracket phải có thời gian auto publish trước khi set schedule auto publish. Vui lòng set bracket auto publish trước.");
                        }
                        if (targetTime.isBefore(effectiveBracketAutoTime)) {
                                throw new IllegalArgumentException(
                                                String.format(
                                                                "Schedule auto publish phải sau hoặc cùng lúc với bracket auto publish (bracket: %s, schedule: %s)",
                                                                effectiveBracketAutoTime, targetTime));
                        }
                }

                // Check 3: Phải có schedule version hiện tại
                Long currentScheduleVersionId = bracket.getScheduleVersionId();
                if (currentScheduleVersionId == null) {
                        throw new IllegalStateException("Không có version schedule hiện tại có sẵn cho auto publish");
                }

                ScheduleVersion currentScheduleVersion = scheduleVersionRepository.findById(currentScheduleVersionId)
                                .orElseThrow(() -> new IllegalStateException(
                                                "Schedule version không tìm thấy với ID: " + currentScheduleVersionId));

                // Check 4: Schedule version phải thuộc về bracket này
                if (!currentScheduleVersion.getBracket().getId().equals(bracket.getId())) {
                        throw new IllegalArgumentException("Schedule version không thuộc về bracket này");
                }

                // Check 5: Phải có match schedules
                if (currentScheduleVersion.getMatchSchedules() == null
                                || currentScheduleVersion.getMatchSchedules().isEmpty()) {
                        throw new IllegalStateException("Schedule version không chứa bất kỳ match schedule nào");
                }

                // Check 6: Nếu có lịch đấu, thời gian auto publish phải trước match đầu tiên
                LocalDateTime earliestMatch = getEarliestMatchDateTime(currentScheduleVersion, bracket.getTournament());
                if (earliestMatch != null && !targetTime.isBefore(earliestMatch)) {
                        throw new IllegalArgumentException(
                                        "Auto publish phải chạy trước khi match đầu tiên được schedule");
                }
        }

        private LocalDateTime getEarliestMatchDateTime(ScheduleVersion scheduleVersion, Tournament tournament) {
                if (scheduleVersion.getMatchSchedules() == null || scheduleVersion.getMatchSchedules().isEmpty()) {
                        return tournament != null && tournament.getRegistrationOpenDate() != null
                                        ? tournament.getRegistrationOpenDate()
                                        : null;
                }

                return scheduleVersion.getMatchSchedules().stream()
                                .filter(ms -> ms.getMatchDate() != null && ms.getStartTime() != null)
                                .map(ms -> LocalDateTime.of(ms.getMatchDate(), ms.getStartTime()))
                                .min(LocalDateTime::compareTo)
                                .orElseGet(() -> tournament != null && tournament.getRegistrationOpenDate() != null
                                                ? tournament.getRegistrationOpenDate()
                                                : null);
        }

        private LocalDateTime convertOffsetToLocal(OffsetDateTime offsetDateTime) {
                // Giữ nguyên local time từ OffsetDateTime, không convert timezone
                // Ví dụ: "2025-11-29T15:25:00+07:00" -> LocalDateTime "2025-11-29T15:25:00"
                // Không phải convert sang UTC hay timezone khác
                return offsetDateTime != null ? offsetDateTime.toLocalDateTime() : null;
        }

        private OffsetDateTime convertLocalToOffset(LocalDateTime localDateTime) {
                // Convert LocalDateTime to OffsetDateTime with timezone +07:00
                // (Asia/Ho_Chi_Minh)
                return localDateTime != null ? localDateTime.atOffset(ZoneOffset.of("+07:00")) : null;
        }

        private List<TeamNodeDTO> getPoolTeams(Bracket bracket, BracketVersion version) {
                // lấy tất cả team đã confirmed
                List<TeamNodeDTO> allTeams = getRegistrationTeamsForTournament(bracket.getTournament().getId());

                List<BracketRound> rounds = bracketRoundRepository
                                .findByBracketVersion_IdOrderByRoundNumberAsc(version.getId());

                if (rounds.isEmpty()) {
                        return allTeams;
                }

                // lấy tất cả team ID đã được xếp vào matches của version này
                Set<Long> assignedTeamIds = new HashSet<>();
                for (BracketRound round : rounds) {
                        List<Match> matches = matchRepository.findByBracketRound_Id(round.getId());
                        for (Match match : matches) {
                                if (match.getTeamA() != null) {
                                        assignedTeamIds.add(match.getTeamA().getId());
                                }
                                if (match.getTeamB() != null) {
                                        assignedTeamIds.add(match.getTeamB().getId());
                                }
                        }
                }

                if (assignedTeamIds.isEmpty()) {
                        return allTeams;
                }

                // lọc các team chưa được xếp
                return allTeams.stream()
                                .filter(team -> !assignedTeamIds.contains(team.getId()))
                                .collect(java.util.stream.Collectors.toList());
        }

        private void traverseAndUpdateMatches(MatchNodeDTO node, Map<Long, Match> matchMap,
                        Map<Long, TournamentRegistration> registrationCache, List<Match> updatedMatches) {
                if (node == null)
                        return;

                if (node.getId() == null) {
                        throw new IllegalArgumentException("Mỗi node match phải chứa id khi cập nhật.");
                }

                Match match = matchMap.get(node.getId());
                if (match == null) {
                        throw new NotFoundException("Match không tìm thấy với ID: " + node.getId());
                }

                match.setBye(Boolean.TRUE.equals(node.getIsBye()));
                if (node.getState() != null) {
                        match.setStatus(node.getState());
                }
                match.setTeamA(resolveTeamEntity(node.getTeamA(), registrationCache));
                match.setTeamB(resolveTeamEntity(node.getTeamB(), registrationCache));
                match.setWinner(resolveRegistrationById(node.getWinnerId(), registrationCache));

                // Phase 1: đồng bộ thêm điểm số & outcome nếu có
                match.setScoreTeamA(node.getScoreA());
                match.setScoreTeamB(node.getScoreB());
                match.setFinishType(node.getFinishType());

                match.setUpdatedAt(LocalDateTime.now());

                updatedMatches.add(match);

                traverseAndUpdateMatches(node.getLeftChild(), matchMap, registrationCache, updatedMatches);
                traverseAndUpdateMatches(node.getRightChild(), matchMap, registrationCache, updatedMatches);
        }

        private MatchStatus determineInitialMatchStatus(MatchNodeDTO node, Match leftChildMatch,
                        Match rightChildMatch) {
                // Leaf match (không có child)
                if (leftChildMatch == null && rightChildMatch == null) {
                        // Leaf không phải bye → PENDING (sẵn sàng thi đấu)
                        // Leaf là bye → WAITING (không cần thi đấu, chờ xử lý)
                        return Boolean.TRUE.equals(node.getIsBye()) ? MatchStatus.waiting : MatchStatus.pending;
                }

                // Match có children: kiểm tra cả 2 child đều bye không
                boolean leftIsBye = leftChildMatch != null && leftChildMatch.isBye();
                boolean rightIsBye = rightChildMatch != null && rightChildMatch.isBye();

                // Cả 2 child đều bye → PENDING (teams đã auto-advance, sẵn sàng thi đấu)
                if (leftIsBye && rightIsBye) {
                        return MatchStatus.pending;
                }

                // Còn lại → WAITING (chờ match con hoàn thành)
                return MatchStatus.waiting;
        }

        // đếm số lượng team đã được xếp vào version này
        private int countTeamsInVersion(Long versionId) {
                List<BracketRound> rounds = bracketRoundRepository
                                .findByBracketVersion_IdOrderByRoundNumberAsc(versionId);

                Set<Long> teamIds = new HashSet<>();
                for (BracketRound round : rounds) {
                        List<Match> matches = matchRepository.findByBracketRound_Id(round.getId());
                        for (Match match : matches) {
                                if (match.getTeamA() != null) {
                                        teamIds.add(match.getTeamA().getId());
                                }
                                if (match.getTeamB() != null) {
                                        teamIds.add(match.getTeamB().getId());
                                }
                        }
                }

                return teamIds.size();
        }

        // chuyển đổi Match entity thành MatchNodeDTO
        private MatchNodeDTO convertMatchToNode(Match match) {
                if (match == null)
                        return null;

                MatchNodeDTO node = new MatchNodeDTO();
                node.setId(match.getId());
                node.setRoundNumber(match.getBracketRound().getRoundNumber());
                node.setIsBye(match.isBye());
                node.setState(match.getStatus());

                // Điểm số & outcome
                node.setScoreA(match.getScoreTeamA());
                node.setScoreB(match.getScoreTeamB());
                node.setFinishType(match.getFinishType());

                // Convert teams nếu có
                if (match.getTeamA() != null) {
                        node.setTeamA(TeamNodeDTO.builder()
                                        .id(match.getTeamA().getId())
                                        .name(match.getTeamA().getTeamName())
                                        .build());
                }

                if (match.getTeamB() != null) {
                        node.setTeamB(TeamNodeDTO.builder()
                                        .id(match.getTeamB().getId())
                                        .name(match.getTeamB().getTeamName())
                                        .build());
                }

                if (match.getWinner() != null) {
                        node.setWinnerId(match.getWinner().getId());
                }

                // Đệ quy xử lý children thông qua MatchRelation
                List<MatchRelation> childRelations = matchRelationRepository.findByParentMatch_Id(match.getId());
                for (MatchRelation relation : childRelations) {
                        if (relation.getChildPosition() == ChildPosition.LEFT) {
                                node.setLeftChild(convertMatchToNode(relation.getChildMatch()));
                        } else if (relation.getChildPosition() == ChildPosition.RIGHT) {
                                node.setRightChild(convertMatchToNode(relation.getChildMatch()));
                        }
                }

                return node;
        }

        // phương thức seeding =====================================================

        // áp dụng seed numbers cho teams dựa trên configuration của seed teams
        private List<TeamNodeDTO> applySeedTeams(List<TeamNodeDTO> allTeams, List<TeamNodeDTO> seedTeams) {
                if (allTeams == null || allTeams.isEmpty())
                        return Collections.emptyList();
                if (seedTeams == null || seedTeams.isEmpty())
                        return new ArrayList<>(allTeams);

                // 1) Build map id -> seedNumber từ seedTeams (chỉ lấy id != null và seedNumber
                // != null)
                Map<Long, Integer> seedMap = new HashMap<>();
                for (TeamNodeDTO s : seedTeams) {
                        Long id = s.getId();
                        Integer seed = s.getSeedNumber();
                        if (id != null && seed != null) {
                                seedMap.put(id, seed);
                        }
                }

                // 2) Gán seedNumber vào allTeams nếu id khớp
                // Đồng thời lưu index gốc để dùng cho stable sort của những item null
                List<Pair> wrapped = new ArrayList<>(allTeams.size());
                for (int i = 0; i < allTeams.size(); i++) {
                        TeamNodeDTO t = allTeams.get(i);
                        Long id = t.getId();
                        if (id != null && seedMap.containsKey(id)) {
                                t.setSeedNumber(seedMap.get(id));
                        }
                        wrapped.add(new Pair(t, i));
                }

                // 3) Sort: seedNumber != null lên trước theo ascending, null xuống sau (giữ
                // relative order cho nulls)
                wrapped.sort((p1, p2) -> {
                        Integer s1 = p1.team.getSeedNumber();
                        Integer s2 = p2.team.getSeedNumber();

                        if (s1 == null && s2 == null) {
                                // both null -> keep original order
                                return Integer.compare(p1.index, p2.index);
                        }
                        if (s1 == null)
                                return 1; // s1 after s2
                        if (s2 == null)
                                return -1; // s1 before s2

                        // both non-null -> ascending (1,2,3...)
                        int cmp = Integer.compare(s1, s2);
                        if (cmp != 0)
                                return cmp;
                        // if same seedNumber, tie-break by original index to keep stability
                        return Integer.compare(p1.index, p2.index);
                });

                // 4) Unwrap to result list
                List<TeamNodeDTO> ordered = new ArrayList<>(allTeams.size());
                for (Pair p : wrapped)
                        ordered.add(p.team);

                return ordered;
        }

        // small wrapper để giữ nguyên index cho stable sort
        private static class Pair {
                final TeamNodeDTO team;
                final int index;

                Pair(TeamNodeDTO team, int index) {
                        this.team = team;
                        this.index = index;
                }
        }

        // áp dụng thuật toán thông minh để phân bổ teams vào bracket tree, chi tiết

        private MatchNodeDTO applySeedingStrategy(MatchNodeDTO root, List<TeamNodeDTO> allTeams,
                        BracketConfig config, int totalTeams, int byeCount) {
                String seedingMethod = config.getSeedingMethod() != null
                                ? config.getSeedingMethod().toUpperCase()
                                : "TOP_SEED_VS_BOTTOM_SEED";
                boolean preferByeForSeeded = Boolean.TRUE.equals(config.getPreferByeForSeededTeams());

                if ("RANDOM".equals(seedingMethod)) {
                        if (preferByeForSeeded) {
                                return applyRandomSeedingWithByePreference(root, allTeams, config, totalTeams,
                                                byeCount);
                        } else {
                                return applyRandomSeedingWithoutByePreference(root, allTeams, config, totalTeams,
                                                byeCount);
                        }
                } else {
                        // TOP_SEED_VS_BOTTOM_SEED
                        if (preferByeForSeeded) {
                                return applyTopVsBottomSeedingWithByePreference(root, allTeams, config, totalTeams,
                                                byeCount);
                        } else {
                                return applyTopVsBottomSeedingWithoutByePreference(root, allTeams, config, totalTeams,
                                                byeCount);
                        }
                }
        }

        private MatchNodeDTO applyTopVsBottomSeedingWithByePreference(MatchNodeDTO root, List<TeamNodeDTO> allTeams,
                        BracketConfig config, int totalTeams, int byeCount) {

                // bước 1: sắp xếp teams theo seed (top seed ở đầu) vì api nhận về seedTeam
                // riêng, nên phải xếp lại
                List<TeamNodeDTO> sortedTeams = applySeedOrder(allTeams, config.getSeedTeams());

                // bước 2: lấy tất cả matches của round cuối (leaf nodes) theo thứ tự
                // in-order
                List<MatchNodeDTO> leafMatches = new ArrayList<>();
                collectLeafMatchesInOrder(root, leafMatches);

                // bước 3: tạo seed order cho teams
                List<Integer> teamOrder = generateSeedOrderFlexible(totalTeams);

                // bước 4: phân bổ teams vào matches
                int teamIndex = 0;
                for (MatchNodeDTO match : leafMatches) {
                        if (Boolean.TRUE.equals(match.getIsBye())) {
                                // Bye match: chỉ lấy 1 team
                                if (teamIndex < teamOrder.size()) {
                                        int teamRank = teamOrder.get(teamIndex);
                                        match.setTeamA(sortedTeams.get(teamRank - 1)); // teamRank là 1-based
                                        match.setTeamB(null);
                                        teamIndex++;
                                }
                        } else {
                                // Real match: lấy 2 teams
                                if (teamIndex < teamOrder.size()) {
                                        int teamRank1 = teamOrder.get(teamIndex);
                                        match.setTeamA(sortedTeams.get(teamRank1 - 1));
                                        teamIndex++;
                                }
                                if (teamIndex < teamOrder.size()) {
                                        int teamRank2 = teamOrder.get(teamIndex);
                                        match.setTeamB(sortedTeams.get(teamRank2 - 1));
                                        teamIndex++;
                                }
                        }
                }

                // bước 5: truyền bye winners lên parent
                propagateByeWinnersUpward(root);

                return root;
        }

        private MatchNodeDTO applyTopVsBottomSeedingWithoutByePreference(MatchNodeDTO root, List<TeamNodeDTO> allTeams,
                        BracketConfig config, int totalTeams, int byeCount) {
                // Bước 1: Sắp xếp teams theo seed (top seed ở đầu)
                List<TeamNodeDTO> sortedTeams = applySeedOrder(allTeams, config.getSeedTeams());

                // Bước 2: Lấy tất cả matches của round cuối (leaf nodes) theo thứ tự in-order
                List<MatchNodeDTO> leafMatches = new ArrayList<>();
                collectLeafMatchesInOrder(root, leafMatches);

                // Bước 3: Tạo seed order cho teams
                List<Integer> teamOrder = generateSeedOrderFlexible(totalTeams);

                // Bước 4: Phân bổ teams vào matches
                // Với preferBye=false, bye matches sẽ nhận bottom seeds (từ cuối danh sách)
                int teamIndex = 0;
                int reverseIndex = sortedTeams.size() - 1; // Index để lấy từ cuối (bottom seeds)

                for (MatchNodeDTO match : leafMatches) {
                        if (Boolean.TRUE.equals(match.getIsBye())) {
                                // Bye match: lấy từ bottom seeds (reverse order)
                                if (reverseIndex >= 0) {
                                        match.setTeamA(sortedTeams.get(reverseIndex));
                                        match.setTeamB(null);
                                        reverseIndex--;
                                }
                        } else {
                                // Real match: lấy 2 teams theo seed order (top vs bottom pairing)
                                if (teamIndex < teamOrder.size()) {
                                        int teamRank1 = teamOrder.get(teamIndex);
                                        match.setTeamA(sortedTeams.get(teamRank1 - 1));
                                        teamIndex++;
                                }
                                if (teamIndex < teamOrder.size()) {
                                        int teamRank2 = teamOrder.get(teamIndex);
                                        match.setTeamB(sortedTeams.get(teamRank2 - 1));
                                        teamIndex++;
                                }
                        }
                }

                // Bước 5: Truyền bye winners lên parent
                propagateByeWinnersUpward(root);

                return root;
        }

        // SEEDING HELPER METHODS

        private List<TeamNodeDTO> shuffleTeamsWithRandomFactor(List<TeamNodeDTO> teams, Float randomFactor) {
                List<TeamNodeDTO> shuffled = new ArrayList<>(teams);

                long seed;
                if (randomFactor != null) {
                        // Use bit representation to preserve decimal information and keep deterministic
                        // behavior
                        seed = Float.floatToIntBits(randomFactor);
                        if (seed == 0L) {
                                seed = 1L; // avoid zero seed to keep determinism across JVMs
                        }
                } else {
                        seed = System.currentTimeMillis();
                }

                Collections.shuffle(shuffled, new Random(seed));
                return shuffled;
        }

        private List<TeamNodeDTO> identifyTopSeeds(List<TeamNodeDTO> teams) {
                return teams.stream()
                                .filter(team -> team.getSeedNumber() != null)
                                .sorted((t1, t2) -> Integer.compare(
                                                t1.getSeedNumber(),
                                                t2.getSeedNumber()))
                                .collect(java.util.stream.Collectors.toList());
        }

        private TournamentRegistration resolveTeamEntity(TeamNodeDTO teamNode,
                        Map<Long, TournamentRegistration> registrationCache) {
                if (teamNode == null || teamNode.getId() == null) {
                        return null;
                }

                return registrationCache.computeIfAbsent(teamNode.getId(), id -> registrationRepository.findById(id)
                                .orElseThrow(() -> new NotFoundException("Team not found with ID: " + id)));
        }

        private TournamentRegistration resolveRegistrationById(Long registrationId,
                        Map<Long, TournamentRegistration> registrationCache) {
                if (registrationId == null) {
                        return null;
                }

                return registrationCache.computeIfAbsent(registrationId,
                                id -> registrationRepository.findById(id)
                                                .orElseThrow(() -> new NotFoundException(
                                                                "Tournament registration not found with ID: " + id)));
        }

        private MatchNodeDTO applyRandomSeedingWithByePreference(MatchNodeDTO root, List<TeamNodeDTO> allTeams,
                        BracketConfig config, int totalTeams, int byeCount) {
                // Bước 1: Shuffle teams using randomFactor
                List<TeamNodeDTO> shuffledTeams = shuffleTeamsWithRandomFactor(allTeams, config.getRandomFactor());

                // Bước 2: Identify top seeds (teams with seed numbers)
                List<TeamNodeDTO> topSeeds = identifyTopSeeds(shuffledTeams);

                // Bước 3: Lấy tất cả matches của round cuối (leaf nodes) theo thứ tự in-order
                List<MatchNodeDTO> leafMatches = new ArrayList<>();
                collectLeafMatchesInOrder(root, leafMatches);

                // Bước 4: Phân bổ teams vào matches
                // Ưu tiên top seeds vào bye matches, sau đó fill các vị trí còn lại
                Set<TeamNodeDTO> usedTeams = new HashSet<>();
                int topSeedIndex = 0;
                int shuffledIndex = 0;

                // First, assign top seeds to bye matches
                for (MatchNodeDTO match : leafMatches) {
                        if (Boolean.TRUE.equals(match.getIsBye())) {
                                // Bye match: ưu tiên top seeds
                                if (topSeedIndex < topSeeds.size()) {
                                        TeamNodeDTO topSeed = topSeeds.get(topSeedIndex);
                                        match.setTeamA(topSeed);
                                        match.setTeamB(null);
                                        usedTeams.add(topSeed);
                                        topSeedIndex++;
                                } else if (shuffledIndex < shuffledTeams.size()) {
                                        // Nếu hết top seeds, lấy từ shuffled teams
                                        while (shuffledIndex < shuffledTeams.size()
                                                        && usedTeams.contains(shuffledTeams.get(shuffledIndex))) {
                                                shuffledIndex++;
                                        }
                                        if (shuffledIndex < shuffledTeams.size()) {
                                                match.setTeamA(shuffledTeams.get(shuffledIndex));
                                                match.setTeamB(null);
                                                usedTeams.add(shuffledTeams.get(shuffledIndex));
                                                shuffledIndex++;
                                        }
                                }
                        }
                }

                // sau đó, fill real matches với remaining teams
                shuffledIndex = 0;
                for (MatchNodeDTO match : leafMatches) {
                        if (!Boolean.TRUE.equals(match.getIsBye())) {
                                // match real: lấy 2 teams từ shuffled teams (chưa dùng)
                                if (match.getTeamA() == null) {
                                        while (shuffledIndex < shuffledTeams.size()
                                                        && usedTeams.contains(shuffledTeams.get(shuffledIndex))) {
                                                shuffledIndex++;
                                        }
                                        if (shuffledIndex < shuffledTeams.size()) {
                                                match.setTeamA(shuffledTeams.get(shuffledIndex));
                                                usedTeams.add(shuffledTeams.get(shuffledIndex));
                                                shuffledIndex++;
                                        }
                                }
                                if (match.getTeamB() == null) {
                                        while (shuffledIndex < shuffledTeams.size()
                                                        && usedTeams.contains(shuffledTeams.get(shuffledIndex))) {
                                                shuffledIndex++;
                                        }
                                        if (shuffledIndex < shuffledTeams.size()) {
                                                match.setTeamB(shuffledTeams.get(shuffledIndex));
                                                usedTeams.add(shuffledTeams.get(shuffledIndex));
                                                shuffledIndex++;
                                        }
                                }
                        }
                }

                // Bước 5: Truyền bye winners lên parent
                propagateByeWinnersUpward(root);

                return root;
        }

        // áp dụng seeding ngẫu nhiên không ưu tiên bye
        private MatchNodeDTO applyRandomSeedingWithoutByePreference(MatchNodeDTO root, List<TeamNodeDTO> allTeams,
                        BracketConfig config, int totalTeams, int byeCount) {
                // Bước 1: Shuffle teams using randomFactor
                List<TeamNodeDTO> shuffledTeams = shuffleTeamsWithRandomFactor(allTeams, config.getRandomFactor());

                // bước 2: lấy tất cả matches của round cuối (leaf nodes) theo thứ tự in-order
                List<MatchNodeDTO> leafMatches = new ArrayList<>();
                collectLeafMatchesInOrder(root, leafMatches);

                // Bước 3: Phân bổ teams vào matches một cách ngẫu nhiên
                int teamIndex = 0;
                for (MatchNodeDTO match : leafMatches) {
                        if (Boolean.TRUE.equals(match.getIsBye())) {
                                // Bye match: lấy 1 team
                                if (teamIndex < shuffledTeams.size()) {
                                        match.setTeamA(shuffledTeams.get(teamIndex));
                                        match.setTeamB(null);
                                        teamIndex++;
                                }
                        } else {
                                // Real match: lấy 2 teams
                                if (teamIndex < shuffledTeams.size()) {
                                        match.setTeamA(shuffledTeams.get(teamIndex));
                                        teamIndex++;
                                }
                                if (teamIndex < shuffledTeams.size()) {
                                        match.setTeamB(shuffledTeams.get(teamIndex));
                                        teamIndex++;
                                }
                        }
                }

                // Bước 4: Truyền bye winners lên parent
                propagateByeWinnersUpward(root);

                return root;
        }

        private void assignPreviewMatchStates(MatchNodeDTO node) {
                if (node == null) {
                        return;
                }

                assignPreviewMatchStates(node.getLeftChild());
                assignPreviewMatchStates(node.getRightChild());

                MatchNodeDTO leftChild = node.getLeftChild();
                MatchNodeDTO rightChild = node.getRightChild();

                if (leftChild == null && rightChild == null) {
                        node.setState(Boolean.TRUE.equals(node.getIsBye()) ? MatchStatus.waiting : MatchStatus.pending);
                        return;
                }

                boolean leftIsBye = leftChild != null && Boolean.TRUE.equals(leftChild.getIsBye());
                boolean rightIsBye = rightChild != null && Boolean.TRUE.equals(rightChild.getIsBye());

                if (leftIsBye && rightIsBye) {
                        node.setState(MatchStatus.pending);
                } else {
                        node.setState(MatchStatus.waiting);
                }
        }

        private MatchNodeDTO cloneTreeStructure(MatchNodeDTO source) {
                if (source == null)
                        return null;

                MatchNodeDTO clone = new MatchNodeDTO();
                clone.setId(source.getId());
                clone.setRoundNumber(source.getRoundNumber());
                clone.setIsBye(source.getIsBye());
                clone.setState(source.getState());

                clone.setLeftChild(cloneTreeStructure(source.getLeftChild()));
                clone.setRightChild(cloneTreeStructure(source.getRightChild()));

                return clone;
        }

        private void clearTeamsFromTree(MatchNodeDTO node) {
                if (node == null)
                        return;

                node.setTeamA(null);
                node.setTeamB(null);
                node.setWinnerId(null);
                node.setState(null);

                clearTeamsFromTree(node.getLeftChild());
                clearTeamsFromTree(node.getRightChild());
        }

        private int countLeafMatches(MatchNodeDTO node) {
                if (node == null)
                        return 0;
                if (node.getLeftChild() == null && node.getRightChild() == null)
                        return 1;
                return countLeafMatches(node.getLeftChild()) + countLeafMatches(node.getRightChild());
        }

        // lấy tất cả leaf matches (round cuối) theo thứ tự in-order traversal
        private void collectLeafMatchesInOrder(MatchNodeDTO node, List<MatchNodeDTO> leafMatches) {
                if (node == null)
                        return;

                // nếu là leaf (không có children), thêm vào list
                if (node.getLeftChild() == null && node.getRightChild() == null) {
                        leafMatches.add(node);
                        return;
                }

                // in-order: left -> parent -> right
                collectLeafMatchesInOrder(node.getLeftChild(), leafMatches);
                collectLeafMatchesInOrder(node.getRightChild(), leafMatches);
        }

        // tạo seed order cho n teams (tự động loại bỏ seeds > n)
        private List<Integer> generateSeedOrderFlexible(int n) {
                // tìm số lũy thừa 2 nhỏ nhất >= n
                int m = 1;
                while (m < n) {
                        m *= 2;
                }

                // tạo seed order cho m (lũy thừa 2)
                List<Integer> full = GenerateBracketService.generateSeedOrder(m);

                // loại bỏ các seed > n
                List<Integer> cleaned = new ArrayList<>();
                for (int seed : full) {
                        if (seed <= n) {
                                cleaned.add(seed);
                        }
                }

                return cleaned;
        }

        // tự động advance teams từ bye matches lên parent (post-order traversal)
        private void propagateByeWinnersUpward(MatchNodeDTO node) {
                if (node == null)
                        return;

                // post-order: xử lý con trước
                propagateByeWinnersUpward(node.getLeftChild());
                propagateByeWinnersUpward(node.getRightChild());

                MatchNodeDTO leftChild = node.getLeftChild();
                MatchNodeDTO rightChild = node.getRightChild();

                // node lá -> skip
                if (leftChild == null && rightChild == null)
                        return;

                // left child có bye -> advance winner vào teamA của parent
                if (leftChild != null && Boolean.TRUE.equals(leftChild.getIsBye())) {
                        TeamNodeDTO winner = leftChild.getTeamA() != null ? leftChild.getTeamA() : leftChild.getTeamB();
                        if (winner != null && node.getTeamA() == null) {
                                node.setTeamA(winner);
                        }
                }

                // right child có bye -> advance winner vào teamB của parent
                if (rightChild != null && Boolean.TRUE.equals(rightChild.getIsBye())) {
                        TeamNodeDTO winner = rightChild.getTeamA() != null ? rightChild.getTeamA()
                                        : rightChild.getTeamB();
                        if (winner != null && node.getTeamB() == null) {
                                node.setTeamB(winner);
                        }
                }
        }

        // lưu vào db =====================================================

        // tạo new bracket với cấu trúc rỗng
        @Transactional
        private Bracket createNewBracketWithStructure(Tournament tournament, Long tournamentId) {
                // 1. tạo và lưu Bracket
                Bracket bracket = Bracket.builder()
                                .tournament(tournament)
                                .status(BracketStatus.EDITING_BRACKET)
                                .createdAt(LocalDateTime.now())
                                .updatedAt(LocalDateTime.now())
                                .build();
                bracket = bracketRepository.save(bracket);

                // 2. tạo và lưu BracketVersion
                BracketRule bracketRule = BracketRule.builder()
                                .name("Default")
                                .preferByeForSeededTeams(true)
                                .seedingMethod(com.g96.base.enums.SeedingMethod.TOP_SEED_VS_BOTTOM_SEED)
                                .randomFactor(0f)
                                .build();
                bracketRule = bracketRuleRepository.save(bracketRule);
                BracketVersion version = BracketVersion.builder()
                                .bracket(bracket)
                                .versionNumber(1)
                                .bracketRule(bracketRule)
                                .build();
                version = bracketVersionRepository.save(version);

                // Set version đầu tiên làm current version
                bracket.setBracketVersionId(version.getId());

                // 3. tạo cây bracket rỗng
                List<TeamNodeDTO> teams = getRegistrationTeamsForTournament(tournamentId);
                int totalTeams = teams.size();
                int roundCount = (int) Math.ceil(Math.log(totalTeams) / Math.log(2));

                bracket.setTotalRounds(roundCount);
                bracket = bracketRepository.save(bracket);

                MatchNodeDTO rootNode = generateBracketService.buildEmptyBracketTree(totalTeams);

                // 4. duyệt cây và tạo Rounds + Matches với version
                saveTreeToDatabase(bracket, version, rootNode, roundCount);

                return bracket;
        }

        // lưu tree structure vào db với version mới
        @Transactional
        private void saveTreeToDatabase(Bracket bracket, BracketVersion version, MatchNodeDTO rootNode,
                        int totalRounds) {
                // tạo BracketRounds trước với version
                Map<Integer, BracketRound> roundMap = new HashMap<>();
                for (int i = 1; i <= totalRounds; i++) {
                        BracketRound round = BracketRound.builder()
                                        .bracket(bracket)
                                        .bracketVersion(version)
                                        .roundNumber(i)
                                        .name("Round " + i)
                                        .matchCount(0) // will update later
                                        .isCompleted(false)
                                        .build();
                        round = bracketRoundRepository.save(round);
                        roundMap.put(i, round);
                }

                // duyệt cây và tạo matches (post-order để tạo child trước parent)
                Map<MatchNodeDTO, Match> nodeToMatchMap = new HashMap<>();
                Map<Long, TournamentRegistration> registrationCache = new HashMap<>();
                traverseAndCreateMatches(rootNode, roundMap, nodeToMatchMap, registrationCache);

                // cập nhật số lượng match cho mỗi round
                for (BracketRound round : roundMap.values()) {
                        long count = matchRepository.countByBracketRound_Id(round.getId());
                        round.setMatchCount((int) count);
                        bracketRoundRepository.save(round);
                }
        }

        // lưu tree vào một version cụ thể
        @Transactional
        private void saveTreeToVersion(Bracket bracket, BracketVersion version, MatchNodeDTO rootNode,
                        int totalRounds) {
                // tạo rounds cho version này
                Map<Integer, BracketRound> roundMap = new HashMap<>();
                for (int i = 1; i <= totalRounds; i++) {
                        BracketRound round = BracketRound.builder()
                                        .bracket(bracket)
                                        .bracketVersion(version)
                                        .roundNumber(i)
                                        .name("Round " + i)
                                        .matchCount(0)
                                        .isCompleted(false)
                                        .build();
                        round = bracketRoundRepository.save(round);
                        roundMap.put(i, round);
                }

                // duyệt cây và tạo matches
                Map<MatchNodeDTO, Match> nodeToMatchMap = new HashMap<>();
                Map<Long, TournamentRegistration> registrationCache = new HashMap<>();
                traverseAndCreateMatches(rootNode, roundMap, nodeToMatchMap, registrationCache);

                // cập nhật số lượng match cho mỗi round
                for (BracketRound round : roundMap.values()) {
                        long count = matchRepository.countByBracketRound_Id(round.getId());
                        round.setMatchCount((int) count);
                        bracketRoundRepository.save(round);
                }
        }

        private void updateTreeForExistingVersion(Bracket bracket, BracketVersion version, BracketTreeDTO treeDto) {
                List<Match> matches = matchRepository.findByBracketRound_BracketVersion_Id(version.getId());
                if (matches.isEmpty()) {
                        throw new IllegalStateException("No matches found for this bracket version to update.");
                }

                Map<Long, Match> matchMap = matches.stream()
                                .filter(match -> match.getId() != null)
                                .collect(java.util.stream.Collectors.toMap(Match::getId,
                                                java.util.function.Function.identity()));

                Map<Long, TournamentRegistration> registrationCache = new HashMap<>();
                List<Match> updatedMatches = new ArrayList<>();
                traverseAndUpdateMatches(treeDto.getRoot(), matchMap, registrationCache, updatedMatches);

                matchRepository.saveAll(updatedMatches);
        }

        private void persistTreeForVersion(Bracket bracket, BracketVersion version, BracketTreeDTO treeDto,
                        boolean replaceExisting) {
                if (treeDto == null || treeDto.getRoot() == null) {
                        throw new IllegalArgumentException("Bracket tree and root node are required.");
                }
                if (treeDto.getTotalRounds() <= 0) {
                        throw new IllegalArgumentException("Bracket tree must contain totalRounds greater than 0.");
                }

                if (replaceExisting) {
                        updateTreeForExistingVersion(bracket, version, treeDto);
                } else {
                        saveTreeToVersion(bracket, version, treeDto.getRoot(), treeDto.getTotalRounds());
                }
        }

        // tạo BracketRule từ BracketConfig
        private BracketRule createBracketRuleFromConfig(BracketConfig config, Long tournamentId) {
                if (config == null) {
                        return BracketRule.builder()
                                        .name("Default")
                                        .preferByeForSeededTeams(true)
                                        .seedingMethod(com.g96.base.enums.SeedingMethod.TOP_SEED_VS_BOTTOM_SEED)
                                        .randomFactor(0f)
                                        .build();
                }

                com.g96.base.enums.SeedingMethod seedingMethod = com.g96.base.enums.SeedingMethod.TOP_SEED_VS_BOTTOM_SEED;
                if (config.getSeedingMethod() != null) {
                        try {
                                seedingMethod = com.g96.base.enums.SeedingMethod.valueOf(config.getSeedingMethod());
                        } catch (IllegalArgumentException e) {

                        }
                }

                BracketRule rule = BracketRule.builder()
                                .name(config.getName())
                                .preferByeForSeededTeams(Boolean.TRUE.equals(config.getPreferByeForSeededTeams()))
                                .seedingMethod(seedingMethod)
                                .randomFactor(config.getRandomFactor() != null ? config.getRandomFactor() : 0f)
                                .build();

                rule = bracketRuleRepository.save(rule);

                // lưu seed teams nếu có
                if (config.getSeedTeams() != null && !config.getSeedTeams().isEmpty()) {
                        for (TeamNodeDTO teamNode : config.getSeedTeams()) {
                                if (teamNode.getSeedNumber() != null) {
                                        TournamentRegistration registration = registrationRepository
                                                        .findById(teamNode.getId())
                                                        .orElse(null);
                                        if (registration != null) {
                                                BracketSeedTeam seedTeam = BracketSeedTeam.builder()
                                                                .bracketRule(rule)
                                                                .team(registration)
                                                                .seedNumber(teamNode.getSeedNumber())
                                                                .build();
                                                bracketSeedTeamRepository.save(seedTeam);
                                        }
                                }
                        }
                }

                return rule;
        }

        // cập nhật BracketRule từ BracketConfig
        private void updateBracketRuleFromConfig(BracketRule rule, BracketConfig config, Long tournamentId) {
                if (config == null)
                        return;

                if (config.getSeedingMethod() != null) {
                        try {
                                rule.setSeedingMethod(config.getSeedingMethod().toUpperCase().equals("RANDOM")
                                                ? SeedingMethod.RANDOM
                                                : SeedingMethod.TOP_SEED_VS_BOTTOM_SEED);
                        } catch (IllegalArgumentException e) {
                                // giữ nguyên nếu invalid
                        }
                }
                rule.setName(config.getName());

                rule.setPreferByeForSeededTeams(Boolean.TRUE.equals(config.getPreferByeForSeededTeams()));
                if (config.getRandomFactor() != null) {
                        rule.setRandomFactor(config.getRandomFactor());
                }

                // lưu seed teams nếu có
                if (config.getSeedTeams() != null && !config.getSeedTeams().isEmpty()) {
                        for (TeamNodeDTO teamNode : config.getSeedTeams()) {
                                if (teamNode.getSeedNumber() != null) {
                                        TournamentRegistration registration = registrationRepository
                                                        .findById(teamNode.getId())
                                                        .orElse(null);
                                        if (registration != null) {
                                                BracketSeedTeam seedTeam = BracketSeedTeam.builder()
                                                                .bracketRule(rule)
                                                                .team(registration)
                                                                .seedNumber(teamNode.getSeedNumber())
                                                                .build();
                                                bracketSeedTeamRepository.save(seedTeam);
                                        }
                                }
                        }
                }
        }

        // các methods hỗ trợ ở dưới đây ===========================

        // tính pool teams từ cây
        private List<TeamNodeDTO> computePoolTeamsFromTree(List<TeamNodeDTO> allTeams, MatchNodeDTO root) {
                Set<Long> placedTeamIds = new HashSet<>();
                collectTeamIdsFromTree(root, placedTeamIds);

                return allTeams.stream()
                                .filter(team -> !placedTeamIds.contains(team.getId()))
                                .collect(java.util.stream.Collectors.toList());
        }

        // lấy tất cả team ids từ cây
        private void collectTeamIdsFromTree(MatchNodeDTO node, Set<Long> teamIds) {
                if (node == null)
                        return;

                if (node.getTeamA() != null && node.getTeamA().getId() != null) {
                        teamIds.add(node.getTeamA().getId());
                }
                if (node.getTeamB() != null && node.getTeamB().getId() != null) {
                        teamIds.add(node.getTeamB().getId());
                }

                collectTeamIdsFromTree(node.getLeftChild(), teamIds);
                collectTeamIdsFromTree(node.getRightChild(), teamIds);
        }

        // gán seedNumber vào danh sách allTeams dựa trên seedTeams
        // sau đó sắp xếp để seed-team đứng trên, non-seed ở dưới
        private List<TeamNodeDTO> applySeedOrder(
                        List<TeamNodeDTO> allTeams,
                        List<TeamNodeDTO> seedTeams) {

                if (allTeams == null || allTeams.isEmpty()) {
                        return Collections.emptyList();
                }
                if (seedTeams == null)
                        seedTeams = new ArrayList<>();

                // 1. Build map id -> seedNumber
                Map<Long, Integer> seedMap = new HashMap<>();
                for (TeamNodeDTO s : seedTeams) {
                        if (s.getId() != null && s.getSeedNumber() != null) {
                                seedMap.put(s.getId(), s.getSeedNumber());
                        }
                }

                // 2. Clone list và gán seedNumber cho mỗi team
                List<TeamNodeDTO> assigned = new ArrayList<>(allTeams.size());
                for (TeamNodeDTO t : allTeams) {
                        TeamNodeDTO clone = t; // nếu cần deep clone thì đổi
                        Long id = clone.getId();
                        if (id != null && seedMap.containsKey(id)) {
                                clone.setSeedNumber(seedMap.get(id));
                        } else {
                                clone.setSeedNumber(null); // đảm bảo non-seed là null
                        }
                        assigned.add(clone);
                }

                // 3. Sort: team có seedNumber lên trên, seedNumber nhỏ đứng trước
                assigned.sort((t1, t2) -> {
                        Integer s1 = t1.getSeedNumber();
                        Integer s2 = t2.getSeedNumber();
                        if (s1 == null && s2 == null)
                                return 0;
                        if (s1 == null)
                                return 1; // non-seed xuống dưới
                        if (s2 == null)
                                return -1;
                        return s1.compareTo(s2); // ascending: 1,2,3...
                });

                return assigned;
        }

        /**
         * Send notifications to all registered tournament members when bracket is
         * published
         */
        private void sendBracketPublishedNotifications(Long tournamentId, Tournament tournament) {
                Tournament tournamentToUse = tournament;
                if (tournamentToUse == null) {
                        tournamentToUse = tournamentRepository.findById(tournamentId).orElse(null);
                }
                if (tournamentToUse == null) {
                        return;
                }

                String tournamentName = tournamentToUse.getTitle();
                String tournamentUrl = "/tournaments/" + tournamentId;

                // Get all rosters for confirmed registrations
                List<TournamentRoster> rosters = tournamentRosterRepository.findByTournamentId(tournamentId);

                for (TournamentRoster roster : rosters) {
                        try {
                                Long userId = roster.getUser().getId();
                                String teamName = roster.getTournamentRegistration().getTeamName() != null
                                                ? roster.getTournamentRegistration().getTeamName()
                                                : (roster.getTournamentRegistration().getTeam() != null
                                                                ? roster.getTournamentRegistration().getTeam().getName()
                                                                : "Đội của bạn");

                                Map<String, Object> vars = new HashMap<>();
                                vars.put("tournamentName", tournamentName);
                                vars.put("teamName", teamName);
                                vars.put("memberName", roster.getUser().getUsername());

                                Map<String, Object> notificationData = new HashMap<>();
                                notificationData.put("tournamentId", tournamentId);
                                notificationData.put("registrationId", roster.getTournamentRegistration().getId());

                                notificationService.send(
                                                userId,
                                                "BRACKET_PUBLISHED",
                                                vars,
                                                notificationData,
                                                tournamentUrl,
                                                false);

                                System.out.println("Bracket published notification sent to userId: " + userId);
                        } catch (Exception e) {
                                System.err.println("Failed to send bracket published notification to userId: "
                                                + roster.getUser().getId() + " - " + e.getMessage());
                        }
                }
        }

}
