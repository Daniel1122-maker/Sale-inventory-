import { useEffect,useState } from "react";
import { RefreshCw } from "lucide-react";
import { dateTime,messageOf,money,rpc } from "../lib/queries";
import { Pill } from "./shared";

export default function MySales({notify,reloadKey}:{notify:(s:string)=>void;reloadKey?:number}){
 const today=()=>new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Lagos"});
 const [sales,setSales]=useState<any[]>([]),[products,setProducts]=useState<any[]>([]),[loading,setLoading]=useState(true),[selectedDay,setSelectedDay]=useState(today());
 async function load(){setLoading(true);try{
  const [rows,items]=await Promise.all([
   rpc<any[]>("get_my_sales_for_day",{p_day:selectedDay}),
   rpc<any[]>("get_my_sales_day_product_totals",{p_day:selectedDay})
  ]);
  setSales(rows||[]);setProducts(items||[]);
 }catch(e){notify(messageOf(e));}finally{setLoading(false);}}
 useEffect(()=>{void load();},[reloadKey,selectedDay]);
 async function requestRefund(s:any){const amount=window.prompt("Refund amount (₦)",String(s.total));if(amount===null)return;const reason=window.prompt("Reason for refund");if(!reason?.trim())return;try{await rpc("request_refund",{p_sale_id:s.sale_id,p_amount:Number(amount),p_reason:reason.trim()});notify("Refund request submitted to a supervisor.");}catch(e){notify(messageOf(e));}}
 return <div className="page-stack">
  <div className="section-title"><div><h3>My sales history</h3><p>Only your own checkout transactions are shown here.</p></div><input aria-label="Select sales day" className="form-select day-picker" type="date" value={selectedDay} max={today()} onChange={e=>setSelectedDay(e.target.value)}/></div>
  <section className="data-panel"><div className="panel-head"><div><h3>My products sold</h3><p>Confirmed sales · {selectedDay}</p></div><span className="chip">{products.length} products</span></div><div className="table-scroll"><table className="pro-table mobile-cards"><thead><tr><th>PRODUCT</th><th>PIECES SOLD</th><th>TRANSACTIONS</th><th>SALES VALUE</th></tr></thead><tbody>{products.map((p:any)=><tr key={p.product_name}><td data-label="Product"><b>{p.product_name}</b></td><td data-label="Pieces sold">{Number(p.pieces_sold||0).toLocaleString()}</td><td data-label="Transactions">{Number(p.transaction_count||0).toLocaleString()}</td><td data-label="Sales value"><b>{money(p.sales_amount)}</b></td></tr>)}</tbody></table>{!loading&&!products.length&&<div className="table-empty">No confirmed product sales on this day.</div>}</div></section>
  <section className="data-panel"><div className="panel-head"><div><h3>My transactions</h3><p>{sales.length} transactions on {selectedDay}</p></div><button className="secondary action-button" onClick={()=>void load()}><RefreshCw size={14}/> Refresh</button></div><div className="table-scroll"><table className="pro-table mobile-cards"><thead><tr><th>RECEIPT</th><th>DATE</th><th>PAYMENT</th><th>TOTAL</th><th>STATUS</th><th></th></tr></thead><tbody>{sales.map(s=><tr key={s.sale_id}><td data-label="Receipt"><b>{s.receipt_number}</b></td><td data-label="Date">{dateTime(s.completed_at)}</td><td data-label="Payment">{s.payment_method?.replace("_"," ")||"—"}<small>{s.payment_status||"—"}</small></td><td data-label="Total"><b>{money(s.total)}</b></td><td data-label="Status"><Pill tone={s.status==="completed"?"positive":"warning"}>{s.status?.replace("_"," ")}</Pill></td><td data-label="Action">{["completed","partially_refunded"].includes(s.status)&&<button className="row-action" onClick={()=>void requestRefund(s)}>Request refund</button>}</td></tr>)}</tbody></table>{!loading&&!sales.length&&<div className="table-empty">You have no transactions on this day.</div>}{loading&&<div className="table-empty">Loading your sales…</div>}</div></section>
 </div>;
}
