import { useSelector } from "react-redux";
import "../../assets/css/shoppingList.css";
import {
  selectTaskLists,
  selectTasksByListId,
} from "../../selectors/taskListSelector";

const STORAGE_KEY = "bb_shopping_meta_v1";

const ShoppingHistoryPanel = () => {
  const taskLists = useSelector(selectTaskLists) || [];
  const activeListId = taskLists.length > 0 ? taskLists[0].id : null;
  const tasks = useSelector((state) =>
    activeListId ? selectTasksByListId(state, activeListId) : []
  );

  let metaMap = {};
  try {
    metaMap = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {}

  const historyItems = tasks
    .filter((t) => t.status || metaMap[t.id]?.actualPrice !== undefined)
    .map((t) => ({
      id: t.id,
      name: t.name,
      est: t.price || 0,
      actual: metaMap[t.id]?.actualPrice ?? t.price ?? 0,
      synced: Boolean(metaMap[t.id]?.synced),
      date: metaMap[t.id]?.syncedAt || t.updatedAt || new Date().toISOString(),
    }))
    .reverse();

  return (
    <div className="sl-panel h-100">
      <div className="sl-panel-head">
        <div>
          <span className="sl-eyebrow">PURCHASE LOG</span>
          <h4 className="sl-panel-title">Purchase History</h4>
          <p className="sl-panel-sub">
            Recorded purchase prices and dates for completed items.
          </p>
        </div>
      </div>

      {historyItems.length === 0 ? (
        <div className="sl-empty">No purchase history available yet.</div>
      ) : (
        <div className="sl-history-list">
          {historyItems.map((item) => (
            <div key={item.id} className="sl-history-card">
              <div className="sl-history-top">
                <span className="sl-history-name">{item.name}</span>
                <span className="sl-history-amt">
                  {Number(item.actual).toLocaleString()} MMK
                </span>
              </div>
              <div className="sl-history-meta">
                <span>Est: {Number(item.est).toLocaleString()} MMK</span>
                <span>{new Date(item.date).toLocaleDateString()}</span>
                <span>{item.synced ? "Synced" : "Checked"}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ShoppingHistoryPanel;