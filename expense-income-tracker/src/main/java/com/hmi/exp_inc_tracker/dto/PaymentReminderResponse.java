package com.hmi.exp_inc_tracker.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaymentReminderResponse {
    private Long id;
    private Boolean status;
    private Long subscriptionId;
    private String subscriptionName;
    private BigDecimal amount;
    private String billingCycle;
    private LocalDate nextPaymentDate;
    private String subscriptionStatus;
}
