package com.hmi.exp_inc_tracker.service_impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.time.temporal.ChronoUnit;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hmi.exp_inc_tracker.dto.statistics.LedgerRowResponse;
import com.hmi.exp_inc_tracker.dto.statistics.StatisticsOverviewResponse;
import com.hmi.exp_inc_tracker.entity.FinancialAccount;
import com.hmi.exp_inc_tracker.entity.Transaction;
import com.hmi.exp_inc_tracker.entity.User;
import com.hmi.exp_inc_tracker.enums.TransactionCategory;
import com.hmi.exp_inc_tracker.enums.TransactionType;
import com.hmi.exp_inc_tracker.exception.BadRequestException;
import com.hmi.exp_inc_tracker.repository.FinancialAccountRepository;
import com.hmi.exp_inc_tracker.repository.StatisticsRepository;
import com.hmi.exp_inc_tracker.repository.TransactionRepository;
import com.hmi.exp_inc_tracker.service.StatisticsService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatisticsServiceImpl implements StatisticsService {
	private static final BigDecimal ZERO = BigDecimal.ZERO;
	private final StatisticsRepository statisticsRepo;
	private final FinancialAccountRepository accountRepo;
	private final TransactionRepository transactionRepo;

	@Override
	public Map<String, Object> getAnalytics(String section, LocalDate start, LocalDate end, Long accountId,
			String currency, String interval, User user) {
		validateRange(start, end, user);
		String normalizedCurrency = currency == null || currency.isBlank() ? "MMK" : currency.trim().toUpperCase();
		List<FinancialAccount> accounts = accountRepo.findAllByUser(user).stream()
				.filter(a -> normalizedCurrency.equalsIgnoreCase(a.getCurrency()))
				.filter(a -> accountId == null || accountId.equals(a.getId())).toList();
		if (accountId != null && accounts.isEmpty())
			throw new BadRequestException("Account does not belong to the current user or currency does not match");

		List<Long> accountIds = accounts.stream().map(FinancialAccount::getId).toList();
		List<Transaction> all = transactionRepo.findAllByUserIdOrderByTransactionDateDesc(user.getId());
		List<Transaction> rows = all.stream()
				.filter(t -> !t.getTransactionDate().isBefore(start) && !t.getTransactionDate().isAfter(end))
				.filter(t -> touchesSelectedAccount(t, accountIds))
				.filter(t -> normalizedCurrency.equalsIgnoreCase(transactionCurrency(t))).toList();

		BigDecimal income = sum(rows, TransactionType.INCOME);
		BigDecimal expenses = sum(rows, TransactionType.EXPENSE).add(sum(rows, TransactionType.SUBSCRIPTION));
		BigDecimal net = income.subtract(expenses);
		long count = rows.size();
		Map<String, Object> result = new LinkedHashMap<>();
		result.put("currency", normalizedCurrency);

		switch (section.toLowerCase()) {
		case "balance/summary" -> {
			BigDecimal total = accounts.stream().map(a -> safe(a.getBalance())).reduce(ZERO, BigDecimal::add);
			result.put("totalBalance", total);
			result.put("currency", normalizedCurrency);
			result.put("accountCount", accounts.size());
			result.put("accounts",
					accounts.stream()
							.map(a -> Map.of("accountId", a.getId(), "accountName",
									a.getAccname() == null ? "" : a.getAccname(), "currency", a.getCurrency(),
									"balance", safe(a.getBalance())))
							.toList());
		}
		case "balance/trend" -> result.put("points", historicalBalance(accounts, all, start, end));
		case "cash-flow/summary" -> {
			result.put("totalIncome", income);
			result.put("totalExpense", expenses);
			result.put("netCashFlow", net);
			result.put("savingsRate", income.signum() == 0 ? ZERO
					: net.multiply(BigDecimal.valueOf(100)).divide(income, 2, RoundingMode.HALF_UP));
			result.put("transactionCount", count);
		}
		case "cash-flow/trend", "cash-flow/comparison" -> {
			List<Map<String, Object>> points = cashFlowPeriods(rows, start, end, interval);
			if (section.endsWith("comparison"))
				result.put("items", points);
			else
				result.put("points", points);
		}
		case "spending/summary" -> {
			result.put("totalExpense", expenses);
			long days = Math.max(1, ChronoUnit.DAYS.between(start, end) + 1);
			result.put("averageDailySpending", expenses.divide(BigDecimal.valueOf(days), 2, RoundingMode.HALF_UP));
			result.put("transactionCount", rows.stream().filter(t -> isExpense(t.getTransaction_type())).count());
		}
		case "spending/categories" -> result.put("items", categoryTotals(rows, expenses));
		case "spending/trend" -> result.put("points", spendingPeriods(rows, start, end, interval));
		case "assets" -> {
			BigDecimal total = accounts.stream().map(a -> safe(a.getBalance())).reduce(ZERO, BigDecimal::add);
			result.put("totalAssets", total);
			result.put("totalLiabilities", null);
			result.put("netWorth", null);
			result.put("accountCount", accounts.size());
			result.put("liabilitiesTracked", false);
			result.put("netWorthAvailable", false);
		}
		default -> throw new BadRequestException("Unknown statistics section");
		}
		return result;
	}

	private boolean touchesSelectedAccount(Transaction t, List<Long> accountIds) {
		if (accountIds.isEmpty())
			return false;
		return (t.getFrom_account() != null && accountIds.contains(t.getFrom_account().getId()))
				|| (t.getTo_account() != null && accountIds.contains(t.getTo_account().getId()));
	}

	private String transactionCurrency(Transaction t) {
		if (t.getFrom_account() != null)
			return t.getFrom_account().getCurrency();
		return t.getTo_account() == null ? null : t.getTo_account().getCurrency();
	}

	private BigDecimal sum(List<Transaction> rows, TransactionType type) {
		return rows.stream().filter(t -> t.getTransaction_type() == type).map(t -> safe(t.getAmount())).reduce(ZERO,
				BigDecimal::add);
	}

	private boolean isExpense(TransactionType type) {
		return type == TransactionType.EXPENSE || type == TransactionType.SUBSCRIPTION;
	}

	private List<Map<String, Object>> categoryTotals(List<Transaction> rows, BigDecimal total) {
		Map<String, BigDecimal> grouped = new LinkedHashMap<>();
		rows.stream().filter(t -> isExpense(t.getTransaction_type())).forEach(t -> {
			String key = t.getCategory() == null ? "UNCATEGORIZED" : t.getCategory().name();
			grouped.merge(key, safe(t.getAmount()), BigDecimal::add);
		});
		return grouped.entrySet().stream().sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
				.map(e -> {
					Map<String, Object> m = new LinkedHashMap<>();
					m.put("category", e.getKey());
					m.put("categoryName", e.getKey());
					m.put("amount", e.getValue());
					m.put("percentage", total.signum() == 0 ? ZERO
							: e.getValue().multiply(BigDecimal.valueOf(100)).divide(total, 2, RoundingMode.HALF_UP));
					return m;
				}).toList();
	}

	private List<Map<String, Object>> cashFlowPeriods(List<Transaction> rows, LocalDate start, LocalDate end,
			String interval) {
		Map<String, List<Transaction>> grouped = rows.stream().collect(Collectors
				.groupingBy(t -> periodKey(t.getTransactionDate(), interval), LinkedHashMap::new, Collectors.toList()));
		List<Map<String, Object>> result = new ArrayList<>();
		LocalDate cursor = start;
		while (!cursor.isAfter(end)) {
			String key = periodKey(cursor, interval);
			List<Transaction> items = grouped.getOrDefault(key, List.of());
			BigDecimal inc = sum(items, TransactionType.INCOME);
			BigDecimal exp = sum(items, TransactionType.EXPENSE).add(sum(items, TransactionType.SUBSCRIPTION));
			Map<String, Object> point = new LinkedHashMap<>();
			point.put("period", key);
			point.put("periodLabel", key);
			point.put("income", inc);
			point.put("expense", exp);
			point.put("totalIncome", inc);
			point.put("totalExpense", exp);
			point.put("netCashFlow", inc.subtract(exp));
			result.add(point);
			cursor = nextPeriod(cursor, interval);
		}
		return result;
	}

	private List<Map<String, Object>> spendingPeriods(List<Transaction> rows, LocalDate start, LocalDate end,
			String interval) {
		Map<String, List<Transaction>> grouped = rows.stream().filter(t -> isExpense(t.getTransaction_type()))
				.collect(Collectors.groupingBy(t -> periodKey(t.getTransactionDate(), interval)));
		List<Map<String, Object>> result = new ArrayList<>();
		LocalDate cursor = start;
		while (!cursor.isAfter(end)) {
			String key = periodKey(cursor, interval);
			BigDecimal amount = grouped.getOrDefault(key, List.of()).stream().map(t -> safe(t.getAmount())).reduce(ZERO,
					BigDecimal::add);
			result.add(Map.of("period", key, "label", key, "amount", amount));
			cursor = nextPeriod(cursor, interval);
		}
		return result;
	}

	private String periodKey(LocalDate date, String interval) {
		String mode = interval == null ? "MONTHLY" : interval.toUpperCase();
		return switch (mode) {
		case "DAILY", "7D", "30D" -> date.toString();
		case "WEEKLY" ->
			date.with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY)).toString();
		case "YEARLY" -> String.valueOf(date.getYear());
		default -> YearMonth.from(date).toString();
		};
	}

	private LocalDate nextPeriod(LocalDate date, String interval) {
		String mode = interval == null ? "MONTHLY" : interval.toUpperCase();
		return switch (mode) {
		case "DAILY", "7D", "30D" -> date.plusDays(1);
		case "WEEKLY" ->
			date.with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY)).plusWeeks(1);
		case "YEARLY" -> date.withDayOfYear(1).plusYears(1);
		default -> date.withDayOfMonth(1).plusMonths(1);
		};
	}

	private List<Map<String, Object>> historicalBalance(List<FinancialAccount> accounts, List<Transaction> transactions,
			LocalDate start, LocalDate end) {
		List<Map<String, Object>> points = new ArrayList<>();
		long days = ChronoUnit.DAYS.between(start, end);
		if (days > 730)
			return points;
		for (LocalDate day = start; !day.isAfter(end); day = day.plusDays(1)) {
			BigDecimal total = ZERO;
			boolean complete = !accounts.isEmpty();
			for (FinancialAccount account : accounts) {
				if (account.getOpeningBalance() == null || account.getOpeningBalanceDate() == null
						|| day.isBefore(account.getOpeningBalanceDate())) {
					complete = false;
					continue;
				}
				BigDecimal balance = safe(account.getOpeningBalance());
				for (Transaction t : transactions) {
					if (t.getTransactionDate().isBefore(account.getOpeningBalanceDate())
							|| t.getTransactionDate().isAfter(day))
						continue;
					BigDecimal amount = safe(t.getAmount());
					if (t.getTransaction_type() == TransactionType.INCOME && t.getTo_account() != null
							&& account.getId().equals(t.getTo_account().getId()))
						balance = balance.add(amount);
					else if (isExpense(t.getTransaction_type()) && t.getFrom_account() != null
							&& account.getId().equals(t.getFrom_account().getId()))
						balance = balance.subtract(amount);
					else if (t.getTransaction_type() == TransactionType.TRANSFER) {
						if (t.getFrom_account() != null && account.getId().equals(t.getFrom_account().getId()))
							balance = balance.subtract(amount);
						if (t.getTo_account() != null && account.getId().equals(t.getTo_account().getId()))
							balance = balance.add(amount);
					}
				}
				total = total.add(balance);
			}
			if (complete)
				points.add(Map.of("label", day.toString(), "date", day.toString(), "balance", total));
		}
		return points;
	}

	@Override
	public StatisticsOverviewResponse getOverview(LocalDate start, LocalDate end, Long accountId, String currency,
			User user) {
		validateRange(start, end, user);
		if (currency == null || currency.isBlank())
			throw new BadRequestException("Currency is required");
		String normalizedCurrency = currency.trim().toUpperCase();
		List<FinancialAccount> accounts = accountRepo.findAllByUser(user).stream()
				.filter(a -> normalizedCurrency.equalsIgnoreCase(a.getCurrency()))
				.filter(a -> accountId == null || accountId.equals(a.getId())).toList();
		if (accountId != null && accounts.isEmpty())
			throw new BadRequestException("Account does not belong to the current user or currency does not match");

		BigDecimal income = safe(statisticsRepo.sumByType(user.getId(), TransactionType.INCOME, start, end,
				normalizedCurrency, accountId));
		BigDecimal expense = safe(statisticsRepo.sumByType(user.getId(), TransactionType.EXPENSE, start, end,
				normalizedCurrency, accountId))
				.add(safe(statisticsRepo.sumByType(user.getId(), TransactionType.SUBSCRIPTION, start, end,
						normalizedCurrency, accountId)));
		BigDecimal totalBalance = accounts.stream().map(a -> safe(a.getBalance())).reduce(ZERO, BigDecimal::add);
		BigDecimal net = income.subtract(expense);
		BigDecimal savingsRate = income.signum() == 0 ? ZERO
				: net.multiply(BigDecimal.valueOf(100)).divide(income, 2, RoundingMode.HALF_UP);

		List<StatisticsOverviewResponse.AccountBalance> accountBalances = accounts.stream()
				.map(a -> new StatisticsOverviewResponse.AccountBalance(a.getId(), a.getAccname(),
						a.getAccount_type() == null ? null : a.getAccount_type().name(), a.getCurrency(),
						safe(a.getBalance())))
				.toList();

		List<Object[]> grouped = statisticsRepo.spendingByCategory(user.getId(),
				List.of(TransactionType.EXPENSE, TransactionType.SUBSCRIPTION), start, end, normalizedCurrency,
				accountId);
		List<StatisticsOverviewResponse.CategoryTotal> categories = grouped.stream().map(row -> {
			BigDecimal amount = safe((BigDecimal) row[1]);
			BigDecimal percentage = expense.signum() == 0 ? ZERO
					: amount.multiply(BigDecimal.valueOf(100)).divide(expense, 2, RoundingMode.HALF_UP);
			return new StatisticsOverviewResponse.CategoryTotal(row[0] == null ? "UNCATEGORIZED" : row[0].toString(),
					amount, percentage);
		}).toList();

		List<StatisticsOverviewResponse.TrendPoint> trend = buildMonthlyTrend(user, start, end, normalizedCurrency,
				accountId);
		return new StatisticsOverviewResponse(normalizedCurrency, totalBalance, income, expense, net, savingsRate,
				statisticsRepo.countInRange(user.getId(), start, end, accountId), accountBalances, trend, categories);
	}

	private List<StatisticsOverviewResponse.TrendPoint> buildMonthlyTrend(User user, LocalDate start, LocalDate end,
			String currency, Long accountId) {
		List<StatisticsOverviewResponse.TrendPoint> result = new ArrayList<>();
		YearMonth cursor = YearMonth.from(start);
		YearMonth last = YearMonth.from(end);
		while (!cursor.isAfter(last)) {
			LocalDate monthStart = cursor.atDay(1).isBefore(start) ? start : cursor.atDay(1);
			LocalDate monthEnd = cursor.atEndOfMonth().isAfter(end) ? end : cursor.atEndOfMonth();
			BigDecimal income = safe(statisticsRepo.sumByType(user.getId(), TransactionType.INCOME, monthStart,
					monthEnd, currency, accountId));
			BigDecimal expense = safe(statisticsRepo.sumByType(user.getId(), TransactionType.EXPENSE, monthStart,
					monthEnd, currency, accountId))
					.add(safe(statisticsRepo.sumByType(user.getId(), TransactionType.SUBSCRIPTION, monthStart, monthEnd,
							currency, accountId)));
			result.add(new StatisticsOverviewResponse.TrendPoint(cursor.toString(), income, expense,
					income.subtract(expense), null));
			cursor = cursor.plusMonths(1);
		}
		return result;
	}

	@Override
	public Page<LedgerRowResponse> getLedger(LocalDate start, LocalDate end, Long accountId, TransactionType type,
			TransactionCategory category, String keyword, String currency, Pageable pageable, User user) {
		validateRange(start, end, user);
		if (accountId != null && accountRepo.findByIdAndUserId(accountId, user.getId()).isEmpty())
			throw new BadRequestException("Account does not belong to the current user");
		String normalizedCurrency = currency == null || currency.isBlank() ? null : currency.trim().toUpperCase();
		if (accountId != null && normalizedCurrency != null) {
			FinancialAccount selected = accountRepo.findByIdAndUserId(accountId, user.getId()).orElseThrow();
			if (!normalizedCurrency.equalsIgnoreCase(selected.getCurrency()))
				throw new BadRequestException("Selected account currency does not match the requested currency");
		}
		Page<Transaction> page = statisticsRepo.searchLedger(user.getId(), start, end, accountId, type, category,
				keyword == null || keyword.isBlank() ? null : keyword.trim(), normalizedCurrency, pageable);
		return page.map(this::toLedgerRow);
	}

	private LedgerRowResponse toLedgerRow(Transaction t) {
		FinancialAccount account = t.getFrom_account() != null ? t.getFrom_account() : t.getTo_account();
		boolean isIncome = t.getTransaction_type() == TransactionType.INCOME;
		boolean isExpense = t.getTransaction_type() == TransactionType.EXPENSE
				|| t.getTransaction_type() == TransactionType.SUBSCRIPTION;
		return new LedgerRowResponse(t.getId(), t.getTransactionDate(), "TXN-" + t.getId(), t.getNote(),
				t.getTransaction_type() == null ? null : t.getTransaction_type().name(),
				t.getCategory() == null ? null : t.getCategory().name(), account == null ? null : account.getId(),
				account == null ? null : account.getAccname(), account == null ? null : account.getCurrency(),
				isIncome ? t.getAmount() : ZERO, isExpense ? t.getAmount() : ZERO, t.getAmount());
	}

	private void validateRange(LocalDate start, LocalDate end, User user) {
		if (user == null || user.getId() == null)
			throw new BadRequestException("Authenticated user is required");
		if (start == null || end == null)
			throw new BadRequestException("Start date and end date are required");
		if (start.isAfter(end))
			throw new BadRequestException("Start date cannot be after end date");
		if (start.isBefore(LocalDate.of(1900, 1, 1)) || end.isAfter(LocalDate.now().plusDays(1)))
			throw new BadRequestException("Date range is invalid");
	}

	private BigDecimal safe(BigDecimal value) {
		return value == null ? ZERO : value;
	}
}
