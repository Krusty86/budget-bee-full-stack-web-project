package com.hmi.exp_inc_tracker.dto.statistics;

import java.math.BigDecimal;
import java.time.LocalDate;

public record LedgerRowResponse(Long id, LocalDate date, String reference, String description, String type,
		String category, Long accountId, String accountName, String currency, BigDecimal income, BigDecimal expense,
		BigDecimal amount) {
}
