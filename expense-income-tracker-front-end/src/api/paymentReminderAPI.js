import authAPI from "./authAPI";

const API = "/api/payment-reminder";

export const getAllPaymentReminders = () => authAPI.get(`${API}/getall`);

export const getUpcomingPaymentReminders = (days = 7) =>
  authAPI.get(`${API}/upcoming`, { params: { days } });

// Creates missing reminder records for existing ACTIVE subscriptions.
export const syncPaymentReminders = () => authAPI.post(`${API}/sync`);

export const enablePaymentReminder = (subscriptionId) =>
  authAPI.post(`${API}/subscription/${subscriptionId}/enable`);

export const disablePaymentReminder = (subscriptionId) =>
  authAPI.patch(`${API}/subscription/${subscriptionId}/disable`);
