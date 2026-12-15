import type { ReactNode } from 'react';
import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
export function adminHead(title: string) {
  return { meta: [{ title: `${title} | ALORII Admin` }, { name: 'description', content: 'Private ALORII store management.' }, { name: 'robots', content: 'noindex,nofollow' }, { property: 'og:title', content: `${title} | ALORII Admin` }, { property: 'og:description', content: 'Private store management.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] };
}
export function AdminError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return <main className="p-8"><h1 className="font-display text-4xl">Unable to open this page</h1><p className="my-4">{error instanceof Error ? error.message : 'Please try again.'}</p><button className="luxury-button" onClick={() => { void router.invalidate(); reset(); }}>Try again</button> <Link to="/auth">Admin sign in</Link></main>;
}
export function AdminNotFound() { return <p className="p-8">This admin page was not found.</p>; }
export function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="grid min-w-0 gap-2 text-sm font-medium">{label}{children}</label>; }
export const inputClass = 'w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-hidden focus:ring-2 focus:ring-gold';
export function Status({ children }: { children: ReactNode }) { return <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">{children}</span>; }
