package com.hmi.exp_inc_tracker.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hmi.exp_inc_tracker.dto.PaymentReminderResponse;
import com.hmi.exp_inc_tracker.service.PaymentReminderService;
import com.hmi.exp_inc_tracker.util.AuthenticatedUserService;

import lombok.RequiredArgsConstructor;

@RestController
@CrossOrigin("*")
@RequestMapping("/api/payment-reminder")
@RequiredArgsConstructor
public class PaymentReminderController {

    private final PaymentReminderService paymentReminderService;
    private final AuthenticatedUserService authService;

    @GetMapping("/getall")
    public ResponseEntity<List<PaymentReminderResponse>> getAllReminders() {
        return ResponseEntity.ok(
            paymentReminderService.getAll(authService.getCurrentUser())
        );
    }

    @GetMapping("/upcoming")
    public ResponseEntity<List<PaymentReminderResponse>> getUpcomingReminders(
        @RequestParam(defaultValue = "7") int days
    ) {
        return ResponseEntity.ok(
            paymentReminderService.getUpcoming(authService.getCurrentUser(), days)
        );
    }

    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncReminders() {
        int created = paymentReminderService.syncForUser(authService.getCurrentUser());
        return ResponseEntity.ok(Map.of(
            "msg", "Payment reminders synchronized successfully",
            "created", created
        ));
    }

    @PostMapping("/subscription/{subscriptionId}/enable")
    public ResponseEntity<PaymentReminderResponse> enableReminder(
        @PathVariable Long subscriptionId
    ) {
        return ResponseEntity.ok(
            paymentReminderService.enableForSubscription(
                subscriptionId,
                authService.getCurrentUser()
            )
        );
    }

    @PatchMapping("/subscription/{subscriptionId}/disable")
    public ResponseEntity<PaymentReminderResponse> disableReminder(
        @PathVariable Long subscriptionId
    ) {
        return ResponseEntity.ok(
            paymentReminderService.disableForSubscription(
                subscriptionId,
                authService.getCurrentUser()
            )
        );
    }
}
