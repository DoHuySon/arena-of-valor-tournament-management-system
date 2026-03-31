package com.g96.base.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.g96.base.model.Team;

public interface TeamRepository extends JpaRepository<Team, Long> {
}