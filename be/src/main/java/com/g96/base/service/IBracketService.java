package com.g96.base.service;

import java.util.List;

import com.g96.base.dto.bracket.AutoPublishConfigDTO;
import com.g96.base.dto.bracket.BracketConfig;
import com.g96.base.dto.bracket.BracketPreviewResponseDTO;
import com.g96.base.dto.bracket.BracketResponseDTO;
import com.g96.base.dto.bracket.BracketVersionDTO;
import com.g96.base.dto.bracket.BracketVersionListDTO;
import com.g96.base.dto.bracket.BracketVersionSaveResponseDTO;
import com.g96.base.dto.bracket.TeamNodeDTO;

public interface IBracketService {

    List<TeamNodeDTO> getRegistrationTeamsForTournament(Long tournamentId);

    BracketResponseDTO getTournamentBracket(Long tournamentId);

    List<BracketVersionListDTO> getBracketVersions(Long tournamentId);

    BracketVersionDTO getBracketByVersion(Long tournamentId, Long versionId);

    BracketPreviewResponseDTO previewBracketWithConfig(Long tournamentId, Long versionId, BracketConfig config);

    BracketVersionSaveResponseDTO saveBracketVersion(Long tournamentId, BracketVersionDTO bracketVersionDto);

    BracketVersionSaveResponseDTO updateBracketVersion(Long tournamentId, Long versionId,
            BracketVersionDTO bracketVersionDto);

    void lockBracketVersion(Long tournamentId, Long versionId);

    void publishBracket(Long tournamentId, Long bracketVersionId);

    void setCurrentBracketVersion(Long tournamentId, Long bracketVersionId);

    BracketResponseDTO updateAutoPublishSettings(Long tournamentId, AutoPublishConfigDTO config);
}