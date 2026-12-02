import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { addSubscription } from "../../reducers/SubscriptionSlice";
import {
  selectSubscriptionLoading,
  selectSubscriptionError,
} from "../../selectors/subscriptionSelector";
import { fetchAccounts } from "../../reducers/AccountSlice";
import { selectAccounts } from "../../selectors/accountSelector";

const BILLING_CYCLES = [
  {
    value: "WEEKLY",
    label: "Weekly",
    badge: "WEEKLY",
    icon: "fa-calendar-week",
  },
  {
    value: "MONTHLY",
    label: "Monthly",
    badge: "MONTHLY",
    icon: "fa-calendar-days",
  },
  {
    value: "QUARTERLY",
    label: "Quarterly",
    badge: "QUARTERLY",
    icon: "fa-calendar",
  },
  {
    value: "YEARLY",
    label: "Yearly",
    badge: "YEARLY",
    icon: "fa-calendar-check",
  },
];

const STATUS_OPTIONS = ["ACTIVE", "PAUSED", "CANCELLED", "INACTIVE"];

const formatPreviewAmount = (rawAmount) => {
  const num = Number(rawAmount);

  if (rawAmount === "" || !Number.isFinite(num)) {
    return "0.00";
  }

  return num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const AddSubscription = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const loading = useSelector(selectSubscriptionLoading);
  const error = useSelector(selectSubscriptionError);

  const accounts = useSelector(selectAccounts);

  const [formData, setFormData] = useState({
    name: "",
    amount: "",
    status: "ACTIVE",
    billingCycle: "MONTHLY",
    nextPaymentDate: "",
    accountId: "",
  });

  const [validationError, setValidationError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    dispatch(fetchAccounts());
  }, [dispatch]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setValidationError("");

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submitting || loading) return;

    if (!formData.name.trim()) {
      setValidationError("Please enter a subscription name.");
      return;
    }

    const numericAmount = Number(formData.amount);

    if (
      formData.amount === "" ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      setValidationError("Please enter a valid recurring amount.");
      return;
    }

    if (!formData.nextPaymentDate) {
      setValidationError("Please select the next payment date.");
      return;
    }

    const payload = {
      name: formData.name.trim(),
      amount: numericAmount,
      status: formData.status,
      billingCycle: formData.billingCycle,
      nextPaymentDate: formData.nextPaymentDate,
      ...(formData.accountId
        ? { account: { id: Number(formData.accountId) } }
        : {}),
    };

    setSubmitting(true);

    try {
      const resultAction = await dispatch(addSubscription(payload));

      if (addSubscription.fulfilled.match(resultAction)) {
        navigate("/subscriptions");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = loading || submitting;

  const selectedCycleMeta =
    BILLING_CYCLES.find((c) => c.value === formData.billingCycle) ||
    BILLING_CYCLES[1];

  return (
    <div className="container-fluid px-0">
      {/* Heading */}
      <section className="bb-tx-hero mb-4">
        <div className="bb-tx-heading">
          <span className="bb-tx-eyebrow">BUDGETBEE / RECURRING PAYMENTS</span>
          <h1 className="bb-tx-title mb-2">Add Subscription</h1>
          <p className="bb-tx-description mb-0">
            Track recurring charges, billing cycles, and upcoming due dates
          </p>
        </div>

        <div className="bb-tx-hero-actions">
          <button
            type="button"
            className="btn-ghost bb-add-transaction-btn"
            onClick={() => navigate("/subscriptions")}
          >
            &larr; Back to Subscriptions
          </button>
        </div>
      </section>

      <div className="row g-4 align-items-start mb-4">
        {/* Left: Subscription Preview */}
        <div className="col-12 col-lg-5">
          <div className="fr-box-acc fr-box-budget p-4">
            <div className="fr-top-glow fr-glow-budget" />

            <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
              <span className="gold-badge">Live Subscription Preview</span>

              <span className="fr-pill-tag fr-tag-budget">
                {selectedCycleMeta.badge}
              </span>
            </div>

            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="fr-badge-icon fr-bi-budget">
                <i
                  className={`fa-solid ${selectedCycleMeta.icon}`}
                  aria-hidden="true"
                />
              </div>

              <div className="min-w-0">
                <div className="fr-label">
                  {formData.name.trim() || "Untitled Subscription"}
                </div>

                <div className="fr-subtag">
                  Status: {formData.status} &bull; {selectedCycleMeta.label}
                </div>
              </div>
            </div>

            <div className="fr-caption mb-1">Recurring Amount</div>

            <div className="fr-value fr-value-gold mb-2">
              {formatPreviewAmount(formData.amount)}
            </div>

            <div className="fr-subtag">
              Next Payment:{" "}
              <strong>{formData.nextPaymentDate || "Not set"}</strong>
            </div>
          </div>

          {/* Setup Notes */}
          <div className="fr-box-acc p-4 mt-3">
            <div className="fr-top-glow fr-glow-income" />

            <div className="fr-label mb-2">Quick Setup Notes</div>

            <div className="fr-caption mb-3">
              Saved subscriptions can be paused, resumed, or cancelled anytime
              from the subscriptions list.
            </div>

            <div className="d-flex flex-column gap-2">
              <div className="bb-tip-row">
                <span className="fr-pill-tag fr-tag-income">TIP</span>
                <span className="fr-caption">
                  Use clear service names like <strong>Cloud Storage</strong> or{" "}
                  <strong>Gym Membership</strong>.
                </span>
              </div>

              <div className="bb-tip-row">
                <span className="fr-pill-tag fr-tag-budget">NOTE</span>
                <span className="fr-caption">
                  Set the next payment date accurately to track upcoming
                  renewals.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Subscription Form */}
        <div className="col-12 col-lg-7">
          <div className="fr-box-acc fr-box-budget p-4">
            <div className="fr-top-glow fr-glow-budget" />

            <div className="mb-3">
              <span className="gold-badge">New Recurring Subscription</span>
            </div>

            {(validationError || error) && (
              <div
                className="bb-pf-feedback bb-pf-feedback-error py-2 mb-3"
                role="alert"
              >
                {validationError || error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              {/* Subscription Name */}
              <div className="mb-3">
                <label htmlFor="name" className="form-label fr-label">
                  Subscription Name
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  className="form-control bb-input"
                  placeholder="e.g., Streaming Plan, Cloud Storage, Gym"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              {/* Amount and Billing Cycle */}
              <div className="row g-3 mb-3">
                <div className="col-12 col-sm-6">
                  <label htmlFor="amount" className="form-label fr-label">
                    Amount
                  </label>

                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    className="form-control bb-input"
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="col-12 col-sm-6">
                  <label htmlFor="billingCycle" className="form-label fr-label">
                    Billing Cycle
                  </label>

                  <select
                    id="billingCycle"
                    name="billingCycle"
                    className="form-select bb-select"
                    value={formData.billingCycle}
                    onChange={handleChange}
                  >
                    {BILLING_CYCLES.map((cycle) => (
                      <option key={cycle.value} value={cycle.value}>
                        {cycle.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Status and Next Payment Date */}
              <div className="row g-3 mb-3">
                <div className="col-12 col-sm-6">
                  <label htmlFor="status" className="form-label fr-label">
                    Status
                  </label>

                  <select
                    id="status"
                    name="status"
                    className="form-select bb-select"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-sm-6">
                  <label
                    htmlFor="nextPaymentDate"
                    className="form-label fr-label"
                  >
                    Next Payment Date
                  </label>

                  <input
                    id="nextPaymentDate"
                    name="nextPaymentDate"
                    type="date"
                    className="form-control bb-input"
                    value={formData.nextPaymentDate}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {/* Account Dropdown */}
              <div className="mb-4">
                <label htmlFor="accountId" className="form-label fr-label">
                  Financial Account
                </label>

                <select
                  id="accountId"
                  name="accountId"
                  className="form-select bb-select"
                  value={formData.accountId}
                  onChange={handleChange}
                >
                  <option value="">Select an account (Optional)</option>

                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.accname || account.name}{" "}
                      {account.currency ? `(${account.currency})` : ""}
                    </option>
                  ))}
                </select>

                <div className="fr-subtag mt-2">
                  Leave blank if you do not want to link this subscription to a
                  financial account.
                </div>
              </div>

              {/* Actions */}
              <div className="d-flex justify-content-end gap-2 pt-2">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => navigate("/subscriptions")}
                  disabled={isBusy}
                >
                  Cancel
                </button>

                <button type="submit" className="btn-gold" disabled={isBusy}>
                  {isBusy ? "Saving..." : "Save Subscription"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddSubscription;
