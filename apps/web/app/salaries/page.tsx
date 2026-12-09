'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export default function SalariesPage() {
  const [data, setData] = useState<any>({ items: [], total: 0 });
  useEffect(() => {
    fetch(`${api}/api/salaries?pageSize=20`, { credentials: 'include' })
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then(setData).catch(() => setData({ items: [], total: 0 }));
  }, []);
  return (
    <AppShell>
      <div className="mb-6"><h1 className="text-2xl font-semibold">Salary Management</h1><p className="mt-1 text-sm text-slate-500">Current and historical compensation records</p></div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Employee</th><th>Base salary</th><th>Currency</th><th>Frequency</th><th>Effective start</th></tr></thead>
          <tbody className="divide-y">{data.items.map((record: any) => <tr key={record.id}>
            <td className="px-5 py-4 font-medium">{record.employee?.firstName} {record.employee?.lastName}<div className="text-xs text-slate-400">{record.employee?.employeeId}</div></td>
            <td>{Number(record.baseSalary).toLocaleString()}</td><td>{record.currency}</td><td>{record.payFrequency}</td><td>{new Date(record.effectiveStart).toLocaleDateString()}</td>
          </tr>)}</tbody>
        </table>
        {data.items.length === 0 && <div className="py-12 text-center text-sm text-slate-500">Sign in to view salary records</div>}
      </div>
    </AppShell>
  );
}
