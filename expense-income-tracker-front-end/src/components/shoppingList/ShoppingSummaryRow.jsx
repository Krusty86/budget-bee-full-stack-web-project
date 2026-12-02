import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { addTaskList, fetchTaskLists } from "../../reducers/TaskListSlice";
import { selectTaskLists } from "../../selectors/taskListSelector";
import "../../assets/css/shoppingList.css";

const ShoppingSummaryRow = () => {
  const dispatch = useDispatch();
  const taskLists = useSelector(selectTaskLists) || [];

  const [showModal, setShowModal] = useState(false);
  const [listName, setListName] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    dispatch(fetchTaskLists());
  }, [dispatch]);

  const handleCreateList = (e) => {
    e.preventDefault();
    if (!listName.trim()) return;
    dispatch(
      addTaskList({
        name: listName.trim(),
        description: description.trim() || "Shopping List",
      })
    );
    setListName("");
    setDescription("");
    setShowModal(false);
  };

  return (
    <>
      <div className="sl-hero">
        <div className="sl-hero-left">
          <span className="sl-eyebrow">BUDGETBEE / SMART SHOPPING</span>
          <h3 className="sl-title">Shopping List Manager</h3>
          <p className="sl-subtitle">
            Estimate planned expenses, check bought items, update actual prices, and sync to transactions.
          </p>
        </div>

        <div className="sl-hero-actions">
          <span className="sl-pill-badge">
            <span className="sl-dot" />
            {taskLists.length} {taskLists.length === 1 ? "list" : "lists"}
          </span>

          <button
            type="button"
            className="btn-gold sl-hero-btn"
            onClick={() => setShowModal(true)}
          >
            + New List
          </button>
        </div>
      </div>

      {showModal && (
        <div className="sl-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="sl-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="sl-modal-head">
              <div>
                <span className="sl-eyebrow">NEW SHOPPING LIST</span>
                <h5 className="sl-panel-title">Create Shopping List</h5>
              </div>
              <button
                type="button"
                className="sl-close-btn"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateList} className="mt-3">
              <div className="mb-3">
                <label className="sl-field-label">List Name</label>
                <input
                  type="text"
                  className="sl-input"
                  placeholder="e.g. Weekly Grocery"
                  value={listName}
                  onChange={(e) => setListName(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="sl-field-label">Description (Optional)</label>
                <input
                  type="text"
                  className="sl-input"
                  placeholder="e.g. Market & household"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-gold">
                  Create List
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default ShoppingSummaryRow;