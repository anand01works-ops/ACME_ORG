'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      if (response.status === 401) {
        setError('Invalid email or password');
        return;
      }
      if (!response.ok) {
        setError(`Login service error (${response.status}). Check that the API is running.`);
        return;
      }
      router.push('/dashboard');
    } catch {
      setError('Could not connect to the API. Check that it is running on port 3001.');
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 font-semibold text-white">A</div>
        <h1 className="text-2xl font-semibold">Sign in to ACME HR</h1>
        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <label className="mt-6 block text-sm font-medium">Email
          <input name="email" type="email" defaultValue="admin@acme.local" required className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
        </label>
        <label className="mt-4 block text-sm font-medium">Password
          <input name="password" type="password" defaultValue="Admin@123" required className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" />
        </label>
        <button disabled={loading} className="mt-6 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
