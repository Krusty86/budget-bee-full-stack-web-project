export const selectStatistics = (s) => s.statistics?.data || {};
export const selectStatisticsLoading = (s) => Boolean(s.statistics?.loading);
export const selectStatisticsError = (s) => s.statistics?.error || null;
export const selectStatisticsLedger = (s) =>
  Array.isArray(s.statistics?.ledger) ? s.statistics.ledger : [];
export const selectStatisticsLedgerLoading = (s) =>
  Boolean(s.statistics?.ledgerLoading);
