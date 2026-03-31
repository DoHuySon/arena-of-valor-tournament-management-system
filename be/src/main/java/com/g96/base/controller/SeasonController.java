package com.g96.base.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.g96.base.model.RestResponse;
import com.g96.base.service.Impl.SeasonService;
import com.g96.base.dto.SeasonDTO;

import java.util.List;

@RestController
@RequestMapping("/api/seasons")
public class SeasonController {
    private final SeasonService seasonService;

    public SeasonController(SeasonService seasonService) {
        this.seasonService = seasonService;
    }

    @GetMapping
    public ResponseEntity<RestResponse<List<SeasonDTO>>> getAllSeasons() {
        try {
            List<SeasonDTO> seasons = seasonService.getAllSeasons();

            // Sắp xếp mùa giải theo ID giảm dần (mới nhất lên đầu)
            seasons.sort((a, b) -> b.getId().compareTo(a.getId()));
            
            RestResponse<List<SeasonDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Get seasons successfully");
            response.setData(seasons);
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<List<SeasonDTO>> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error getting seasons: " + e.getMessage());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }
    
    @PostMapping
    public ResponseEntity<RestResponse<SeasonDTO>> createSeason(@RequestBody SeasonDTO seasonDTO) {
        try {
            SeasonDTO createdSeason = seasonService.createSeason(seasonDTO);
            
            RestResponse<SeasonDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.CREATED.value());
            response.setMessage("Season created successfully");
            response.setData(createdSeason);
            
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (Exception e) {
            RestResponse<SeasonDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error creating season: " + e.getMessage());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<RestResponse<SeasonDTO>> updateSeason(
            @PathVariable Long id, 
            @RequestBody SeasonDTO seasonDTO) {
        try {
            SeasonDTO updatedSeason = seasonService.updateSeason(id, seasonDTO);
            
            RestResponse<SeasonDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Season updated successfully");
            response.setData(updatedSeason);
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<SeasonDTO> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error updating season: " + e.getMessage());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }
    
    @DeleteMapping("/{id}")
    public ResponseEntity<RestResponse<Void>> deleteSeason(@PathVariable Long id) {
        try {
            seasonService.deleteSeason(id);
            
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Season deleted successfully");
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<Void> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error deleting season: " + e.getMessage());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @GetMapping("/{id}/can-delete")
    public ResponseEntity<RestResponse<CanDeleteResponse>> checkCanDelete(@PathVariable Long id) {
        try {
            CanDeleteResponse result = seasonService.checkCanDelete(id);
            
            RestResponse<CanDeleteResponse> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Check completed");
            response.setData(result);
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<CanDeleteResponse> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error checking delete status: " + e.getMessage());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    @PostMapping("/{id}/validate-end-date")
    public ResponseEntity<RestResponse<ValidationResponse>> validateEndDate(
            @PathVariable Long id, 
            @RequestBody ValidateEndDateRequest request) {
        try {
            ValidationResponse result = seasonService.validateEndDate(id, request.getEndDate());
            
            RestResponse<ValidationResponse> response = new RestResponse<>();
            response.setCode(HttpStatus.OK.value());
            response.setMessage("Validation completed");
            response.setData(result);
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            RestResponse<ValidationResponse> response = new RestResponse<>();
            response.setCode(HttpStatus.INTERNAL_SERVER_ERROR.value());
            response.setMessage("Error validating end date: " + e.getMessage());
            
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }

    // Inner classes for request/response
    public static class ValidateEndDateRequest {
        private String endDate;
        
        public String getEndDate() {
            return endDate;
        }
        
        public void setEndDate(String endDate) {
            this.endDate = endDate;
        }
    }

    public static class CanDeleteResponse {
        private boolean canDelete;
        private int tournamentCount;
        private String message;
        
        public CanDeleteResponse(boolean canDelete, int tournamentCount, String message) {
            this.canDelete = canDelete;
            this.tournamentCount = tournamentCount;
            this.message = message;
        }
        
        public boolean isCanDelete() { return canDelete; }
        public int getTournamentCount() { return tournamentCount; }
        public String getMessage() { return message; }
    }

    public static class ValidationResponse {
        private boolean valid;
        private String message;
        
        public ValidationResponse(boolean valid, String message) {
            this.valid = valid;
            this.message = message;
        }
        
        public boolean isValid() { return valid; }
        public String getMessage() { return message; }
    }
}