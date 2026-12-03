
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchTransactions,
  addTransaction,
} from "../reducers/TransactionSlice";
import { fetchAccounts } from "../reducers/AccountSlice";
import { fetchSubscriptions } from "../reducers/SubscriptionSlice";
import {
  selectActiveSubscriptions,
  selectSubscriptionLoading,
  selectSubscriptionError,
} from "../selectors/subscriptionSelector";
import AddTransaction from "../components/transaction/AddTransaction";
import TransactionList from "../components/transaction/TransactionList";
import { useLocation } from "react-router-dom";

const getCurrency = (account) => {
  const currency =
    account?.currency?.code ||
    account?.currency?.currencyCode ||
    account?.currency_code ||
    account?.currency ||
    "MMK";

  return String(currency).toUpperCase();
};

const formatMoney = (value, currency) =>
  `${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ${currency}`;

const TransactionPage = () => {
  const dispatch = useDispatch();


const [selectedCurrency, setSelectedCurrency] = useState("MMK");


  const transactions = useSelector(
    (state) => state.transactions.items || []
  );
  const transactionLoading = useSelector(
    (state) => state.transactions.loading
  );
  const transactionError = useSelector(
    (state) => state.transactions.error
  );

  const accounts = useSelector((state) => state.accounts.items || []);
  const accountLoading = useSelector((state) => state.accounts.loading);
  const accountError = useSelector((state) => state.accounts.error);
const availableCurrencies = useMemo(
  () =>
    [...new Set(
      accounts.map((account) =>
        String(
          account.currency?.code ||
          account.currency ||
          account.currency_code ||
          "MMK"
        ).toUpperCase()
      )
    )].sort(),
  [accounts]
);
 // Resolve account currency even if the transaction only contains account IDs.
  const getTransactionCurrency = (transaction) => {
    const type = transaction.transaction_type;

    const account =
      type === "INCOME"
        ? transaction.to_account
        : transaction.from_account || transaction.to_account;

    const accountId = account?.id;

    const matchedAccount =
      accounts.find(
        (item) => String(item.id) === String(accountId)
      ) || account;

    return getCurrency(matchedAccount);
  };
useEffect(() => {
  if (
    availableCurrencies.length > 0 &&
    !availableCurrencies.includes(selectedCurrency)
  ) {
    setSelectedCurrency(availableCurrencies[0]);
  }
}, [availableCurrencies, selectedCurrency]);
  const activeSubscriptions = useSelector(selectActiveSubscriptions);
  const subscriptionLoading = useSelector(selectSubscriptionLoading);
  const subscriptionError = useSelector(selectSubscriptionError);

  const [isAddOpen, setIsAddOpen] = useState(false);

  const location = useLocation();
  const selectedSubscriptionId = location.state?.subscriptionId;

  useEffect(() => {
    dispatch(fetchTransactions());
    dispatch(fetchAccounts());
    dispatch(fetchSubscriptions());
  }, [dispatch]);

  useEffect(() => {
    if (selectedSubscriptionId) {
      setIsAddOpen(true);
    }
  }, [selectedSubscriptionId]);

 

  // Never combine different currencies in one total.
  const currencyTotals = useMemo(() => {
    const totals = {};

    transactions.forEach((item) => {
      const currency = getTransactionCurrency(item);

      if (!totals[currency]) {
        totals[currency] = {
          currency,
          income: 0,
          expense: 0,
          subscription: 0,
          transfer: 0,
          recordCount: 0,
        };
      }

      const group = totals[currency];
      const amount = Number(item.amount || 0);

      group.recordCount += 1;

      switch (item.transaction_type) {
        case "INCOME":
          group.income += amount;
          break;
        case "EXPENSE":
          group.expense += amount;
          break;
        case "SUBSCRIPTION":
          group.subscription += amount;
          break;
        case "TRANSFER":
          group.transfer += amount;
          break;
        default:
          break;
      }
    });

    return Object.values(totals)
      .map((group) => ({
        ...group,
        totalOutflow: group.expense + group.subscription,
        totalMovement:
          group.income +
          group.expense +
          group.subscription +
          group.transfer,
      }))
      .sort((a, b) => a.currency.localeCompare(b.currency));
  }, [transactions, accounts]);
const selectedTotals = currencyTotals.find(
  (totals) => totals.currency === selectedCurrency
);
  const handleAdd = async (item) => {
    try {
      await dispatch(addTransaction(item)).unwrap();
      setIsAddOpen(false);
      dispatch(fetchTransactions());
      return true;
    } catch (error) {
      return false;
    }
  };

  return (
    <div className="container-fluid bb-tx-wrap">
      <section className="bb-tx-hero mb-4">
        <div className="bb-tx-heading">
          <span className="bb-tx-eyebrow">
            BUDGETBEE / FINANCE OVERVIEW
          </span>

          <h1 className="bb-tx-title mb-2">Transactions</h1>

          <p className="bb-tx-description mb-0">
            Keep track of every income, expense, transfer and subscription.
            All amounts are grouped by account currency.
          </p>
        </div>

        <div className="bb-tx-hero-actions">
          <span className="bb-record-count">
            <span className="bb-status-dot" />
            {transactions.length} records
          </span>

          <button
            type="button"
            className="btn-gold bb-add-transaction-btn"
            onClick={() => setIsAddOpen((open) => !open)}
            aria-expanded={isAddOpen}
          >
            <span className="bb-btn-plus">
              {isAddOpen ? " ×" : "+"}
            </span>
            {isAddOpen ? "Close Transaction" : "Add Transaction"}
          </button>
        </div>
      </section>

      {transactionError && (
        <div
          className="bb-pf-feedback bb-pf-feedback-error"
          role="alert"
        >
          {typeof transactionError === "string"
            ? transactionError
            : "Unable to load transactions."}
        </div>
      )}

      <AddTransaction
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAddTransaction={handleAdd}
        accounts={accounts}
        subscriptions={activeSubscriptions}
        initialSubscriptionId={selectedSubscriptionId}
        accountLoading={accountLoading}
        accountError={accountError}
        subscriptionLoading={subscriptionLoading}
        subscriptionError={subscriptionError}
        transactionLoading={transactionLoading}
      />

     {/* CURRENCY-SPECIFIC SUMMARY CARDS */}
<section
  className="mb-4"
  aria-label="Transaction summary by currency"
>
  {currencyTotals.length === 0 ? (
    <div className="bb-panel p-4 text-center">
      No transaction totals available yet.
    </div>
  ) : (
    <>
      {/* Currency switcher */}
      <div className="bb-currency-switcher">
        <span className="bb-currency-switcher-label">
          Display currency
        </span>

        <div className="bb-currency-switcher-options">
          {availableCurrencies.map((currency) => (
            <button
              key={currency}
              type="button"
              className={`bb-currency-btn ${
                selectedCurrency === currency ? "active" : ""
              }`}
              onClick={() => setSelectedCurrency(currency)}
              aria-pressed={selectedCurrency === currency}
            >
              {currency}
            </button>
          ))}
        </div>
      </div>

      {/* Selected currency overview */}
      {selectedTotals ? (
        <div className="mb-4">
          <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
            

            
          </div>

          <div className="row g-3 bb-tx-kpi-row">
            {/* Total Transaction */}
            <div className="col-12 col-md-6 col-xl-4">
              <article className="bb-kpi-box bb-kpi-gold-card h-100">
                <div className="bb-kpi-topline bb-kpi-topline-gold" />

                <div className="bb-kpi-heading">
                  <span className="bb-kpi-icon bb-kpi-icon-gold">
                    ↗
                  </span>

                  <span className="bb-meta-tag">
                    Total Transaction
                  </span>

                  <span className="bb-kpi-chip">
                    {selectedTotals.currency}
                  </span>
                </div>

                <div className="bb-kpi-num bb-kpi-num-gold">
                  {formatMoney(
                    selectedTotals.totalMovement,
                    selectedTotals.currency
                  )}
                </div>

                <p className="bb-kpi-foot mb-0">
                  Includes income, outflow and transfers
                </p>
              </article>
            </div>

            {/* Total Income */}
            <div className="col-12 col-md-6 col-xl-4">
              <article className="bb-kpi-box h-100">
                <div className="bb-kpi-topline bb-kpi-topline-income" />

                <div className="bb-kpi-heading">
                  <span className="bb-kpi-icon bb-kpi-icon-income">
                    ＋
                  </span>

                  <span className="bb-meta-tag">
                    Total Income
                  </span>

                  <span className="bb-kpi-chip bb-kpi-chip-income">
                    {selectedTotals.currency}
                  </span>
                </div>

                <div className="bb-kpi-num bb-amt-in">
                  +{formatMoney(
                    selectedTotals.income,
                    selectedTotals.currency
                  )}
                </div>

                <p className="bb-kpi-foot mb-0">
                  Money received into your accounts
                </p>
              </article>
            </div>

            {/* Total Expenses */}
            <div className="col-12 col-md-6 col-xl-4">
              <article className="bb-kpi-box h-100">
                <div className="bb-kpi-topline bb-kpi-topline-expense" />

                <div className="bb-kpi-heading">
                  <span className="bb-kpi-icon bb-kpi-icon-expense">
                    −
                  </span>

                  <span className="bb-meta-tag">
                    Total Expenses
                  </span>

                  <span className="bb-kpi-chip bb-kpi-chip-expense">
                    {selectedTotals.currency}
                  </span>
                </div>

                <div className="bb-kpi-num bb-amt-out">
                  -{formatMoney(
                    selectedTotals.totalOutflow,
                    selectedTotals.currency
                  )}
                </div>

                <p className="bb-kpi-foot mb-0">
                  Expenses and subscriptions
                </p>
              </article>
            </div>
          </div>
        </div>
      ) : (
        <div className="bb-panel p-4 text-center">
          No transactions available in {selectedCurrency}.
        </div>
      )}
    </>
  )}
</section>

      {transactionLoading && transactions.length === 0 ? (
        <div className="bb-panel p-4 text-center">
          Loading transactions...
        </div>
      ) : (
        <TransactionList
          transactions={transactions}
          accounts={accounts}
        />
      )}
    </div>
  );
};

export default TransactionPage;
