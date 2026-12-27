import { useEffect,useState } from "react";
import { dateTime,messageOf,money,rpc } from "../lib/queries";
import { Pill } from "./shared";

export default function MySales({notify,reloadKey}:{notify:(s:string)=>void;reloadKey?:number}){
 const [sales,setSales]=useState<any[]>([]),[loading,setLoading]=useState(true);
 async function load(){try{setSales(await rpc<any[]>("get_my_sales",{p_limit:100}));}catch(e){notify(messageOf(e));}finally{setLoading(false);}}
 useEffect(()=>{void load();},[reloadKey]);
 async function requestRefund(s:any){const amount=window.prompt("Refund amount (₦)",String(s.total));if(amount===null)return;const reason=window.prompt("Reason for refund");if(!reason?.trim())return;try{await rpc("request_refund",{p_sale_id:s.sale_id,p_amount:Number(amount),p_reason:reason.trim()});notify("Refund request submitted to a supervisor.");}catch(e){notify(messageOf(e));}}\n return <div className="page-stack"><div className="section-title"><div><h3>My sales history</h3><p>Only your own checkout transactions are shown here.</p></div></div><section className="data-panel"><div className="table-scroll"><table className="pro-table"><thead><tr><th>RECEIPT</th><th>DATE</th><th>PAYMENT</th><th>TOTAL</th><th>STATUS</th><th></th></tr></thead><tbody>{sales.map(s=><tr key={s.sale_id}><td><b>{s.receipt_number}</b></td><td>{dateTime(s.completed_at)}</td><td>{s.payment_method?.replace("_"," ")||"—"}<small>{s.payment_status||"—"}</small></td><td><b>{money(s.total)}</b></td><td><Pill tone={s.status==="completed"?"positive":"warning"}>{s.status?.replace("_"," ")}</Pill></td><td>{["completed","partially_refunded"].includes(s.status)&&<button className="row-action" onClick={()=>void requestRefund(s)}>Request refund</button>}</td></tr>)}</tbody></table>{!loading&&!sales.length&&<div className="table-empty">You have not completed a sale yet.</div>}{loading&&<div className="table-empty">Loading your sales…</div>}</div></section></div>;
}
