import { useEffect, useMemo, useRef, useState } from "react";
import { Barcode, CheckCircle2, CreditCard, Minus, Plus, Printer, Search, ShieldCheck, ShoppingCart, Smartphone, Trash2, Wallet } from "lucide-react";
import { dateTime, money, messageOf, rpc } from "../lib/queries";
import { supabase } from "../lib/supabase";
import { OfflineCartItem, OfflineProduct, PendingOfflineSale, pendingSales, queueSale, readCart, readSnapshot, saveCart, saveSnapshot, updateQueuedSale } from "../lib/offline";

type Product = { id:string; name:string; sku:string; barcode:string|null; selling_price:number; piece_price:number|null; unit:string; image_url:string|null };
type CartItem = { id:string; product_id:string; quantity:number; unit_price:number; products?:{name:string;sku:string} };
type Profile = { id:string; full_name:string|null; role:string };

export default function POS({ profile, notify }: { profile:Profile; notify:(s:string)=>void }) {
 const [products,setProducts]=useState<Product[]>([]),[stock,setStock]=useState<Record<string,number>>({});
 const [items,setItems]=useState<CartItem[]>([]),[cartId,setCartId]=useState<string|null>(null),[search,setSearch]=useState("");
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[payOpen,setPayOpen]=useState(false);
 const [method,setMethod]=useState("cash"),[receipt,setReceipt]=useState<any>(null),[addChoice,setAddChoice]=useState<Product|null>(null);
 const [quantityStep,setQuantityStep]=useState<1|12>(1),[cartOpen,setCartOpen]=useState(false);
 const [online,setOnline]=useState(navigator.onLine),[pendingCount,setPendingCount]=useState(0);
 const syncing=useRef(false);

 async function loadProducts(){
  if(!supabase)return;
  try{
   if(!navigator.onLine)throw new Error("offline");
   const {data,error}=await supabase.from("products").select("id,name,sku,barcode,selling_price,piece_price,unit,image_url").eq("status","active").order("name").limit(500);
   if(error)throw error;
   const inventory=await supabase.from("inventory").select("product_id,quantity_on_hand,quantity_reserved");
   if(inventory.error)throw inventory.error;
   const nextProducts=(data||[]) as Product[];
   const nextStock=Object.fromEntries((inventory.data||[]).map((x:any)=>[x.product_id,Math.max(0,Number(x.quantity_on_hand)-Number(x.quantity_reserved))]));
   setProducts(nextProducts);setStock(nextStock);await saveSnapshot(profile.id,nextProducts as OfflineProduct[],nextStock);setOnline(true);
  }catch(error){
   const cached=await readSnapshot(profile.id);
   if(!cached)throw new Error(navigator.onLine?messageOf(error):"Connect once to download products before using offline sales.");
   setProducts(cached.products);setStock(cached.stock);setOnline(false);
  }
 }
 async function loadCart(){
  if(!supabase||!navigator.onLine){setCartId(null);setItems(await readCart(profile.id));setOnline(false);return;}
  try{
   let id=await rpc<string|null>("get_open_cart");
   if(!id)id=await rpc<string>("start_cart",{p_device_id:null});
   const {data,error}=await supabase.from("cart_items").select("id,product_id,quantity,unit_price,products(name,sku)").eq("cart_id",id).eq("is_removed",false).order("created_at");
   if(error)throw error;
   let rows=(data||[]) as unknown as CartItem[];
   const localRows=await readCart(profile.id);
   if(localRows.length){
    for(const serverItem of rows)if(!localRows.some(item=>item.product_id===serverItem.product_id))await rpc("set_cart_item_quantity",{p_cart_id:id,p_cart_item_id:serverItem.id,p_quantity:0});
    for(const local of localRows)await rpc("add_cart_item",{p_cart_id:id,p_product_id:local.product_id,p_quantity:local.quantity});
    const refreshed=await supabase.from("cart_items").select("id,product_id,quantity,unit_price,products(name,sku)").eq("cart_id",id).eq("is_removed",false).order("created_at");
    if(refreshed.error)throw refreshed.error;rows=(refreshed.data||[]) as unknown as CartItem[];
   }
   setCartId(id);setItems(rows);await saveCart(profile.id,rows as OfflineCartItem[]);setOnline(true);
  }catch(error){
   setCartId(null);setItems(await readCart(profile.id));setOnline(false);
   if(navigator.onLine)notify("Using the saved basket because the server is not reachable.");
  }
 }
 async function refresh(){setLoading(true);try{await Promise.all([loadProducts(),loadCart()]);}catch(error){notify(messageOf(error));}finally{setLoading(false);}}
 async function syncPending(){
  if(syncing.current||!navigator.onLine||!supabase)return;
  syncing.current=true;
  try{
   const queue=await pendingSales(profile.id);setPendingCount(queue.length);let synced=0;
   for(const sale of queue){
    if(!navigator.onLine)break;
    try{
     await updateQueuedSale({...sale,status:"syncing",error:undefined});
     const result=await rpc<any>("sync_offline_sale",{p_client_sale_id:sale.id,p_items:sale.items.map(item=>({product_id:item.product_id,quantity:item.quantity,unit_price:item.unit_price})),p_method:sale.method,p_amount_tendered:null});
     await updateQueuedSale({...sale,status:"failed",server_result:result,error:"Synced"});synced++;
    }catch(error){await updateQueuedSale({...sale,status:"failed",error:messageOf(error)});notify("An offline sale needs attention: "+messageOf(error));}
   }
   const remaining=await pendingSales(profile.id);setPendingCount(remaining.length);
   if(synced>0&&remaining.length===0){notify("Offline sales synced successfully.");await refresh();}
  }finally{syncing.current=false;}
 }
 useEffect(()=>{
  void refresh();
  const onOnline=()=>{setOnline(true);void syncPending();void refresh();};
  const onOffline=()=>setOnline(false);
  window.addEventListener("online",onOnline);window.addEventListener("offline",onOffline);
  return()=>{window.removeEventListener("online",onOnline);window.removeEventListener("offline",onOffline);};
 },[profile.id]);
 useEffect(()=>{if(online)void syncPending();},[online]);

 const filtered=useMemo(()=>products.filter(p=>[p.name,p.sku,p.barcode||""].some(v=>v.toLowerCase().includes(search.toLowerCase()))),[products,search]);
 const total=items.reduce((n,x)=>n+Number(x.unit_price)*Number(x.quantity),0);
 const count=items.reduce((n,x)=>n+Number(x.quantity),0);
 function handleBarcodeEnter(value:string){
  const code=value.trim();if(!code)return;
  const match=products.find(p=>p.barcode?.trim()===code);
  if(match){void add(match,1);setSearch("");}else notify("No product matches barcode "+code+". Search by name or SKU instead.");
 }
 async function refreshItems(){
  if(!cartId||!supabase)return;
  const {data,error}=await supabase.from("cart_items").select("id,product_id,quantity,unit_price,products(name,sku)").eq("cart_id",cartId).eq("is_removed",false).order("created_at");
  if(error)throw error;const rows=(data||[]) as unknown as CartItem[];setItems(rows);await saveCart(profile.id,rows as OfflineCartItem[]);
 }
 async function add(p:Product,amount:1|12){
  if(busy)return;const existing=items.find(x=>x.product_id===p.id);
  if(!navigator.onLine||!cartId){
   const available=Number(stock[p.id]??0);
   if(Number(existing?.quantity||0)+amount>available){notify("Not enough cached stock for "+p.name+". Connect to refresh stock.");return;}
   const next=[...items.filter(x=>x.product_id!==p.id),{id:existing?.id||"local-"+p.id,product_id:p.id,quantity:Number(existing?.quantity||0)+amount,unit_price:Number(p.piece_price??p.selling_price),products:{name:p.name,sku:p.sku}}];
   setItems(next);await saveCart(profile.id,next as OfflineCartItem[]);setOnline(false);setAddChoice(null);return;
  }
  setBusy(true);try{await rpc("add_cart_item",{p_cart_id:cartId,p_product_id:p.id,p_quantity:Number(existing?.quantity||0)+amount});await refreshItems();setAddChoice(null);}
  catch(error){
   if(!navigator.onLine||/fetch|network|timeout/i.test(messageOf(error).toLowerCase())){
    setCartId(null);const available=Number(stock[p.id]??0);
    if(Number(existing?.quantity||0)+amount>available){notify("Not enough cached stock for "+p.name+".");}
    else{const next=[...items.filter(x=>x.product_id!==p.id),{id:existing?.id||"local-"+p.id,product_id:p.id,quantity:Number(existing?.quantity||0)+amount,unit_price:Number(p.piece_price??p.selling_price),products:{name:p.name,sku:p.sku}}];setItems(next);await saveCart(profile.id,next as OfflineCartItem[]);setOnline(false);setAddChoice(null);}
   }else notify(messageOf(error));
  }finally{setBusy(false);}
 }
 async function changeQuantity(item:CartItem,delta:1|-1){
  const next=Number(item.quantity)+(delta*quantityStep);
  if(next<=0&&!window.confirm("Are you sure you want to delete this?"))return;
  if(!navigator.onLine||!cartId){const rows=items.map(x=>x.id===item.id?{...x,quantity:Math.max(0,next)}:x).filter(x=>x.quantity>0);setItems(rows);await saveCart(profile.id,rows as OfflineCartItem[]);return;}
  if(busy)return;setBusy(true);try{await rpc("set_cart_item_quantity",{p_cart_id:cartId,p_cart_item_id:item.id,p_quantity:Math.max(0,next)});await refreshItems();}
  catch(error){
   if(!navigator.onLine||/fetch|network|timeout/i.test(messageOf(error).toLowerCase())){
    setCartId(null);const rows=items.map(x=>x.id===item.id?{...x,quantity:Math.max(0,next)}:x).filter(x=>x.quantity>0);setItems(rows);await saveCart(profile.id,rows as OfflineCartItem[]);setOnline(false);
   }else notify(messageOf(error));
  }finally{setBusy(false);}
 }
 async function remove(item:CartItem){
  if(!window.confirm("Are you sure you want to delete this?"))return;
  if(!navigator.onLine||!cartId){const rows=items.filter(x=>x.id!==item.id);setItems(rows);await saveCart(profile.id,rows as OfflineCartItem[]);return;}
  if(busy)return;setBusy(true);try{await rpc("set_cart_item_quantity",{p_cart_id:cartId,p_cart_item_id:item.id,p_quantity:0});await refreshItems();}
  catch(error){
   if(!navigator.onLine||/fetch|network|timeout/i.test(messageOf(error).toLowerCase())){
    setCartId(null);const rows=items.filter(x=>x.id!==item.id);setItems(rows);await saveCart(profile.id,rows as OfflineCartItem[]);setOnline(false);
   }else notify(messageOf(error));
  }finally{setBusy(false);}
 }
 async function checkout(){
  if(!items.length)return;
  if(!navigator.onLine||!cartId){
   const sale:PendingOfflineSale={id:crypto.randomUUID(),cashier_id:profile.id,items:[...items] as OfflineCartItem[],method:method as PendingOfflineSale["method"],total,created_at:new Date().toISOString(),status:"pending"};
   try{
    await queueSale(sale);const nextStock={...stock};items.forEach(item=>{nextStock[item.product_id]=Math.max(0,Number(nextStock[item.product_id]||0)-Number(item.quantity));});
    setStock(nextStock);await saveSnapshot(profile.id,products as OfflineProduct[],nextStock);
    setReceipt({receipt_number:"OFF-"+sale.id.slice(0,8).toUpperCase(),items:[...items],payment_method:method,created_at:sale.created_at,total,change_due:0,offline:true});
    setItems([]);await saveCart(profile.id,[]);setCartOpen(false);setPayOpen(false);setOnline(false);setPendingCount((await pendingSales(profile.id)).length);
    notify("Sale saved on this device. It will sync when internet returns.");
   }catch(error){notify(messageOf(error));}return;
  }
  setBusy(true);try{
   const result=await rpc<any>("create_sale_from_cart",{p_cart_id:cartId,p_method:method,p_reference:null,p_notes:null,p_amount_tendered:method==="cash"?total:null});
   setReceipt({...result,items:[...items],payment_method:method,created_at:new Date().toISOString()});setPayOpen(false);setCartOpen(false);await loadCart();notify("Sale recorded successfully. Receipt "+result.receipt_number);
  }catch(error){notify(messageOf(error));}finally{setBusy(false);}
 }
 function printReceipt(){window.print();}
 if(loading)return <div className="page-loading">Preparing checkout…</div>;

 return <div className="pos-workspace">
  <section className="pos-products">
   <div className="pos-toolbar">
    <div className="offline-status" role="status">{online?"Online · ready to sync":"Offline mode · sales saved on this device"}{pendingCount>0?" · "+pendingCount+" pending":""}</div>
    <div className="pos-search"><Search size={18}/><input autoFocus placeholder="Search product, SKU or scan barcode…" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleBarcodeEnter(search);}}/><Barcode size={19}/></div>
    <span className="chip">{filtered.length} products</span>
   </div>
   <div className="pos-product-grid">{filtered.map(p=><button className="pos-product" key={p.id} onClick={()=>setAddChoice(p)} disabled={busy||(stock[p.id]??0)<=0}>
    <b>{p.name}</b><small>{p.sku}</small><span className={"stock-left "+((stock[p.id]??0)<=5?"stock-low":"")}>{(stock[p.id]??0)>0?String(stock[p.id])+" left":"Out of stock"}</span><strong>{money(p.piece_price??p.selling_price)}</strong><small className="piece-price-label">Per piece</small><span className="tap-to-add">Tap card to add</span>
   </button>)}</div>
   {!filtered.length&&<div className="empty-state"><Search/><b>No matching product</b><small>Try another product name or barcode.</small></div>}
  </section>
  <button type="button" className="mobile-cart-launch" aria-label={"Open basket, "+count+" items, "+money(total)} onClick={()=>setCartOpen(true)}><ShoppingCart size={20}/><span>Basket · {count}</span><b>{money(total)}</b></button>
  <aside className={"pos-checkout"+(cartOpen?" cart-open":"")} id="pos-cart">
   <div className="checkout-heading"><div><span className="kicker">ACTIVE CHECKOUT</span><h2>Current sale</h2><small>Cashier: {profile.full_name||"Staff"}</small></div><div className="checkout-heading-actions"><button type="button" className="cart-close" aria-label="Close basket" onClick={()=>setCartOpen(false)}>×</button><span className="chip">{count} items</span><div className="quantity-mode"><button type="button" className={quantityStep===1?"selected":""} onClick={()=>setQuantityStep(1)}>Single</button><button type="button" className={quantityStep===12?"selected":""} onClick={()=>setQuantityStep(12)}>12 pieces</button></div></div></div>
   <div className="checkout-items">{items.map(item=><div className="checkout-item" key={item.id}>
    <div><b>{item.products?.name||"Product"}</b><small>{money(item.unit_price)} each</small></div>
    <div className="item-quantity-controls"><div className="quantity-stepper"><button type="button" aria-label="Remove quantity" disabled={busy} onClick={()=>void changeQuantity(item,-1)}><Minus size={14}/></button><b>{item.quantity}</b><button type="button" aria-label="Add quantity" disabled={busy} onClick={()=>void changeQuantity(item,1)}><Plus size={14}/></button></div><strong>{money(Number(item.unit_price)*Number(item.quantity))}</strong><button className="remove-cart-item" title="Delete item" aria-label="Delete item" disabled={busy} onClick={()=>void remove(item)}><Trash2 size={14}/></button></div>
   </div>)}{!items.length&&<div className="empty-state basket-empty"><ShoppingCart/><b>Your basket is empty</b><small>Tap a product to add it to this sale.</small></div>}</div>
   <div className="checkout-summary"><div><span>Items</span><b>{count}</b></div><div><span>Subtotal</span><b>{money(total)}</b></div><div className="grand-total"><span>Total due</span><strong>{money(total)}</strong></div><button className="primary full" disabled={!items.length||busy} onClick={()=>setPayOpen(true)}>Proceed to payment <span>→</span></button><p className="checkout-safety"><ShieldCheck size={14}/> Stock is deducted only after payment is confirmed.</p></div>
  </aside>
  {addChoice&&<div className="modal-backdrop"><div className="modal-card compact"><div className="modal-head"><div><span className="kicker">ADD PRODUCT</span><h2>{addChoice.name}</h2></div><button className="icon-button" onClick={()=>setAddChoice(null)}>×</button></div><p className="form-hint">How many do you want to add?</p><div className="add-choice-actions"><button className="secondary" disabled={busy} onClick={()=>void add(addChoice,1)}><Plus size={16}/> Single (1 piece)</button><button className="primary" disabled={busy} onClick={()=>void add(addChoice,12)}><Plus size={16}/> Dozen (12 pieces)</button></div></div></div>}
  {payOpen&&<div className="modal-backdrop"><div className="modal-card"><div className="modal-head"><div><span className="kicker">PAYMENT</span><h2>Complete this sale</h2></div><button className="icon-button" onClick={()=>setPayOpen(false)}>×</button></div><div className="payment-total"><small>AMOUNT DUE</small><strong>{money(total)}</strong></div><label className="field-label">PAYMENT METHOD</label><div className="payment-methods">{[["cash","Cash",Wallet],["bank_transfer","Transfer",Smartphone],["pos_card","POS / Card",CreditCard]].map(([v,l,I]:any)=><button key={v} className={method===v?"method-option selected":"method-option"} onClick={()=>setMethod(v)}><I size={18}/>{l}</button>)}</div><p className="form-hint">{!online?"Offline mode records the selected method (Cash, Transfer or POS/Card). Payment is not verified by the app while offline.":"Payment is recorded immediately. Stock is updated once the sale is saved."}</p><button className="primary full modal-submit" disabled={busy} onClick={()=>void checkout()}>{busy?"Processing…":"Complete sale"} <span>→</span></button></div></div>}
  {receipt&&<div className="modal-backdrop"><div className="modal-card compact receipt-card"><div className="receipt-mark"><CheckCircle2 size={30}/></div><span className="kicker">{receipt.offline?"SALE SAVED OFFLINE":"SALE RECORDED"}</span><h2>{receipt.offline?"Waiting to sync":"Payment successful"}</h2><div className="receipt-number">{receipt.receipt_number}</div>{receipt.offline&&<div className="offline-receipt-note">OFFLINE · NOT YET SYNCED · METHOD NOT VERIFIED</div>}<div className="receipt-lines">{(receipt.items||[]).map((x:CartItem)=><div key={x.id}><span>{x.products?.name||"Product"} × {x.quantity}</span><b>{money(Number(x.unit_price)*Number(x.quantity))}</b></div>)}</div><strong className="receipt-total">{money(receipt.total)}</strong><p>{receipt.payment_method?.replace("_"," ")} · {dateTime(receipt.created_at)}</p>{receipt.change_due>0&&<p>Change due: {money(receipt.change_due)}</p>}<p className="form-hint">{receipt.offline?"Saved on this device. The selected payment method is recorded only; confirm the actual payment separately. The server will validate stock and current prices when internet returns.":"This sale is complete and stock has been deducted."}</p><div className="receipt-actions"><button className="secondary" onClick={()=>setReceipt(null)}>New sale</button><button className="primary" onClick={printReceipt}><Printer size={15}/> Print</button></div></div></div>}
 </div>;
}
