import { useEffect, useMemo, useState } from "react";
import { Activity, Barcode, Bell, Boxes, CheckCircle2, ChevronDown, Clock3, LayoutDashboard, LogOut, Package, Plus, Search, ShieldCheck, ShoppingBag, ShoppingCart, Users, Wallet } from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

type Profile = { id: string; full_name: string | null; role: string; is_active: boolean };
type Product = { id: string; name: string; sku: string | null; barcode: string | null; selling_price: number; status: string };
type Section = "overview" | "checkout" | "products" | "inventory" | "sales" | "team" | "reports";
const money = (v: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(v || 0);
const adminRoles = ["owner", "manager", "supervisor"];

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [booting, setBooting] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState<Section>("overview");
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState({ sales: 0, products: 0, team: 0, stock: 0 });
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!supabase) { setBooting(false); return; }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    setBooting(false);
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let alive = true;
    async function loadProfile() {
      if (!supabase || !session?.user) { setProfile(null); return; }
      const { data, error: profileError } = await supabase.from("profiles").select("id,full_name,role,is_active").eq("id", session.user.id).maybeSingle();
      if (!alive) return;
      if (profileError) { setError(profileError.message); return; }
      setProfile(data as Profile | null);
      if (data?.is_active) setSection(data.role === "cashier" ? "checkout" : "overview");
    }
    loadProfile();
    return () => { alive = false; };
  }, [session]);

  useEffect(() => {
    let alive = true;
    async function loadData() {
      if (!supabase || !profile?.is_active) return;
      const [p, t, s, i] = await Promise.all([
        supabase.from("products").select("id", { count: "exact", head: true }).eq("status", "active"),
        adminRoles.includes(profile.role) ? supabase.from("profiles").select("id", { count: "exact", head: true }).eq("is_active", true) : Promise.resolve({ count: null }),
        adminRoles.includes(profile.role) ? supabase.from("sales").select("id", { count: "exact", head: true }).eq("status", "completed") : Promise.resolve({ count: null }),
        adminRoles.includes(profile.role) ? supabase.from("inventory").select("quantity_on_hand,quantity_reserved") : Promise.resolve({ data: [] })
      ]);
      if (!alive) return;
      const stock = ((i as any).data || []).reduce((n: number, x: any) => n + Number(x.quantity_on_hand || 0) - Number(x.quantity_reserved || 0), 0);
      setStats({ products: p.count || 0, team: (t as any).count || 0, sales: (s as any).count || 0, stock });
      const { data } = await supabase.from("products").select("id,name,sku,barcode,selling_price,status").eq("status", "active").order("name").limit(100);
      if (alive && data) setProducts(data as Product[]);
    }
    loadData();
    return () => { alive = false; };
  }, [profile]);

  const filtered = useMemo(() => products.filter(p => [p.name, p.sku || "", p.barcode || ""].some(x => x.toLowerCase().includes(search.toLowerCase()))), [products, search]);
  async function login(e: React.FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); setError("");
    const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (loginError) setError(loginError.message);
    setBusy(false);
  }
  async function logout() { await supabase?.auth.signOut(); setProfile(null); }
  const isAdmin = !!profile && adminRoles.includes(profile.role);
  if (booting) return <div className="center">Loading workspace…</div>;
  if (!isSupabaseConfigured) return <div className="center"><div className="mark">N</div><h2>Connect your store database</h2><p>Add the Supabase URL and publishable key in <code>.env.local</code>. Never use a service-role key in the frontend.</p></div>;
  if (!session) return <div className="login"><div className="login-art"><div className="brand"><div className="mark">N</div><div><b>northstar</b><small>STORE OPERATIONS</small></div></div><div><span className="kicker">ONE STORE. COMPLETE CONTROL.</span><h1>Run your store<br/><em>with clarity.</em></h1><p>A calmer, smarter way to manage every checkout, product and shift.</p></div><small className="copyright">BUILT FOR BETTER BUSINESS · NIGERIA</small></div><div className="login-side"><div className="login-box"><span className="kicker">WELCOME BACK</span><h2>Sign in to your<br/>workspace.</h2><p>Use the staff account provided by your store administrator.</p><form onSubmit={login}><label>EMAIL ADDRESS</label><input type="email" autoComplete="username" placeholder="you@store.com" value={email} onChange={e=>setEmail(e.target.value)} required/><label>PASSWORD</label><input type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={e=>setPassword(e.target.value)} required/>{error && <div className="error">{error}</div>}<button className="primary full" disabled={busy}>{busy ? "Signing in…" : "Sign in securely"} <span>→</span></button></form><div className="secure"><ShieldCheck size={16}/> Protected staff access</div></div><small className="login-copy">© 2026 NORTHSTAR STORE SYSTEM</small></div></div>;
  if (!profile) return <div className="center">Loading staff profile… {error}</div>;
  if (!profile.is_active) return <div className="center"><h2>Account paused</h2><p>Ask an administrator to reactivate your staff account.</p><button className="secondary" onClick={logout}>Sign out</button></div>;

  const nav: {key:Section;label:string;icon:any;admin?:boolean}[] = [
    {key:"overview",label:"Overview",icon:LayoutDashboard,admin:true},{key:"checkout",label:"Point of sale",icon:ShoppingCart},
    {key:"products",label:"Products",icon:Package,admin:true},{key:"inventory",label:"Inventory",icon:Boxes,admin:true},
    {key:"sales",label:"Sales",icon:Wallet,admin:true},{key:"team",label:"Team",icon:Users,admin:true},{key:"reports",label:"Reports",icon:Activity,admin:true}
  ];
  const title = nav.find(x=>x.key===section)?.label || "Overview";
  return <div className="shell"><aside className="sidebar"><div className="brand"><div className="mark">N</div><div><b>northstar</b><small>STORE OPERATIONS</small></div></div><div className="branch"><b>Supermarket</b><small>Main branch</small><ChevronDown size={15}/></div><span className="nav-label">WORKSPACE</span><nav>{nav.filter(x=>!x.admin||isAdmin).map(x=><button key={x.key} className={section===x.key?"nav active":"nav"} onClick={()=>setSection(x.key)}><x.icon size={18}/>{x.label}</button>)}</nav><div className="side-bottom"><div className="secure"><ShieldCheck size={16}/> Secure staff workspace</div><button className="staff" onClick={logout}><span className="avatar">{(profile.full_name||"S").slice(0,1).toUpperCase()}</span><span><b>{profile.full_name||session.user.email}</b><small>{profile.role}</small></span><LogOut size={16}/></button></div></aside><main className="main"><header className="topbar"><div><span className="kicker">STORE OPERATIONS / {title.toUpperCase()}</span><h1>{title}{section==="overview" ? ", "+(profile.full_name||"there").split(" ")[0]+"." : ""}</h1></div><div className="top-right"><span className="live"><i/> SYSTEM CONNECTED</span><button className="bell"><Bell size={18}/></button><span className="avatar">{(profile.full_name||"S").slice(0,1).toUpperCase()}</span></div></header>{notice&&<div className="notice">{notice}<button onClick={()=>setNotice("")}>×</button></div>}
  {section==="overview"&&isAdmin&&<><div className="welcome"><div><span className="kicker">YOUR STORE AT A GLANCE</span><h2>Everything in its right place.</h2><p>Live figures loaded from your store database.</p></div><BriefcaseIcon/></div><div className="section-title"><div><h3>Store overview</h3><p>Current operational snapshot</p></div><span className="chip"><Clock3 size={14}/> Africa/Lagos</span></div><div className="stats">{[{label:"COMPLETED SALES",value:stats.sales,icon:ShoppingBag,note:"All-time completed transactions"},{label:"ACTIVE PRODUCTS",value:stats.products,icon:Package,note:"Available in catalogue"},{label:"AVAILABLE STOCK",value:stats.stock,icon:Boxes,note:"On hand less reserved units"},{label:"ACTIVE TEAM",value:stats.team,icon:Users,note:"Enabled staff accounts"}].map(x=><div className="stat" key={x.label}><div><span>{x.label}</span><x.icon size={18}/></div><strong>{x.value.toLocaleString()}</strong><small>{x.note}</small></div>)}</div><div className="lower"><div className="panel"><div className="panel-head"><div><h3>Operations</h3><p>Core store activity</p></div><span className="status">● CONNECTED</span></div><div className="activity"><ShoppingCart/><div><b>Checkout workspace</b><small>Cashiers can access their point of sale</small></div><CheckCircle2/></div><div className="activity"><ShieldCheck/><div><b>Role-based access</b><small>Staff access is determined by account role</small></div><CheckCircle2/></div><div className="activity"><Wallet/><div><b>Verified payments</b><small>Payment confirmation workflow is in development</small></div><Clock3/></div></div><div className="panel dark"><span className="kicker">NEXT MILESTONE</span><div className="round-icon"><Wallet/></div><h3>Verified payments</h3><p>Cash, transfer and POS transactions will be reconciled before a sale is finalized.</p><div className="progress"><i/></div><small>Secure checkout workflow · In development</small></div></div></>}
  {section==="checkout"&&<Checkout products={filtered} search={search} setSearch={setSearch} setNotice={setNotice}/>}
  {section==="products"&&isAdmin&&<><div className="section-title"><div><h3>Product catalogue</h3><p>Active products and selling prices.</p></div><span className="chip">{filtered.length} loaded</span></div><div className="table"><div className="search"><Search size={16}/><input placeholder="Search products…" value={search} onChange={e=>setSearch(e.target.value)}/></div><table><thead><tr><th>PRODUCT</th><th>SKU / BARCODE</th><th>SELLING PRICE</th><th>STATUS</th></tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><b>{p.name}</b></td><td>{p.sku||p.barcode||"—"}</td><td>{money(Number(p.selling_price))}</td><td><span className="status">● ACTIVE</span></td></tr>)}</tbody></table>{!filtered.length&&<p className="empty">No active products found.</p>}</div></>}
  {["inventory","sales","team","reports"].includes(section)&&isAdmin&&<div className="coming"><div className="mark pale">N</div><span className="kicker">WORKSPACE MODULE</span><h2>{title}</h2><p>{section==="inventory"?"Stock counts, low-stock alerts and stock movement history.":section==="sales"?"Completed sales, verified payments and receipt records.":section==="team"?"Cashier accounts, roles, checkout devices and staff access.":"Revenue, gross profit, payment mix and employee performance."}</p><span className="chip"><Clock3 size={14}/> MODULE IN DEVELOPMENT</span></div>}</main></div>;
}

function BriefcaseIcon(){return <div className="welcome-icon"><Boxes size={26}/></div>}

function Checkout({products,search,setSearch,setNotice}:any){
  const [cart,setCart]=useState<{product:Product;qty:number}[]>([]);
  const total=cart.reduce((n,x)=>n+Number(x.product.selling_price)*x.qty,0);
  function add(product:Product){setCart(old=>{const found=old.find(x=>x.product.id===product.id);return found?old.map(x=>x.product.id===product.id?{...x,qty:x.qty+1}:x):[...old,{product,qty:1}]})}
  return <div className="pos"><section><div className="pos-search"><Search size={18}/><input placeholder="Search name, SKU or barcode…" value={search} onChange={e=>setSearch(e.target.value)}/><Barcode size={18}/></div><div className="section-title"><div><h3>Product catalogue</h3><p>{products.length} matching products</p></div></div><div className="product-grid">{products.map((p:Product)=><button className="product" key={p.id} onClick={()=>add(p)}><Package/><b>{p.name}</b><small>{p.sku||"No SKU"}</small><strong>{money(Number(p.selling_price))}</strong><span><Plus size={14}/></span></button>)}</div>{!products.length&&<p className="empty">No matching products. Ask an administrator to add products.</p>}</section><aside className="cart"><div className="cart-head"><div><h3>Current sale</h3><p>Checkout basket</p></div><span className="chip">{cart.reduce((n,x)=>n+x.qty,0)} items</span></div><div className="cart-body">{cart.map(x=><div className="cart-row" key={x.product.id}><div><b>{x.product.name}</b><small>{money(Number(x.product.selling_price))} each</small></div><div className="qty"><button onClick={()=>setCart(old=>old.flatMap(y=>y.product.id!==x.product.id?[y]:y.qty>1?[{...y,qty:y.qty-1}]:[]))}>−</button>{x.qty}<button onClick={()=>add(x.product)}>+</button></div></div>)}{!cart.length&&<div className="empty"><ShoppingCart/><b>Your basket is empty</b><small>Choose products to begin a sale.</small></div>}</div><div className="cart-foot"><div><span>Subtotal</span><b>{money(total)}</b></div><div className="total"><span>Total due</span><strong>{money(total)}</strong></div><button className="primary full" disabled={!cart.length} onClick={()=>setNotice("Checkout is not enabled yet. Secure payment confirmation and stock deduction must be completed before accepting a sale.")}>Continue to payment →</button><small className="secure"><ShieldCheck size={14}/> Stock is not deducted until payment is verified.</small></div></aside></div>
}
