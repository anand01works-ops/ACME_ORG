'use client';

import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export default function DashboardPage() {
  const [overview, setOverview] = useState<any>(null);
  const [countries, setCountries] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch(`${api}/api/analytics/overview`, { credentials: 'include' }),
      fetch(`${api}/api/analytics/employees-by-country`, { credentials: 'include' }),
      fetch(`${api}/api/analytics/employees-by-department`, { credentials: 'include' }),
    ]).then(async ([a, b, c]) => {
      if (!a.ok) throw new Error('Please sign in to view analytics');
      setOverview(await a.json());
      setCountries(await b.json());
      setDepartments(await c.json());
    }).catch((e) => setError(e.message));
  }, []);

  const cards = overview ? [
    ['Total employees', overview.totalEmployees],
    ['Active employees', overview.activeEmployees],
    ['Inactive / terminated', overview.inactiveEmployees],
    ['Departments', overview.departmentCount],
  ] : [];

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">HR Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Organization-wide employee and compensation overview</p>
      </div>
      {error && <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</div>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-semibold">{value?.toLocaleString()}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <ChartCard title="Employees by country">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={countries}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="count" fill="#6366f1" /></BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Employees by department">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={departments}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="count" fill="#14b8a6" /></BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </AppShell>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="mb-4 text-sm font-semibold">{title}</h2>{children}</div>;
}
