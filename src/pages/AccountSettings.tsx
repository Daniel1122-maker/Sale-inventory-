import { useEffect, useState, FormEvent } from "react";
import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { messageOf } from "../lib/queries";
import { supabase } from "../lib/supabase";

export default function AccountSettings({notify}:{notify:(message:string)=>void}){
 const [email,setEmail]=useState("");
 const [currentPassword,setCurrentPassword]=useState("");
 const [newPassword,setNewPassword]=useState("");
 const [confirmPassword,setConfirmPassword]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{let alive=true;void supabase?.auth.getUser().then(({data,error})=>{if(!alive)return;if(error)notify(error.message);setEmail(data.user?.email||"");setLoading(false);});return()=>{alive=false;};},[]);
 async function save(e:FormEvent){
  e.preventDefault();
  if(!supabase)return;
  const nextEmail=email.trim().toLowerCase();
  if(!nextEmail){notify("Enter a valid email address.");return;}
  if(newPassword&&newPassword!==confirmPassword){notify("The new passwords do not match.");return;}
  if(!currentPassword){notify("Enter your current password to confirm the change.");return;}
  if(!newPassword&& !window.confirm("Update your login email only?"))return;
  setBusy(true);
  try{
   const {data,error}=await supabase.functions.invoke("update-owner-credentials",{body:{email:nextEmail,current_password:currentPassword,new_password:newPassword||undefined}});
   if(error)throw error;
   if(data?.error)throw new Error(data.error);
   await supabase.auth.refreshSession();
   const {data:auth}=await supabase.auth.getUser();
   setEmail(auth.user?.email||data.email||nextEmail);
   setCurrentPassword("");setNewPassword("");setConfirmPassword("");
   notify("Boss account login details updated successfully.");
  }catch(error){notify(messageOf(error));}
  finally{setBusy(false);}
 }
 if(loading)return <div className="page-loading">Loading owner account…</div>;
 return <div className="page-stack">
  <div className="welcome"><div><span className="kicker">OWNER SECURITY</span><h2>Boss account settings</h2><p>Update the email and password used to sign in to the store.</p></div><div className="welcome-icon"><ShieldCheck size={24}/></div></div>
  <section className="data-panel account-settings-panel">
   <div className="panel-head"><div><h3>Login details</h3><p>Only the signed-in owner can change these credentials.</p></div><KeyRound size={19}/></div>
   <form className="form-stack" onSubmit={save}>
    <label className="field-label">LOGIN EMAIL ADDRESS</label>
    <div className="account-input-wrap"><Mail size={16}/><input className="form-input" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div>
    <p className="form-hint">Enter a new email to change the email used for your next login. The change is applied after your current password is verified.</p>
    <label className="field-label">CURRENT PASSWORD (REQUIRED TO SAVE)</label>
    <input className="form-input" type="password" autoComplete="current-password" required value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} placeholder="Your current password"/>
    <div className="form-grid">
     <div><label className="field-label">NEW PASSWORD (OPTIONAL)</label><input className="form-input" type="password" autoComplete="new-password" minLength={10} value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 10 characters"/></div>
     <div><label className="field-label">CONFIRM NEW PASSWORD</label><input className="form-input" type="password" autoComplete="new-password" minLength={10} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Repeat new password"/></div>
    </div>
    <p className="form-hint">A new password must contain uppercase and lowercase letters and at least one number. Leave both new-password fields empty if you only want to change your email.</p>
    <button className="primary action-button account-save" disabled={busy}>{busy?"Saving securely…":"Save boss login details"}</button>
   </form>
  </section>
  <div className="notice-panel"><ShieldCheck size={18}/><p><b>Security check:</b> Your current password is verified before any change. Passwords are never written to the store database or audit history.</p></div>
 </div>;
}