import {useEffect,useState} from "react";
import {CheckCircle2,ShieldCheck,XCircle} from "lucide-react";
import {dateTime,messageOf,money,rpc} from "../lib/queries";
import {supabase} from "../lib/supabase";
import {Pill} from "./shared";

export default function BasketApprovals({notify,reloadKey}:{notify:(s:string)=>void;reloadKey?:number}){
 const [requests,setRequests]=useState<any[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState<string|null>(null);
 async function load(){if(!supabase)return;try{
  const [r,c,p,profiles]=await Promise.all([
   supabase.from("cart_removal_requests").select("id,cart_id,cart_item_id,requested_by,reason,status,created_at").eq("status","pending").order("created_at"),
   supabase.from("cart_items").select("id,product_id,quantity,unit_price,cart_id"),
   supabase.from("products").select("id,name,sku"),
   supabase.from("profiles").select("id,full_name")
  ]);
  if(r.error)throw r.error;if(c.error)throw c.error;if(p.error)throw p.error;if(profiles.error)throw profiles.error;
  const itemMap=new Map((c.data||[]).map((x:any)=>[x.id,x]));
  const productMap=new Map((p.data||[]).map((x:any)=>[x.id,x]));
  const profileMap=new Map((profiles.data||[]).map((x:any)=>[x.id,x]));
  setRequests((r.data||[]).map((x:any)=>{const item:any=itemMap.get(x.cart_item_id);const product:any=item?productMap.get(item.product_id):null;const cashier:any=profileMap.get(x.requested_by);return {...x,item,product,cashier};}));
 }catch(e){notify(messageOf(e));}finally{setLoading(false);}}
 useEffect(()=>{void load();},[reloadKey]);
 async function decide(r:any,approve:boolean){const note=window.prompt(approve?"Approval note (optional)":"Reason for rejection","");if(note===null)return;setBusy(r.id);try{await rpc("review_cart_removal",{p_request_id:r.id,p_approve:approve,p_note:note||null});notify(approve?"Item removal approved; reserved stock released.":"Removal request rejected; basket item remains.");await load();}catch(e){notify(messageOf(e));}finally{setBusy(null);}}
 return <div className="page-stack"><div className="section-title"><div><h3>Basket removal approvals</h3><p>Cashiers cannot silently remove items from an open sale. Review each request before checkout continues.</p></div><Pill tone="warning">{requests.length} pending</Pill></div>
 <section className="data-panel"><div className="table-scroll"><table className="pro-table"><thead><tr><th>CASHIER</th><th>PRODUCT</th><th>QUANTITY</th><th>VALUE</th><th>REASON</th><th>REQUESTED</th><th>ACTION</th></tr></thead><tbody>{requests.map(r=><tr key={r.id}><td><b>{r.cashier?.full_name||r.requested_by.slice(0,8)}</b></td><td><b>{r.product?.name||"Item unavailable"}</b><small>{r.product?.sku||""}</small></td><td>{r.item?.quantity??"—"}</td><td>{r.item?money(Number(r.item.quantity)*Number(r.item.unit_price)):"—"}</td><td>{r.reason}</td><td>{dateTime(r.created_at)}</td><td className="actions-cell"><button className="row-action positive-text" disabled={!!busy||!r.item} onClick={()=>void decide(r,true)}><CheckCircle2 size={13}/> Approve</button><button className="row-action danger-text" disabled={!!busy} onClick={()=>void decide(r,false)}><XCircle size={13}/> Reject</button></td></tr>)}</tbody></table>{!loading&&!requests.length&&<div className="table-empty"><ShieldCheck/><b>No pending basket removals</b><small>All checkout baskets are clear.</small></div>}{loading&&<div className="table-empty">Loading requests…</div>}</div></section></div>;
}
