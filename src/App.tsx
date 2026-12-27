import { useEffect,useMemo,useState,FormEvent } from "react";
import { Activity, Boxes, ClipboardList, CreditCard, FileText, LayoutDashboard, LogOut, Package, Receipt, ShieldCheck, ShoppingCart, Users, Wallet, Truck, RotateCcw } from "lucide-react";
import POS from "./pages/POS";
import FloatingCalculator from "./components/FloatingCalculator";
import AccountSettings from "./pages/AccountSettings";
import MySales from "./pages/MySales";
import BasketApprovals from "./pages/BasketApprovals";
import { Overview,ProductsPage,InventoryPage,SalesPage,PaymentsPage } from "./pages/ManagementCore";
import { TeamPage,CatalogPage,ReportsPage,CashControlPage,RefundsPage,AuditPage } from "./pages/ManagementAdmin";
import { isSupabaseConfigured,supabase } from "./lib/supabase";

type Profile={id:string;full_name:string|null;role:"owner"|"manager"|"supervisor"|"cashier";is_active:boolean};
type Page="overview"|"checkout"|"my-sales"|"basket-approvals"|"products"|"inventory"|"sales"|"payments"|"team"|"catalog"|"reports"|"cash"|"refunds"|"audit"|"settings";
const titles:Record<Page,string>={overview:"Overview",checkout:"Point of sale","my-sales":"My sales history","basket-approvals":"Basket approvals",products:"Products",inventory:"Inventory",sales:"Sales ledger",payments:"Payment verification",team:"People & checkouts",catalog:"Categories & suppliers",reports:"Business reports",cash:"Cash control",refunds:"Refund requests",audit:"Audit trail",settings:"Boss account settings"};

export default function App(){
 const [session,setSession]=useState<any>(null),[profile,setProfile]=useState<Profile|null>(null);
 const [booting,setBooting]=useState(true),[profileLoading,setProfileLoading]=useState(false);
 const [page,setPage]=useState<Page>("overview"),[email,setEmail]=useState(""),[password,setPassword]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[toast,setToast]=useState(""),[reloadKey,setReloadKey]=useState(0);
 const notify=(message:string)=>{setToast(message);setReloadKey(v=>v+1);};

 useEffect(()=>{
  if(!supabase){setBooting(false);return;}
  let alive=true;
  supabase.auth.getSession().then(({data,error})=>{if(!alive)return;if(error)setError(error.message);setSession(data.session);setBooting(false);});
  const {data}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);setProfile(null);});
  return()=>{alive=false;data.subscription.unsubscribe();};
 },[]);

 useEffect(()=>{
  let alive=true;
  async function load(){if(!supabase||!session?.user){setProfile(null);return;}setProfileLoading(true);
   const {data,error}=await supabase.from("profiles").select("id,full_name,role,is_active").eq("id",session.user.id).maybeSingle();
   if(!alive)return;
   if(error){setError(error.message);setProfile(null);}else{setProfile(data as Profile|null);if(data)setPage(data.role==="cashier"?"checkout":data.role==="supervisor"?"sales":"overview");}
   setProfileLoading(false);
  }
  void load();return()=>{alive=false;};
 },[session]);

 async function login(e:FormEvent){e.preventDefault();if(!supabase)return;setBusy(true);setError("");const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)setError(error.message);setBusy(false);}
 async function logout(){await supabase?.auth.signOut();setSession(null);setProfile(null);setPage("overview");}

 const role=profile?.role||"cashier";
 const management=role!=="cashier";
 const canManage=role==="owner"||role==="manager";
 const nav=useMemo(()=>{
  const base:{key:Page;label:string;icon:any;show:boolean}[]=[
   {key:"overview",label:"Overview",icon:LayoutDashboard,show:canManage},
   {key:"checkout",label:"Point of sale",icon:ShoppingCart,show:true},
   {key:"my-sales",label:"My sales",icon:Receipt,show:!management},
   {key:"basket-approvals",label:"Basket approvals",icon:ShieldCheck,show:management},
   {key:"products",label:"Products",icon:Package,show:canManage},
   {key:"inventory",label:"Inventory",icon:Boxes,show:canManage},
   {key:"sales",label:"Sales ledger",icon:Wallet,show:management},
   {key:"payments",label:"Payment review",icon:CreditCard,show:management},
   {key:"team",label:"People & checkouts",icon:Users,show:canManage},
   {key:"catalog",label:"Categories & suppliers",icon:Truck,show:canManage},
   {key:"reports",label:"Reports",icon:Activity,show:canManage},
   {key:"cash",label:"Cash control",icon:ClipboardList,show:management},
   {key:"refunds",label:"Refunds",icon:RotateCcw,show:management},
   {key:"audit",label:"Audit trail",icon:FileText,show:management},
   {key:"settings",label:"Account settings",icon:Users,show:role==="owner"}
  ];
  return base.filter(x=>x.show);
 },[management,canManage,role]);

 if(booting)return <div className="center"><div className="mark">N</div><p>Loading your secure workspace…</p></div>;
 if(!isSupabaseConfigured)return <div className="center"><div className="mark">N</div><h2>Connect your store database</h2><p>Add the Supabase project URL and publishable key to the deployment environment. Never use a secret/service-role key in the browser.</p><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_ANON_KEY</code></div>;
 if(!session)return <div className="login"><div className="login-art"><div className="brand"><div className="mark">N</div><div><b>northstar</b><small>STORE OPERATIONS</small></div></div><div><span className="kicker">ONE STORE. COMPLETE CONTROL.</span><h1>Run your store<br/><em>with clarity.</em></h1><p>Every checkout, product and shift — organised in one secure workspace.</p></div><small className="copyright">BUILT FOR BETTER BUSINESS · NIGERIA</small></div><div className="login-side"><div className="login-box"><span className="kicker">WELCOME BACK</span><h2>Sign in to your<br/>workspace.</h2><p>Use the staff account provided by your store administrator.</p><form onSubmit={login}><label>EMAIL ADDRESS</label><input type="email" autoComplete="username" placeholder="you@store.com" value={email} onChange={e=>setEmail(e.target.value)} required/><label>PASSWORD</label><input type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={e=>setPassword(e.target.value)} required/>{error&&<div className="error">{error}</div>}<button className="primary full" disabled={busy}>{busy?"Signing in…":"Sign in securely"} <span>→</span></button></form><div className="secure"><ShieldCheck size={16}/> Protected staff access</div></div><small className="login-copy">© 2026 NORTHSTAR STORE SYSTEM</small></div></div>;
 if(profileLoading||!profile)return <div className="center"><div className="mark">N</div><h2>Preparing your account</h2><p>{error||"Loading staff permissions…"}</p><button className="secondary" onClick={logout}>Sign out</button></div>;
 if(!profile.is_active)return <div className="center"><h2>Account paused</h2><p>Ask an administrator to reactivate your staff account.</p><button className="secondary" onClick={logout}>Sign out</button></div>;

 const pageTitle=titles[page]||"Overview";
 return <div className="shell"><aside className="sidebar"><div className="brand"><div className="mark">N</div><div><b>northstar</b><small>STORE OPERATIONS</small></div></div>
  <div className="branch"><b>Supermarket</b><small>Main branch · Nigeria</small><span className="branch-mark">⌄</span></div><span className="nav-label">WORKSPACE</span>
  <nav>{nav.map(x=><button key={x.key} className={page===x.key?"nav active":"nav"} onClick={()=>setPage(x.key)}><x.icon size={18}/><span>{x.label}</span></button>)}</nav>
  <div className="side-bottom"><div className="secure"><ShieldCheck size={16}/> Role-protected access</div><button className="staff" onClick={logout}><span className="avatar">{(profile.full_name||"S").slice(0,1).toUpperCase()}</span><span><b>{profile.full_name||session.user.email}</b><small>{profile.role}</small></span><LogOut size={16}/></button></div>
 </aside><main className="main"><header className="topbar"><div><span className="kicker">STORE OPERATIONS / {pageTitle.toUpperCase()}</span><h1>{pageTitle}{page==="overview"?", "+(profile.full_name||"there").split(" ")[0]+".":""}</h1></div><div className="top-right"><span className="role-chip">{profile.role.toUpperCase()}</span><span className="avatar">{(profile.full_name||"S").slice(0,1).toUpperCase()}</span></div></header>
 {toast&&<div className="notice">{toast}<button onClick={()=>setToast("")}>×</button></div>}
 {page==="overview"&&canManage&&<Overview notify={notify} reloadKey={reloadKey}/>}
 {page==="checkout"&&<POS profile={profile} notify={notify}/>}
 {page==="my-sales"&&!management&&<MySales notify={notify} reloadKey={reloadKey}/>}
 {page==="basket-approvals"&&management&&<BasketApprovals notify={notify} reloadKey={reloadKey}/>}
 {page==="products"&&canManage&&<ProductsPage notify={notify} reloadKey={reloadKey}/>}
 {page==="inventory"&&canManage&&<InventoryPage notify={notify} reloadKey={reloadKey}/>}
 {page==="sales"&&management&&<SalesPage notify={notify} reloadKey={reloadKey}/>}
 {page==="payments"&&management&&<PaymentsPage notify={notify} reloadKey={reloadKey}/>}
 {page==="team"&&canManage&&<TeamPage notify={notify} reloadKey={reloadKey} role={role} userId={profile.id}/>}
 {page==="catalog"&&canManage&&<CatalogPage notify={notify} reloadKey={reloadKey}/>}
 {page==="reports"&&canManage&&<ReportsPage notify={notify} reloadKey={reloadKey}/>}
 {page==="cash"&&management&&<CashControlPage notify={notify} reloadKey={reloadKey} userId={profile.id}/>}
 {page==="refunds"&&management&&<RefundsPage notify={notify} reloadKey={reloadKey}/>}
 {page==="audit"&&management&&<AuditPage notify={notify} reloadKey={reloadKey}/>}
 {page==="settings"&&role==="owner"&&<AccountSettings notify={notify}/>}
 </main><FloatingCalculator/></div>;
}
