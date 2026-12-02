import authAPI from "./authAPI";

const API = "/api/statistics";

export const getStatisticsOverview = (filters) =>
  authAPI.get(`${API}/overview`, { params: filters });
export const getBalanceSummary = (filters) =>
  authAPI.get(`${API}/balance/summary`, { params: filters });
export const getBalanceTrend = (filters) =>
  authAPI.get(`${API}/balance/trend`, { params: filters });
export const getCashFlowSummary = (filters) =>
  authAPI.get(`${API}/cash-flow/summary`, { params: filters });
export const getCashFlowTrend = (filters) =>
  authAPI.get(`${API}/cash-flow/trend`, { params: filters });
export const getCashFlowComparison = (filters) =>
  authAPI.get(`${API}/cash-flow/comparison`, { params: filters });
export const getSpendingSummary = (filters) =>
  authAPI.get(`${API}/spending/summary`, { params: filters });
export const getSpendingCategories = (filters) =>
  authAPI.get(`${API}/spending/categories`, { params: filters });
export const getSpendingTrend = (filters) =>
  authAPI.get(`${API}/spending/trend`, { params: filters });
export const getAssetsSummary = (filters) =>
  authAPI.get(`${API}/assets`, { params: filters });
export const getStatisticsLedger = (filters) =>
  authAPI.get(`${API}/ledger`, { params: filters });
export const exportStatistics = (filters, format, reportType = "LEDGER") =>
  authAPI.get(`${API}/export/${reportType.toLowerCase()}`, {
    params: { ...filters, format },
    responseType: "blob",
  });
