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

const ShoppingListPanel = () => {
  const dispatch = useDispatch();
  const taskLists = useSelector(selectTaskLists) || [];
  const loading = useSelector(selectTaskListLoading);

  const [selectedListId, setSelectedListId] = useState("");
  const activeListId = selectedListId || taskLists[0]?.id || null;

  const tasks = useSelector((state) =>
    activeListId ? selectTasksByListId(state, activeListId) : []
  );

  const [name, setName] = useState("");
  const [estPrice, setEstPrice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [metaMap, setMetaMap] = useState(loadMeta);

  const [editingId, setEditingId] = useState(null);
  const [draftActual, setDraftActual] = useState("");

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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(metaMap));
    } catch {}
  }, [metaMap]);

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
    dispatch(setTaskStatus({ taskId: item.id, status: !item.status }));
  };

  const saveActualPrice = (item) => {
    const updatedPrice = Number(draftActual);
    setMetaMap((prev) => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        estimatedPrice: item.price,
        actualPrice: updatedPrice,
        synced: false,
        updatedAt: new Date().toISOString(),
      },
    }));

    dispatch(
      editTask({
        taskId: item.id,
        task: { name: item.name, status: item.status, price: updatedPrice },
      })
    );
    setEditingId(null);
  };

  const pushToTransaction = (item) => {
    setMetaMap((prev) => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        synced: true,
        syncedAt: new Date().toISOString(),
      },
    }));
  };

  const filteredTasks = tasks.filter((t) => {
    const matchSearch = t.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    if (!matchSearch) return false;
    if (filter === "PENDING") return !t.status;
    if (filter === "CHECKED") return Boolean(t.status);
    return true;
  });

  return (
    <div className="sl-panel">
      <div className="sl-panel-head">
        <div>
          <span className="sl-eyebrow">CHECKLIST & COST</span>
          <h4 className="sl-panel-title">Shopping Checklist</h4>
          <p className="sl-panel-sub">
            Check items as you shop, adjust actual prices, and send to Transactions.
          </p>
        </div>

        <div className="sl-list-picker-box">
          <span className="sl-list-picker-label">Task List</span>
          <div className="sl-list-picker-wrap">
            <select
              className="sl-select-featured"
              value={activeListId || ""}
              onChange={(e) => setSelectedListId(Number(e.target.value))}
            >
              {taskLists.length === 0 ? (
                <option value="">No Task List</option>
              ) : (
                taskLists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))
              )}
            </select>
            <span className="sl-select-chevron">▾</span>
          </div>
        </div>
      </div>

      <form className="sl-add-row" onSubmit={handleAddItem}>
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
              className={`sl-pill ${filter === tab.key ? "is-active" : ""}`}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          className="sl-input sl-search-box"
          placeholder="Search items..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && tasks.length === 0 ? (
        <div className="sl-empty">Loading items...</div>
      ) : filteredTasks.length === 0 ? (
        <div className="sl-empty">
          No shopping items yet. Add an item above to get started.
        </div>
      ) : (
        <div className="sl-list">
          {filteredTasks.map((item) => {
            const meta = metaMap[item.id] || {};
            const actual = meta.actualPrice ?? item.price ?? 0;
            const isSynced = Boolean(meta.synced);

            return (
              <div
                key={item.id}
                className={`sl-item ${item.status ? "is-checked" : ""}`}
              >
                <div className="sl-item-main">
                  <button
                    type="button"
                    className={`sl-check-btn ${item.status ? "is-done" : ""}`}
                    onClick={() => handleCheckToggle(item)}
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
                        Est: {Number(item.price || 0).toLocaleString()} MMK
                      </span>
                      <span className="sl-tag-act">
                        Actual: {Number(actual).toLocaleString()} MMK
                      </span>
                      {isSynced && (
                        <span className="sl-tag-sync">Synced</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="sl-item-ops">
                  {editingId === item.id ? (
                    <>
                      <input
                        type="number"
                        className="sl-inline-num"
                        value={draftActual}
                        onChange={(e) => setDraftActual(e.target.value)}
                      />
                      <button
                        type="button"
                        className="sl-act-btn sl-act-gold"
                        onClick={() => saveActualPrice(item)}
                      >
                        Save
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
                      >
                        Edit Price
                      </button>

                      <button
                        type="button"
                        className="sl-act-btn sl-act-gold"
                        disabled={!item.status}
                        onClick={() => pushToTransaction(item)}
                      >
                        {isSynced ? "Re-sync Tx" : "To Transaction"}
                      </button>

                      <button
                        type="button"
                        className="sl-act-btn sl-act-del"
                        onClick={() => dispatch(deleteTask(item.id))}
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
