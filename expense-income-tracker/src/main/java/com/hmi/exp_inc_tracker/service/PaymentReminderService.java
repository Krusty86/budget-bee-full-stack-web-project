package com.hmi.exp_inc_tracker.service;

import java.util.List;

import com.hmi.exp_inc_tracker.dto.PaymentReminderResponse;
import com.hmi.exp_inc_tracker.entity.Subscription;
import com.hmi.exp_inc_tracker.entity.User;

public interface PaymentReminderService {

    List<PaymentReminderResponse> getAll(User user);

    List<PaymentReminderResponse> getUpcoming(User user, int days);

    PaymentReminderResponse enableForSubscription(Long subscriptionId, User user);

    PaymentReminderResponse disableForSubscription(Long subscriptionId, User user);

    // Called when a subscription is created or resumed.
    PaymentReminderResponse createForSubscription(Subscription subscription, User user);

    // Backfills reminders for ACTIVE subscriptions created before this feature.
    int syncForUser(User user);
}
