package com.g96.base.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.g96.base.dto.VenueDTO;
import com.g96.base.dto.VenueListItemDTO;
import com.g96.base.model.RestResponse;
import com.g96.base.service.IVenueService;

@RestController
@RequestMapping("/api/venues")
public class VenueController {
    private final IVenueService venueService;

    public VenueController(IVenueService venueService) {
        this.venueService = venueService;
    }

    @GetMapping
    public ResponseEntity<RestResponse<List<VenueListItemDTO>>> getAllVenues() {
        try {
            List<VenueListItemDTO> venues = venueService.getAllVenues();
            return ResponseEntity.ok(RestResponse.<List<VenueListItemDTO>>builder()
                    .code(HttpStatus.OK.value())
                    .data(venues)
                    .message("Venues retrieved successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(RestResponse.<List<VenueListItemDTO>>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message("Failed to retrieve venues: " + e.getMessage())
                    .build());
        }
    }

    @GetMapping("/{venueId}")
    public ResponseEntity<RestResponse<VenueDTO>> getVenueById(@PathVariable Long venueId) {
        try {
            VenueDTO venue = venueService.getVenueById(venueId);
            return ResponseEntity.ok(RestResponse.<VenueDTO>builder()
                    .code(HttpStatus.OK.value())
                    .data(venue)
                    .message("Venue retrieved successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(RestResponse.<VenueDTO>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message("Failed to retrieve venue: " + e.getMessage())
                    .build());
        }
    }

    @PostMapping
    public ResponseEntity<RestResponse<VenueDTO>> createVenue(@RequestBody VenueDTO venueDTO) {
        try {
            VenueDTO createdVenue = venueService.createVenue(venueDTO);
            return ResponseEntity.ok(RestResponse.<VenueDTO>builder()
                    .code(HttpStatus.OK.value())
                    .data(createdVenue)
                    .message("Venue created successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(RestResponse.<VenueDTO>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message("Failed to create venue: " + e.getMessage())
                    .build());
        }
    }

    @PutMapping("/{venueId}")
    public ResponseEntity<RestResponse<VenueDTO>> updateVenue(
            @PathVariable Long venueId,
            @RequestBody VenueDTO venueDTO) {
        try {
            VenueDTO updatedVenue = venueService.updateVenue(venueId, venueDTO);
            return ResponseEntity.ok(RestResponse.<VenueDTO>builder()
                    .code(HttpStatus.OK.value())
                    .data(updatedVenue)
                    .message("Venue updated successfully")
                    .build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(RestResponse.<VenueDTO>builder()
                    .code(HttpStatus.BAD_REQUEST.value())
                    .message("Failed to update venue: " + e.getMessage())
                    .build());
        }
    }
}
