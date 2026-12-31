import { useEffect, useRef, useState, FormEvent } from "react";
import { BrowserMultiFormatReader, IScannerControls } from "@zxing/browser";
import { Activity, AlertTriangle, Boxes, Clock3, CreditCard, Eye, EyeOff, Package, Plus, RefreshCw, Search, ShieldCheck, Wallet } from "lucide-react";
import { dateTime, messageOf, money, rpc } from "../lib/queries";
import { supabase } from "../lib/supabase";

type Props={notify:(s:string)=>void; reloadKey?:number};
const Panel=({children,className=""}:{children:any;className?:string})=><section className={"data-panel "+className}>{children}</section>;
const Heading=({title,sub,action}:{title:string;sub?:string;action?:any})=><div className="section-title"><div><h3>{title}</h3>{sub&&<p>{sub}</p>}</div>{action}</div>;
const Empty=({children="Nothing to show yet"}:{children?:any})=><div className="table-empty">{children}</div>;
const Btn=({children,onClick,kind="secondary",disabled=false}:{children:any;onClick?:()=>void;kind?:string;disabled?:boolean})=><button className={kind==="primary"?"primary action-button":"secondary action-button"} onClick={onClick} disabled={disabled}>{children}</button>;
const Pill=({children,tone=""}:{children:any;tone?:string})=><span className={"status-pill "+tone}>{children}</span>;

export function Overview({notify,reloadKey}:Props){
 const [metrics,setMetrics]=useState<any>(null),[carts,setCarts]=useState<any[]>([]),[recent,setRecent]=useState<any[]>([]),[loading,setLoading]=useState(true),[live,setLive]=useState(false),[revenueVisible,setRevenueVisible]=useState(true);
 async function load(){if(!supabase)return;try{
   const [m,c,s]=await Promise.all([
    rpc<any>("get_dashboard_metrics",{p_from:new Date(Date.now()-30*86400000).toISOString(),p_to:new Date().toISOString()}),
    supabase.from("carts").select("id,cashier_id,status,created_at,updated_at").in("status",["open","awaiting_payment"]).order("updated_at",{ascending:false}).limit(8),
    rpc<any[]>("get_sales_report",{p_from:new Date(Date.now()-7*86400000).toISOString(),p_to:new Date().toISOString()}),
   ]);
   setMetrics(m);setCarts(c.data||[]);setRecent((s||[]).filter((x:any)=>["completed","partially_refunded","refunded"].includes(x.status)).slice(0,6));
  }catch(e){notify(messageOf(e));}finally{setLoading(false);}}
 useEffect(()=>{void load();},[reloadKey]);
 useEffect(()=>{const client=supabase;if(!client)return;const ch=client.channel("northstar-live-overview")
   .on("postgres_changes",{event:"*",schema:"public",table:"sales"},()=>void load())
   .on("postgres_changes",{event:"*",schema:"public",table:"carts"},()=>void load())
   .on("postgres_changes",{event:"*",schema:"public",table:"payments"},()=>void load())
   .on("postgres_changes",{event:"*",schema:"public",table:"inventory"},()=>void load())
   .subscribe(s=>setLive(s==="SUBSCRIBED"));
   return()=>{void client.removeChannel(ch);};
 },[]);
 if(loading)return <div className="page-loading">Loading store figures…</div>;
 const cards=[["NET CASH REVENUE · 30 DAYS",revenueVisible?money(metrics?.revenue):"••••••",Wallet],["TRANSACTIONS",Number(metrics?.sales_count||0).toLocaleString(),Activity],["LOW STOCK ITEMS",Number(metrics?.low_stock_count||0).toLocaleString(),AlertTriangle]];
 return <div className="page-stack">
  <div className="welcome premium-welcome"><div><span className="kicker">YOUR STORE AT A GLANCE</span><h2>Good business starts with a clear view.</h2><p>Figures are calculated from confirmed sales and live inventory.</p></div><div className="welcome-icon"><Boxes size={25}/></div></div>
  <div className="stats">{cards.map(([label,value,Icon]:any)=><div className="stat" key={label}><div><span>{label}</span>{label.startsWith("NET CASH REVENUE")?<button className="revenue-visibility" aria-label={revenueVisible?"Hide net cash revenue":"Show net cash revenue"} onClick={()=>setRevenueVisible(v=>!v)}>{revenueVisible?<EyeOff size={18}/>:<Eye size={18}/>}</button>:<Icon size={18}/>}</div><strong>{value}</strong><small>{label==="LOW STOCK ITEMS"?"At or below reorder level":label==="NET CASH REVENUE · 30 DAYS"?"Confirmed payments less approved refunds":"From confirmed transactions"}</small></div>)}</div>
  <div className="payment-summary-grid">
   {([{method:"cash",label:"CASH",icon:Wallet},{method:"bank_transfer",label:"BANK TRANSFER",icon:Activity},{method:"pos_card",label:"POS / CARD",icon:CreditCard}]).map(({method,label,icon:Icon}:any)=>{
    const row=(metrics?.payment_methods||[]).find((p:any)=>p.method===method);
    return <div className="payment-summary-card" key={method}><div><span>{label}</span><Icon size={17}/></div><strong>{money(row?.amount||0)}</strong><small>{Number(row?.count||0).toLocaleString()} confirmed transactions · 30 days</small></div>;
   })}
  </div>
  <div className="split-panels">
   <Panel><div className="panel-head"><div><h3>Recent sales</h3><p>Last 7 days</p></div><Pill tone={live?"positive":"neutral"}>{live?"● LIVE":"UPDATING"}</Pill></div>
    {recent.length?<div className="simple-list">{recent.map((s:any)=><div className="simple-row" key={s.sale_id}><div><b>{s.receipt_number}</b><small>{s.cashier_name||"Cashier"} · {dateTime(s.completed_at)}</small></div><div className="align-right"><b>{money(s.total)}</b><small>{s.payment_method?.replace("_"," ")||"—"}</small></div></div>)}</div>:<Empty>No completed sales in this period.</Empty>}
   </Panel>
   <Panel><div className="panel-head"><div><h3>Live checkout activity</h3><p>Open and awaiting-payment baskets</p></div><Activity size={18}/></div>
    {carts.length?<div className="simple-list">{carts.map(c=><div className="simple-row" key={c.id}><div><b>Checkout · {c.id.slice(0,8).toUpperCase()}</b><small>{dateTime(c.updated_at)}</small></div><Pill tone={c.status==="awaiting_payment"?"warning":"positive"}>{c.status.replace("_"," ")}</Pill></div>)}</div>:<Empty>No active checkouts right now.</Empty>}
   </Panel>
  </div>
  <div className="dashboard-foot"><span><ShieldCheck size={15}/> Database-backed figures</span><span><Clock3 size={15}/> Africa/Lagos reporting timezone</span><button onClick={()=>void load()}><RefreshCw size={14}/> Refresh</button></div>
 </div>;
}

type Product={id:string;sku:string;barcode:string|null;name:string;description:string|null;category_id:string|null;supplier_id:string|null;unit:string;selling_price:number;piece_price:number|null;reorder_level:number;status:string;image_url:string|null;};
const blankProduct={id:"",sku:"",barcode:"",name:"",description:"",category_id:"",supplier_id:"",unit:"piece",selling_price:"",piece_price:"",cost_price:"0",reorder_level:"0",initial_stock:"0",image_url:""};
function CameraBarcodeScanner({onDetected,onClose}:{onDetected:(code:string)=>void;onClose:()=>void}) {
 const videoRef=useRef<HTMLVideoElement>(null);
 const controlsRef=useRef<IScannerControls|null>(null);
 const onDetectedRef=useRef(onDetected);
 onDetectedRef.current=onDetected;
 const [cameraError,setCameraError]=useState("");
 useEffect(()=>{
  let active=true;
  const reader=new BrowserMultiFormatReader();
  void BrowserMultiFormatReader.listVideoInputDevices().then((devices:MediaDeviceInfo[])=>{
   if(!active)return;
   const backCamera=devices.find((device:MediaDeviceInfo)=>/back|rear|environment/i.test(device.label))||devices[devices.length-1];
   return reader.decodeFromVideoDevice(backCamera?.deviceId,videoRef.current!, (result,_error,controls)=>{
    controlsRef.current=controls;
    if(result&&active){active=false;controls.stop();onDetectedRef.current(result.getText());}
   });
  }).catch((error:any)=>{if(active)setCameraError(error?.message||"Camera could not start. Allow camera access and try again.");});
  return()=>{active=false;controlsRef.current?.stop();};
 },[]);
 return <div className="modal-backdrop"><div className="modal-card compact"><div className="modal-head"><div><span className="kicker">BARCODE CAMERA</span><h2>Scan product barcode</h2></div><button type="button" className="icon-button" onClick={onClose}>×</button></div><p className="form-hint">Use the back camera. Hold the product barcode steady inside the frame.</p><div style={{position:"relative",overflow:"hidden",borderRadius:16,background:"#111",minHeight:250}}><video ref={videoRef} muted playsInline autoPlay style={{width:"100%",minHeight:250,objectFit:"cover"}}/><div style={{position:"absolute",left:"10%",right:"10%",top:"42%",height:64,border:"2px solid #e5b83d",borderRadius:8,pointerEvents:"none"}}/></div>{cameraError&&<p className="error">{cameraError}</p>}<button type="button" className="secondary full modal-submit" onClick={onClose}>Close scanner</button></div></div>;
}

export function ProductsPage({notify,reloadKey}:Props){
 const [products,setProducts]=useState<Product[]>([]),[costs,setCosts]=useState<Record<string,number>>({}),[stock,setStock]=useState<Record<string,number>>({});
 const [form,setForm]=useState<any>(blankProduct),[open,setOpen]=useState(false),[search,setSearch]=useState(""),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[scanOpen,setScanOpen]=useState(false);\n const barcodeInputRef=useRef<HTMLInputElement>(null);\n useEffect(()=>{if(open&&!scanOpen)barcodeInputRef.current?.focus();},[open,scanOpen]);
 async function load(){if(!supabase)return;try{
  const [p,i,pc]=await Promise.all([
   supabase.from("products").select("*").order("name"),
   supabase.from("inventory").select("product_id,quantity_on_hand,quantity_reserved"),
   supabase.from("product_costs").select("product_id,cost_price")
  ]);
  if(p.error)throw p.error;if(i.error)throw i.error;
  setProducts((p.data||[]) as Product[]);
  setStock(Object.fromEntries((i.data||[]).map((x:any)=>[x.product_id,Number(x.quantity_on_hand)-Number(x.quantity_reserved)])));
  if(!pc.error)setCosts(Object.fromEntries((pc.data||[]).map((x:any)=>[x.product_id,Number(x.cost_price)])));
 }catch(e){notify(messageOf(e));}finally{setLoading(false);}}
 useEffect(()=>{void load();},[reloadKey]);
 const filtered=products.filter(p=>[p.name,p.sku,p.barcode||""].some(v=>v.toLowerCase().includes(search.toLowerCase())));
 function edit(p?:Product){setForm(p?{id:p.id,sku:p.sku,barcode:p.barcode||"",name:p.name,description:p.description||"",category_id:p.category_id||"",supplier_id:p.supplier_id||"",unit:p.unit,selling_price:String(p.selling_price),piece_price:String(p.piece_price??""),cost_price:String(costs[p.id]??0),reorder_level:String(p.reorder_level),initial_stock:"0",image_url:p.image_url||""}:{...blankProduct});setOpen(true);setScanOpen(!p);}
 async function save(e:FormEvent){e.preventDefault();if(!supabase)return;setSaving(true);try{
  const sku=form.sku||("ITEM-"+crypto.randomUUID().slice(0,8).toUpperCase());
  await rpc<string>("upsert_product",{p_product_id:form.id||null,p_sku:sku,p_barcode:form.barcode||null,p_name:form.name.trim(),p_description:null,p_category_id:null,p_supplier_id:null,p_unit:"piece",p_selling_price:Number(form.selling_price),p_cost_price:Number(form.cost_price||0),p_reorder_level:0,p_initial_stock:Number(form.initial_stock||0),p_piece_price:form.piece_price===""?null:Number(form.piece_price)});
  setOpen(false);notify("Product saved.");await load();
 }catch(e){notify(messageOf(e));}finally{setSaving(false);}}
 async function archive(p:Product){if(!window.confirm((p.status==="active"?"Archive ":"Restore ")+p.name+"?"))return;try{await rpc("set_product_archived",{p_product_id:p.id,p_archived:p.status==="active"});notify("Product status updated.");await load();}catch(e){notify(messageOf(e));}}
 if(loading)return <div className="page-loading">Loading product catalogue…</div>;
 return <div className="page-stack">
  <Heading title="Product catalogue" sub="Manage product names, prices and stock quantities." action={<Btn kind="primary" onClick={()=>edit()}><Plus size={15}/> Add product</Btn>}/>
  <Panel><div className="table-toolbar"><div className="search"><Search size={16}/><input placeholder="Search product name…" value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="chip">{filtered.length} products</span></div>
  <div className="table-scroll"><table className="pro-table mobile-cards"><thead><tr><th>PRODUCT</th><th>SELLING PRICE</th><th>PIECES PRICE</th><th>AVAILABLE PIECES</th><th>STATUS</th><th></th></tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><div className="product-name-cell"><b>{p.name}</b><small>{p.unit||"piece"}</small></div></td><td>{money(p.selling_price)}</td><td>{p.piece_price==null?"—":money(p.piece_price)}</td><td>{stock[p.id]??0}</td><td><Pill tone={p.status==="active"?"positive":"neutral"}>{p.status}</Pill></td><td><button className="row-action" onClick={()=>edit(p)}>Edit</button><button className="row-action" onClick={()=>void archive(p)}>{p.status==="active"?"Archive":"Restore"}</button></td></tr>)}</tbody></table>{!filtered.length&&<Empty>No products match your search.</Empty>}</div></Panel>
  {open&&<div className="modal-backdrop"><form className="modal-card compact" onSubmit={save}><div className="modal-head"><div><span className="kicker">PRODUCT DETAILS</span><h2>{form.id?"Edit product":"Add a product"}</h2></div><button type="button" className="icon-button" onClick={()=>setOpen(false)}>×</button></div>
   <label className="field-label">PRODUCT NAME</label><input className="form-input" required maxLength={120} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Golden Penny Spaghetti"/>
   <label className="field-label">BARCODE (SCAN OR TYPE)</label><div style={{display:"flex",gap:10,alignItems:"stretch"}}><input ref={barcodeInputRef} className="form-input" style={{minWidth:0,flex:1}} value={form.barcode} onChange={e=>setForm({...form,barcode:e.target.value})} onKeyDown={e=>{if(e.key==="Enter")e.preventDefault();}} placeholder="Scan with camera or scanner"/><button type="button" className="secondary action-button" onClick={()=>setScanOpen(true)} aria-label="Open camera barcode scanner">Scan</button></div><p className="form-hint">Tap Scan to use your camera, or connect a Bluetooth barcode scanner and scan here.</p><label className="field-label">SELLING PRICE (₦)</label><input className="form-input" type="number" min="0.01" step=".01" required value={form.selling_price} onChange={e=>setForm({...form,selling_price:e.target.value})} placeholder="e.g. 1500"/>
   <label className="field-label">PIECES PRICE (₦)</label><input className="form-input" type="number" min="0.01" step=".01" required value={form.piece_price} onChange={e=>setForm({...form,piece_price:e.target.value})} placeholder="Price for one piece"/>
   {!form.id&&<><label className="field-label">NUMBER OF PIECES</label><input className="form-input" type="number" min="0" step="1" required value={form.initial_stock} onChange={e=>setForm({...form,initial_stock:e.target.value})} placeholder="e.g. 50"/></>}
   <button className="primary full modal-submit" disabled={saving}>{saving?"Saving…":"Save product"}</button>
  </form></div>}
  {scanOpen&&<CameraBarcodeScanner onClose={()=>setScanOpen(false)} onDetected={code=>{setForm((current:any)=>({...current,barcode:code}));setScanOpen(false);notify("Barcode captured. Save the product to keep it.");}}/>}
 </div>;
}

export function InventoryPage({notify,reloadKey}:Props){
 const [items,setItems]=useState<any[]>([]),[movements,setMovements]=useState<any[]>([]),[loading,setLoading]=useState(true),[search,setSearch]=useState(""),[target,setTarget]=useState<any>(null),[delta,setDelta]=useState(""),[reason,setReason]=useState(""),[cost,setCost]=useState(""),[busy,setBusy]=useState(false);
 async function load(){if(!supabase)return;const [inventory,movementRows]=await Promise.all([supabase.from("inventory").select("product_id,quantity_on_hand,quantity_reserved,updated_at,products(name,sku,reorder_level,unit)").order("updated_at",{ascending:false}),supabase.from("stock_movements").select("id,product_id,movement_type,quantity_delta,reference_type,reference_id,reason,created_by,created_at,products(name,sku)").order("created_at",{ascending:false}).limit(100)]);if(inventory.error)notify(messageOf(inventory.error));else setItems(inventory.data||[]);if(movementRows.error)notify(messageOf(movementRows.error));else setMovements(movementRows.data||[]);setLoading(false);}
 useEffect(()=>{void load();},[reloadKey]);
 const filtered=items.filter(x=>[x.products?.name||"",x.products?.sku||""].some(v=>v.toLowerCase().includes(search.toLowerCase())));
 async function adjust(e:FormEvent){e.preventDefault();if(!target)return;setBusy(true);try{await rpc("adjust_stock",{p_product_id:target.product_id,p_quantity_delta:Number(delta),p_reason:reason,p_unit_cost:cost?Number(cost):null});notify("Stock adjustment recorded.");setTarget(null);setDelta("");setReason("");setCost("");await load();}catch(e){notify(messageOf(e));}finally{setBusy(false);}}
 if(loading)return <div className="page-loading">Loading inventory…</div>;
 const low=items.filter(x=>Number(x.quantity_on_hand)-Number(x.quantity_reserved)<=Number(x.products?.reorder_level||0));
 return <div className="page-stack"><Heading title="Inventory control" sub="Available stock, reservations and adjustment history." action={<span className="chip">{low.length} low-stock items</span>}/>
 <div className="stats compact-stats"><div className="stat"><div><span>PRODUCTS TRACKED</span><Package/></div><strong>{items.length}</strong><small>With inventory records</small></div><div className="stat"><div><span>LOW STOCK</span><AlertTriangle/></div><strong>{low.length}</strong><small>At or below reorder level</small></div><div className="stat"><div><span>UNITS RESERVED</span><Boxes/></div><strong>{items.reduce((n,x)=>n+Number(x.quantity_reserved),0)}</strong><small>Held in active baskets</small></div></div>
 <Panel><div className="table-toolbar"><div className="search"><Search size={16}/><input placeholder="Search product or SKU…" value={search} onChange={e=>setSearch(e.target.value)}/></div></div><div className="table-scroll"><table className="pro-table"><thead><tr><th>PRODUCT</th><th>ON HAND</th><th>RESERVED</th><th>AVAILABLE</th><th>REORDER LEVEL</th><th>STATUS</th><th></th></tr></thead><tbody>{filtered.map(x=>{const available=Number(x.quantity_on_hand)-Number(x.quantity_reserved),isLow=available<=Number(x.products?.reorder_level||0);return <tr key={x.product_id}><td><b>{x.products?.name}</b><small>{x.products?.sku}</small></td><td>{x.quantity_on_hand}</td><td>{x.quantity_reserved}</td><td><b>{available}</b></td><td>{x.products?.reorder_level}</td><td><Pill tone={isLow?"warning":"positive"}>{isLow?"Low stock":"Healthy"}</Pill></td><td><button className="row-action" onClick={()=>{setTarget(x);setDelta("");setReason("");}}>Adjust</button></td></tr>})}</tbody></table>{!filtered.length&&<Empty>No inventory records.</Empty>}</div></Panel>
 <Panel><div className="panel-head"><div><h3>Stock movement history</h3><p>Latest 100 recorded stock changes.</p></div></div><div className="table-scroll"><table className="pro-table"><thead><tr><th>DATE</th><th>PRODUCT</th><th>MOVEMENT</th><th>QUANTITY</th><th>REASON</th><th>REFERENCE</th></tr></thead><tbody>{movements.map(m=><tr key={m.id}><td>{dateTime(m.created_at)}</td><td><b>{m.products?.name||"Product"}</b><small>{m.products?.sku||""}</small></td><td>{m.movement_type?.replace("_"," ")}</td><td><b>{Number(m.quantity_delta)>0?"+":""}{m.quantity_delta}</b></td><td>{m.reason||"—"}</td><td>{m.reference_type||"—"}</td></tr>)}</tbody></table>{!movements.length&&<Empty>No stock movements recorded.</Empty>}</div></Panel>
 {target&&<div className="modal-backdrop"><form className="modal-card compact" onSubmit={adjust}><div className="modal-head"><div><span className="kicker">STOCK ADJUSTMENT</span><h2>{target.products?.name}</h2></div><button type="button" className="icon-button" onClick={()=>setTarget(null)}>×</button></div><p className="form-hint">Current on-hand quantity: {target.quantity_on_hand}. Negative adjustments cannot reduce stock below reserved units.</p><label className="field-label">QUANTITY CHANGE (+ / −)</label><input className="form-input" type="number" step=".01" required value={delta} onChange={e=>setDelta(e.target.value)}/><label className="field-label">REASON</label><input className="form-input" required value={reason} onChange={e=>setReason(e.target.value)} placeholder="Delivery, damage, stock count…"/><label className="field-label">UNIT COST (OPTIONAL)</label><input className="form-input" type="number" min="0" step=".01" value={cost} onChange={e=>setCost(e.target.value)}/><button className="primary full modal-submit" disabled={busy}>{busy?"Saving…":"Record adjustment"}</button></form></div>}
 </div>;
}

export function SalesPage({notify,reloadKey}:Props){
 const today=()=>new Date().toLocaleDateString("en-CA",{timeZone:"Africa/Lagos"});
 const [sales,setSales]=useState<any[]>([]),[products,setProducts]=useState<any[]>([]),[loading,setLoading]=useState(true),[selectedDay,setSelectedDay]=useState(today());
 async function load(){setLoading(true);try{
  const [rows,items]=await Promise.all([
   rpc<any[]>("get_sales_for_day",{p_day:selectedDay}),
   rpc<any[]>("get_sales_day_product_totals",{p_day:selectedDay})
  ]);
  setSales(rows||[]);setProducts(items||[]);
 }catch(e){notify(messageOf(e));}finally{setLoading(false);}}
 useEffect(()=>{void load();},[selectedDay,reloadKey]);
 async function refund(s:any){const amount=window.prompt("Refund amount (₦)",String(s.total));if(amount===null)return;const reason=window.prompt("Reason for refund");if(!reason?.trim())return;try{await rpc("request_refund",{p_sale_id:s.sale_id,p_amount:Number(amount),p_reason:reason.trim()});notify("Refund request submitted for approval.");}catch(e){notify(messageOf(e));}}
 return <div className="page-stack">
  <Heading title="Sales ledger" sub="Daily transactions and product sales." action={<input aria-label="Select sales day" className="form-select day-picker" type="date" value={selectedDay} max={today()} onChange={e=>setSelectedDay(e.target.value)}/>}/>
  <div className="daily-sales-grid">
   <Panel><div className="panel-head"><div><h3>Products sold that day</h3><p>Confirmed sales · quantities by product</p></div><span className="chip">{products.length} products</span></div>
    <div className="table-scroll"><table className="pro-table"><thead><tr><th>PRODUCT</th><th>PIECES SOLD</th><th>TRANSACTIONS</th><th>SALES VALUE</th></tr></thead><tbody>{products.map((p:any)=><tr key={p.product_name}><td data-label="Product"><b>{p.product_name}</b></td><td data-label="Pieces sold">{Number(p.pieces_sold||0).toLocaleString()}</td><td data-label="Transactions">{Number(p.transaction_count||0).toLocaleString()}</td><td data-label="Sales value"><b>{money(p.sales_amount)}</b></td></tr>)}</tbody></table>{!loading&&!products.length&&<Empty>No confirmed product sales on this day.</Empty>}</div>
   </Panel>
  </div>
  <Panel><div className="panel-head"><div><h3>Transactions for {selectedDay}</h3><p>{sales.length} transactions recorded</p></div><Btn onClick={()=>void load()}><RefreshCw size={14}/> Refresh</Btn></div><div className="table-scroll"><table className="pro-table mobile-cards"><thead><tr><th>RECEIPT</th><th>CASHIER</th><th>DATE</th><th>PAYMENT</th><th>TOTAL</th><th>STATUS</th><th></th></tr></thead><tbody>{sales.map(s=><tr key={s.sale_id}><td data-label="Receipt"><b>{s.receipt_number}</b></td><td data-label="Cashier">{s.cashier_name||"—"}</td><td data-label="Date">{dateTime(s.completed_at)}</td><td data-label="Payment">{s.payment_method?.replace("_"," ")||"—"}<small>{s.payment_status||"—"}</small></td><td data-label="Total"><b>{money(s.total)}</b></td><td data-label="Status"><Pill tone={s.status==="completed"?"positive":"warning"}>{s.status?.replace("_"," ")}</Pill></td><td data-label="Action"><button className="row-action" onClick={()=>void refund(s)} disabled={!["completed","partially_refunded"].includes(s.status)}>Request refund</button></td></tr>)}</tbody></table>{!loading&&!sales.length&&<Empty>No sales on this day.</Empty>}{loading&&<Empty>Loading sales…</Empty>}</div></Panel>
 </div>;
}

export function PaymentsPage({notify,reloadKey}:Props){
 const [payments,setPayments]=useState<any[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState<string|null>(null);
 async function load(){try{setPayments(await rpc<any[]>("get_pending_payment_queue"));}catch(e){notify(messageOf(e));}finally{setLoading(false);}}
 useEffect(()=>{void load();},[reloadKey]);
 async function decide(p:any,decision:"confirmed"|"failed"){const reference=window.prompt(decision==="confirmed"?"Enter the bank/POS transaction reference you checked against the actual account or terminal:":"Transaction reference (if available):",p.reference||"");if(reference===null)return;if(decision==="confirmed"&&!reference.trim()){notify("A verified bank/POS transaction reference is required before confirming this payment.");return;}const note=window.prompt("Verification note (e.g. checked bank credit / terminal batch)");if(note===null)return;setBusy(p.payment_id);try{await rpc("verify_sale_payment",{p_payment_id:p.payment_id,p_decision:decision,p_provider_reference:reference.trim()||null,p_evidence_note:note.trim()});notify(decision==="confirmed"?"Payment confirmed. Stock has been deducted.":"Payment rejected. Reserved stock has been released.");await load();}catch(e){notify(messageOf(e));}finally{setBusy(null);}}
 return <div className="page-stack"><Heading title="Payment verification" sub="Transfer and POS sales stay pending until a supervisor verifies actual funds." action={<Pill tone="warning">{payments.length} awaiting review</Pill>}/>
 <div className="notice-panel"><ShieldCheck size={18}/><p><b>Never confirm from a screenshot alone.</b> Check the actual bank credit or POS terminal/batch record. Confirmation completes the sale and deducts stock.</p></div>
 <Panel><div className="table-scroll"><table className="pro-table mobile-cards"><thead><tr><th>RECEIPT</th><th>CASHIER</th><th>METHOD</th><th>REFERENCE</th><th>AMOUNT</th><th>SUBMITTED</th><th>ACTION</th></tr></thead><tbody>{payments.map(p=><tr key={p.payment_id}><td data-label="Receipt"><b>{p.receipt_number}</b></td><td data-label="Cashier">{p.cashier_name}</td><td data-label="Method">{p.method?.replace("_"," ")}</td><td data-label="Reference">{p.reference||"Not supplied"}</td><td data-label="Amount"><b>{money(p.amount)}</b></td><td data-label="Submitted">{dateTime(p.created_at)}</td><td data-label="Action" className="actions-cell"><button className="row-action positive-text" disabled={!!busy} onClick={()=>void decide(p,"confirmed")}>{busy===p.payment_id?"Working…":"Confirm"}</button><button className="row-action danger-text" disabled={!!busy} onClick={()=>void decide(p,"failed")}>Reject</button></td></tr>)}</tbody></table>{!loading&&!payments.length&&<Empty>There are no pending payments.</Empty>}{loading&&<Empty>Loading payment queue…</Empty>}</div></Panel></div>;
}
