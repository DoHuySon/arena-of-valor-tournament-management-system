package com.g96.base.controller;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.g96.base.dto.referee.CheckInTeamRequest;
import com.g96.base.dto.referee.DisqualifyTeamRequest;
import com.g96.base.dto.referee.MatchResultRequest;
import com.g96.base.dto.referee.MatchResultDTO;
import com.g96.base.dto.referee.MatchResultListDTO;
import com.g96.base.dto.referee.MemberCheckInDTO;
import com.g96.base.dto.referee.RefereeMatchDTO;
import com.g96.base.dto.referee.TeamCheckInDTO;
import com.g96.base.dto.referee.TeamRosterDTO;
import com.g96.base.enums.TournamentRefereeStatus;
import com.g96.base.exception.ForbiddenException;
import com.g96.base.model.TournamentReferee;
import com.g96.base.model.User;
import com.g96.base.repository.TournamentRefereeRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.IBanService;
import com.g96.base.service.IRefereeService;
import com.g96.base.service.Impl.CloudinaryService;
import com.g96.base.service.Impl.TeamCheckInService;
import org.springframework.security.oauth2.jwt.Jwt;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/referee")
@RequiredArgsConstructor
public class RefereeController {

    private final IRefereeService refereeService;
    private final TournamentRefereeRepository tournamentRefereeRepository;
    private final UserRepository userRepository;
    private final IBanService banService;
    private final CloudinaryService cloudinaryService;
    private final TeamCheckInService teamCheckInService;

    /**
     * API: Lấy danh sách tất cả trận đấu mà trọng tài được phân công
     * Endpoint: GET /api/referee/matches
     * Mô tả: Trọng tài xem được tất cả các trận đấu từ các giải đấu mà họ được phân
     * công làm trọng tài
     */
    @GetMapping("/matches")
    public ResponseEntity<List<RefereeMatchDTO>> getMyMatches(Authentication authentication) {
        try {
            Jwt jwt = (Jwt) authentication.getPrincipal();
            String userEmail = jwt.getSubject();

            User user = userRepository.findByEmail(userEmail);
            if (user == null) {
                throw new RuntimeException("User not found");
            }

            // Check if user has REFEREE or TOURNAMENT_LEADER role
            if (user.getRole() == null ||
                    (!"REFEREE".equals(user.getRole().getName())
                            && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
                throw new ForbiddenException(
                        "Access denied. Only referees and tournament leaders can access this resource.");
            }

            // Find all tournament referee records for this user
            List<TournamentReferee> tournamentReferees = tournamentRefereeRepository.findAllByUser(user);

            // If no tournament referee record exists, return empty list
            if (tournamentReferees.isEmpty()) {
                return ResponseEntity.ok(List.of());
            }

            // Get matches from all tournaments this referee is assigned to
            List<RefereeMatchDTO> matches = refereeService.getMyMatchesFromMultipleTournaments(tournamentReferees);
            return ResponseEntity.ok(matches);
        } catch (Exception e) {
            System.err.println("ERROR in getMyMatches endpoint: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to get matches: " + e.getMessage(), e);
        }
    }

    /**
     * API: Bắt đầu trận đấu
     * Endpoint: POST /api/referee/matches/{matchId}/start
     * Mô tả: Trọng tài bắt đầu trận đấu, chuyển trạng thái trận từ SCHEDULED sang
     * IN_PROGRESS
     */
    @PostMapping("/matches/{matchId}/start")
    public ResponseEntity<Void> startMatch(@PathVariable Long matchId, Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();

        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new RuntimeException("User not found");
        }

        if (user.getRole() == null ||
                (!"REFEREE".equals(user.getRole().getName())
                        && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
            throw new ForbiddenException(
                    "Access denied. Only referees and tournament leaders can access this resource.");
        }

        refereeService.startMatch(matchId);
        return ResponseEntity.ok().build();
    }

    /**
     * API: Kết thúc trận đấu
     * Endpoint: POST /api/referee/matches/{matchId}/finish
     * Mô tả: Trọng tài kết thúc trận đấu, cập nhật đội thắng và chuyển trạng thái
     * sang FINISHED
     */
    @PostMapping("/matches/{matchId}/finish")
    public ResponseEntity<Void> finishMatch(
            @PathVariable Long matchId,
            @RequestBody com.g96.base.dto.referee.FinishMatchRequest request,
            Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();

        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new RuntimeException("User not found");
        }

        if (user.getRole() == null ||
                (!"REFEREE".equals(user.getRole().getName())
                        && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
            throw new ForbiddenException(
                    "Access denied. Only referees and tournament leaders can access this resource.");
        }

        // Set matchId from path variable
        request.setMatchId(matchId);
        refereeService.finishMatch(request);
        return ResponseEntity.ok().build();
    }

    /**
     * API: Cập nhật kết quả trận đấu
     * Endpoint: POST /api/referee/matches/result
     * Mô tả: Trọng tài cập nhật thông tin kết quả chi tiết của trận đấu
     */
    @PostMapping("/matches/result")
    public ResponseEntity<Void> updateMatchResult(@RequestBody MatchResultRequest request,
            Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();

        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new RuntimeException("User not found");
        }

        if (user.getRole() == null ||
                (!"REFEREE".equals(user.getRole().getName())
                        && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
            throw new ForbiddenException(
                    "Access denied. Only referees and tournament leaders can access this resource.");
        }
        refereeService.updateMatchResult(request);
        return ResponseEntity.ok().build();
    }

    /**
     * API: Lưu kết quả trận đấu kèm hình ảnh bằng chứng
     * Endpoint: POST /api/referee/matches/save-result
     * Mô tả: Trọng tài upload hình ảnh kết quả trận đấu và ghi chú. Hỗ trợ upload
     * nhiều ảnh cùng lúc
     */
    @PostMapping("/matches/save-result")
    public ResponseEntity<Void> saveMatchResult(
            @RequestParam("matchId") Long matchId,
            @RequestParam(value = "resultImage", required = false) MultipartFile resultImage,
            @RequestParam(value = "resultImages", required = false) MultipartFile[] resultImages,
            @RequestParam(value = "refereeNote", required = false) String refereeNote,
            Authentication authentication) {
        try {
            System.out.println("DEBUG: saveMatchResult called - matchId=" + matchId
                    + ", hasImage=" + (resultImage != null && !resultImage.isEmpty())
                    + ", hasImages=" + (resultImages != null ? resultImages.length : 0)
                    + ", hasNote=" + (refereeNote != null && !refereeNote.isEmpty()));

            Jwt jwt = (Jwt) authentication.getPrincipal();
            String userEmail = jwt.getSubject();

            User user = userRepository.findByEmail(userEmail);
            if (user == null) {
                throw new RuntimeException("User not found");
            }

            if (user.getRole() == null ||
                    (!"REFEREE".equals(user.getRole().getName())
                            && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
                throw new ForbiddenException(
                        "Access denied. Only referees and tournament leaders can access this resource.");
            }

            Long refereeId = null;
            if ("REFEREE".equals(user.getRole().getName())) {
                List<TournamentReferee> tournamentReferees = tournamentRefereeRepository.findAllByUser(user);
                if (tournamentReferees.isEmpty()) {
                    throw new RuntimeException("Referee record not found");
                }
                refereeId = tournamentReferees.get(0).getId();
                System.out.println("DEBUG: Found refereeId=" + refereeId);
            } else {
                System.out.println("DEBUG: Tournament Leader - no refereeId required");
            }

            // Upload ảnh lên Cloudinary
            String imageUrl = null;
            java.util.List<String> imageUrls = new java.util.ArrayList<>();

            // Upload multiple images if provided
            if (resultImages != null && resultImages.length > 0) {
                System.out.println("DEBUG: Uploading " + resultImages.length + " images to Cloudinary...");
                for (MultipartFile image : resultImages) {
                    if (image != null && !image.isEmpty()) {
                        try {
                            String url = cloudinaryService.uploadImage(image).join();
                            imageUrls.add(url);
                            System.out.println("DEBUG: Image uploaded - URL=" + url);
                        } catch (Exception e) {
                            System.err.println("WARN: Failed to upload one image - " + e.getMessage());
                        }
                    }
                }
            } else if (resultImage != null && !resultImage.isEmpty()) {
                // Fallback to single image
                try {
                    System.out.println("DEBUG: Uploading single image to Cloudinary...");
                    imageUrl = cloudinaryService.uploadImage(resultImage).join();
                    imageUrls.add(imageUrl);
                    System.out.println("DEBUG: Image uploaded - URL=" + imageUrl);
                } catch (Exception e) {
                    System.err.println("WARN: Failed to upload image - " + e.getMessage());
                }
            }

            // Convert imageUrls to JSON array string
            String imageUrlsJson = null;
            if (!imageUrls.isEmpty()) {
                if (imageUrls.size() == 1) {
                    imageUrlsJson = imageUrls.get(0); // Single image, store as string
                } else {
                    // Multiple images, store as JSON array
                    imageUrlsJson = "[" + String.join(",",
                            imageUrls.stream()
                                    .map(url -> "\"" + url.replace("\"", "\\\"") + "\"")
                                    .toArray(String[]::new))
                            + "]";
                }
            }

            // Tạo DTO và lưu
            MatchResultDTO request = MatchResultDTO.builder()
                    .matchId(matchId)
                    .resultImageUrl(imageUrlsJson)
                    .refereeNote(refereeNote)
                    .build();

            System.out.println("DEBUG: Calling refereeService.saveMatchResult...");
            refereeService.saveMatchResult(request, refereeId);
            System.out.println("DEBUG: saveMatchResult completed successfully");

            return ResponseEntity.ok().build();
        } catch (Exception e) {
            System.err.println("ERROR: saveMatchResult failed - " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }

    /**
     * API: Lấy danh sách kết quả đã lưu của trận đấu
     * Endpoint: GET /api/referee/matches/{matchId}/results
     * Mô tả: Xem lại tất cả các kết quả (kèm hình ảnh và ghi chú) đã được lưu cho
     * trận đấu
     */
    @GetMapping("/matches/{matchId}/results")
    public ResponseEntity<List<MatchResultListDTO>> getMatchResults(@PathVariable Long matchId,
            Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();

        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new RuntimeException("User not found");
        }

        if (user.getRole() == null ||
                (!"REFEREE".equals(user.getRole().getName())
                        && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
            throw new ForbiddenException(
                    "Access denied. Only referees and tournament leaders can access this resource.");
        }

        List<MatchResultListDTO> results = refereeService.getMatchResults(matchId);
        return ResponseEntity.ok(results);
    }

    /**
     * API: Lấy danh sách thành viên (roster) của đội
     * Endpoint: GET /api/referee/teams/{teamId}/roster
     * Mô tả: Trọng tài xem thông tin chi tiết các thành viên trong đội để kiểm tra
     * và quản lý
     */
    @GetMapping("/teams/{teamId}/roster")
    public ResponseEntity<List<TeamRosterDTO>> getTeamRoster(@PathVariable Long teamId, Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();

        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new RuntimeException("User not found");
        }

        if (user.getRole() == null ||
                (!"REFEREE".equals(user.getRole().getName())
                        && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
            throw new ForbiddenException(
                    "Access denied. Only referees and tournament leaders can access this resource.");
        }
        List<TeamRosterDTO> roster = refereeService.getTeamRoster(teamId);
        return ResponseEntity.ok(roster);
    }

    /**
     * API: Lấy danh sách tất cả đội cần check-in
     * Endpoint: GET /api/referee/check-in/teams
     * Mô tả: Trọng tài xem tất cả các đội trong các giải đấu mà họ được phân công
     * để thực hiện check-in
     */
    @GetMapping("/check-in/teams")
    public ResponseEntity<List<TeamCheckInDTO>> getTeamsForCheckIn(Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();

        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new RuntimeException("User not found");
        }

        if (user.getRole() == null ||
                (!"REFEREE".equals(user.getRole().getName())
                        && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
            throw new ForbiddenException(
                    "Access denied. Only referees and tournament leaders can access this resource.");
        }

        // Find all tournament referee records for this user
        List<TournamentReferee> tournamentReferees = tournamentRefereeRepository.findAllByUser(user);

        if (tournamentReferees.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        // Filter to only ACTIVE tournament assignments
        List<TournamentReferee> activeTournamentReferees = tournamentReferees.stream()
                .filter(tr -> TournamentRefereeStatus.ACTIVE.equals(tr.getStatus()))
                .collect(Collectors.toList());

        if (activeTournamentReferees.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        // Get teams from all tournaments this referee is actively assigned to
        List<TeamCheckInDTO> teams = refereeService.getTeamsForCheckInFromMultipleTournaments(activeTournamentReferees);
        return ResponseEntity.ok(teams);
    }

    /**
     * API: Lấy danh sách đội cần check-in theo ngày cụ thể
     * Endpoint: GET /api/referee/check-in/teams/by-date?date=YYYY-MM-DD
     * Mô tả: Trọng tài xem các đội có trận đấu trong ngày được chọn để thực hiện
     * check-in
     */
    @GetMapping("/check-in/teams/by-date")
    public ResponseEntity<List<TeamCheckInDTO>> getTeamsForCheckInByDate(
            @RequestParam String date,
            Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();

        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new RuntimeException("User not found");
        }

        if (user.getRole() == null ||
                (!"REFEREE".equals(user.getRole().getName())
                        && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
            throw new ForbiddenException(
                    "Access denied. Only referees and tournament leaders can access this resource.");
        }

        // Find all tournament referee records for this user
        List<TournamentReferee> tournamentReferees = tournamentRefereeRepository.findAllByUser(user);

        if (tournamentReferees.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        // Filter to only ACTIVE tournament assignments
        List<TournamentReferee> activeTournamentReferees = tournamentReferees.stream()
                .filter(tr -> TournamentRefereeStatus.ACTIVE.equals(tr.getStatus()))
                .collect(Collectors.toList());

        if (activeTournamentReferees.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        // Get teams with matches on specific date
        List<TeamCheckInDTO> teams = refereeService.getTeamsForCheckInByDate(activeTournamentReferees, date);
        return ResponseEntity.ok(teams);
    }

    /**
     * API: Lấy danh sách thành viên của đội để check-in
     * Endpoint: GET /api/referee/check-in/teams/{registrationId}/members
     * Mô tả: Xem chi tiết danh sách thành viên của đội trước khi xác nhận check-in
     */
    @GetMapping("/check-in/teams/{registrationId}/members")
    public ResponseEntity<List<MemberCheckInDTO>> getTeamMembersForCheckIn(
            @PathVariable Long registrationId,
            Authentication authentication) {
        Jwt jwt = (Jwt) authentication.getPrincipal();
        String userEmail = jwt.getSubject();

        User user = userRepository.findByEmail(userEmail);
        if (user == null) {
            throw new RuntimeException("User not found");
        }

        if (user.getRole() == null ||
                (!"REFEREE".equals(user.getRole().getName())
                        && !"TOURNAMENT_LEADER".equals(user.getRole().getName()))) {
            throw new ForbiddenException(
                    "Access denied. Only referees and tournament leaders can access this resource.");
        }

        List<MemberCheckInDTO> members = refereeService.getTeamMembersForCheckIn(registrationId);
        return ResponseEntity.ok(members);
    }

    /**
     * API: Xác nhận check-in cho đội
     * Endpoint: POST /api/referee/check-in/confirm
     * Mô tả: Trọng tài xác nhận đội đã check-in thành công. Chỉ được check-in trong
     * vòng 1 tiếng trước trận đầu tiên trong ngày
     */
    @PostMapping("/check-in/confirm")
    public ResponseEntity<TeamCheckInDTO> checkInTeam(@RequestBody CheckInTeamRequest request) {
        TeamCheckInDTO result = teamCheckInService.checkInTeam(request);
        return ResponseEntity.ok(result);
    }

    /**
     * API: Loại đội khỏi giải đấu
     * Endpoint: POST /api/referee/check-in/disqualify
     * Mô tả: Trọng tài loại đội không đủ điều kiện thi đấu (vắng mặt, thiếu thành
     * viên, vi phạm quy định)
     */
    @PostMapping("/check-in/disqualify")
    public ResponseEntity<TeamCheckInDTO> disqualifyTeam(@RequestBody DisqualifyTeamRequest request) {
        TeamCheckInDTO result = teamCheckInService.disqualifyTeam(request);
        return ResponseEntity.ok(result);
    }
}
