package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.TournamentInvitationDTO;
import com.g96.base.model.TournamentInvitation;

public interface ITournamentInvitationService {

    List<TournamentInvitationDTO> getPendingInvitations(Long userId);

    TournamentInvitationDTO respondToInvitation(Long invitationId, Long userId, String action);

    TournamentInvitationDTO createInvitation(Long teamId, Long userId, Long tournamentId);

    void cancelInvitation(Long invitationId);

    List<TournamentInvitationDTO> getInvitationsByTeamAndTournament(Long teamId, Long tournamentId);

    List<TournamentInvitationDTO> getInvitationsByTeamAndTournamentAndStatus(Long teamId, Long tournamentId,
            TournamentInvitation.InvitationStatus status);
}
