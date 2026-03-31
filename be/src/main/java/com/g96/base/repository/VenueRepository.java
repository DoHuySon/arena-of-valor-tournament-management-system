package com.g96.base.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.g96.base.model.Venue;

public interface VenueRepository extends JpaRepository<Venue, Long> {
    List<Venue> findAllByIdIn(List<Long> ids);
}

