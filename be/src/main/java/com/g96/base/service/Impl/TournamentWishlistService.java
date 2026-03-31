package com.g96.base.service.Impl;

import com.g96.base.dto.TournamentWishlistDTO;
import com.g96.base.model.Tournament;
import com.g96.base.model.TournamentWishlist;
import com.g96.base.model.User;
import com.g96.base.repository.TournamentRepository;
import com.g96.base.repository.TournamentRegistrationRepository;
import com.g96.base.repository.TournamentWishlistRepository;
import com.g96.base.repository.UserRepository;
import com.g96.base.service.ITournamentWishlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TournamentWishlistService implements ITournamentWishlistService {

    private final TournamentWishlistRepository wishlistRepository;
    private final TournamentRepository tournamentRepository;
    private final UserRepository userRepository;
    private final TournamentRegistrationRepository registrationRepository;

    @Override
    @Transactional
    public boolean toggleFavorite(Long userId, Long tournamentId) {
        // Check if already exists
        var existingWishlist = wishlistRepository.findByUserIdAndTournamentId(userId, tournamentId);
        
        if (existingWishlist.isPresent()) {
            // Remove from wishlist
            wishlistRepository.delete(existingWishlist.get());
            return false; // Removed
        } else {
            // Add to wishlist
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));
            
            Tournament tournament = tournamentRepository.findById(tournamentId)
                    .orElseThrow(() -> new RuntimeException("Tournament not found with id: " + tournamentId));
            
            TournamentWishlist wishlist = TournamentWishlist.builder()
                    .user(user)
                    .tournament(tournament)
                    .build();
            
            wishlistRepository.save(wishlist);
            return true; // Added
        }
    }

    @Override
    public boolean isFavorited(Long userId, Long tournamentId) {
        return wishlistRepository.existsByUserIdAndTournamentId(userId, tournamentId);
    }

    @Override
    public List<TournamentWishlistDTO> getUserFavorites(Long userId) {
        List<TournamentWishlist> wishlists = wishlistRepository.findByUserIdWithTournament(userId);
        
        return wishlists.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void removeFavorite(Long userId, Long tournamentId) {
        wishlistRepository.deleteByUserIdAndTournamentId(userId, tournamentId);
    }

    private TournamentWishlistDTO convertToDTO(TournamentWishlist wishlist) {
        Tournament tournament = wishlist.getTournament();
        
        // Calculate total prize
        Long totalPrize = 0L;
        if (tournament.getPrizes() != null && !tournament.getPrizes().isEmpty()) {
            totalPrize = tournament.getPrizes().stream()
                    .mapToLong(prize -> prize.getAmount() != null ? prize.getAmount() : 0L)
                    .sum();
        }
        
        // Count registered teams (all registrations)
        Integer registeredTeamsCount = (int) registrationRepository.countByTournament(tournament);
        
        return TournamentWishlistDTO.builder()
                .id(wishlist.getId())
                .userId(wishlist.getUser().getId())
                .tournamentId(tournament.getId())
                .tournamentTitle(tournament.getTitle())
                .tournamentBannerUrl(tournament.getBannerUrl())
                .startDate(tournament.getOngoingStartDate())
                .endDate(tournament.getEndDate())
                .status(tournament.getStatus().name())
                .organizationUnit(tournament.getOrganizationUnit())
                .numberOfTeam(tournament.getNumberOfTeam())
                .competitionLocation(tournament.getCompetitionLocation())
                .registrationFee(tournament.getRegistrationFee())
                .registeredTeamsCount(registeredTeamsCount)
                .totalPrize(totalPrize)
                .build();
    }
}
