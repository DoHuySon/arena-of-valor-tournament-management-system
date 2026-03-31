package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.VenueDTO;
import com.g96.base.dto.VenueListItemDTO;

public interface IVenueService {
    List<VenueListItemDTO> getAllVenues();
    
    VenueDTO getVenueById(Long id);
    
    VenueDTO createVenue(VenueDTO venueDTO);
    
    VenueDTO updateVenue(Long id, VenueDTO venueDTO);
}

