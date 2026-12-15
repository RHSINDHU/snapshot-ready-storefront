import { useState, type FormEvent } from 'react';
import { createFileRoute, Link, useNavigate, useHydrated } from '@tanstack/react-router';
import { LockKeyhole, ArrowLeft } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { adminHead, inputClass, Field } from '@/components/admin/AdminCommon';
export const Route = createFileRoute('/auth')({ head: () => adminHead('Admin sign in'), component: AdminLogin });
function AdminLogin() {
  const navigate = useNavigate(); const queryClient = useQueryClient(); const ready = useHydrated();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function login(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const result = await supabase.auth.signInWithPassword({ email, password });
      if (result.error || !result.data.user) { setError('Unable to sign in. Check your email and password.'); return; }
      const role = await supabase.rpc('has_role', { _user_id: result.data.user.id, _role: 'admin' });
      if (role.error || role.data !== true) { await queryClient.cancelQueries(); queryClient.clear(); await supabase.auth.signOut(); setError('This account does not have administrator access.'); return; }
      await navigate({ to: '/admin', replace: true });
    } catch { setError('Unable to sign in right now. Please try again.'); } finally { setBusy(false); }
  }
  return <main className="grid min-h-screen bg-secondary lg:grid-cols-2"><section className="hidden flex-col justify-between bg-primary p-16 text-primary-foreground lg:flex"><Link to="/" className="font-display text-4xl tracking-[.3em]">ALORII</Link><div><p className="eyebrow text-gold">The owner's workspace</p><h1 className="mt-6 font-display text-7xl leading-tight">Beautiful pieces.<br />Simply managed.</h1><p className="mt-6 max-w-sm text-sm leading-7 opacity-70">Your collection, your stock, your store. A quiet space to take care of the details.</p></div><p className="text-xs opacity-60">Everyday elegance. Beautifully curated.</p></section><section className="flex items-center justify-center px-6 py-16"><div className="w-full max-w-md"><Link to="/" className="mb-12 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" /> Back to storefront</Link><div className="mb-6 flex size-12 items-center justify-center rounded-xl border bg-background"><LockKeyhole className="size-5 text-gold" /></div><p className="eyebrow text-gold">ALORII administration</p><h1 className="mt-3 font-display text-5xl">Welcome back</h1><p className="mt-3 text-sm text-muted-foreground">Sign in with your existing administrator account.</p><form onSubmit={login} className="mt-8 space-y-5"><Field label="Email address"><input className={inputClass} type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></Field><Field label="Password"><input className={inputClass} type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></Field>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<button className="luxury-button w-full rounded-lg" disabled={busy || !ready}>{busy ? 'Signing in…' : 'Sign in to admin'}</button></form><p className="mt-6 text-xs leading-6 text-muted-foreground">Private access for authorized administrators only. Customer accounts cannot manage the store.</p></div></section></main>;
}
