'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export default function EmployeesPage() {
  const [data, setData] = useState<any>({ items: [], total: 0 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    fetch(`${api}/api/employees?search=${encodeURIComponent(search)}&page=${page}&pageSize=20`, { credentials: 'include' })
      .then((r) => r.ok ? r.json() : Promise.reject(new Error('Unauthorized or API unavailable')))
      .then(setData)
      .catch(() => setData({ items: [], total: 0 }));
  }, [search, page]);
  return (
    <AppShell>
      <div className="mb-6 flex items-end justify-between">
        <div><h1 className="text-2xl font-semibold">Employees</h1><p className="mt-1 text-sm text-slate-500">{data.total.toLocaleString()} records</p></div>
        <input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search employees"
          className="w-72 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="px-5 py-3">Employee</th><th>Email</th><th>Department</th><th>Country</th><th>Status</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.map((employee: any) => (
              <tr key={employee.id}><td className="px-5 py-4 font-medium">{employee.firstName} {employee.lastName}<div className="text-xs text-slate-400">{employee.employeeId}</div></td>
                <td>{employee.email}</td><td>{employee.department?.name}</td><td>{employee.country?.name}</td>
                <td><span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">{employee.employmentStatus}</span></td></tr>
            ))}
          </tbody>
        </table>
        {data.items.length === 0 && <div className="px-5 py-12 text-center text-sm text-slate-500">No employee records found</div>}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">Previous</button>
        <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">Next</button>
      </div>
    </AppShell>
  );
}
