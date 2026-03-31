package com.g96.base.service;

import java.util.List;
import java.util.Optional;

import com.g96.base.dto.UpdateRegistrationTeamInfoRequest;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.User;

public interface ITournamentRegistrationService {
    List<TournamentRegistration> getRegistrationsByTournament(Long tournamentId);

    void cancelRegistration(Long registrationId);

    TournamentRegistration cancelRegistration(Long registrationId, Boolean isRefunded);

    void updateRegistrationTeamInfo(Long registrationId, UpdateRegistrationTeamInfoRequest dto, User currentUser);

    void updateRecruitmentStatus(Long registrationId, boolean recruiting, User currentUser);

    Optional<TournamentRegistration> getRegistrationByUserIdAndTournamentId(Long userId, Long tournamentId);

    boolean isTeamNameAvailable(Long registrationId, String teamName);

    boolean isTeamNameAvailableInTournament(Long tournamentId, String teamName);
}
