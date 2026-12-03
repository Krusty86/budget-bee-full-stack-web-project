package com.hmi.exp_inc_tracker.util;

import org.springframework.stereotype.Service;

import com.hmi.exp_inc_tracker.service.BudgetService;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class BudgetMonitoringService {

    private final BudgetService budgetService;

    public void recalculateBudget(Long budgetId) {
        budgetService.recalculateBudget(budgetId);
    }
}
