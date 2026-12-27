import { useEffect,useState } from "react";
import { dateTime,messageOf,money,rpc } from "../lib/queries";
import { Pill } from "./shared";

export default function MySales({notify,reloadKey}:{notify:(s:string)=>void;reloadKey?:number}){
 const [sales,setSales]=useState<any[]>([]),[loading,setLoading]=useState(true);
 async function load(){try{setSales(await rpc<any[]>("get_my_sales",{p_limit:100}));}catch(e){notify(messageOf(e));}finally{setLoading(false);}}
 useEffect(()=>{void load();},[reloadKey]);
 return <div className="page-stack"><div className="section-title"><div><h3>My sales history</h3><p>Only your own checkout transactions are shown here.</p></div></div><section className="data-panel"><div className="table-scroll"><table className="pro-table"><thead><tr><th>RECEIPT</th><th>DATE</th><th>PAYMENT</th><th>TOTAL</th><th>STATUS</th></tr></thead><tbody>{sales.map(s=><tr key={s.sale_id}><td><b>{s.receipt_number}</b></td><td>{dateTime(s.completed_at)}</td><td>{s.payment_method?.replace("_"," ")||"—"}<small>{s.payment_status||"—"}</small></td><td><b>{money(s.total)}</b></td><td><Pill tone={s.status==="completed"?"positive":"warning"}>{s.status?.replace("_"," ")}</Pill></td></tr>)}</tbody></table>{!loading&&!sales.length&&<div className="table-empty">You have not completed a sale yet.</div>}{loading&&<div className="table-empty">Loading your sales…</div>}</div></section></div>;
}
