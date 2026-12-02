package com.hmi.exp_inc_tracker.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.hmi.exp_inc_tracker.entity.PaymentReminder;
import com.hmi.exp_inc_tracker.enums.SubscriptionStatus;

@Repository
public interface PaymentReminderRepository extends JpaRepository<PaymentReminder, Long> {

    @Query("""
        SELECT reminder
        FROM PaymentReminder reminder
        JOIN FETCH reminder.subscription subscription
        WHERE reminder.user.id = :userId
        ORDER BY subscription.nextPaymentDate ASC
        """)
    List<PaymentReminder> findAllForUser(@Param("userId") Long userId);

    @Query("""
        SELECT reminder
        FROM PaymentReminder reminder
        JOIN FETCH reminder.subscription subscription
        WHERE reminder.user.id = :userId
          AND reminder.status = true
          AND subscription.status = :activeStatus
          AND subscription.nextPaymentDate >= :today
          AND subscription.nextPaymentDate <= :untilDate
        ORDER BY subscription.nextPaymentDate ASC
        """)
    List<PaymentReminder> findUpcomingForUser(
        @Param("userId") Long userId,
        @Param("activeStatus") SubscriptionStatus activeStatus,
        @Param("today") LocalDate today,
        @Param("untilDate") LocalDate untilDate
    );

    @Query("""
        SELECT reminder
        FROM PaymentReminder reminder
        JOIN FETCH reminder.subscription subscription
        WHERE reminder.subscription.id = :subscriptionId
          AND reminder.user.id = :userId
        """)
    Optional<PaymentReminder> findForSubscriptionAndUser(
        @Param("subscriptionId") Long subscriptionId,
        @Param("userId") Long userId
    );
}
