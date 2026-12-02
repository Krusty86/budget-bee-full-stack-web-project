import { Outlet } from "react-router-dom"

const SubscriptionPage=()=>{
    return(
        <>
            <div className="container-fluid">
                <div className="row">
                    <div className="d-flex flex-wrap align-items-center justify-content-between  mb-4">
                    
                    <Outlet></Outlet>
                    </div>
                </div>
            </div>
        </>
    )
}
export default SubscriptionPage