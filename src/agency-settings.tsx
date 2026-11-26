import { useState } from 'react';
import { defaultPreferences } from './economics';
import type { Agency } from './model';
import { Field, Modal } from './ui';

export function AgencySettings({agency,save,close}: {agency:Agency;save:(value:Agency)=>boolean;close:()=>void}) {
  const [profile,setProfile]=useState(agency.preferences??defaultPreferences);
  return <Modal title="Agency preferences" subtitle="Defaults for new client projects. Existing quotes keep their saved assumptions." onClose={close}>
    <form className="dialog-content" onSubmit={event=>{event.preventDefault();if(save({...agency,preferences:profile}))close();}}>
      <Field label="Service type"><select value={profile.service} onChange={event=>setProfile({...profile,service:event.target.value})}>{['Web and marketing','Software consultancy','Automation agency','Managed IT','ERP and CRM implementation','Business consultancy'].map(service=><option key={service}>{service}</option>)}</select></Field>
      <Field label="Implementation capability"><select value={profile.capability} onChange={event=>setProfile({...profile,capability:event.target.value as typeof profile.capability})}><option value="hands-on">We can implement</option><option value="needs-help">We need implementation support</option></select></Field>
      <Field label="Loaded hourly cost ($)"><input required type="number" min={0} max={100000} step="any" value={profile.rate} onChange={event=>setProfile({...profile,rate:Number(event.target.value)})}/></Field>
      <Field label="Target gross margin (%)"><input required type="number" min={0} max={99.99} step="any" value={profile.margin} onChange={event=>setProfile({...profile,margin:Number(event.target.value)})}/></Field>
      <div className="modal-actions"><button className="btn primary">Save preferences</button></div>
    </form>
  </Modal>;
}
