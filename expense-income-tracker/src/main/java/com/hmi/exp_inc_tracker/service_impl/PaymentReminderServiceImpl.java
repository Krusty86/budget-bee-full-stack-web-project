package com.hmi.exp_inc_tracker.service_impl;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hmi.exp_inc_tracker.dto.PaymentReminderResponse;
import com.hmi.exp_inc_tracker.entity.PaymentReminder;
import com.hmi.exp_inc_tracker.entity.Subscription;
import com.hmi.exp_inc_tracker.entity.User;
import com.hmi.exp_inc_tracker.enums.SubscriptionStatus;
import com.hmi.exp_inc_tracker.exception.BadRequestException;
import com.hmi.exp_inc_tracker.exception.ResourceNotFoundException;
import com.hmi.exp_inc_tracker.repository.PaymentReminderRepository;
import com.hmi.exp_inc_tracker.repository.SubscriptionRepository;
import com.hmi.exp_inc_tracker.service.PaymentReminderService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentReminderServiceImpl implements PaymentReminderService {

    private final PaymentReminderRepository paymentReminderRepository;
    private final SubscriptionRepository subscriptionRepository;

    @Override
    @Transactional(readOnly = true)
    public List<PaymentReminderResponse> getAll(User user) {
        return paymentReminderRepository.findAllForUser(user.getId())
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentReminderResponse> getUpcoming(User user, int days) {
        if (days < 0 || days > 30) {
            throw new BadRequestException("Reminder window must be between 0 and 30 days");
        }

        LocalDate today = LocalDate.now();
        LocalDate untilDate = today.plusDays(days);

        return paymentReminderRepository.findUpcomingForUser(
                user.getId(),
                SubscriptionStatus.ACTIVE,
                today,
                untilDate
            )
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Override
    public PaymentReminderResponse enableForSubscription(Long subscriptionId, User user) {
        Subscription subscription = getOwnedSubscription(subscriptionId, user);
        ensureSubscriptionIsActive(subscription);

        PaymentReminder reminder = paymentReminderRepository
            .findForSubscriptionAndUser(subscriptionId, user.getId())
            .orElseGet(PaymentReminder::new);

        reminder.setUser(user);
        reminder.setSubscription(subscription);
        reminder.setStatus(true);

        return toResponse(paymentReminderRepository.save(reminder));
    }

    @Override
    public PaymentReminderResponse disableForSubscription(Long subscriptionId, User user) {
        getOwnedSubscription(subscriptionId, user);

        PaymentReminder reminder = paymentReminderRepository
            .findForSubscriptionAndUser(subscriptionId, user.getId())
            .orElseThrow(() -> new ResourceNotFoundException("Payment reminder not found"));

        reminder.setStatus(false);
        return toResponse(paymentReminderRepository.save(reminder));
    }

    @Override
    public PaymentReminderResponse createForSubscription(Subscription subscription, User user) {
        if (subscription == null || subscription.getId() == null) {
            throw new BadRequestException("A saved subscription is required to create a reminder");
        }
        if (subscription.getUser() == null || user == null ||
            !subscription.getUser().getId().equals(user.getId())) {
            throw new BadRequestException("Subscription does not belong to the authenticated user");
        }

        PaymentReminder reminder = paymentReminderRepository
            .findForSubscriptionAndUser(subscription.getId(), user.getId())
            .orElseGet(PaymentReminder::new);

        reminder.setUser(user);
        reminder.setSubscription(subscription);

        // Preserve a user's explicit disabled setting when this method is called again.
        if (reminder.getStatus() == null) {
            reminder.setStatus(true);
        }

        return toResponse(paymentReminderRepository.save(reminder));
    }

    @Override
    public int syncForUser(User user) {
        List<Subscription> activeSubscriptions = subscriptionRepository
            .findAllByUserIdAndStatus(user.getId(), SubscriptionStatus.ACTIVE);

        int created = 0;

        for (Subscription subscription : activeSubscriptions) {
            boolean exists = paymentReminderRepository
                .findForSubscriptionAndUser(subscription.getId(), user.getId())
                .isPresent();

            if (!exists) {
                PaymentReminder reminder = new PaymentReminder();
                reminder.setUser(user);
                reminder.setSubscription(subscription);
                reminder.setStatus(true);
                paymentReminderRepository.save(reminder);
                created++;
            }
        }

        return created;
    }

    private Subscription getOwnedSubscription(Long subscriptionId, User user) {
        return subscriptionRepository.findByIdAndUserId(subscriptionId, user.getId())
            .orElseThrow(() -> new ResourceNotFoundException("Subscription not found"));
    }

    private void ensureSubscriptionIsActive(Subscription subscription) {
        if (subscription.getStatus() != SubscriptionStatus.ACTIVE) {
            throw new BadRequestException("Payment reminders can only be enabled for ACTIVE subscriptions");
        }
    }

    private PaymentReminderResponse toResponse(PaymentReminder reminder) {
        Subscription subscription = reminder.getSubscription();

        if (subscription == null) {
            return new PaymentReminderResponse(
                reminder.getId(), reminder.getStatus(), null, null,
                null, null, null, null
            );
        }

        return new PaymentReminderResponse(
            reminder.getId(),
            reminder.getStatus(),
            subscription.getId(),
            subscription.getName(),
            subscription.getAmount(),
            subscription.getBillingCycle() == null ? null : subscription.getBillingCycle().name(),
            subscription.getNextPaymentDate(),
            subscription.getStatus() == null ? null : subscription.getStatus().name()
        );
    }
}
