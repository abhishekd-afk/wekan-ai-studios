import { useState, type ReactNode } from 'react';
import { acceptInvite, completeOnboarding, currentOrg, me, reissueDemoAccess, signIn, signOut } from '../lib/actions';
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
  const [name, setName] = useState(user.name); const [password, setPassword] = useState(''); const [logo, setLogo] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  return <AuthLayout><div><h1>Set up your profile</h1><p className="lead">{org ? `NitroStack provisioned ${org.name} for you.` : 'Ask NitroStack to assign you to an agency.'}</p></div>
    {org && <form className="auth-box" onSubmit={async e => {
      e.preventDefault(); if (busy) return; setBusy(true); setError('');
      try { const result = await completeOnboarding(name, logo, password); if (result.ok) { toast('Profile saved'); go('overview'); } else setError(result.error); }
      catch { setError('Could not save your profile. Try again.'); } finally { setBusy(false); }
    }}>
      <Input label="Full name" value={name} onChange={e => setName(e.target.value)} autoComplete="name" />
      <Input label="Agency" readOnly value={org.name} />
      <Input label="Agency logo (optional)" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => {
        const file = e.target.files?.[0]; if (!file) return;
        if (file.size > 350000 || !['image/png','image/jpeg','image/webp'].includes(file.type)) { setError('Choose a PNG, JPEG or WebP under 350 KB.'); return; }
        const reader = new FileReader(); reader.onload = () => { setLogo(String(reader.result)); setError(''); }; reader.readAsDataURL(file);
      }} />
      {logo && <img className="org-logo" src={logo} alt="Agency logo preview" />}
      {user.temporaryUntil && <Input label="New password" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />}
      {error && <p role="alert" className="field-error">{error}</p>}
      <Button variant="primary" type="submit" loading={busy}>Open workspace</Button>
    </form>}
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
