import { useEffect, useMemo, useState } from "react";
import { Barcode, CheckCircle2, CircleDollarSign, CreditCard, Plus, Printer, Search, ShieldCheck, ShoppingCart, Smartphone, Trash2, Wallet } from "lucide-react";
import { dateTime, money, messageOf, rpc } from "../lib/queries";
import { supabase } from "../lib/supabase";

type Product = { id:string; name:string; sku:string; barcode:string|null; selling_price:number; unit:string; image_url:string|null };
type CartItem = { id:string; product_id:string; quantity:number; unit_price:number; products?:{name:string;sku:string} };
type Profile = { id:string; full_name:string|null; role:string };

export default function POS({ profile, notify }: { profile:Profile; notify:(s:string)=>void }) {
  const [products,setProducts]=useState<Product[]>([]);
  const [items,setItems]=useState<CartItem[]>([]);
  const [cartId,setCartId]=useState<string|null>(null);
  const [search,setSearch]=useState("");
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [session,setSession]=useState<any>(null);
  const [payOpen,setPayOpen]=useState(false);
  const [method,setMethod]=useState("cash");
  const [reference,setReference]=useState("");
  const [tendered,setTendered]=useState("");
  const [notes,setNotes]=useState("");
  const [receipt,setReceipt]=useState<any>(null);
  const [drawerOpen,setDrawerOpen]=useState(false);
  const [closeDrawerOpen,setCloseDrawerOpen]=useState(false);
  const [floatAmount,setFloatAmount]=useState("0");
  const [closingCount,setClosingCount]=useState("");

  async function loadProducts() {
    if (!supabase) return;
    const {data,error}=await supabase.from("products").select("id,name,sku,barcode,selling_price,unit,image_url").eq("status","active").order("name").limit(500);
    if(error) throw error;
    setProducts((data||[]) as Product[]);
  }
  async function loadCashSession() {
    if (!supabase) return;
    const {data,error}=await supabase.from("cash_sessions").select("*").eq("cashier_id",profile.id).eq("status","open").order("opened_at",{ascending:false}).limit(1).maybeSingle();
    if(error) throw error;
    setSession(data);
  }
  async function loadCart() {
    if (!supabase) return;
    let id = await rpc<string|null>("get_open_cart");
    if (!id) id=await rpc<string>("start_cart",{p_device_id:null});
    setCartId(id);
    const {data,error}=await supabase.from("cart_items").select("id,product_id,quantity,unit_price,products(name,sku)").eq("cart_id",id).eq("is_removed",false).order("created_at");
    if(error) throw error;
    setItems((data||[]) as unknown as CartItem[]);
  }
  async function refresh() {
    setLoading(true);
    try { await Promise.all([loadProducts(),loadCashSession(),loadCart()]); }
    catch(e) { notify(messageOf(e)); }
    finally { setLoading(false); }
  }
  useEffect(()=>{ void refresh(); },[profile.id]);

  const filtered=useMemo(()=>products.filter(p=>[p.name,p.sku,p.barcode||""].some(v=>v.toLowerCase().includes(search.toLowerCase()))),[products,search]);
  const total=items.reduce((n,x)=>n+Number(x.unit_price)*Number(x.quantity),0);
  const count=items.reduce((n,x)=>n+Number(x.quantity),0);

  async function add(p:Product) {
    if(!cartId||busy) return;
    setBusy(true);
    try {
      const existing=items.find(x=>x.product_id===p.id);
      await rpc("add_cart_item",{p_cart_id:cartId,p_product_id:p.id,p_quantity:Number(existing?.quantity||0)+1});
      const {data,error}=await supabase!.from("cart_items").select("id,product_id,quantity,unit_price,products(name,sku)").eq("cart_id",cartId).eq("is_removed",false).order("created_at");
      if(error) throw error;
      setItems((data||[]) as unknown as CartItem[]);
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }
  async function remove(item:CartItem) {
    const reason=window.prompt("Why should this item be removed? A supervisor must approve the request.");
    if(!reason?.trim()) return;
    setBusy(true);
    try {
      await rpc("request_cart_item_removal",{p_cart_id:cartId,p_cart_item_id:item.id,p_reason:reason.trim()});
      notify("Removal request sent to a supervisor.");
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }
  async function openDrawer() {
    setBusy(true);
    try {
      await rpc("open_cash_session",{p_opening_float:Number(floatAmount||0)});
      await loadCashSession(); setDrawerOpen(false); notify("Cash drawer session opened.");
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }
  async function closeDrawer() {
    if(!session) return;
    const counted=Number(closingCount);
    if(!closingCount||counted<0) { notify("Enter the cash counted in the drawer."); return; }
    setBusy(true);
    try {
      const result=await rpc<any>("close_cash_session",{p_session_id:session.id,p_closing_count:counted});
      notify("Drawer closed. Expected "+money(result.expected_cash)+", variance "+money(result.variance)+".");
      setSession(null); setClosingCount(""); setCloseDrawerOpen(false);
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }
  async function checkout() {
    if(!cartId||!items.length) return;
    setBusy(true);
    try {
      const result=await rpc<any>("create_sale_from_cart",{
        p_cart_id:cartId,p_method:method,p_reference:reference.trim()||null,
        p_notes:notes.trim()||null,p_amount_tendered:method==="cash"?Number(tendered):null
      });
      setReceipt({...result,items:[...items],payment_method:method,created_at:new Date().toISOString()}); setPayOpen(false); setReference(""); setTendered(""); setNotes("");
      await loadCart();
      if(result.status==="completed") notify("Payment accepted. Receipt "+result.receipt_number);
      else notify("Sale created. A supervisor must verify the payment before stock is deducted.");
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }
  function printReceipt() { window.print(); }

  if(loading) return <div className="page-loading">Preparing checkout…</div>;
  return <div className="pos-workspace">
    <section className="pos-products">
      <div className="pos-toolbar">
        <div className="pos-search"><Search size={18}/><input autoFocus placeholder="Search product, SKU or scan barcode…" value={search} onChange={e=>setSearch(e.target.value)}/><Barcode size={19}/></div>
        <span className="chip">{filtered.length} products</span>
      </div>
      <div className="pos-product-grid">
        {filtered.map(p=><button className="pos-product" key={p.id} onClick={()=>add(p)} disabled={busy}>
          <span className="product-symbol">{p.image_url?<img src={p.image_url} alt={p.name} style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:10}}/>:<ShoppingCart size={19}/>}</span><b>{p.name}</b><small>{p.sku}</small><strong>{money(p.selling_price)}</strong><i><Plus size={15}/></i>
        </button>)}
      </div>
      {!filtered.length&&<div className="empty-state"><Search/><b>No matching product</b><small>Try another product name or barcode.</small></div>}
    </section>
    <aside className="pos-checkout">
      <div className="checkout-heading"><div><span className="kicker">ACTIVE CHECKOUT</span><h2>Current sale</h2><small>Cashier: {profile.full_name||"Staff"}</small></div><span className="chip">{count} items</span></div>
      <div className="drawer-strip">
        <span className={session?"drawer-dot on":"drawer-dot"}/><div><b>{session?"Cash drawer open":"Cash drawer closed"}</b><small>{session?"Session started "+new Date(session.opened_at).toLocaleTimeString("en-NG",{hour:"2-digit",minute:"2-digit"}):"Open a drawer session to accept cash."}</small></div>
        {!session?<button className="text-button" onClick={()=>setDrawerOpen(true)}>Open</button>:<button className="text-button" onClick={()=>setCloseDrawerOpen(true)}>Close drawer</button>}
      </div>
      <div className="checkout-items">
        {items.map(item=><div className="checkout-item" key={item.id}>
          <div><b>{item.products?.name||"Product"}</b><small>{money(item.unit_price)} each</small></div>
          <div className="item-quantity"><span>× {item.quantity}</span><b>{money(Number(item.unit_price)*Number(item.quantity))}</b><button title="Request item removal" onClick={()=>remove(item)}><Trash2 size={14}/></button></div>
        </div>)}
        {!items.length&&<div className="empty-state basket-empty"><ShoppingCart/><b>Your basket is empty</b><small>Tap a product to add it to this sale.</small></div>}
      </div>
      <div className="checkout-summary">
        <div><span>Items</span><b>{count}</b></div><div><span>Subtotal</span><b>{money(total)}</b></div>
        <div className="grand-total"><span>Total due</span><strong>{money(total)}</strong></div>
        <button className="primary full" disabled={!items.length||busy} onClick={()=>setPayOpen(true)}>Proceed to payment <span>→</span></button>
        <p className="checkout-safety"><ShieldCheck size={14}/> Stock is deducted only after payment is confirmed.</p>
      </div>
    </aside>

    {payOpen&&<div className="modal-backdrop"><div className="modal-card"><div className="modal-head"><div><span className="kicker">PAYMENT</span><h2>Complete this sale</h2></div><button className="icon-button" onClick={()=>setPayOpen(false)}>×</button></div>
      <div className="payment-total"><small>AMOUNT DUE</small><strong>{money(total)}</strong></div>
      <label className="field-label">PAYMENT METHOD</label>
      <div className="payment-methods">
        {[["cash","Cash",Wallet],["bank_transfer","Transfer",Smartphone],["pos_card","POS / Card",CreditCard],["other","Other",CircleDollarSign]].map(([v,l,I]:any)=><button key={v} className={method===v?"method-option selected":"method-option"} onClick={()=>setMethod(v)}><I size={18}/>{l}</button>)}
      </div>
      {method==="cash"?<><label className="field-label">CASH RECEIVED</label><input className="form-input" type="number" min={total} step="0.01" value={tendered} onChange={e=>setTendered(e.target.value)} placeholder="Enter amount received"/><div className="change-line"><span>Change due</span><b>{money(Math.max(0,Number(tendered||0)-total))}</b></div>{!session&&<p className="form-hint warning">Open a cash drawer session before taking cash.</p>}</>
      :<><label className="field-label">TRANSACTION REFERENCE</label><input className="form-input" value={reference} onChange={e=>setReference(e.target.value)} placeholder="Bank / POS transaction reference"/><p className="form-hint">This sale remains pending until a supervisor checks the payment in the bank or POS terminal. A screenshot alone is not proof.</p></>}
      <label className="field-label">NOTE (OPTIONAL)</label><input className="form-input" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Optional note"/>
      <button className="primary full modal-submit" disabled={busy||!session&&method==="cash"||method==="cash"&&Number(tendered)<total||!["cash","other"].includes(method)&&reference.trim().length<3} onClick={checkout}>{busy?"Processing…":method==="cash"?"Confirm cash received":"Submit for payment verification"} <span>→</span></button>
    </div></div>}

    {closeDrawerOpen&&<div className="modal-backdrop"><form className="modal-card compact" onSubmit={e=>{e.preventDefault();void closeDrawer();}}><div className="modal-head"><div><span className="kicker">CASH CONTROL</span><h2>Close cash drawer</h2></div><button type="button" className="icon-button" onClick={()=>setCloseDrawerOpen(false)}>×</button></div><p className="form-hint">Count the physical cash in the drawer. The system will compare it with the expected amount from recorded cash sales.</p><label className="field-label">CASH COUNTED (₦)</label><input className="form-input" type="number" min="0" step=".01" required value={closingCount} onChange={e=>setClosingCount(e.target.value)}/><button className="primary full modal-submit" disabled={busy}>{busy?"Closing…":"Close drawer and reconcile"}</button></form></div>}\n    {drawerOpen&&<div className="modal-backdrop"><div className="modal-card compact"><div className="modal-head"><div><span className="kicker">CASH CONTROL</span><h2>Open cash drawer</h2></div><button className="icon-button" onClick={()=>setDrawerOpen(false)}>×</button></div><label className="field-label">OPENING FLOAT (₦)</label><input className="form-input" type="number" min="0" value={floatAmount} onChange={e=>setFloatAmount(e.target.value)}/><button className="primary full modal-submit" disabled={busy} onClick={openDrawer}>Open drawer</button></div></div>}

    {receipt&&<div className="modal-backdrop"><div className="modal-card compact receipt-card"><div className="receipt-mark"><CheckCircle2 size={30}/></div><span className="kicker">SALE RECORDED</span><h2>{receipt.status==="completed"?"Payment successful":"Payment awaiting verification"}</h2><div className="receipt-number">{receipt.receipt_number}</div><div className="receipt-lines">{(receipt.items||[]).map((x:CartItem)=><div key={x.id}><span>{x.products?.name||"Product"} × {x.quantity}</span><b>{money(Number(x.unit_price)*Number(x.quantity))}</b></div>)}</div><strong className="receipt-total">{money(receipt.total)}</strong><p>{receipt.payment_method?.replace("_"," ")} · {dateTime(receipt.created_at)}</p>{receipt.change_due>0&&<p>Change due: {money(receipt.change_due)}</p>}<p className="form-hint">{receipt.status==="completed"?"This sale is complete and stock has been deducted.":"Do not release goods until a supervisor confirms the payment."}</p><div className="receipt-actions"><button className="secondary" onClick={()=>setReceipt(null)}>New sale</button><button className="primary" onClick={printReceipt}><Printer size={15}/> Print</button></div></div></div>}
  </div>;
}
