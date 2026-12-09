'use client';

import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type Overview = {
  totalEmployees: number;
  activeEmployees: number;
  inactiveEmployees: number;
  terminatedEmployees: number;
  onLeaveEmployees: number;
  departmentCount: number;
  salarySummary: { currency: string; payFrequency: string; average: string; expenditure: string; employeeCount: number }[];
};
type EmployeeGroup = { name: string; count: number };

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${api}${path}`, { credentials: 'include' });
  if (!response.ok) throw new Error(response.status === 401 ? 'Please sign in to view the dashboard' : `Dashboard request failed (${response.status})`);
  return response.json();
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [countries, setCountries] = useState<EmployeeGroup[]>([]);
  const [departments, setDepartments] = useState<EmployeeGroup[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchJson<Overview>('/api/analytics/overview'),
      fetchJson<EmployeeGroup[]>('/api/analytics/employees-by-country'),
      fetchJson<EmployeeGroup[]>('/api/analytics/employees-by-department'),
    ]).then(([summary, countryGroups, departmentGroups]) => {
      if (!active) return;
      setOverview(summary);
      setCountries(countryGroups);
      setDepartments(departmentGroups);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Unable to load dashboard');
    });
    return () => { active = false; };
  }, []);

  const cards = overview ? [
    ['Total employees', overview.totalEmployees],
    ['Active', overview.activeEmployees],
    ['Inactive', overview.inactiveEmployees],
    ['On leave', overview.onLeaveEmployees],
    ['Terminated', overview.terminatedEmployees],
    ['Departments', overview.departmentCount],
  ] as const : [];

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">HR Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Organization-wide employee and compensation overview</p>
      </div>
      {error && <div role="alert" className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-semibold">{value.toLocaleString()}</p>
          </div>
        ))}
      </div>
      {!!overview?.salarySummary.length && (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold">Current compensation expenditure</h2>
          <p className="mb-4 text-sm text-slate-500">Totals are grouped by currency and pay frequency; different currencies are not converted.</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {overview.salarySummary.map((item) => <div key={`${item.currency}-${item.payFrequency}`} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-medium">{item.currency} · {item.payFrequency}</p>
              <p className="mt-2 text-2xl font-semibold">{Number(item.expenditure).toLocaleString()} {item.currency}</p>
              <p className="mt-1 text-xs text-slate-500">{item.employeeCount.toLocaleString()} current salary records · average {Number(item.average).toLocaleString()} {item.currency}</p>
            </div>)}
          </div>
        </section>
      )}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <ChartCard title="Employees by country" data={countries} color="#6366f1" />
        <ChartCard title="Employees by department" data={departments} color="#14b8a6" />
      </div>
    </AppShell>
  );
}

function ChartCard({ title, data, color }: { title: string; data: EmployeeGroup[]; color: string }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="mb-4 text-sm font-semibold">{title}</h2>
    {data.length ? <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="count" fill={color} /></BarChart>
    </ResponsiveContainer> : <p className="py-12 text-center text-sm text-slate-500">No employee records.</p>}
  </div>;
}
