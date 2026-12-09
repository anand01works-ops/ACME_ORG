'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type SalaryGroup = {
  currency: string;
  payFrequency: string;
  average: string;
  minimum: string;
  maximum: string;
  expenditure: string;
  employeeCount: number;
};

type SalaryByGroup = {
  name: string;
  currency: string;
  payFrequency: string;
  average: string;
  expenditure: string;
};

type SalaryBand = { currency: string; payFrequency: string; band: string; count: number };
type Overview = { salarySummary: SalaryGroup[] };

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${api}${path}`, { credentials: 'include' });
  if (!response.ok) throw new Error(`Unable to load analytics (${response.status})`);
  return response.json();
}

function money(value: string, currency: string) {
  return `${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${currency}`;
}

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [distribution, setDistribution] = useState<SalaryBand[]>([]);
  const [departments, setDepartments] = useState<SalaryByGroup[]>([]);
  const [countries, setCountries] = useState<SalaryByGroup[]>([]);
  const [revisionCount, setRevisionCount] = useState<number | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchJson<Overview>('/api/analytics/overview'),
      fetchJson<SalaryBand[]>('/api/analytics/salary-distribution'),
      fetchJson<SalaryByGroup[]>('/api/analytics/salary-by-department'),
      fetchJson<SalaryByGroup[]>('/api/analytics/salary-by-country'),
    ]).then(([summary, bands, departmentGroups, countryGroups]) => {
      if (!active) return;
      setOverview(summary);
      setDistribution(bands);
      setDepartments(departmentGroups);
      setCountries(countryGroups);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Unable to load salary analytics');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    fetchJson<{ count: number }>(`/api/analytics/revisions?${params}`)
      .then((result) => { if (active) setRevisionCount(result.count); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load salary revisions'); });
    return () => { active = false; };
  }, [from, to]);

  return (
    <AppShell>
      <h1 className="mb-2 text-2xl font-semibold">Salary Analytics</h1>
      <p className="mb-6 text-sm text-slate-500">Compensation summaries are separated by currency and pay frequency; amounts are not converted across currencies.</p>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {overview?.salarySummary.map((item) => (
          <div key={`${item.currency}-${item.payFrequency}`} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="font-semibold">{item.currency} · {item.payFrequency}</p>
            <p className="mt-1 text-xs text-slate-500">{item.employeeCount.toLocaleString()} current salary records</p>
            <dl className="mt-4 space-y-2 text-sm">
              <Metric label="Average" value={money(item.average, item.currency)} />
              <Metric label="Lowest" value={money(item.minimum, item.currency)} />
              <Metric label="Highest" value={money(item.maximum, item.currency)} />
              <Metric label="Total expenditure" value={money(item.expenditure, item.currency)} />
            </dl>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div><h2 className="font-semibold">Salary revisions</h2><p className="mt-1 text-sm text-slate-500">{revisionCount === null ? 'Loading…' : `${revisionCount.toLocaleString()} recorded revisions`}</p></div>
          <div className="flex gap-3">
            <label className="text-xs text-slate-500">From<input aria-label="Revision start date" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 block rounded-lg border px-3 py-2 text-sm text-slate-900" /></label>
            <label className="text-xs text-slate-500">To<input aria-label="Revision end date" type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 block rounded-lg border px-3 py-2 text-sm text-slate-900" /></label>
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <GroupTable title="Compensation by department" rows={departments} />
        <GroupTable title="Compensation by country" rows={countries} />
      </div>
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 font-semibold">Salary bands by currency and frequency</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Currency</th><th>Frequency</th><th>Salary band</th><th className="text-right">Employees</th></tr></thead>
            <tbody className="divide-y">
              {distribution.map((item) => <tr key={`${item.currency}-${item.payFrequency}-${item.band}`}><td className="px-3 py-2">{item.currency}</td><td>{item.payFrequency}</td><td>{item.band}</td><td className="text-right">{item.count.toLocaleString()}</td></tr>)}
            </tbody>
          </table>
          {distribution.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No current salary records.</p>}
        </div>
      </div>
    </AppShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 text-slate-500"><dt>{label}</dt><dd className="text-right font-medium text-slate-900">{value}</dd></div>;
}

function GroupTable({ title, rows }: { title: string; rows: SalaryByGroup[] }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Group</th><th>Currency / frequency</th><th>Average</th><th>Total expenditure</th></tr></thead>
          <tbody className="divide-y">
            {rows.map((row) => <tr key={`${row.name}-${row.currency}-${row.payFrequency}`}><td className="px-3 py-2">{row.name}</td><td>{row.currency} / {row.payFrequency}</td><td>{money(row.average, row.currency)}</td><td>{money(row.expenditure, row.currency)}</td></tr>)}
          </tbody>
        </table>
        {rows.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No current salary records.</p>}
      </div>
    </div>
  );
}
