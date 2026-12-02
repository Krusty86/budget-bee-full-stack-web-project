import { Outlet } from "react-router-dom";
import "../assets/css/shoppingList.css";
import ShoppingSummaryRow from "../components/shoppingList/ShoppingSummaryRow";
import ShoppingListPanel from "../components/shoppingList/ShoppingListPanel";
import ShoppingHistoryPanel from "../components/shoppingList/ShoppingHistoryPanel";

const ShoppingListPage = () => {
  return (
    <div className="container-fluid px-0 sl-wrap">
    
      <ShoppingSummaryRow />

      <div className="row g-3 sl-content-row mt-1">
        <div className="col-12 col-lg-8">
          <ShoppingListPanel />
        </div>
        <div className="col-12 col-lg-4">
          <ShoppingHistoryPanel />
        </div>
      </div>

      <Outlet />
    </div>
  );
};

export default ShoppingListPage;