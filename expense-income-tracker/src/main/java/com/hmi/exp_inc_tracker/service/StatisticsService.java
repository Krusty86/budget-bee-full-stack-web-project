package com.hmi.exp_inc_tracker.service;

import java.time.LocalDate;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.hmi.exp_inc_tracker.dto.statistics.LedgerRowResponse;
import com.hmi.exp_inc_tracker.dto.statistics.StatisticsOverviewResponse;
import com.hmi.exp_inc_tracker.entity.User;
import com.hmi.exp_inc_tracker.enums.TransactionCategory;
import com.hmi.exp_inc_tracker.enums.TransactionType;

public interface StatisticsService {
	StatisticsOverviewResponse getOverview(LocalDate start, LocalDate end, Long accountId, String currency, User user);

	Map<String, Object> getAnalytics(String section, LocalDate start, LocalDate end, Long accountId, String currency,
			String interval, User user);

	Page<LedgerRowResponse> getLedger(LocalDate start, LocalDate end, Long accountId, TransactionType type,
			TransactionCategory category, String keyword, String currency, Pageable pageable, User user);
}
