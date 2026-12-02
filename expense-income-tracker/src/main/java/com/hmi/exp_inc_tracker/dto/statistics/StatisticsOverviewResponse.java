package com.hmi.exp_inc_tracker.dto.statistics;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record StatisticsOverviewResponse(
    String currency,
    BigDecimal totalBalance,
    BigDecimal totalIncome,
    BigDecimal totalExpense,
    BigDecimal netCashFlow,
    BigDecimal savingsRate,
    long transactionCount,
    List<AccountBalance> accounts,
    List<TrendPoint> cashFlowTrend,
    List<CategoryTotal> spendingByCategory
) {
    public record AccountBalance(Long accountId, String accountName, String accountType,
                                 String currency, BigDecimal balance) {}
    public record TrendPoint(String label, BigDecimal income, BigDecimal expense,
                             BigDecimal netCashFlow, BigDecimal balance) {}
    public record CategoryTotal(String category, BigDecimal amount, BigDecimal percentage) {}
}
