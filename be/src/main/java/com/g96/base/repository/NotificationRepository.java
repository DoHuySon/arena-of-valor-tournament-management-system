package com.g96.base.repository;

import com.g96.base.model.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    Page<Notification> findByUserIdAndDeletedFalseOrderByCreatedAtDesc(
            Long userId, Pageable pageable);

    long countByUserIdAndReadFalseAndDeletedFalse(Long userId);

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.user.id = ?1 AND n.read = false AND n.deleted = false")
    long countUnreadByUserId(Long userId);

    @Query("SELECT n FROM Notification n WHERE n.user.id = ?1 AND n.read = false AND n.deleted = false")
    java.util.List<Notification> findByUserIdAndReadFalseAndDeletedFalse(Long userId);

    @Query("SELECT n FROM Notification n WHERE n.user.id = ?1 AND n.deleted = false ORDER BY n.createdAt DESC")
    java.util.List<Notification> findByUserIdAndDeletedFalse(Long userId);
}