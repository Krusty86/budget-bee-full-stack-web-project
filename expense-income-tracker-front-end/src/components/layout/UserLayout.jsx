import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import "../../assets/css/global.css";
import "../../assets/Vendor/fontawesome-free-6.7.2-web/css/all.css"
import PaymentReminderNotifications from "../paymentReminder/PaymentReminderNotifications";
import { useSelector } from "react-redux";

const UserLayout = () => {
  const token = useSelector((state) => state.auth.userToken);

  return (
    <>
      <Sidebar />
 {token && <PaymentReminderNotifications />}
      <main className="page-content">
        <Outlet />
      </main>
    </>
  );
};

export default UserLayout;