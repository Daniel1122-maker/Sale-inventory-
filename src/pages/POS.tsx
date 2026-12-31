import { useEffect, useMemo, useState } from "react";
import { Barcode, CheckCircle2, CreditCard, Minus, Plus, Printer, Search, ShieldCheck, ShoppingCart, Smartphone, Trash2, Wallet } from "lucide-react";
import { dateTime, money, messageOf, rpc } from "../lib/queries";
import { supabase } from "../lib/supabase";

type Product = { id:string; name:string; sku:string; barcode:string|null; selling_price:number; piece_price:number|null; unit:string; image_url:string|null };
type CartItem = { id:string; product_id:string; quantity:number; unit_price:number; products?:{name:string;sku:string} };
type Profile = { id:string; full_name:string|null; role:string };

export default function POS({ profile, notify }: { profile:Profile; notify:(s:string)=>void }) {
  const [products,setProducts]=useState<Product[]>([]);
  const [stock,setStock]=useState<Record<string,number>>({});
  const [items,setItems]=useState<CartItem[]>([]);
  const [cartId,setCartId]=useState<string|null>(null);
  const [search,setSearch]=useState("");
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [payOpen,setPayOpen]=useState(false);
  const [method,setMethod]=useState("cash");
  const [receipt,setReceipt]=useState<any>(null);
  const [addChoice,setAddChoice]=useState<Product|null>(null);
  const [quantityStep,setQuantityStep]=useState<1|12>(1);
  const [cartOpen,setCartOpen]=useState(false);

  async function loadProducts() {
    if (!supabase) return;
    const {data,error}=await supabase.from("products").select("id,name,sku,barcode,selling_price,piece_price,unit,image_url").eq("status","active").order("name").limit(500);
    if(error) throw error;
    setProducts((data||[]) as Product[]);
    const inventory=await supabase.from("inventory").select("product_id,quantity_on_hand,quantity_reserved");
    if(inventory.error) throw inventory.error;
    setStock(Object.fromEntries((inventory.data||[]).map((x:any)=>[x.product_id,Math.max(0,Number(x.quantity_on_hand)-Number(x.quantity_reserved))])));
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
    try { await Promise.all([loadProducts(),loadCart()]); }
    catch(e) { notify(messageOf(e)); }
    finally { setLoading(false); }
  }
  useEffect(()=>{ void refresh(); },[profile.id]);

  const filtered=useMemo(()=>products.filter(p=>[p.name,p.sku,p.barcode||""].some(v=>v.toLowerCase().includes(search.toLowerCase()))),[products,search]);
  function handleBarcodeEnter(value:string) {
    const code=value.trim();
    if(!code)return;
    const match=products.find(p=>p.barcode?.trim()===code);
    if(match){void add(match,1);setSearch("");}
    else notify("No product matches barcode "+code);
  }
  const total=items.reduce((n,x)=>n+Number(x.unit_price)*Number(x.quantity),0);
  const count=items.reduce((n,x)=>n+Number(x.quantity),0);

  async function refreshItems() {
    if(!cartId)return;
    const {data,error}=await supabase!.from("cart_items").select("id,product_id,quantity,unit_price,products(name,sku)").eq("cart_id",cartId).eq("is_removed",false).order("created_at");
    if(error)throw error;
    setItems((data||[]) as unknown as CartItem[]);
  }
  async function add(p:Product, amount:1|12) {
    if(!cartId||busy)return;
    setBusy(true);
    try {
      const existing=items.find(x=>x.product_id===p.id);
      await rpc("add_cart_item",{p_cart_id:cartId,p_product_id:p.id,p_quantity:Number(existing?.quantity||0)+amount});
      await refreshItems();
      setAddChoice(null);
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }
  async function changeQuantity(item:CartItem, delta:1|-1) {
    if(!cartId||busy)return;
    const next=Number(item.quantity)+(delta*quantityStep);
    if(next<=0) {
      if(!window.confirm("Are you sure you want to delete this?"))return;
    }
    setBusy(true);
    try {
      await rpc("set_cart_item_quantity",{p_cart_id:cartId,p_cart_item_id:item.id,p_quantity:Math.max(0,next)});
      await refreshItems();
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }
  async function remove(item:CartItem) {
    if(!window.confirm("Are you sure you want to delete this?"))return;
    if(!cartId||busy)return;
    setBusy(true);
    try {
      await rpc("set_cart_item_quantity",{p_cart_id:cartId,p_cart_item_id:item.id,p_quantity:0});
      await refreshItems();
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }
  async function checkout() {
    if(!cartId||!items.length) return;
    setBusy(true);
    try {
      const result=await rpc<any>("create_sale_from_cart",{
        p_cart_id:cartId,p_method:method,p_reference:null,
        p_notes:null,p_amount_tendered:method==="cash"?total:null
      });
      setReceipt({...result,items:[...items],payment_method:method,created_at:new Date().toISOString()}); setPayOpen(false); setCartOpen(false);
      await loadCart();
      if(result.status==="completed") notify("Payment accepted. Receipt "+result.receipt_number);
      else notify("Sale recorded successfully. Receipt "+result.receipt_number);
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }
  function printReceipt() { window.print(); }

  if(loading) return <div className="page-loading">Preparing checkout…</div>;
  return <div className="pos-workspace">
    <section className="pos-products">
      <div className="pos-toolbar">
        <div className="pos-search"><Search size={18}/><input autoFocus placeholder="Search product, SKU or scan barcode…" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleBarcodeEnter(search);}}/><Barcode size={19}/></div>
        <span className="chip">{filtered.length} products</span>
      </div>
      <div className="pos-product-grid">
        {filtered.map(p=><button className="pos-product" key={p.id} onClick={()=>setAddChoice(p)} disabled={busy||(stock[p.id]??0)<=0}>
          <b>{p.name}</b><small>{p.sku}</small><span className={"stock-left "+((stock[p.id]??0)<=5?"stock-low":"")}>{(stock[p.id]??0)>0?`${stock[p.id]} left`:"Out of stock"}</span><strong>{money(p.piece_price??p.selling_price)}</strong><small className="piece-price-label">Per piece</small><span className="tap-to-add">Tap card to add</span>
        </button>)}
      </div>
      {!filtered.length&&<div className="empty-state"><Search/><b>No matching product</b><small>Try another product name or barcode.</small></div>}
    </section>
    <button type="button" className="mobile-cart-launch" aria-label={`Open basket, ${count} items, ${money(total)}`} onClick={()=>setCartOpen(true)}><ShoppingCart size={20}/><span>Basket · {count}</span><b>{money(total)}</b></button>
    <aside className={"pos-checkout"+(cartOpen?" cart-open":"")} id="pos-cart">
      <div className="checkout-heading"><div><span className="kicker">ACTIVE CHECKOUT</span><h2>Current sale</h2><small>Cashier: {profile.full_name||"Staff"}</small></div><div className="checkout-heading-actions"><button type="button" className="cart-close" aria-label="Close basket" onClick={()=>setCartOpen(false)}>×</button><span className="chip">{count} items</span><div className="quantity-mode"><button type="button" className={quantityStep===1?"selected":""} onClick={()=>setQuantityStep(1)}>Single</button><button type="button" className={quantityStep===12?"selected":""} onClick={()=>setQuantityStep(12)}>12 pieces</button></div></div></div>
      <div className="checkout-items">
        {items.map(item=><div className="checkout-item" key={item.id}>
          <div><b>{item.products?.name||"Product"}</b><small>{money(item.unit_price)} each</small></div>
          <div className="item-quantity-controls">
            <div className="quantity-stepper">
              <button type="button" aria-label="Remove quantity" disabled={busy} onClick={()=>void changeQuantity(item,-1)}><Minus size={14}/></button>
              <b>{item.quantity}</b>
              <button type="button" aria-label="Add quantity" disabled={busy} onClick={()=>void changeQuantity(item,1)}><Plus size={14}/></button>
            </div>
            <strong>{money(Number(item.unit_price)*Number(item.quantity))}</strong>
            <button className="remove-cart-item" title="Delete item" aria-label="Delete item" disabled={busy} onClick={()=>void remove(item)}><Trash2 size={14}/></button>
          </div>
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

    {addChoice&&<div className="modal-backdrop"><div className="modal-card compact"><div className="modal-head"><div><span className="kicker">ADD PRODUCT</span><h2>{addChoice.name}</h2></div><button className="icon-button" onClick={()=>setAddChoice(null)}>×</button></div><p className="form-hint">How many do you want to add?</p><div className="add-choice-actions"><button className="secondary" disabled={busy} onClick={()=>void add(addChoice,1)}><Plus size={16}/> Single (1 piece)</button><button className="primary" disabled={busy} onClick={()=>void add(addChoice,12)}><Plus size={16}/> Dozen (12 pieces)</button></div></div></div>}
    {payOpen&&<div className="modal-backdrop"><div className="modal-card"><div className="modal-head"><div><span className="kicker">PAYMENT</span><h2>Complete this sale</h2></div><button className="icon-button" onClick={()=>setPayOpen(false)}>×</button></div>
      <div className="payment-total"><small>AMOUNT DUE</small><strong>{money(total)}</strong></div>
      <label className="field-label">PAYMENT METHOD</label>
      <div className="payment-methods">
        {[["cash","Cash",Wallet],["bank_transfer","Transfer",Smartphone],["pos_card","POS / Card",CreditCard]].map(([v,l,I]:any)=><button key={v} className={method===v?"method-option selected":"method-option"} onClick={()=>setMethod(v)}><I size={18}/>{l}</button>)}
      </div>
      <p className="form-hint">{"Payment is recorded immediately. Stock is updated once the sale is saved."}</p>
      <button className="primary full modal-submit" disabled={busy} onClick={checkout}>{busy?"Processing…":"Complete sale"} <span>→</span></button>
    </div></div>}

    {receipt&&<div className="modal-backdrop"><div className="modal-card compact receipt-card"><div className="receipt-mark"><CheckCircle2 size={30}/></div><span className="kicker">SALE RECORDED</span><h2>{"Payment successful"}</h2><div className="receipt-number">{receipt.receipt_number}</div><div className="receipt-lines">{(receipt.items||[]).map((x:CartItem)=><div key={x.id}><span>{x.products?.name||"Product"} × {x.quantity}</span><b>{money(Number(x.unit_price)*Number(x.quantity))}</b></div>)}</div><strong className="receipt-total">{money(receipt.total)}</strong><p>{receipt.payment_method?.replace("_"," ")} · {dateTime(receipt.created_at)}</p>{receipt.change_due>0&&<p>Change due: {money(receipt.change_due)}</p>}<p className="form-hint">{"This sale is complete and stock has been deducted."}</p><div className="receipt-actions"><button className="secondary" onClick={()=>setReceipt(null)}>New sale</button><button className="primary" onClick={printReceipt}><Printer size={15}/> Print</button></div></div></div>}
  </div>;
}
