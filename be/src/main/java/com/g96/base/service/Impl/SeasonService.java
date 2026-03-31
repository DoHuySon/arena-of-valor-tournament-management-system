package com.g96.base.service.Impl;

import org.springframework.stereotype.Service;
import com.g96.base.dto.SeasonDTO;
import com.g96.base.model.Season;
import com.g96.base.repository.SeasonRepository;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.mapper.SeasonMapper;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SeasonService {
    private final SeasonRepository seasonRepository;
    private final TournamentRepository tournamentRepository;
    private final SeasonMapper seasonMapper;

    public SeasonService(SeasonRepository seasonRepository, TournamentRepository tournamentRepository, SeasonMapper seasonMapper) {
        this.seasonRepository = seasonRepository;
        this.tournamentRepository = tournamentRepository;
        this.seasonMapper = seasonMapper;
    }

    public List<SeasonDTO> getAllSeasons() {
        List<Season> seasons = seasonRepository.findAll();
        return seasons.stream()
                .map(seasonMapper::toDTO)
                .collect(Collectors.toList());
    }
    
    public SeasonDTO createSeason(SeasonDTO seasonDTO) {
        // Chuyển đổi DTO thành entity
        Season season = seasonMapper.toEntity(seasonDTO);
        
        // Lưu season mới vào database
        Season savedSeason = seasonRepository.save(season);
        
        // Chuyển đổi entity thành DTO và trả về
        return seasonMapper.toDTO(savedSeason);
    }
    
    public SeasonDTO updateSeason(Long id, SeasonDTO seasonDTO) {
        // Tìm season theo ID
        Season existingSeason = seasonRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy mùa giải với id: " + id));
        
        LocalDate newEndDate = seasonDTO.getEndDate().toLocalDate();
        
        // Validate: Ngày kết thúc mới phải sau ngày bắt đầu của mùa giải hiện tại
        if (newEndDate.isBefore(existingSeason.getStartDate()) || newEndDate.isEqual(existingSeason.getStartDate())) {
            throw new IllegalArgumentException("Ngày kết thúc phải sau ngày bắt đầu của mùa giải");
        }
        
        // Tìm giải đấu có ngày bắt đầu muộn nhất trong mùa giải này
        List<com.g96.base.model.Tournament> tournamentsInSeason = tournamentRepository.findAll().stream()
                .filter(t -> t.getSeason() != null && t.getSeason().getId().equals(id))
                .collect(Collectors.toList());
        
        if (!tournamentsInSeason.isEmpty()) {
            LocalDate latestTournamentStartDate = tournamentsInSeason.stream()
                    .map(t -> t.getRegistrationOpenDate().toLocalDate()) // Chuyển LocalDateTime sang LocalDate
                    .max(LocalDate::compareTo)
                    .orElse(null);
            
            if (latestTournamentStartDate != null && 
                (newEndDate.isBefore(latestTournamentStartDate) || newEndDate.isEqual(latestTournamentStartDate))) {
                throw new IllegalArgumentException(
                    String.format("Ngày kết thúc phải sau ngày bắt đầu của giải đấu muộn nhất trong mùa giải (%s)", 
                        latestTournamentStartDate)
                );
            }
        }
        
        // Tìm mùa giải có ngày bắt đầu muộn nhất sau mùa giải hiện tại
        List<Season> allSeasons = seasonRepository.findAll();
        Season nextSeason = allSeasons.stream()
                .filter(s -> !s.getId().equals(id)) // Loại trừ mùa giải hiện tại
                .filter(s -> s.getStartDate().isAfter(existingSeason.getStartDate())) // Mùa giải bắt đầu sau mùa hiện tại
                .min((s1, s2) -> s1.getStartDate().compareTo(s2.getStartDate())) // Tìm mùa bắt đầu sớm nhất
                .orElse(null);
        
        // Validate: Ngày kết thúc mới phải trước ngày bắt đầu của mùa giải tiếp theo
        if (nextSeason != null && (newEndDate.isAfter(nextSeason.getStartDate()) || newEndDate.isEqual(nextSeason.getStartDate()))) {
            throw new IllegalArgumentException(
                String.format("Ngày kết thúc phải trước ngày bắt đầu của mùa giải '%s' (%s)", 
                    nextSeason.getName(), 
                    nextSeason.getStartDate())
            );
        }
        
        // Chỉ cập nhật ngày kết thúc (không cho phép sửa tên và ngày bắt đầu)
        existingSeason.setEndDate(newEndDate);
        
        // Lưu vào database
        Season updatedSeason = seasonRepository.save(existingSeason);
        
        // Trả về DTO
        return seasonMapper.toDTO(updatedSeason);
    }
    
    public void deleteSeason(Long id) {
        // Kiểm tra season có tồn tại không
        Season season = seasonRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy mùa giải với id: " + id));
        
        // Kiểm tra xem mùa giải có giải đấu nào không
        long tournamentCount = tournamentRepository.countBySeason(season);
        if (tournamentCount > 0) {
            throw new IllegalStateException(
                String.format("Không thể xóa mùa giải '%s' vì có %d giải đấu đang sử dụng", 
                    season.getName(), 
                    tournamentCount)
            );
        }
        
        // Xóa season
        seasonRepository.deleteById(id);
    }

    public com.g96.base.controller.SeasonController.CanDeleteResponse checkCanDelete(Long id) {
        Season season = seasonRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy mùa giải với id: " + id));
        
        long tournamentCount = tournamentRepository.countBySeason(season);
        boolean canDelete = tournamentCount == 0;
        String message = null;
        
        if (!canDelete) {
            message = String.format("Không thể xóa mùa giải '%s' vì có %d giải đấu đang sử dụng", 
                season.getName(), 
                tournamentCount);
        }
        
        return new com.g96.base.controller.SeasonController.CanDeleteResponse(
            canDelete, 
            (int) tournamentCount, 
            message
        );
    }

    public com.g96.base.controller.SeasonController.ValidationResponse validateEndDate(Long id, String endDateStr) {
        try {
            Season existingSeason = seasonRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy mùa giải với id: " + id));
            
            LocalDate newEndDate = LocalDate.parse(endDateStr.split("T")[0]);
            
            // Validate: Ngày kết thúc mới phải sau ngày bắt đầu của mùa giải hiện tại
            if (newEndDate.isBefore(existingSeason.getStartDate()) || newEndDate.isEqual(existingSeason.getStartDate())) {
                return new com.g96.base.controller.SeasonController.ValidationResponse(
                    false, 
                    "Ngày kết thúc phải sau ngày bắt đầu của mùa giải"
                );
            }
            
            // Tìm giải đấu có ngày bắt đầu muộn nhất trong mùa giải này
            List<com.g96.base.model.Tournament> tournamentsInSeason = tournamentRepository.findAll().stream()
                    .filter(t -> t.getSeason() != null && t.getSeason().getId().equals(id))
                    .collect(Collectors.toList());
            
            if (!tournamentsInSeason.isEmpty()) {
                LocalDate latestTournamentStartDate = tournamentsInSeason.stream()
                        .map(t -> t.getRegistrationOpenDate().toLocalDate())
                        .max(LocalDate::compareTo)
                        .orElse(null);
                
                if (latestTournamentStartDate != null && 
                    (newEndDate.isBefore(latestTournamentStartDate) || newEndDate.isEqual(latestTournamentStartDate))) {
                    return new com.g96.base.controller.SeasonController.ValidationResponse(
                        false,
                        String.format("Ngày kết thúc phải sau ngày bắt đầu của giải đấu muộn nhất trong mùa giải (%s)", 
                            latestTournamentStartDate)
                    );
                }
            }
            
            // Tìm mùa giải có ngày bắt đầu muộn nhất sau mùa giải hiện tại
            List<Season> allSeasons = seasonRepository.findAll();
            Season nextSeason = allSeasons.stream()
                    .filter(s -> !s.getId().equals(id))
                    .filter(s -> s.getStartDate().isAfter(existingSeason.getStartDate()))
                    .min((s1, s2) -> s1.getStartDate().compareTo(s2.getStartDate()))
                    .orElse(null);
            
            // Validate: Ngày kết thúc mới phải trước ngày bắt đầu của mùa giải tiếp theo
            if (nextSeason != null && (newEndDate.isAfter(nextSeason.getStartDate()) || newEndDate.isEqual(nextSeason.getStartDate()))) {
                return new com.g96.base.controller.SeasonController.ValidationResponse(
                    false,
                    String.format("Ngày kết thúc phải trước ngày bắt đầu của mùa giải '%s' (%s)", 
                        nextSeason.getName(), 
                        nextSeason.getStartDate())
                );
            }
            
            return new com.g96.base.controller.SeasonController.ValidationResponse(true, null);
            
        } catch (Exception e) {
            return new com.g96.base.controller.SeasonController.ValidationResponse(
                false, 
                "Lỗi xác thực ngày kết thúc: " + e.getMessage()
            );
        }
    }
}