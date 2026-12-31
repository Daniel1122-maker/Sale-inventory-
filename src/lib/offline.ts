export type OfflineProduct = { id:string; name:string; sku:string; barcode:string|null; selling_price:number; piece_price:number|null; unit:string };
export type OfflineCartItem = { id:string; product_id:string; quantity:number; unit_price:number; products:{name:string;sku:string} };
export type PendingOfflineSale = { id:string; cashier_id:string; items:OfflineCartItem[]; method:"cash"|"bank_transfer"|"pos_card"; total:number; created_at:string; status:"pending"|"syncing"|"failed"; error?:string; server_result?:any };
const DB_NAME="md-yaro-pos";
const DB_VERSION=1;
function openDb():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  if(!("indexedDB" in window)){reject(new Error("This browser does not support offline storage."));return;}
  const request=indexedDB.open(DB_NAME,DB_VERSION);
  request.onupgradeneeded=()=>{const db=request.result;
   if(!db.objectStoreNames.contains("snapshots"))db.createObjectStore("snapshots",{keyPath:"cashier_id"});
   if(!db.objectStoreNames.contains("carts"))db.createObjectStore("carts",{keyPath:"cashier_id"});
   if(!db.objectStoreNames.contains("pending_sales"))db.createObjectStore("pending_sales",{keyPath:"id"});
  };
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error("Could not open offline storage."));
 });
}
async function run<T>(store:string,mode:IDBTransactionMode,action:(s:IDBObjectStore)=>IDBRequest):Promise<T>{
 const db=await openDb();
 return new Promise((resolve,reject)=>{const tx=db.transaction(store,mode);const req=action(tx.objectStore(store));
  req.onsuccess=()=>resolve(req.result as T);req.onerror=()=>reject(req.error||new Error("Offline storage operation failed."));
  tx.oncomplete=()=>db.close();tx.onerror=()=>{db.close();reject(tx.error||new Error("Offline storage transaction failed."));};
 });
}
export async function saveSnapshot(cashier_id:string,products:OfflineProduct[],stock:Record<string,number>){await run("snapshots","readwrite",s=>s.put({cashier_id,products,stock,saved_at:new Date().toISOString()}));}
export async function readSnapshot(cashier_id:string):Promise<{products:OfflineProduct[];stock:Record<string,number>;saved_at:string}|undefined>{return run("snapshots","readonly",s=>s.get(cashier_id));}
export async function saveCart(cashier_id:string,items:OfflineCartItem[]){await run("carts","readwrite",s=>s.put({cashier_id,items,updated_at:new Date().toISOString()}));}
export async function readCart(cashier_id:string):Promise<OfflineCartItem[]>{const v=await run<any>("carts","readonly",s=>s.get(cashier_id));return v?.items||[];}
export async function queueSale(sale:PendingOfflineSale){await run("pending_sales","readwrite",s=>s.put(sale));}
export async function updateQueuedSale(sale:PendingOfflineSale){await queueSale(sale);}
export async function deleteQueuedSale(id:string){await run("pending_sales","readwrite",s=>s.delete(id));}
export async function pendingSales(cashier_id:string):Promise<PendingOfflineSale[]>{const all=await run<PendingOfflineSale[]>("pending_sales","readonly",s=>s.getAll());return all.filter(x=>x.cashier_id===cashier_id&&x.error!=="Synced").sort((a,b)=>a.created_at.localeCompare(b.created_at));}
