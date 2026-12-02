import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  fetchUpcomingPaymentReminders,
  syncPaymentReminders,
} from "../../reducers/PaymentReminderSlice";
import {
  selectUpcomingPaymentReminders,
  selectPaymentReminderLoading,
  selectPaymentReminderError,
} from "../../selectors/paymentReminderSelector";
import "../../assets/css/payment-reminder.css";

const parseLocalDate = (value) => {
  if (!value) return null;
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
};

const formatAmount = (value) =>
  `MMK ${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getDueLabel = (value) => {
  const dueDate = parseLocalDate(value);
  if (!dueDate) return "Date unavailable";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const difference = Math.round((dueDate - today) / 86400000);

  if (difference === 0) return "Due today";
  if (difference === 1) return "Due tomorrow";
  return `Due in ${difference} days`;
};

const PaymentReminderNotifications = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const reminders = useSelector(selectUpcomingPaymentReminders);
  const loading = useSelector(selectPaymentReminderLoading);
  const error = useSelector(selectPaymentReminderError);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const refresh = () => dispatch(fetchUpcomingPaymentReminders(7));

    // Backfill reminder rows for active subscriptions created before this feature.
    dispatch(syncPaymentReminders()).finally(refresh);

    const intervalId = window.setInterval(refresh, 5 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [dispatch]);

  const openSubscriptions = () => {
    setIsOpen(false);
    navigate("/subscriptions");
  };

  return (
    <div className="bb-reminder-widget">
      <button
        type="button"
        className={`bb-reminder-trigger ${isOpen ? "is-open" : ""}`}
        aria-label={`Payment notifications${reminders.length ? `, ${reminders.length} upcoming` : ""}`}
        aria-expanded={isOpen}
        aria-controls="bb-reminder-panel"
        onClick={() => setIsOpen((open) => !open)}
      >
        <i className="fa-regular fa-bell" aria-hidden="true" />
        {reminders.length > 0 && (
          <span className="bb-reminder-count">
            {reminders.length > 99 ? "99+" : reminders.length}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          id="bb-reminder-panel"
          className="bb-reminder-panel"
          aria-label="Upcoming subscription payments"
        >
          <div className="bb-reminder-panel-header">
            <div>
              <span className="bb-reminder-eyebrow">BUDGETBEE ALERTS</span>
              <h2>Payment reminders</h2>
              <p>Subscriptions due in the next 7 days</p>
            </div>
            <button
              type="button"
              className="bb-reminder-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close payment reminders"
            >
              ×
            </button>
          </div>

          {error && (
            <div className="bb-reminder-error" role="alert">
              <span>{typeof error === "string" ? error : "Unable to load reminders."}</span>
              <button
                type="button"
                onClick={() => dispatch(fetchUpcomingPaymentReminders(7))}
              >
                Retry
              </button>
            </div>
          )}

          {loading && reminders.length === 0 ? (
            <div className="bb-reminder-empty">Loading payment reminders...</div>
          ) : reminders.length === 0 ? (
            <div className="bb-reminder-empty">
              <span className="bb-reminder-empty-icon">
                <i className="fa-regular fa-calendar-check" aria-hidden="true" />
              </span>
              <strong>You're all caught up</strong>
              <span>No active subscription payments are due in the next 7 days.</span>
            </div>
          ) : (
            <div className="bb-reminder-list">
              {reminders.map((reminder) => (
                <article className="bb-reminder-item" key={reminder.id}>
                  <span className="bb-reminder-item-icon">
                    <i className="fa-solid fa-repeat" aria-hidden="true" />
                  </span>
                  <div className="bb-reminder-item-copy">
                    <strong>{reminder.subscriptionName || "Subscription"}</strong>
                    <span>{formatAmount(reminder.amount)}</span>
                    <small>
                      {getDueLabel(reminder.nextPaymentDate)}
                      {reminder.nextPaymentDate ? ` · ${reminder.nextPaymentDate}` : ""}
                    </small>
                  </div>
                  <span className="bb-reminder-due-dot" aria-hidden="true" />
                </article>
              ))}
            </div>
          )}

          <div className="bb-reminder-panel-footer">
            <button type="button" onClick={openSubscriptions}>
              Manage subscriptions <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export default PaymentReminderNotifications;
