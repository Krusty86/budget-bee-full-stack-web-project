export const selectPaymentReminders = (state) =>
  state.paymentReminders?.items || [];

export const selectUpcomingPaymentReminders = (state) =>
  state.paymentReminders?.upcoming || [];

export const selectPaymentReminderLoading = (state) =>
  state.paymentReminders?.loading || false;

export const selectPaymentReminderSyncing = (state) =>
  state.paymentReminders?.syncing || false;

export const selectPaymentReminderError = (state) =>
  state.paymentReminders?.error || null;

export const selectUpcomingPaymentReminderCount = (state) =>
  selectUpcomingPaymentReminders(state).length;
