import React, { useState, useEffect } from "react";

const TYPES = [
  { value: "EXPENSE", label: "Expense", icon: "↗", color: "expense" },
  { value: "INCOME", label: "Income", icon: "↙", color: "income" },
  { value: "TRANSFER", label: "Transfer", icon: "⇄", color: "transfer" },
  {
    value: "SUBSCRIPTION",
    label: "Subscription",
    icon: "◷",
    color: "subscription",
  },
];

// backend categories
const CATEGORIES = [
  { value: "FOOD", label: "Food" },
  { value: "GROCERIES", label: "Groceries" },
  { value: "TRANSPORTATION", label: "Transportation" },
  { value: "HEALTHCARE", label: "Healthcare" },
  { value: "HOUSING", label: "Housing" },
  { value: "BILLPAYMENT", label: "Bill Payment" },
  { value: "ENTERTAINMENT", label: "Entertainment" },
  { value: "OTHER", label: "Other" },
];

const INITIAL = {
  transaction_type: "EXPENSE",
  category: "FOOD",
  from_account_id: "",
  to_account_id: "",
  amount: "",
  note: "",
  subscription_id: "",
};

const AddTransaction = ({
  isOpen,
  onClose,
  onAddTransaction,
  accounts = [],
  subscriptions = [],
  initialSubscriptionId,
  accountLoading,
  accountError,
  subscriptionLoading,
  subscriptionError,
  transactionLoading,
}) => {
  const getAccountCurrency = (account) =>
    String(account?.currency || "MMK").toUpperCase();

  const formatMoney = (amount, currency) =>
    `${Number(amount || 0).toLocaleString()} ${currency}`;

  const findAccount = (accounts, accountId) =>
    accounts.find((account) => String(account.id) === String(accountId));

  const [form, setForm] = useState(INITIAL);
  const [validationError, setValidationError] = useState("");

  // to handle subscription transaction coming from subscription list
  // Prefill transaction when opened from SubscriptionList
  useEffect(() => {
    if (!isOpen || !initialSubscriptionId || subscriptions.length === 0) {
      return;
    }

    const subscription = subscriptions.find(
      (item) => String(item.id) === String(initialSubscriptionId),
    );

    if (!subscription) return;

    if (String(subscription.status || "").toUpperCase() !== "ACTIVE") {
      setValidationError("This subscription is not active.");
      return;
    }

    const linkedAccountId =
      subscription.account?.id ??
      subscription.accountId ??
      accounts[0]?.id ??
      "";

    setForm((previous) => ({
      ...INITIAL,
      transaction_type: "SUBSCRIPTION",
      category: "BILLPAYMENT",
      subscription_id: String(subscription.id),
      amount: String(subscription.amount ?? ""),
      from_account_id: String(linkedAccountId),
      note: previous.note,
    }));

    setValidationError("");
  }, [isOpen, initialSubscriptionId, subscriptions, accounts]);
  if (!isOpen) return null;

  const showFrom =
    form.transaction_type === "EXPENSE" ||
    form.transaction_type === "TRANSFER" ||
    form.transaction_type === "SUBSCRIPTION";

  const showTo =
    form.transaction_type === "INCOME" || form.transaction_type === "TRANSFER";

  const selectedType = TYPES.find(
    (type) => type.value === form.transaction_type,
  );

  const activeSubscriptions = subscriptions.filter(
    (subscription) =>
      String(subscription.status || "").toUpperCase() === "ACTIVE",
  );

  const selectedSubscription = activeSubscriptions.find(
    (subscription) => String(subscription.id) === String(form.subscription_id),
  );

  const selectedFromAccount = findAccount(accounts, form.from_account_id);

  const selectedToAccount = findAccount(accounts, form.to_account_id);

  const amountAccount = showFrom ? selectedFromAccount : selectedToAccount;

  const selectedCurrency = amountAccount
    ? getAccountCurrency(amountAccount)
    : "";

  const fromCurrency = selectedFromAccount
    ? getAccountCurrency(selectedFromAccount)
    : "";

  const toCurrency = selectedToAccount
    ? getAccountCurrency(selectedToAccount)
    : "";

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "from_account_id" || name === "to_account_id"
        ? { amount: "" }
        : {}),
    }));
  };

  const handleType = (typeValue) => {
    const nextSubscriptionId =
      typeValue === "SUBSCRIPTION"
        ? form.subscription_id || String(activeSubscriptions[0]?.id || "")
        : "";
    const nextSubscription = activeSubscriptions.find(
      (subscription) => String(subscription.id) === nextSubscriptionId,
    );

    setForm((previous) => ({
      ...previous,
      transaction_type: typeValue,
      category:
        typeValue === "SUBSCRIPTION" ? "BILLPAYMENT" : previous.category,
      subscription_id: nextSubscriptionId,
      amount:
        typeValue === "SUBSCRIPTION" && nextSubscription
          ? String(nextSubscription.amount ?? "")
          : previous.amount,
      from_account_id:
        typeValue === "INCOME"
          ? ""
          : previous.from_account_id || String(accounts[0]?.id || ""),
      to_account_id:
        typeValue === "INCOME"
          ? previous.to_account_id || String(accounts[0]?.id || "")
          : typeValue === "TRANSFER"
            ? previous.to_account_id ||
              String(accounts[1]?.id || accounts[0]?.id || "")
            : "",
    }));
  };

  const handleSubscriptionChange = (event) => {
    const subscriptionId = event.target.value;

    const subscription = activeSubscriptions.find(
      (item) => String(item.id) === String(subscriptionId),
    );

    setForm((previous) => ({
      ...previous,
      subscription_id: subscriptionId,
      amount: subscription ? String(subscription.amount ?? "") : "",
      category: "BILLPAYMENT",
      from_account_id: subscription
        ? String(
            subscription.account?.id ??
              subscription.accountId ??
              previous.from_account_id,
          )
        : previous.from_account_id,
    }));
  };

  const handleReset = () => {
    setValidationError("");
    setForm({
      ...INITIAL,
      from_account_id: String(accounts[0]?.id || ""),
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidationError("");

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setValidationError("Please enter a valid transaction amount.");
      return;
    }

    if (
      (showFrom && !form.from_account_id) ||
      (showTo && !form.to_account_id)
    ) {
      setValidationError("Please select the required financial account.");
      return;
    }

    if (
      form.transaction_type === "TRANSFER" &&
      form.from_account_id === form.to_account_id
    ) {
      setValidationError("A transfer must use two different accounts.");
      return;
    }

    if (form.transaction_type === "TRANSFER") {
      const fromAccount = findAccount(accounts, form.from_account_id);

      const toAccount = findAccount(accounts, form.to_account_id);

      if (
        !fromAccount ||
        !toAccount ||
        getAccountCurrency(fromAccount) !== getAccountCurrency(toAccount)
      ) {
        setValidationError(
          "Transfers between different currencies are not supported. Please select accounts with the same currency.",
        );
        return;
      }
    }

    if (form.transaction_type === "SUBSCRIPTION") {
      if (activeSubscriptions.length === 0) {
        setValidationError(
          "You need an active subscription before recording this payment.",
        );
        return;
      }
      if (!selectedSubscription) {
        setValidationError("Please select one of your active subscriptions.");
        return;
      }
      const subscriptionAccountId =
  selectedSubscription.account?.id ??
  selectedSubscription.accountId ??
  selectedSubscription.account ??
  "";

const subscriptionAccount =
  findAccount(accounts, subscriptionAccountId) ||
  (typeof selectedSubscription.account === "object"
    ? selectedSubscription.account
    : null);

const selectedAccount = findAccount(
  accounts,
  form.from_account_id,
);

if (!subscriptionAccount || !selectedAccount) {
  setValidationError(
    "Unable to verify the subscription account currency. Please check your accounts.",
  );
  return;
}

const subscriptionCurrency = getAccountCurrency(subscriptionAccount);
const selectedCurrency = getAccountCurrency(selectedAccount);

if (subscriptionCurrency !== selectedCurrency) {
  setValidationError(
    `Currency mismatch. This subscription uses ${subscriptionCurrency}, but the selected account uses ${selectedCurrency}. Please select an account with the same currency.`,
  );
  return;
}
    }

    const record = {
      transaction_type: form.transaction_type,

      category: form.transaction_type === "TRANSFER" ? null : form.category,

      from_account: showFrom ? { id: Number(form.from_account_id) } : null,

      to_account: showTo ? { id: Number(form.to_account_id) } : null,

      amount,

      note: form.note.trim(),

      transactionDate: new Date().toLocaleDateString("en-CA"),

      ...(form.transaction_type === "SUBSCRIPTION" && {
        subscription: {
          id: Number(selectedSubscription.id),
        },
      }),
    };

    console.log("Transaction request payload:", record);

    try {
      const saved = await onAddTransaction?.(record);
      if (saved !== false) handleReset();
    } catch (error) {
      setValidationError(
        typeof error === "string" ? error : "Unable to save this transaction.",
      );
    }
  };

  return (
    <div className="bb-add-card mb-4">
      {/* HEADER */}
      <div className="bb-add-header">
        <div className="bb-add-heading">
          <div className="bb-add-icon" aria-hidden="true">
            ✦
          </div>

          <div className="bb-add-heading-copy">
            <span className="bb-add-eyebrow">TRANSACTION MANAGEMENT</span>

            <h5 className="bb-add-title">Create New Transaction</h5>

            <p className="bb-add-subtitle">
              Add and organize your financial activity
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="bb-add-close"
          title="Close"
          aria-label="Close transaction form"
        >
          ×
        </button>
      </div>

      {accountError && (
        <div className="bb-pf-feedback bb-pf-feedback-error mx-4 mt-3">
          {typeof accountError === "string"
            ? accountError
            : "Unable to load accounts."}
        </div>
      )}
      {!accountLoading && accounts.length === 0 && (
        <div className="bb-pf-feedback bb-pf-feedback-error mx-4 mt-3">
          Create a financial account before adding a transaction.
        </div>
      )}
      <form onSubmit={handleSubmit}>
        {/* TRANSACTION TYPE */}
        <section className="bb-add-section">
          <div className="bb-add-section-heading">
            <span className="bb-add-step">01</span>

            <div>
              <h6>Transaction Type</h6>
              <p>Choose the type of transaction</p>
            </div>
          </div>

          <div className="bb-type-grid">
            {TYPES.map((type) => {
              const isActive = form.transaction_type === type.value;

              return (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => handleType(type.value)}
                  className={`bb-type-option ${
                    isActive ? "active" : ""
                  } bb-type-${type.color}`}
                  aria-pressed={isActive}
                >
                  <span className="bb-type-icon" aria-hidden="true">
                    {type.icon}
                  </span>

                  <span className="bb-type-label">{type.label}</span>

                  <span className="bb-type-check" aria-hidden="true">
                    ✓
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* AMOUNT */}
        <section className="bb-amount-section">
          <div className="bb-add-section-heading">
            <span className="bb-add-step">02</span>

            <div>
              <h6>Transaction Amount</h6>
              <p>
                {selectedCurrency
                  ? `Enter the amount in ${selectedCurrency}`
                  : "Select an account to determine the transaction currency"}
              </p>
            </div>
          </div>

          <div className="bb-amount-input-wrap">
            <div className="bb-amount-currency">
              <span>{selectedCurrency || "---"}</span>
              <small>{amountAccount?.currency || "ACCOUNT CURRENCY"}</small>
            </div>

            <input
              id="bb-transaction-amount"
              type="number"
              name="amount"
              min="1"
              step="any"
              value={form.amount}
              onChange={handleChange}
              placeholder="0.00"
              className="bb-amount-input"
              aria-label={`Transaction amount in ${selectedCurrency || "account currency"}`}
              required
            />

            <span
              className={`bb-amount-type bb-amount-${selectedType?.color || "expense"}`}
            >
              {selectedType?.label}
            </span>
          </div>
          {form.transaction_type === "TRANSFER" &&
            selectedFromAccount &&
            selectedToAccount && (
              <div className="mt-2 small text-muted">
                Transfer currency: {fromCurrency}
                {fromCurrency === toCurrency
                  ? " — currencies match"
                  : " — currencies do not match"}
              </div>
            )}
        </section>

        {/* DETAILS */}
        <section className="bb-add-section">
          <div className="bb-add-section-heading">
            <span className="bb-add-step">03</span>

            <div>
              <h6>Transaction Details</h6>
              <p>Provide additional transaction information</p>
            </div>
          </div>

          {validationError && (
            <div
              className="bb-pf-feedback bb-pf-feedback-error mb-3"
              role="alert"
            >
              {validationError}
            </div>
          )}

          {form.transaction_type === "SUBSCRIPTION" && (
            <div className="mb-3">
              <label
                htmlFor="bb-transaction-subscription"
                className="bb-add-label"
              >
                <span>Active Subscription</span>
                <span className="bb-label-required">REQUIRED</span>
              </label>

              <select
                id="bb-transaction-subscription"
                name="subscription_id"
                value={form.subscription_id}
                onChange={handleSubscriptionChange}
                className="form-select bb-select bb-add-field"
                disabled={
                  subscriptionLoading || activeSubscriptions.length === 0
                }
                required
              >
                <option value="">
                  {subscriptionLoading
                    ? "Loading active subscriptions..."
                    : "Select an active subscription"}
                </option>
                {activeSubscriptions.map((subscription) => (
                  <option key={subscription.id} value={subscription.id}>
                    {subscription.name} —{" "}
                    {formatMoney(
                      subscription.amount,
                      getAccountCurrency(
                        findAccount(
                          accounts,
                          subscription.account?.id ?? subscription.accountId,
                        ),
                      ),
                    )}
                  </option>
                ))}
              </select>

              {subscriptionError && (
                <div className="fr-subtag text-danger mt-2">
                  {typeof subscriptionError === "string"
                    ? subscriptionError
                    : "Unable to load subscriptions."}
                </div>
              )}

              {!subscriptionLoading && activeSubscriptions.length === 0 && (
                <div className="fr-subtag mt-2">
                  No active subscriptions found. Add or reactivate a
                  subscription first.
                </div>
              )}

              {selectedSubscription && (
                <div className="fr-subtag mt-2">
                  Recurring amount:{" "}
                  <strong>
                    {formatMoney(
                      selectedSubscription.amount,
                      getAccountCurrency(
                        findAccount(
                          accounts,
                          selectedSubscription.account?.id ??
                            selectedSubscription.account.id,
                        ),
                      ),
                    )}
                  </strong>
                  {selectedSubscription.nextPaymentDate
                    ? ` · Next payment: ${selectedSubscription.nextPaymentDate}`
                    : ""}
                </div>
              )}
            </div>
          )}

          <div className="row g-3">
            {/* CATEGORY */}
            <div className="col-12 col-sm-6">
              <label htmlFor="bb-transaction-category" className="bb-add-label">
                <span>Category</span>
                <span className="bb-label-required">REQUIRED</span>
              </label>

              <select
                id="bb-transaction-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                className="form-select bb-select bb-add-field"
                required={form.transaction_type !== "TRANSFER"}
              >
                {CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            {/* FROM ACCOUNT */}
            {showFrom && (
              <div className="col-12 col-sm-6">
                <label htmlFor="bb-from-account" className="bb-add-label">
                  <span>From Account</span>
                  <span className="bb-label-required">REQUIRED</span>
                </label>

                <select
                  id="bb-from-account"
                  name="from_account_id"
                  value={form.from_account_id}
                  onChange={handleChange}
                  className="form-select bb-select bb-add-field"
                  required
                >
                  <option value="">
                    {accountLoading ? "Loading accounts..." : "Select account"}
                  </option>

   {accounts.map((account) => (
  <option key={account.id} value={account.id}>
    {account.accname} ({getAccountCurrency(account)})
  </option>
))}
                </select>
              </div>
            )}

            {/* TO ACCOUNT */}
            {showTo && (
              <div className="col-12 col-sm-6">
                <label htmlFor="bb-to-account" className="bb-add-label">
                  <span>To Account</span>
                  <span className="bb-label-required">REQUIRED</span>
                </label>

                <select
                  id="bb-to-account"
                  name="to_account_id"
                  value={form.to_account_id}
                  onChange={handleChange}
                  className="form-select bb-select bb-add-field"
                  required
                >
                  <option value="">
                    {accountLoading ? "Loading accounts..." : "Select account"}
                  </option>

                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.accname} ({getAccountCurrency(account)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* NOTE */}
            <div className="col-12">
              <label htmlFor="bb-transaction-note" className="bb-add-label">
                <span>Note</span>
                <span className="bb-label-optional">OPTIONAL</span>
              </label>

              <div className="bb-note-wrap">
                <span className="bb-note-icon" aria-hidden="true">
                  ✎
                </span>

                <input
                  id="bb-transaction-note"
                  type="text"
                  name="note"
                  value={form.note}
                  onChange={handleChange}
                  placeholder="Add a short description about this transaction..."
                  className="form-control bb-input bb-note-input"
                />
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER ACTIONS */}
        <div className="bb-add-footer">
          <div className="bb-add-footer-note">
            <span className="bb-secure-icon" aria-hidden="true">
              ◆
            </span>

            <span>Your financial record will be saved securely.</span>
          </div>

          <div className="bb-add-actions">
            <button
              type="button"
              onClick={handleReset}
              className="bb-reset-btn"
            >
              <span aria-hidden="true">↺</span>
              Reset
            </button>

            <button
              type="submit"
              className="bb-submit-btn"
              disabled={
                transactionLoading ||
                accountLoading ||
                accounts.length === 0 ||
                (form.transaction_type === "SUBSCRIPTION" &&
                  (subscriptionLoading || !selectedSubscription))
              }
            >
              <span>
                {transactionLoading ? "Saving..." : "Save Transaction"}
              </span>
              <span className="bb-submit-arrow" aria-hidden="true">
                →
              </span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AddTransaction;
