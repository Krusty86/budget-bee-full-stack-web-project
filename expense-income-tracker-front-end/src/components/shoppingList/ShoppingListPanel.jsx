
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import "../../assets/css/shoppingList.css";

import {
  addTask,
  deleteTask,
  editTask,
  fetchTasks,
  setTaskStatus,
} from "../../reducers/TaskListSlice";

import { addTransaction } from "../../reducers/TransactionSlice";
import { fetchAccounts } from "../../reducers/AccountSlice";

import {
  selectTaskListLoading,
  selectTaskLists,
  selectTasksByListId,
} from "../../selectors/taskListSelector";

const STORAGE_KEY = "bb_shopping_meta_v1";

const loadMeta = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
};

// Get today's date in the user's local timezone.
const getLocalDate = () => {
  const now = new Date();
  return new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
  )
    .toISOString()
    .slice(0, 10);
};

const getErrorMessage = (error) => {
  if (typeof error === "string") return error;

  return (
    error?.msg ||
    error?.message ||
    "Something went wrong. Please try again."
  );
};

const ShoppingListPanel = () => {
  const dispatch = useDispatch();

  // Task Lists
  const taskLists = useSelector(selectTaskLists) || [];
  const loading = useSelector(selectTaskListLoading);

  // Financial Accounts
  const accounts = useSelector(
    (state) => state.accounts?.items || []
  );

  const accountLoading = useSelector(
    (state) => state.accounts?.loading || false
  );

  const [selectedListId, setSelectedListId] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState("");

  const activeListId =
    selectedListId || taskLists[0]?.id || null;

  const tasks = useSelector((state) =>
    activeListId
      ? selectTasksByListId(state, activeListId)
      : []
  );

  // Shopping form
  const [name, setName] = useState("");
  const [estPrice, setEstPrice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  // Local shopping metadata
  const [metaMap, setMetaMap] = useState(loadMeta);

  // Actual price editing
  const [editingId, setEditingId] = useState(null);
  const [draftActual, setDraftActual] = useState("");

  // Transaction processing
  const [processingIds, setProcessingIds] = useState([]);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  // Feedback
  const [transactionFeedback, setTransactionFeedback] =
    useState(null);

  const transactionBusy =
    bulkProcessing || processingIds.length > 0;

  // ==========================================
  // INITIAL DATA
  // ==========================================

  useEffect(() => {
    dispatch(fetchAccounts());
  }, [dispatch]);

  useEffect(() => {
    if (taskLists.length > 0 && !selectedListId) {
      setSelectedListId(taskLists[0].id);
    }
  }, [taskLists, selectedListId]);

  useEffect(() => {
    if (activeListId) {
      dispatch(fetchTasks(activeListId));
    }
  }, [dispatch, activeListId]);

  // Automatically select the first financial account.
  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(String(accounts[0].id));
    }
  }, [accounts, selectedAccountId]);

  // Save shopping metadata
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(metaMap)
      );
    } catch {}
  }, [metaMap]);

  // ==========================================
  // SHOPPING LIST OPERATIONS
  // ==========================================

  const handleAddItem = (e) => {
    e.preventDefault();

    if (!name.trim() || !activeListId) return;

    dispatch(
      addTask({
        taskListId: activeListId,
        task: {
          name: name.trim(),
          status: false,
          price: Number(estPrice || 0),
        },
      })
    );

    setName("");
    setEstPrice("");
  };

  const handleCheckToggle = (item) => {
    dispatch(
      setTaskStatus({
        taskId: item.id,
        status: !item.status,
      })
    );
  };

  // ==========================================
  // UPDATE ACTUAL PRICE
  // ==========================================

  const saveActualPrice = (item) => {
    if (
      draftActual.trim() === "" ||
      !Number.isFinite(Number(draftActual)) ||
      Number(draftActual) < 0
    ) {
      setTransactionFeedback({
        type: "error",
        text: "Please enter a valid actual price.",
      });
      return;
    }

    const updatedPrice = Number(draftActual);

    setMetaMap((prev) => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        estimatedPrice:
          prev[item.id]?.estimatedPrice ?? item.price,
        actualPrice: updatedPrice,
        synced: false,
        updatedAt: new Date().toISOString(),
      },
    }));

    dispatch(
      editTask({
        taskId: item.id,
        task: {
          name: item.name,
          status: item.status,
          price: updatedPrice,
        },
      })
    );

    setEditingId(null);
    setDraftActual("");

    setTransactionFeedback({
      type: "success",
      text: `Actual price updated for ${item.name}.`,
    });
  };

  // ==========================================
  // TRANSACTION PAYLOAD
  // ==========================================

  const createTransactionPayload = (item) => {
    const meta = metaMap[item.id] || {};

    const actualPrice = Number(
      meta.actualPrice ?? item.price ?? 0
    );

    return {
      transaction_type: "EXPENSE",
      category: "GROCERIES",
      amount: actualPrice,
      transactionDate: getLocalDate(),
      note: item.name,
      from_account: {
        id: Number(selectedAccountId),
      },
    };
  };

  // ==========================================
  // MARK SHOPPING ITEM AS SYNCED
  // ==========================================

  const markAsSynced = (item, transaction) => {
    setMetaMap((prev) => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        estimatedPrice:
          prev[item.id]?.estimatedPrice ?? item.price,
        actualPrice: Number(
          prev[item.id]?.actualPrice ?? item.price ?? 0
        ),
        synced: true,
        syncedAt: new Date().toISOString(),
        transactionId: transaction?.id ?? null,
      },
    }));
  };

  // ==========================================
  // ADD SINGLE ITEM TO TRANSACTION
  // ==========================================

  const handleAddToTransaction = async (item) => {
    if (!selectedAccountId) {
      setTransactionFeedback({
        type: "error",
        text: "Please select a financial account first.",
      });
      return;
    }

    const payload = createTransactionPayload(item);

    if (
      !Number.isFinite(payload.amount) ||
      payload.amount <= 0
    ) {
      setTransactionFeedback({
        type: "error",
        text: `Please enter a valid actual price for ${item.name}.`,
      });
      return;
    }

    setProcessingIds((prev) => [...prev, item.id]);
    setTransactionFeedback(null);

    try {
      // Use existing transaction API.
      const createdTransaction = await dispatch(
        addTransaction(payload)
      ).unwrap();

      // Only mark synced after successful API response.
      markAsSynced(item, createdTransaction);

      setTransactionFeedback({
        type: "success",
        text: `${item.name} successfully added to Transactions.`,
      });
    } catch (error) {
      setTransactionFeedback({
        type: "error",
        text: `Failed to add ${item.name}: ${getErrorMessage(error)}`,
      });
    } finally {
      setProcessingIds((prev) =>
        prev.filter((id) => id !== item.id)
      );
    }
  };

  // ==========================================
  // ADD ALL CHECKED ITEMS TO TRANSACTIONS
  // ==========================================

  const handleBulkAddToTransactions = async () => {
    if (!selectedAccountId) {
      setTransactionFeedback({
        type: "error",
        text: "Please select a financial account first.",
      });
      return;
    }

    // Use the entire selected task list, not just
    // the currently visible search/filter results.
    // Only checked and unsynced items are included.
    const eligibleItems = tasks.filter(
      (item) =>
        Boolean(item.status) &&
        !metaMap[item.id]?.synced
    );

    if (eligibleItems.length === 0) {
      setTransactionFeedback({
        type: "error",
        text: "There are no new completed items to add.",
      });
      return;
    }

    setBulkProcessing(true);
    setTransactionFeedback(null);

    let successCount = 0;
    const failures = [];

    try {
      // Sequential requests prevent simultaneous
      // account balance updates from this bulk action.
      for (const item of eligibleItems) {
        const payload = createTransactionPayload(item);

        if (
          !Number.isFinite(payload.amount) ||
          payload.amount <= 0
        ) {
          failures.push(
            `${item.name}: Actual price must be greater than zero.`
          );
          continue;
        }

        try {
          const createdTransaction = await dispatch(
            addTransaction(payload)
          ).unwrap();

          markAsSynced(item, createdTransaction);
          successCount++;
        } catch (error) {
          failures.push(
            `${item.name}: ${getErrorMessage(error)}`
          );
        }
      }

      if (failures.length === 0) {
        setTransactionFeedback({
          type: "success",
          text: `Successfully created ${successCount} expense transaction(s).`,
        });
      } else {
        setTransactionFeedback({
          type: "error",
          text:
            `Created ${successCount} of ${eligibleItems.length} transactions. ` +
            `Failed: ${failures.slice(0, 3).join(" | ")}` +
            (failures.length > 3
              ? ` | And ${failures.length - 3} more failure(s).`
              : ""),
        });
      }
    } finally {
      setBulkProcessing(false);
    }
  };

  // ==========================================
  // FILTERS
  // ==========================================

  const filteredTasks = tasks.filter((t) => {
    const matchSearch = t.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    if (!matchSearch) return false;

    if (filter === "PENDING") return !t.status;

    if (filter === "CHECKED") return Boolean(t.status);

    return true;
  });

  const bulkEligibleCount = tasks.filter(
    (item) =>
      Boolean(item.status) &&
      !metaMap[item.id]?.synced
  ).length;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="sl-panel">

      {/* HEADER */}
      <div className="sl-panel-head">
        <div>
          <span className="sl-eyebrow">
            CHECKLIST & COST
          </span>

          <h4 className="sl-panel-title">
            Shopping Checklist
          </h4>

          <p className="sl-panel-sub">
            Check items as you shop, adjust actual prices,
            and send expenses directly to Transactions.
          </p>
        </div>

        <div className="sl-header-controls">

          {/* TASK LIST SELECTOR */}
          <div className="sl-list-picker-box">
            <span className="sl-list-picker-label">
              Task List
            </span>

            <div className="sl-list-picker-wrap">
              <select
                className="sl-select-featured"
                value={activeListId || ""}
                onChange={(e) =>
                  setSelectedListId(Number(e.target.value))
                }
              >
                {taskLists.length === 0 ? (
                  <option value="">
                    No Task List
                  </option>
                ) : (
                  taskLists.map((list) => (
                    <option
                      key={list.id}
                      value={list.id}
                    >
                      {list.name}
                    </option>
                  ))
                )}
              </select>

              <span className="sl-select-chevron">
                ▾
              </span>
            </div>
          </div>

          {/* FINANCIAL ACCOUNT SELECTOR */}
          <div className="sl-account-picker-box">
            <span className="sl-list-picker-label">
              Financial Account
            </span>

            <div className="sl-list-picker-wrap">
              <select
                className="sl-select-featured"
                value={selectedAccountId}
                onChange={(e) =>
                  setSelectedAccountId(e.target.value)
                }
                disabled={accountLoading || transactionBusy}
              >
                <option value="">
                  {accountLoading
                    ? "Loading accounts..."
                    : "Select Account"}
                </option>

                {accounts.map((account) => (
                  <option
                    key={account.id}
                    value={account.id}
                  >
                    {account.accname ||
                      account.name ||
                      `Account #${account.id}`}
                  </option>
                ))}
              </select>

              <span className="sl-select-chevron">
                ▾
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* ADD SHOPPING ITEM */}
      <form
        className="sl-add-row"
        onSubmit={handleAddItem}
      >
        <input
          type="text"
          className="sl-input"
          placeholder="Item name (e.g. Rice 5kg, Coffee)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={!activeListId}
        />

        <input
          type="number"
          min="0"
          className="sl-input"
          placeholder="Estimated price (MMK)"
          value={estPrice}
          onChange={(e) => setEstPrice(e.target.value)}
          disabled={!activeListId}
        />

        <button
          type="submit"
          className="btn-gold sl-add-btn"
          disabled={!activeListId || !name.trim()}
        >
          + Add Item
        </button>
      </form>

      {/* FILTERS AND BULK TRANSACTION BUTTON */}
      <div className="sl-filter-bar">

        <div className="sl-pills">
          {[
            { key: "ALL", label: "All" },
            { key: "PENDING", label: "Pending" },
            { key: "CHECKED", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`sl-pill ${
                filter === tab.key ? "is-active" : ""
              }`}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="sl-filter-tools">

          <input
            type="text"
            className="sl-input sl-search-box"
            placeholder="Search items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button
            type="button"
            className="btn-gold sl-bulk-btn"
            onClick={handleBulkAddToTransactions}
            disabled={
              !selectedAccountId ||
              bulkEligibleCount === 0 ||
              transactionBusy
            }
          >
            {bulkProcessing
              ? "Adding Transactions..."
              : `Add All Checked (${bulkEligibleCount})`}
          </button>

        </div>
      </div>

      {/* TRANSACTION FEEDBACK */}
      {transactionFeedback && (
        <div
          className={`sl-feedback ${
            transactionFeedback.type === "success"
              ? "sl-feedback-success"
              : "sl-feedback-error"
          }`}
        >
          {transactionFeedback.text}
        </div>
      )}

      {/* ACCOUNT WARNING */}
      {!accountLoading && accounts.length === 0 && (
        <div className="sl-feedback sl-feedback-error">
          No financial accounts found. Please create a
          financial account before adding shopping expenses.
        </div>
      )}

      {/* SHOPPING ITEMS */}
      {loading && tasks.length === 0 ? (
        <div className="sl-empty">
          Loading items...
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="sl-empty">
          No shopping items yet. Add an item above to
          get started.
        </div>
      ) : (
        <div className="sl-list">

          {filteredTasks.map((item) => {
            const meta = metaMap[item.id] || {};

            const estimated =
              meta.estimatedPrice ?? item.price ?? 0;

            const actual =
              meta.actualPrice ?? item.price ?? 0;

            const isSynced = Boolean(meta.synced);

            const isProcessing =
              processingIds.includes(item.id);

            const canAddTransaction =
              Number(actual) > 0 &&
              Boolean(selectedAccountId) &&
              Boolean(item.status);

            return (
              <div
                key={item.id}
                className={`sl-item ${
                  item.status ? "is-checked" : ""
                }`}
              >

                {/* ITEM DETAILS */}
                <div className="sl-item-main">

                  <button
                    type="button"
                    className={`sl-check-btn ${
                      item.status ? "is-done" : ""
                    }`}
                    onClick={() => handleCheckToggle(item)}
                    disabled={transactionBusy}
                  >
                    {item.status ? "✓" : ""}
                  </button>

                  <div className="sl-item-info">

                    <div
                      className={`sl-item-title ${
                        item.status ? "is-done" : ""
                      }`}
                    >
                      {item.name}
                    </div>

                    <div className="sl-item-tags">

                      <span className="sl-tag-est">
                        Est:{" "}
                        {Number(estimated).toLocaleString()} MMK
                      </span>

                      <span className="sl-tag-act">
                        Actual:{" "}
                        {Number(actual).toLocaleString()} MMK
                      </span>

                      {isSynced && (
                        <span className="sl-tag-sync">
                          Synced
                        </span>
                      )}

                    </div>
                  </div>
                </div>

                {/* ITEM ACTIONS */}
                <div className="sl-item-ops">

                  {editingId === item.id ? (
                    <>
                      <input
                        type="number"
                        min="0"
                        className="sl-inline-num"
                        value={draftActual}
                        onChange={(e) =>
                          setDraftActual(e.target.value)
                        }
                      />

                      <button
                        type="button"
                        className="sl-act-btn sl-act-gold"
                        onClick={() =>
                          saveActualPrice(item)
                        }
                      >
                        Save
                      </button>

                      <button
                        type="button"
                        className="sl-act-btn"
                        onClick={() => {
                          setEditingId(null);
                          setDraftActual("");
                        }}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="sl-act-btn"
                        onClick={() => {
                          setEditingId(item.id);
                          setDraftActual(String(actual));
                        }}
                        disabled={transactionBusy}
                      >
                        Edit Price
                      </button>

                      <button
                        type="button"
                        className="sl-act-btn sl-act-gold"
                        disabled={
                          !canAddTransaction ||
                          transactionBusy
                        }
                        onClick={() =>
                          handleAddToTransaction(item)
                        }
                      >
                        {isProcessing
                          ? "Adding..."
                          : isSynced
                          ? "Re-sync Tx"
                          : "Add Transaction"}
                      </button>

                      <button
                        type="button"
                        className="sl-act-btn sl-act-del"
                        onClick={() =>
                          dispatch(deleteTask(item.id))
                        }
                        disabled={transactionBusy}
                      >
                        Delete
                      </button>
                    </>
                  )}

                </div>
              </div>
            );
          })}

        </div>
      )}

    </div>
  );
};

export default ShoppingListPanel;
