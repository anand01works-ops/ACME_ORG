'use client';

import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export default function ReportsPage() {
  function download(path: string) {
    window.open(`${api}${path}`, '_blank');
  }
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold">Reports & Exports</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <button onClick={() => download('/api/exports/employees')} className="rounded-xl border border-slate-200 bg-white p-6 text-left hover:border-indigo-300">
          <p className="font-semibold">Employee report</p><p className="mt-2 text-sm text-slate-500">Download filtered employee data as CSV</p>
        </button>
        <button onClick={() => download('/api/exports/salaries')} className="rounded-xl border border-slate-200 bg-white p-6 text-left hover:border-indigo-300">
          <p className="font-semibold">Salary report</p><p className="mt-2 text-sm text-slate-500">Download compensation records as CSV</p>
        </button>
      </div>
    </AppShell>
  );
}
