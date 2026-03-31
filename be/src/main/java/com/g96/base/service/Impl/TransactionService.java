package com.g96.base.service.Impl;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.g96.base.dto.AdminTransactionDTO;
import com.g96.base.dto.UserTransactionDTO;
import com.g96.base.model.TournamentRegistration;
import com.g96.base.model.Transaction;
import com.g96.base.model.Transaction.TransactionStatus;
import com.g96.base.model.Transaction.TransactionType;
import com.g96.base.model.User;
import com.g96.base.repository.TransactionRepository;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;

@Service
public class TransactionService {

        private final TransactionRepository transactionRepository;

        public TransactionService(TransactionRepository transactionRepository) {
                this.transactionRepository = transactionRepository;
        }

        // Helper method để lấy người tạo giao dịch
        private User getTransactionCreator(Transaction transaction) {
                // Ưu tiên lấy từ trường createdBy của transaction
                if (transaction.getCreatedBy() != null) {
                        return transaction.getCreatedBy();
                }
                // Fallback: lấy từ team.createdBy (cho các transaction cũ chưa có createdBy)
                TournamentRegistration registration = transaction.getTournamentRegistration();
                if (registration != null && registration.getTeam() != null) {
                        return registration.getTeam().getCreatedBy();
                }
                return null;
        }

        @Transactional(readOnly = true)
        public Page<UserTransactionDTO> getUserTransactions(Long userId, TransactionType type, TransactionStatus status,
                        LocalDateTime from, LocalDateTime to, Pageable pageable) {

                Specification<Transaction> spec = (root, query, cb) -> {
                        List<Predicate> predicates = new ArrayList<>();

                        // Lọc theo người tạo transaction (createdBy)
                        predicates.add(cb.equal(root.get("createdBy").get("id"), userId));

                        if (type != null) {
                                predicates.add(cb.equal(root.get("transactionType"), type));
                        }
                        if (status != null) {
                                predicates.add(cb.equal(root.get("status"), status));
                        }
                        if (from != null) {
                                Predicate hasPayFrom = cb.greaterThanOrEqualTo(root.get("payDate"), from);
                                Predicate noPayFrom = cb.and(cb.isNull(root.get("payDate")),
                                                cb.greaterThanOrEqualTo(root.get("createdAt"), from));
                                predicates.add(cb.or(hasPayFrom, noPayFrom));
                        }
                        if (to != null) {
                                Predicate hasPayTo = cb.lessThanOrEqualTo(root.get("payDate"), to);
                                Predicate noPayTo = cb.and(cb.isNull(root.get("payDate")),
                                                cb.lessThanOrEqualTo(root.get("createdAt"), to));
                                predicates.add(cb.or(hasPayTo, noPayTo));
                        }

                        query.orderBy(cb.desc(root.get("createdAt")));
                        return cb.and(predicates.toArray(new Predicate[0]));
                };

                Page<Transaction> page = transactionRepository.findAll(spec, pageable);
                return page.map(t -> UserTransactionDTO.builder()
                                .id(t.getId())
                                .orderCode(t.getOrderCode())
                                .amount(t.getAmount())
                                .status(t.getStatus())
                                .transactionType(t.getTransactionType())
                                .description(t.getDescription())
                                .tournamentName(getTournamentDisplayName(t))
                                .teamName(t.getTournamentRegistration() != null
                                                && t.getTournamentRegistration().getTeam() != null
                                                                ? t.getTournamentRegistration().getTeam().getName()
                                                                : null)
                                .transactionDate(t.getPayDate() != null ? t.getPayDate() : t.getCreatedAt())
                                .build());
        }

        @Transactional(readOnly = true)
        public List<UserTransactionDTO> getUserTransactions(Long userId) {
                return transactionRepository.findAllByCreatorUserId(userId).stream()
                                .map(t -> UserTransactionDTO.builder()
                                                .id(t.getId())
                                                .orderCode(t.getOrderCode())
                                                .amount(t.getAmount())
                                                .status(t.getStatus())
                                                .transactionType(t.getTransactionType())
                                                .description(t.getDescription())
                                                .tournamentName(getTournamentDisplayName(t))
                                                .teamName(t.getTournamentRegistration() != null
                                                                && t.getTournamentRegistration().getTeam() != null
                                                                                ? t.getTournamentRegistration()
                                                                                                .getTeam().getName()
                                                                                : null)
                                                .transactionDate(t.getPayDate() != null ? t.getPayDate()
                                                                : t.getCreatedAt())
                                                .build())
                                .toList();
        }

        @Transactional(readOnly = true)
        public Page<AdminTransactionDTO> getAllTransactionsForAdmin(
                        String searchQuery,
                        TransactionType type,
                        TransactionStatus status,
                        LocalDateTime from,
                        LocalDateTime to,
                        Pageable pageable) {

                Specification<Transaction> spec = (root, query, cb) -> {
                        Join<Transaction, TournamentRegistration> tr = root.join("tournamentRegistration");
                        Join<TournamentRegistration, ?> team = tr.join("team");
                        Join<TournamentRegistration, ?> tournament = tr.join("tournament");
                        Join<?, ?> season = tournament.join("season", jakarta.persistence.criteria.JoinType.LEFT);
                        Join<Transaction, User> creator = root.join("createdBy",
                                        jakarta.persistence.criteria.JoinType.LEFT);

                        List<Predicate> predicates = new ArrayList<>();

                        // Search by orderCode, creator email, team name, tournament name, or season
                        // name
                        if (searchQuery != null && !searchQuery.isBlank()) {
                                String likePattern = "%" + searchQuery.toLowerCase() + "%";
                                Predicate orderCodeMatch = cb.like(cb.lower(cb.toString(root.get("orderCode"))),
                                                likePattern);
                                Predicate creatorEmailMatch = cb.like(cb.lower(creator.get("email")), likePattern);
                                Predicate teamNameMatch = cb.like(cb.lower(team.get("name")), likePattern);
                                Predicate tournamentNameMatch = cb.like(cb.lower(tournament.get("title")), likePattern);
                                Predicate seasonNameMatch = cb.like(cb.lower(season.get("name")), likePattern);
                                predicates.add(cb.or(orderCodeMatch, creatorEmailMatch, teamNameMatch,
                                                tournamentNameMatch, seasonNameMatch));
                        }

                        if (type != null) {
                                predicates.add(cb.equal(root.get("transactionType"), type));
                        }
                        if (status != null) {
                                predicates.add(cb.equal(root.get("status"), status));
                        }
                        if (from != null) {
                                Predicate hasPayFrom = cb.greaterThanOrEqualTo(root.get("payDate"), from);
                                Predicate noPayFrom = cb.and(cb.isNull(root.get("payDate")),
                                                cb.greaterThanOrEqualTo(root.get("createdAt"), from));
                                predicates.add(cb.or(hasPayFrom, noPayFrom));
                        }
                        if (to != null) {
                                Predicate hasPayTo = cb.lessThanOrEqualTo(root.get("payDate"), to);
                                Predicate noPayTo = cb.and(cb.isNull(root.get("payDate")),
                                                cb.lessThanOrEqualTo(root.get("createdAt"), to));
                                predicates.add(cb.or(hasPayTo, noPayTo));
                        }

                        query.orderBy(cb.desc(root.get("createdAt")));
                        return cb.and(predicates.toArray(new Predicate[0]));
                };

                Page<Transaction> page = transactionRepository.findAll(spec, pageable);
                return page.map(t -> {
                        User creator = getTransactionCreator(t);
                        return AdminTransactionDTO.builder()
                                        .id(t.getId())
                                        .orderCode(t.getOrderCode())
                                        .amount(t.getAmount())
                                        .status(t.getStatus())
                                        .transactionType(t.getTransactionType())
                                        .description(t.getDescription())
                                        .tournamentName(getTournamentDisplayName(t))
                                        .teamName(t.getTournamentRegistration() != null
                                                        && t.getTournamentRegistration().getTeam() != null
                                                                        ? t.getTournamentRegistration().getTeam()
                                                                                        .getName()
                                                                        : null)
                                        .creatorUserName(creator != null ? creator.getUsername() : null)
                                        .creatorUserId(creator != null ? creator.getId() : null)
                                        .transactionDate(t.getPayDate() != null ? t.getPayDate() : t.getCreatedAt())
                                        .build();
                });
        }

        // Helper method để lấy tên giải đấu kèm mùa giải
        private String getTournamentDisplayName(Transaction transaction) {
                if (transaction.getTournamentRegistration() == null
                                || transaction.getTournamentRegistration().getTournament() == null) {
                        return null;
                }
                var tournament = transaction.getTournamentRegistration().getTournament();
                String tournamentTitle = tournament.getTitle();
                if (tournament.getSeason() != null && tournament.getSeason().getName() != null) {
                        return tournamentTitle + " - " + tournament.getSeason().getName();
                }
                return tournamentTitle;
        }
}
