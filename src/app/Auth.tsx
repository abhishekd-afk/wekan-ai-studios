import { useState, type FormEvent, type ReactNode } from 'react';
import { Mail } from 'lucide-react';
import { go, href, launcher, parse } from '../lib/router';
import { useStore } from '../lib/store';
import { acceptInvite, createOrg, me, resendCode, signIn, signOut, signUp, verifyEmail } from '../lib/actions';
import { slugify, validEmail } from '../lib/format';
import { Button, FillDemo, Input, Simulated, feedback, toast } from '../ui';
import { Brand, DemoMenu } from './Shell';

const demoAccount: Record<string, string> = { signup: 'jordan@northstar.example', empty: 'maya@brightlane.example', agency: 'jordan@northstar.example', approved: 'jordan@northstar.example', live: 'jordan@northstar.example', requirement: 'riya@atlas-systems.example', 'admin-demo': 'admin@nitrostack.example' };

function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="auth">
    <div className="auth-top"><a href="#/" onClick={e => { e.preventDefault(); launcher(); }}><Brand /></a><DemoMenu /></div>
    <main className="auth-main"><div className="auth-card">{children}</div></main>
    <p className="auth-legal">Prototype. Accounts are stored only in this browser.</p>
  </div>;
}

export function SignIn() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault(); setError('');
    if (!validEmail(email)) return setError('Enter a valid email address.');
    setBusy(true);
    const r = signIn(email, password); setBusy(false);
    if (!r.ok) return setError(r.error);
    const invite = sessionStorage.getItem('pending-invite');
    if (invite) { go(`invite/${invite}`); return; }
    go(r.value === 'verify' ? 'verify' : r.value === 'onboarding' ? 'onboarding' : r.value === 'admin' ? 'admin' : 'clients');
    if (r.value === 'workspace') toast('Welcome back');
  };
  return <AuthLayout>
    <div><h1>Sign in to Agency Kit</h1><p className="lead">Welcome back.</p></div>
    <form className="auth-box" onSubmit={submit} noValidate>
      <div className="row-between"><span className="eyebrow">Work email and password</span><FillDemo onFill={() => { setEmail(demoAccount[parse().scenario!] ?? ''); setPassword('demo-password'); }} /></div>
      <Input label="Work email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@agency.com" />
      <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} error={error || undefined} />
      <Button variant="primary" size="lg" type="submit" loading={busy}>Sign in</Button>
    </form>
    <p className="auth-foot">New to Agency Kit? <a className="text-link" href={href('signup')}>Create an account</a></p>
  </AuthLayout>;
}

export function SignUp() {
  const s = useStore();
  const inviteCode = sessionStorage.getItem('pending-invite');
  const invited = s.invitations.find(i => i.code === inviteCode && !i.accepted);
  const [f, setF] = useState({ name: '', email: invited?.email ?? '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!f.name.trim()) err.name = 'Enter your name.';
    if (!validEmail(f.email)) err.email = 'Enter a valid work email.';
    if (f.password.length < 8) err.password = 'Use at least 8 characters.';
    setErrors(err); if (Object.keys(err).length) return;
    const r = signUp(f.name, f.email, f.password);
    if (!r.ok) return setErrors({ email: r.error });
    go('verify');
  };
  return <AuthLayout>
    <div><h1>Create your account</h1><p className="lead">{invited ? `You’ll join ${s.orgs.find(o => o.id === invited.orgId)?.name} after verifying your email.` : 'Start selling AI solutions to the clients you already serve.'}</p></div>
    <form className="auth-box" onSubmit={submit} noValidate>
      <div className="row-between"><span className="eyebrow">About you</span><FillDemo onFill={() => setF({ name: 'Alex Rivera', email: invited?.email ?? 'alex@brightpath.example', password: 'demo-password' })} /></div>
      <Input label="Full name" autoComplete="name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} error={errors.name} />
      <Input label="Work email" type="email" autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} error={errors.email} readOnly={Boolean(invited)} />
      <Input label="Password" type="password" autoComplete="new-password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} error={errors.password} hint="At least 8 characters." />
      <Button variant="primary" size="lg" type="submit">Continue</Button>
    </form>
    <p className="auth-foot">Already have an account? <a className="text-link" href={href('signin')}>Sign in</a></p>
    {parse().scenario === 'signup' && !invited && <p className="auth-foot subtle" style={{ fontSize: 12.5 }}>Demo: <a className="text-link" href={href('invite/inv-northstar-sam')}>open a pending team invitation</a> instead.</p>}
  </AuthLayout>;
}

export function Verify() {
  const s = useStore(); const pending = s.accounts.find(a => a.email === s.session.pendingEmail);
  const [code, setCode] = useState(''); const [error, setError] = useState('');
  if (!pending) return <AuthLayout><div className="auth-box"><p>Your verification session has ended.</p><Button variant="primary" onClick={() => go('signin')}>Back to sign in</Button></div></AuthLayout>;
  const submit = (e: FormEvent) => {
    e.preventDefault(); const r = verifyEmail(code);
    if (!r.ok) return setError(r.error);
    toast('Email verified');
    const invite = sessionStorage.getItem('pending-invite');
    go(invite ? `invite/${invite}` : 'onboarding');
  };
  return <AuthLayout>
    <div><h1>Check your email</h1><p className="lead">We sent a 6-digit code to <strong>{pending.email}</strong>.</p></div>
    <div className="inbox"><div className="row"><Mail size={14} /><strong>Simulated inbox</strong><Simulated /></div><span className="subtle">Your Agency Kit verification code</span><span className="code">{pending.code}</span></div>
    <form className="auth-box" onSubmit={submit} noValidate>
      <Input label="Verification code" inputMode="numeric" maxLength={6} className="input code-input" value={code} onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError(''); }} error={error || undefined} autoFocus />
      <Button variant="primary" size="lg" type="submit" disabled={code.length !== 6}>Verify email</Button>
    </form>
    <p className="auth-foot">Didn’t get it? <button className="text-link" onClick={() => feedback(resendCode())}>Send a new code</button> · <button className="text-link" onClick={() => { signOut(); go('signup'); }}>Use a different email</button></p>
  </AuthLayout>;
}

export function Onboarding() {
  const s = useStore(); const user = me(s)!;
  const invites = s.invitations.filter(i => i.email === user.email && !i.accepted);
  const [name, setName] = useState(''); const [error, setError] = useState('');
  const create = (e: FormEvent) => {
    e.preventDefault(); const r = createOrg(name, false);
    if (!r.ok) return setError(r.error);
    toast(`${name.trim()} is ready`); go('clients');
  };
  return <AuthLayout>
    <div><h1>Set up your agency</h1><p className="lead">Your organization holds your clients, proposals and team.</p></div>
    {invites.map(i => { const o = s.orgs.find(x => x.id === i.orgId)!; return <div className="auth-box" key={i.code}>
      <div className="row-between"><div><strong>{o.name}</strong><p className="subtle" style={{ fontSize: 13 }}>Invited you as {i.role.toLowerCase()}</p></div>
        <Button variant="secondary" onClick={() => { if (feedback(acceptInvite(i.code))) go('clients'); }}>Join</Button></div>
    </div>; })}
    {invites.length > 0 && <div className="or">or create a new agency</div>}
    <form className="auth-box" onSubmit={create} noValidate>
      <div className="row-between"><span className="eyebrow">Organization</span><FillDemo onFill={() => setName('Brightpath Marketing')} /></div>
      <Input label="Agency name" value={name} onChange={e => { setName(e.target.value); setError(''); }} error={error || undefined} placeholder="Brightpath Marketing" hint={name.trim() ? <>Workspace URL: agencykit.nitrostack.ai/<strong>{slugify(name)}</strong></> : 'You can invite your team and set rates later.'} autoFocus={!invites.length} />
      <Button variant={invites.length ? 'secondary' : 'primary'} size="lg" type="submit">Create agency</Button>
    </form>
    <p className="auth-foot">Signed in as {user.email} · <button className="text-link" onClick={() => { signOut(); go('signin'); }}>Sign out</button></p>
  </AuthLayout>;
}

export function InvitePage({ code }: { code: string }) {
  const s = useStore(); const user = me(s);
  const inv = s.invitations.find(i => i.code === code);
  const org = inv && s.orgs.find(o => o.id === inv.orgId);
  const inviter = inv && s.accounts.find(a => a.id === inv.invitedBy);
  if (!inv || !org || inv.accepted) return <AuthLayout><div><h1>Invitation unavailable</h1><p className="lead">This link has expired or was already used. Ask the agency owner to send a new invitation.</p></div><Button variant="primary" size="lg" onClick={() => go(user ? 'clients' : 'signin')}>{user ? 'Go to your workspace' : 'Sign in'}</Button></AuthLayout>;
  const remember = () => sessionStorage.setItem('pending-invite', code);
  return <AuthLayout>
    <div style={{ textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 12 }}><span className="org-logo" style={{ width: 44, height: 44, fontSize: 18, borderRadius: 10 }}>{org.name[0]}</span><h1>Join {org.name}</h1><p className="lead">{inviter?.name ?? 'A teammate'} invited <strong>{inv.email}</strong> to join as {inv.role.toLowerCase()}.</p></div>
    <div className="auth-box">
      {!user && <><Button variant="primary" size="lg" onClick={() => { remember(); go('signup'); }}>Create account and join</Button><p className="auth-foot">Already have an account? <a className="text-link" href={href('signin')} onClick={remember}>Sign in</a></p></>}
      {user && user.email === inv.email && <Button variant="primary" size="lg" onClick={() => { const r = feedback(acceptInvite(code)); if (r) { sessionStorage.removeItem('pending-invite'); go('clients'); } }}>Join {org.name}</Button>}
      {user && user.email !== inv.email && <><p className="muted">You’re signed in as {user.email}, but this invitation is for {inv.email}.</p><Button variant="primary" onClick={() => { signOut(); remember(); go('signin'); }}>Sign in with {inv.email}</Button></>}
    </div>
  </AuthLayout>;
}
