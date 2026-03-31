package com.g96.base.service.Impl;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.VenueDTO;
import com.g96.base.dto.VenueListItemDTO;
import com.g96.base.exception.NotFoundException;
import com.g96.base.model.Venue;
import com.g96.base.repository.VenueRepository;
import com.g96.base.service.IVenueService;

@Service
public class VenueService implements IVenueService {
    private final VenueRepository venueRepository;

    public VenueService(VenueRepository venueRepository) {
        this.venueRepository = venueRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<VenueListItemDTO> getAllVenues() {
        List<Venue> venues = venueRepository.findAll();
        return venues.stream()
                .map(this::convertToListItemDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public VenueDTO getVenueById(Long id) {
        Venue venue = venueRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Venue not found with ID: " + id));
        return convertToDTO(venue);
    }

    @Override
    @Transactional
    public VenueDTO createVenue(VenueDTO venueDTO) {
        Venue venue = Venue.builder()
                .name(venueDTO.getName())
                .maxConcurrentMatches(venueDTO.getMaxConcurrentMatches())
                .build();

        venue = venueRepository.save(venue);
        return convertToDTO(venue);
    }

    @Override
    @Transactional
    public VenueDTO updateVenue(Long id, VenueDTO venueDTO) {
        Venue venue = venueRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Venue not found with ID: " + id));

        venue.setName(venueDTO.getName());
        venue.setMaxConcurrentMatches(venueDTO.getMaxConcurrentMatches());

        venue = venueRepository.save(venue);
        return convertToDTO(venue);
    }

    private VenueListItemDTO convertToListItemDTO(Venue venue) {
        return VenueListItemDTO.builder()
                .id(venue.getId())
                .name(venue.getName())
                .maxConcurrentMatches(venue.getMaxConcurrentMatches())
                .build();
    }

    private VenueDTO convertToDTO(Venue venue) {
        return VenueDTO.builder()
                .id(venue.getId())
                .name(venue.getName())
                .maxConcurrentMatches(venue.getMaxConcurrentMatches())
                .build();
    }
}
