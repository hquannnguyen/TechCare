package com.warranty.system.repository;

import com.warranty.system.entity.Notification;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("select n from Notification n left join fetch n.request where n.recipient.id = :recipientId order by n.createdAt desc, n.id desc")
    List<Notification> findRecentByRecipientId(@Param("recipientId") Long recipientId, Pageable pageable);

    @Query("select n from Notification n left join fetch n.request where n.recipient.id = :recipientId and n.isRead = false order by n.createdAt desc, n.id desc")
    List<Notification> findUnreadByRecipientId(@Param("recipientId") Long recipientId, Pageable pageable);

    long countByRecipientIdAndIsReadFalse(Long recipientId);

    @Modifying
    @Query("update Notification n set n.isRead = true where n.recipient.id = :recipientId and n.isRead = false")
    int markAllAsReadByRecipientId(@Param("recipientId") Long recipientId);
}
