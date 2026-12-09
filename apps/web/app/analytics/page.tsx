'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<any>(null);
  const [distribution, setDistribution] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([
      fetch(`${api}/api/analytics/overview`, { credentials: 'include' }),
      fetch(`${api}/api/analytics/salary-distribution`, { credentials: 'include' }),
    ]).then(async ([a, b]) => { if (a.ok) setOverview(await a.json()); if (b.ok) setDistribution(await b.json()); });
  }, []);
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold">Salary Analytics</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {overview?.salarySummary?.map((item: any) => (
          <div key={item.currency} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm font-semibold">{item.currency}</p>
            <p className="mt-3 text-sm text-slate-500">Average <span className="float-right font-semibold text-slate-900">{Number(item.average).toLocaleString()}</span></p>
            <p className="mt-2 text-sm text-slate-500">Highest <span className="float-right font-semibold text-slate-900">{Number(item.maximum).toLocaleString()}</span></p>
            <p className="mt-2 text-sm text-slate-500">Lowest <span className="float-right font-semibold text-slate-900">{Number(item.minimum).toLocaleString()}</span></p>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 font-semibold">Salary bands</h2>
        {distribution.map((band) => <div key={band.name} className="flex justify-between border-t py-3 text-sm"><span>{band.name}</span><span className="font-semibold">{band.count}</span></div>)}
      </div>
    </AppShell>
  );
}
