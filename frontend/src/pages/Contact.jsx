import { useState, useRef } from 'react';
import { business, messagePayload } from '../services/businessApi.js';
import { PageIntro, Field, FormError, Receipt } from '../components/BusinessUI.jsx';
import { ActionLink } from '../components/UI.jsx';
const initial = {name:'',email:'',phone:'',subject:'',message:''};
export default function Contact() {
  const [values,setValues] = useState(initial);
  const [receipt,setReceipt] = useState(null);
  const [error,setError] = useState(null);
  const [busy,setBusy] = useState(false);
  const lock = useRef(false);
  const change = e => setValues(old=>({...old,[e.target.name]:e.target.value}));
  async function submit(e) {
    e.preventDefault(); if(lock.current) return;
    lock.current=true;setBusy(true);setError(null);
    try {setReceipt(await business.message(messagePayload(values)));}
    catch(error){setError(error);}
    finally{lock.current=false;setBusy(false);}
  }
  return <main className="nd-business"><PageIntro eyebrow="GET IN TOUCH" title="How can we help?" description="Send a general enquiry to Nivaasa Dreams. For a project-specific meeting, use our consultation request form." /><section className="nd-container nd-section nd-form-layout"><aside className="nd-form-aside"><span className="nd-eyebrow">NIVAASA DREAMS PRIVATE LIMITED</span><h2>Let's discuss your requirements.</h2><p>Use this form for general enquiries, service questions or feedback. Your message is delivered to our administrator inbox.</p><ActionLink to="/consultation" variant="outline">Request a consultation</ActionLink></aside>{receipt ? <Receipt type="message" id={receipt.id} onReset={()=>{setReceipt(null);setValues(initial);}} /> : <form className="nd-business-form" onSubmit={submit}><h2>Send a message</h2><p>Fields marked * are required.</p><FormError error={error} /><div className="nd-form-grid"><Field label="Name" name="name" required maxLength={100} value={values.name} onChange={change} autoComplete="name" /><Field label="Gmail address" name="email" type="email" required maxLength={150} value={values.email} onChange={change} autoComplete="email" /><Field label="Phone (10 digits, optional)" name="phone" type="tel" minLength={10} maxLength={10} pattern="[0-9]{10}" inputMode="numeric" title="Exactly 10 digits" value={values.phone} onChange={change} /><Field label="Subject" name="subject" maxLength={150} value={values.subject} onChange={change} /></div><Field label="Message" required><textarea name="message" required rows={7} maxLength={5000} value={values.message} onChange={change}/></Field><button className="nd-button" disabled={busy}>{busy?'Sending…':'Send message'}</button></form>}</section></main>;
}
