import { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { business } from '../services/businessApi.js';
import { useRemote } from '../hooks/useRemote.js';
import { Field, FormError, RemoteState } from './BusinessUI.jsx';
import PasswordField from './PasswordField.jsx';
import { emailPayload, profilePayload, prepareProfilePhoto } from '../services/profileApi.js';
import { registrationEmailIssue, phoneIssue } from '../services/registrationEmailPolicy.js';

const fields = user => ({ full_name:user.full_name, phone:user.phone || '', gender:user.gender || '', bio:user.bio || '', location:user.location || '', profile_photo:user.profile_photo || null });
function Portrait({ name, photo }) {
  const [failed,setFailed]=useState(null);
  const initials=name.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()).join('') || 'ND';
  return <div className="nd-personal-avatar">{photo?.startsWith('data:image/jpeg;base64,') && photo!==failed ? <img src={photo} width="112" height="112" alt="Your profile picture" onError={()=>setFailed(photo)} /> : <span aria-label="Profile initials">{initials}</span>}</div>;
}
function Details({ user }) {
  const { updateUser, changeEmail }=useAuth();
  const navigate=useNavigate();
  const [saved,setSaved]=useState(user);
  const [form,setForm]=useState(()=>fields(user));
  const [editing,setEditing]=useState(false);
  const [busy,setBusy]=useState(false);
  const [photoBusy,setPhotoBusy]=useState(false);
  const [error,setError]=useState(null);
  const [notice,setNotice]=useState('');
  const [emailOpen,setEmailOpen]=useState(false);
  const [newEmail,setNewEmail]=useState('');
  const [password,setPassword]=useState('');
  const lock=useRef(false);
  const update=(key,value)=>{setForm(old=>({...old,[key]:value}));setError(null);};
  async function choosePhoto(event) {
    const file=event.target.files?.[0];event.target.value='';if(!file||lock.current)return;
    lock.current=true;setPhotoBusy(true);setError(null);
    try{update('profile_photo',await prepareProfilePhoto(file));}catch(e){setError(e);}
    finally{lock.current=false;setPhotoBusy(false);}
  }
  async function save(event) {
    event.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError(null);setNotice('');
    try {const result=await business.updateProfile(profilePayload(form));setSaved(result.user);setForm(fields(result.user));updateUser(result.user);setEditing(false);setNotice('Your profile has been saved.');}
    catch(e){setError(e);}finally{lock.current=false;setBusy(false);}
  }
  async function saveEmail(event) {
    event.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError(null);setNotice('');
    try {await changeEmail(emailPayload(newEmail,password));navigate('/login',{replace:true,state:{emailChanged:true,from:'/account/profile'}});}
    catch(e){setError(e);}finally{setPassword('');lock.current=false;setBusy(false);}
  }
  const disabled=busy||photoBusy;
  const invalidPhone=Boolean(form.phone && phoneIssue(form.phone));
  const invalidEmail=Boolean(newEmail && registrationEmailIssue(newEmail));
  return <section className="nd-personal-profile" aria-label="Personal profile">
    <div className="nd-personal-summary"><Portrait name={saved.full_name} photo={saved.profile_photo}/><div><span className="nd-eyebrow">PERSONAL ACCOUNT</span><h2>{saved.full_name}</h2><p className="nd-personal-email">{saved.email}</p><span className="nd-status">{saved.role}</span></div><button type="button" className="nd-button nd-button--outline" disabled={editing||emailOpen||disabled} onClick={()=>{setForm(fields(saved));setError(null);setNotice('');setEditing(true);}}>Edit profile</button></div>
    <FormError error={error}/>{notice&&<p className="nd-success-message" role="status">{notice}</p>}
    {editing ? <form className="nd-business-form nd-personal-form" onSubmit={save}><h2>Edit personal information</h2><p>Your picture and details are private to your account. Changes are saved only when you select Save profile.</p><fieldset disabled={disabled} className="nd-personal-fieldset"><div className="nd-personal-photo"><Portrait name={form.full_name} photo={form.profile_photo}/><div><label className="nd-field">Choose profile picture<input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto}/></label><small>JPEG, PNG or WebP, up to 5 MB. Cropped to a square and compressed locally.</small><button type="button" className="nd-text-button" disabled={!form.profile_photo} onClick={()=>update('profile_photo',null)}>Remove picture</button></div></div><div className="nd-form-grid"><Field label="Full name" required value={form.full_name} maxLength={100} autoComplete="name" onChange={e=>update('full_name',e.target.value)}/><Field label="Phone number (optional)" type="tel" value={form.phone} inputMode="numeric" pattern="[0-9]{10}" minLength={10} maxLength={10} title="Exactly 10 digits" autoComplete="tel" onChange={e=>update('phone',e.target.value)}/><Field label="Gender"><select value={form.gender} onChange={e=>update('gender',e.target.value)}><option value="">Not specified</option><option value="male">Male</option><option value="female">Female</option></select></Field><Field label="Location" value={form.location} maxLength={150} onChange={e=>update('location',e.target.value)}/></div>{invalidPhone&&<small role="status" className="nd-inline-error">{phoneIssue(form.phone)}</small>}<Field label="Short bio"><textarea rows={4} maxLength={500} value={form.bio} onChange={e=>update('bio',e.target.value)}/></Field><small>{form.bio.length}/500 characters</small><div className="nd-actions"><button className="nd-button" disabled={disabled||invalidPhone}>{busy?'Saving…':photoBusy?'Processing picture…':'Save profile'}</button><button type="button" className="nd-button nd-button--outline" onClick={()=>{setEditing(false);setError(null);setForm(fields(saved));}}>Cancel</button></div></fieldset></form> : <div className="nd-portal-panel"><h2>Personal information</h2><dl className="nd-personal-details">{[['Full name',saved.full_name],['Phone number',saved.phone],['Gender',saved.gender==='male'?'Male':saved.gender==='female'?'Female':null],['Location',saved.location],['Short bio',saved.bio]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'Not specified'}</dd></div>)}</dl></div>}
    <div className="nd-portal-panel"><h2>Account security</h2><p>Registered email: <strong>{saved.email}</strong></p>{registrationEmailIssue(saved.email)&&<p role="status" className="nd-inline-error">Update your legacy email to a Gmail address before submitting a consultation.</p>}
    {emailOpen ? <form className="nd-personal-email-form" onSubmit={saveEmail}><p>Changing your email requires your current password and signs you out on all devices. Make sure you control the new Gmail address.</p><Field label="New Gmail address" required type="email" maxLength={150} value={newEmail} onChange={e=>setNewEmail(e.target.value)} disabled={busy}/>{invalidEmail&&<small className="nd-inline-error" role="status">{registrationEmailIssue(newEmail)}</small>}<PasswordField label="Current password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/><div className="nd-actions"><button className="nd-button" disabled={busy||invalidEmail}>Update email &amp; sign out</button><button type="button" className="nd-button nd-button--outline" disabled={busy} onClick={()=>{setEmailOpen(false);setPassword('');setNewEmail('');setError(null);}}>Cancel</button></div></form> : <div className="nd-actions"><button type="button" className="nd-button nd-button--outline" disabled={editing||disabled} onClick={()=>{setEmailOpen(true);setNewEmail('');setError(null);}}>Change email</button><Link className="nd-button nd-button--outline" to="/change-password">Change password</Link></div>}</div>
  </section>;
}
export default function PersonalProfile(){const resource=useRemote(business.profile);return <RemoteState resource={resource}>{resource.data?.user&&<Details key={resource.data.user.id} user={resource.data.user}/>}</RemoteState>;}
