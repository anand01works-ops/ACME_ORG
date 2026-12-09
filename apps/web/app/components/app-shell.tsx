'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

const links = [
  ['Dashboard', '/dashboard'],
  ['Employees', '/employees'],
  ['Salary Management', '/salaries'],
  ['Analytics', '/analytics'],
  ['Reports', '/reports'],
  ['Audit Logs', '/audit'],
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  async function logout() {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    router.push('/login');
  }
  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <aside className="fixed inset-y-0 left-0 w-64 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center px-6 text-lg font-semibold">
          <span className="mr-2 flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">A</span>
          ACME HR
        </div>
        <nav className="space-y-1 px-3 py-4">
          {links.map(([label, href]) => (
            <Link key={href} href={href}
              className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${pathname === href ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`}>
              {label}
            </Link>
          ))}
        </nav>
        <button onClick={logout} className="absolute bottom-6 left-6 text-sm font-medium text-slate-500 hover:text-slate-900">
          Sign out
        </button>
      </aside>
      <main className="ml-64 min-h-screen">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-8">
          <p className="text-sm font-medium text-slate-500">Enterprise Compensation</p>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">HR</div>
        </header>
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
