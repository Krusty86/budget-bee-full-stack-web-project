import { Outlet } from "react-router-dom";

const BudgetPage = () => (
  <div className="container-fluid">
    <div className="row">
       
        <Outlet></Outlet>
     
    </div>
  </div>
);

export default BudgetPage;
