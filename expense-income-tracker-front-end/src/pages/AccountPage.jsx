import { useDispatch, useSelector } from "react-redux";
import { Outlet, useNavigate } from "react-router-dom";
import { selectAccounts } from "../selectors/accountSelector";
import { useEffect } from "react";
import { fetchAccounts } from "../reducers/AccountSlice";
const AccountPage = () => {
  const accounts = useSelector(selectAccounts);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  useEffect(() => {
    dispatch(fetchAccounts());
  }, [dispatch]);

  return (
    <>
      <div className="container-fluid">
        <div className="row">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
            <section className="bb-tx-hero">
              <div className="bb-tx-heading">
                <span className="bb-tx-eyebrow">
                  BUDGETBEE / FINANCIAL ACCOUNTS
                </span>
                <h1 className="bb-tx-title mb-2">Accounts</h1>
                <p className="bb-tx-description mb-0">
                  Manage your wallets, bank accounts, and balances
                </p>
              </div>

              <div className="bb-tx-hero-actions">
                <span className="bb-record-count">
                  <span className="bb-status-dot" />
                  {accounts.length} accounts
                </span>
                <button
                  type="button"
                  className="btn-gold bb-add-transaction-btn"
                  onClick={() => navigate("/add-account")}
                >
                  <span>+ Add Account</span>
                </button>
              </div>
            </section>
            <Outlet></Outlet>
          </div>
        </div>
      </div>
    </>
  );
};
export default AccountPage;
