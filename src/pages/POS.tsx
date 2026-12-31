import { useEffect, useMemo, useRef, useState } from "react";
import { Barcode, CheckCircle2, CreditCard, Minus, Plus, Printer, Search, ShieldCheck, ShoppingCart, Smartphone, Trash2, Wallet } from "lucide-react";
import { dateTime, money, messageOf, rpc } from "../lib/queries";
import { supabase } from "../lib/supabase";
import { OfflineCartItem, OfflineProduct, PendingOfflineSale, pendingSales, queueSale, readCart, readSnapshot, saveCart, saveSnapshot, updateQueuedSale } from "../lib/offline";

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
  const [online,setOnline]=useState(navigator.onLine);
  const [pendingCount,setPendingCount]=useState(0);
  const syncing=useRef(false);

  async function loadProducts() {
    if(!supabase) return;
    if(!navigator.onLine){
      const cached=await readSnapshot(profile.id);
      if(cached){setProducts(cached.products);setStock(cached.stock);setOnline(false);return;}
      throw new Error("Connect to the internet once to download products for offline sales.");
    }
    const {data,error}=await supabase.from("products").select("id,name,sku,barcode,selling_price,piece_price,unit,image_url").eq("status","active").order("name").limit(500);
    if(error) throw error;
    const inventory=await supabase.from("inventory").select("product_id,quantity_on_hand,quantity_reserved");
    if(inventory.error) throw inventory.error;
    const nextProducts=(data||[]) as Product[];
    const nextStock=Object.fromEntries((inventory.data||[]).map((x:any)=>[x.product_id,Math.max(0,Number(x.quantity_on_hand)-Number(x.quantity_reserved))]));
    setProducts(nextProducts);setStock(nextStock);
    await saveSnapshot(profile.id,nextProducts as OfflineProduct[],nextStock);
    setOnline(true);
  }
  async function loadCart() {
    if(!supabase||!navigator.onLine){setItems(await readCart(profile.id));setOnline(false);return;}
    try{
      let id=await rpc<string|null>("get_open_cart");
      if(!id)id=await rpc<string>("start_cart",{p_device_id:null});
      setCartId(id);
      const {data,error}=await supabase.from("cart_items").select("id,product_id,quantity,unit_price,products(name,sku)").eq("cart_id",id).eq("is_removed",false).order("created_at");
      if(error)throw error;
      let rows=(data||[]) as unknown as CartItem[];
      const localRows=await readCart(profile.id);
      if(localRows.length){
        for(const serverItem of rows){
          const local=localRows.find(item=>item.product_id===serverItem.product_id);
          if(!local)await rpc("set_cart_item_quantity",{p_cart_id:id,p_cart_item_id:serverItem.id,p_quantity:0});
        }
        for(const local of localRows){
          await rpc("add_cart_item",{p_cart_id:id,p_product_id:local.product_id,p_quantity:local.quantity});
        }
        const refreshed=await supabase.from("cart_items").select("id,product_id,quantity,unit_price,products(name,sku)").eq("cart_id",id).eq("is_removed",false).order("created_at");
        if(refreshed.error)throw refreshed.error;
        rows=(refreshed.data||[]) as unknown as CartItem[];
      }
      setItems(rows);await saveCart(profile.id,rows as OfflineCartItem[]);
      setOnline(true);
    }catch(error){
      if(navigator.onLine)throw error;
      setOnline(false);setItems(await readCart(profile.id));
    }
  }
  async function refresh() {
    setLoading(true);
    try { await Promise.all([loadProducts(),loadCart()]); }
    catch(e) { notify(messageOf(e)); }
    finally { setLoading(false); }
  }
  async function syncPending(){
    if(syncing.current||!navigator.onLine||!supabase)return;
    syncing.current=true;
    try{
      const queue=await pendingSales(profile.id);
      setPendingCount(queue.length);
      for(const sale of queue){
        if(!navigator.onLine)break;
        try{
          await updateQueuedSale({...sale,status:"syncing",error:undefined});
          const result=await rpc<any>("sync_offline_sale",{p_client_sale_id:sale.id,p_items:sale.items.map(item=>({product_id:item.product_id,quantity:item.quantity})),p_method:"cash",p_amount_tendered:sale.total});
          await updateQueuedSale({...sale,status:"failed",server_result:result,error:"Synced"});
        }catch(error){
          await updateQueuedSale({...sale,status:"failed",error:messageOf(error)});
          notify("An offline sale needs attention: "+messageOf(error));
        }
      }
      const remaining=(await pendingSales(profile.id)).filter(x=>x.error!=="Synced");
      setPendingCount(remaining.length);
      if(remaining.length===0){notify("Offline sales synced successfully.");await refresh();}
    }finally{syncing.current=false;}
  }
  useEffect(()=>{
    void refresh();
    const onlineHandler=()=>{setOnline(true);void syncPending();void refresh();};
    const offlineHandler=()=>setOnline(false);
    window.addEventListener("online",onlineHandler);window.addEventListener("offline",offlineHandler);
    return()=>{window.removeEventListener("online",onlineHandler);window.removeEventListener("offline",offlineHandler);};
  },[profile.id]);
  useEffect(()=>{if(online)void syncPending();},[online]);
  async function add(p:Product, amount:1|12) {
    if(busy)return;
    const existing=items.find(x=>x.product_id===p.id);
    if(!navigator.onLine||!cartId){
      const available=Number(stock[p.id]??0);
      if(Number(existing?.quantity||0)+amount>available){notify("Not enough cached stock for "+p.name+". Connect to refresh stock.");return;}
      const next=[...items.filter(x=>x.product_id!==p.id),{id:existing?.id||"local-"+p.id,product_id:p.id,quantity:Number(existing?.quantity||0)+amount,unit_price:Number(p.piece_price??p.selling_price),products:{name:p.name,sku:p.sku}}];
      setItems(next);await saveCart(profile.id,next as OfflineCartItem[]);setOnline(false);setAddChoice(null);return;
    }
    setBusy(true);
    try {
      await rpc("add_cart_item",{p_cart_id:cartId,p_product_id:p.id,p_quantity:Number(existing?.quantity||0)+amount});
      await refreshItems();setAddChoice(null);
    } catch(e) { notify(messageOf(e)); }
    finally { setBusy(false); }
  }  async function changeQuantity(item:CartItem, delta:1|-1) {
    const next=Number(item.quantity)+(delta*quantityStep);
    if(next<=0&&!window.confirm("Are you sure you want to delete this?"))return;
    if(!navigator.onLine||!cartId){
      const rows=items.map(x=>x.id===item.id?{...x,quantity:Math.max(0,next)}:x).filter(x=>x.quantity>0);
      setItems(rows);await saveCart(profile.id,rows as OfflineCartItem[]);return;
    }
    if(busy)return;setBusy(true);
    try{await rpc("set_cart_item_quantity",{p_cart_id:cartId,p_cart_item_id:item.id,p_quantity:Math.max(0,next)});await refreshItems();}
    catch(e){notify(messageOf(e));}finally{setBusy(false);}
  }  async function remove(item:CartItem) {
    if(!window.confirm("Are you sure you want to delete this?"))return;
    if(!navigator.onLine||!cartId){const rows=items.filter(x=>x.id!==item.id);setItems(rows);await saveCart(profile.id,rows as OfflineCartItem[]);return;}
    if(busy)return;setBusy(true);
    try{await rpc("set_cart_item_quantity",{p_cart_id:cartId,p_cart_item_id:item.id,p_quantity:0});await refreshItems();}
    catch(e){notify(messageOf(e));}finally{setBusy(false);}
  }  async function checkout() {
    if(!items.length)return;
    if(!navigator.onLine||!cartId){
      if(method!=="cash"){notify("Offline checkout is available for cash payments only. Transfer and POS payments need internet verification.");return;}
      const sale:PendingOfflineSale={id:crypto.randomUUID(),cashier_id:profile.id,items:[...items] as OfflineCartItem[],method:"cash",total,created_at:new Date().toISOString(),status:"pending"};
      try{
        await queueSale(sale);
        const nextStock={...stock};items.forEach(item=>{nextStock[item.product_id]=Math.max(0,Number(nextStock[item.product_id]||0)-Number(item.quantity));});
        setStock(nextStock);await saveSnapshot(profile.id,products as OfflineProduct[],nextStock);
        setReceipt({receipt_number:"OFF-"+sale.id.slice(0,8).toUpperCase(),items:[...items],payment_method:"cash",created_at:sale.created_at,total,change_due:0,offline:true});
        setItems([]);await saveCart(profile.id,[]);setCartOpen(false);setPayOpen(false);setOnline(false);
        setPendingCount((await pendingSales(profile.id)).length);
        notify("Sale saved on this device. It will sync when internet returns.");
      }catch(error){notify(messageOf(error));}
      return;
    }
    setBusy(true);
    try {
      const result=await rpc<any>("create_sale_from_cart",{p_cart_id:cartId,p_method:method,p_reference:null,p_notes:null,p_amount_tendered:method==="cash"?total:null});
      setReceipt({...result,items:[...items],payment_method:method,created_at:new Date().toISOString()});setPayOpen(false);setCartOpen(false);
      await loadCart();if(result.status==="completed")notify("Payment accepted. Receipt "+result.receipt_number);else notify("Sale recorded successfully. Receipt "+result.receipt_number);
    }catch(e){notify(messageOf(e));}finally{setBusy(false);}
  }
