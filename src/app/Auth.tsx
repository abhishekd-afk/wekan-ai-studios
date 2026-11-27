import { useState, type ReactNode } from 'react';
import { acceptInvite, completeOnboarding, currentOrg, me, reissueDemoAccess, signIn, signOut, updateOrg } from '../lib/actions';
import { go, href, parse } from '../lib/router';
import { useStore } from '../lib/store';
import { Button, FillDemo, Input, Simulated, feedback, toast } from '../ui';
import { Brand, DemoMenu } from './Shell';

function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="auth"><div className="auth-top"><a href="#/"><Brand /></a><DemoMenu /></div>
    <main className="auth-main"><div className="auth-card">{children}</div></main>
    <p className="auth-legal">Demo credentials and workspace data stay in this browser.</p>
  </div>;
}

export function SignIn({ inviteCode }: { inviteCode?: string }) {
  const s = useStore(); const invitation = s.invitations.find(i => i.code === inviteCode);
  const [email, setEmail] = useState(invitation?.email ?? ''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const account = s.accounts[0];
  return <AuthLayout><div><h1>Sign in to Agency Kit</h1><p className="lead">Enter the credentials provided by NitroStack.</p></div>
    <form className="auth-box" onSubmit={async e => {
      e.preventDefault(); if (busy) return; setError(''); setBusy(true);
      try {
        const result = await signIn(email, password, inviteCode);
        if (!result.ok) { setError(result.error); return; }
        const path = sessionStorage.getItem('agency-return:'+parse().scenario);
        const dest = result.value === 'invite' ? `invite/${inviteCode}` : result.value === 'workspace' ? path || 'overview' : result.value;
        go(dest);
      } catch { setError('Sign-in could not complete. Try again in this browser.'); }
      finally { setBusy(false); }
    }}>
      <div className="row-between"><Simulated>Local demo</Simulated><FillDemo onFill={() => { setEmail(invitation?.email ?? account?.email ?? ''); setPassword('demo-password'); }} /></div>
      <Input label="Work email" type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} />
      <Input label="Password" type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} error={error || undefined} />
      <Button variant="primary" size="lg" type="submit" loading={busy}>Sign in</Button>
    </form>
    <details><summary>Forgot your password or need access?</summary><div className="stack">Contact the NitroStack team that provisioned your account. For expired first-time demo access, enter the provisioned email above and renew it locally.
      <Button onClick={() => feedback(reissueDemoAccess(email))}>Renew temporary demo access</Button></div></details>
  </AuthLayout>;
}

export function Onboarding() {
  const s = useStore(); const user = me(s)!; const org = currentOrg(s);
  const [i, setI] = useState(0); const [name, setName] = useState(user.name); const [agency, setAgency] = useState(org?.name ?? ''); const [devs, setDevs] = useState<'yes' | 'no' | ''>(org ? (org.hasDevelopers ? 'yes' : 'no') : '');
  const [password, setPassword] = useState(''); const [logo, setLogo] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  if (!org) return <AuthLayout><div><h1>No agency assigned yet</h1><p className="lead">Ask the NitroStack team that provisioned your account to assign you to an agency.</p></div><button className="text-link" onClick={() => { signOut(); go('signin'); }}>Back to sign in</button></AuthLayout>;
  const steps = [
    { q: 'What should we call you?', why: 'Shown to your team and on proposals you prepare.' },
    { q: `Is ${org.name} your agency?`, why: 'NitroStack set this up for you. Correct the name if needed.' },
    { q: 'Does your agency have developers?', why: 'Decides when we suggest NitroStack developer consultation or implementation assistance.' },
    { q: 'Add your agency logo', why: 'Optional. It appears on client presentations and agreements.' },
    ...(user.temporaryUntil ? [{ q: 'Choose your own password', why: 'Your provisioned password is temporary.' }] : []),
  ];
  const last = i === steps.length - 1;
  const fill = () => { setError(''); if (i === 0) setName(user.name || 'Jordan Lee'); if (i === 1) setAgency(org.name); if (i === 2) setDevs('no'); if (i === 4) setPassword('northstar-2026'); };
  const next = async () => {
    setError('');
    if (i === 0 && !name.trim()) return setError('Enter your name.');
    if (i === 1 && !agency.trim()) return setError('Enter the agency name.');
    if (i === 2 && !devs) return setError('Choose one.');
    if (!last) return setI(i + 1);
    if (busy) return; setBusy(true);
    try {
      const result = await completeOnboarding(name, logo, password);
      if (!result.ok) { setError(result.error); return; }
      updateOrg({ name: agency.trim(), hasDevelopers: devs === 'yes' });
      toast('Your workspace is ready'); go('overview');
    } catch { setError('Could not save your profile. Try again.'); } finally { setBusy(false); }
  };
  return <AuthLayout>
    <div><span className="muted" style={{ fontSize: 13 }}>Step {i + 1} of {steps.length}</span><h1>{steps[i].q}</h1><p className="lead">{steps[i].why}</p></div>
    <form className="auth-box" onSubmit={e => { e.preventDefault(); void next(); }}>
      <div className="row-between"><Simulated>Local demo</Simulated><FillDemo onFill={fill} /></div>
      {i === 0 && <Input label="Full name" value={name} onChange={e => setName(e.target.value)} autoComplete="name" autoFocus />}
      {i === 1 && <Input label="Agency name" value={agency} onChange={e => setAgency(e.target.value)} autoFocus />}
      {i === 2 && <div className="choice-big" role="radiogroup">{([['yes', 'Yes, we build software in-house'], ['no', 'No — we’d need technical help']] as const).map(([k, l]) => <button type="button" key={k} role="radio" aria-checked={devs === k} onClick={() => setDevs(k)}><span className="radio" />{l}</button>)}</div>}
      {i === 3 && <><Input label="Logo (optional)" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => {
        const file = e.target.files?.[0]; if (!file) return;
        if (file.size > 350000 || !['image/png','image/jpeg','image/webp'].includes(file.type)) { setError('Choose a PNG, JPEG or WebP under 350 KB.'); return; }
        const reader = new FileReader(); reader.onload = () => { setLogo(String(reader.result)); setError(''); }; reader.readAsDataURL(file);
      }} />{logo && <img className="org-logo" src={logo} alt="Agency logo preview" style={{ width: 48, height: 48 }} />}</>}
      {i === 4 && <Input label="New password" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} hint="At least 8 characters, different from the demo credential." autoFocus />}
      {error && <p role="alert" className="field-error">{error}</p>}
      <div className="row-between">{i > 0 ? <Button variant="ghost" onClick={() => setI(i - 1)}>Back</Button> : <span />}
        <div className="row">{i === 3 && !logo && <Button variant="ghost" onClick={() => setI(i + 1 < steps.length ? i + 1 : i)} disabled={last}>Skip</Button>}<Button variant="primary" type="submit" loading={busy}>{last ? 'Open my workspace' : 'Continue'}</Button></div></div>
    </form>
    <button className="text-link" onClick={() => { signOut(); go('signin'); }}>Back to sign in</button>
  </AuthLayout>;
}

export function InvitePage({ code }: { code: string }) {
  const s = useStore(); const user = me(s);
  const inv = s.invitations.find(i => i.code === code && !i.accepted);
  const org = inv && s.orgs.find(o => o.id === inv.orgId && o.active);
  if (!inv || !org) return <AuthLayout><h1>Invitation unavailable</h1><p>Ask your agency administrator for a new invitation.</p><a href={href('signin')}>Sign in</a></AuthLayout>;
  if (!user) return <SignIn inviteCode={code} />;
  return <AuthLayout><h1>Join {org.name}</h1><p>This invitation is for {inv.email}.</p>
    {user.email === inv.email ? <Button variant="primary" onClick={() => { if (feedback(acceptInvite(code))) go(user.onboardingPending ? 'onboarding' : 'overview'); }}>Join {org.name}</Button>
      : <Button variant="primary" onClick={() => signOut()}>Sign in with {inv.email}</Button>}
  </AuthLayout>;
}
