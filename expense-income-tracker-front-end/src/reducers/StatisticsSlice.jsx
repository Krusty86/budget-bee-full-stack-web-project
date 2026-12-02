import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import * as api from "../api/statisticsAPI";

const errorMessage = (e) =>
  e.response?.data?.msg || e.message || "Statistics request failed";
const unwrap = (r) => r?.data?.data ?? r?.data ?? null;

export const fetchStatistics = createAsyncThunk(
  "statistics/fetch",
  async (filters, { rejectWithValue }) => {
    try {
      const [
        overview,
        balance,
        balanceTrend,
        cashFlow,
        cashFlowTrend,
        comparison,
        spending,
        categories,
        spendingTrend,
        assets,
      ] = await Promise.all([
        api.getStatisticsOverview(filters),
        api.getBalanceSummary(filters),
        api.getBalanceTrend(filters),
        api.getCashFlowSummary(filters),
        api.getCashFlowTrend(filters),
        api.getCashFlowComparison(filters),
        api.getSpendingSummary(filters),
        api.getSpendingCategories(filters),
        api.getSpendingTrend(filters),
        api.getAssetsSummary(filters),
      ]);
      return {
        overview: unwrap(overview),
        balance: unwrap(balance),
        balanceTrend: unwrap(balanceTrend),
        cashFlow: unwrap(cashFlow),
        cashFlowTrend: unwrap(cashFlowTrend),
        comparison: unwrap(comparison),
        spending: unwrap(spending),
        categories: unwrap(categories),
        spendingTrend: unwrap(spendingTrend),
        assets: unwrap(assets),
      };
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  },
);

export const fetchStatisticsLedger = createAsyncThunk(
  "statistics/fetchLedger",
  async (filters, { rejectWithValue }) => {
    try {
      return unwrap(await api.getStatisticsLedger(filters));
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  },
);

export const exportStatisticsFile = createAsyncThunk(
  "statistics/export",
  async ({ filters, format, reportType }, { rejectWithValue }) => {
    try {
      const response = await api.exportStatistics(filters, format, reportType);
      return { blob: response.data, format, reportType };
    } catch (e) {
      return rejectWithValue(errorMessage(e));
    }
  },
);

const initialState = {
  data: {},
  ledger: [],
  ledgerPage: 0,
  ledgerTotalPages: 0,
  ledgerTotalElements: 0,
  loading: false,
  ledgerLoading: false,
  exporting: false,
  error: null,
  ledgerError: null,
};
const slice = createSlice({
  name: "statistics",
  initialState,
  reducers: {
    clearStatisticsError: (state) => {
      state.error = null;
      state.ledgerError = null;
    },
    resetStatistics: () => initialState,
  },
  extraReducers: (builder) => {
    builder.addCase(fetchStatistics.pending, (state) => {
      state.loading = true;
      state.error = null;
    })
      .addCase(fetchStatistics.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload || {};
      })
      .addCase(fetchStatistics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })
      .addCase(fetchStatisticsLedger.pending, (state) => {
        state.ledgerLoading = true;
        state.ledgerError = null;
      })
      .addCase(fetchStatisticsLedger.fulfilled, (state, action) => {
        state.ledgerLoading = false;
        const p = action.payload || {};
        state.ledger = Array.isArray(p)
          ? p
          : p.content || p.items || p.records || [];
        state.ledgerPage = p.number ?? p.page ?? 0;
        state.ledgerTotalPages = p.totalPages ?? 1;
        state.ledgerTotalElements = p.totalElements ?? state.ledger.length;
      })
      .addCase(fetchStatisticsLedger.rejected, (state, action) => {
        state.ledgerLoading = false;
        state.ledgerError = action.payload || action.error.message;
      })
      .addCase(exportStatisticsFile.pending, (state) => {
        state.exporting = true;
      })
      .addCase(exportStatisticsFile.fulfilled, (state) => {
        state.exporting = false;
      })
      .addCase(exportStatisticsFile.rejected, (state, action) => {
        state.exporting = false;
        state.error = action.payload || action.error.message;
      });
  },
});
export const { clearStatisticsError, resetStatistics } = slice.actions;
export default slice.reducer;
