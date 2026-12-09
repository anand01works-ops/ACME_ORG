'use client';

import { FormEvent, useEffect, useState } from 'react';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type Salary = {
  id: string;
  baseSalary: string | number;
  currency: string;
  payFrequency: string;
  effectiveStart: string;
  effectiveEnd: string | null;
  employee: {
    id: string;
    employeeId: string;
    firstName: string;
    lastName: string;
    country?: { name: string };
    department?: { name: string };
  };
};

type EmployeeOption = { id: string; employeeId: string; firstName: string; lastName: string };
type Options = { countries: { id: string; name: string }[]; departments: { id: string; name: string }[] };

async function errorMessage(response: Response) {
  const body = await response.json().catch(() => ({}));
  return Array.isArray(body.message) ? body.message.join(', ') : body.message ?? `Request failed (${response.status})`;
}

export default function SalariesPage() {
  const [data, setData] = useState<{ items: Salary[]; total: number; totalPages: number }>({ items: [], total: 0, totalPages: 0 });
  const [options, setOptions] = useState<Options>({ countries: [], departments: [] });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [countryId, setCountryId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [filterCurrency, setFilterCurrency] = useState('');
  const [filterFrequency, setFilterFrequency] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [sort, setSort] = useState('effectiveStart');
  const [order, setOrder] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [employeeOptions, setEmployeeOptions] = useState<EmployeeOption[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeOption | null>(null);
  const [baseSalary, setBaseSalary] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [payFrequency, setPayFrequency] = useState('ANNUAL');
  const [effectiveStart, setEffectiveStart] = useState('');
  const [revisionReason, setRevisionReason] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), sort, order });
    if (search.trim()) params.set('search', search.trim());
    if (countryId) params.set('countryId', countryId);
    if (departmentId) params.set('departmentId', departmentId);
    if (filterCurrency) params.set('currency', filterCurrency);
    if (filterFrequency) params.set('payFrequency', filterFrequency);
    if (filterCurrency && filterFrequency && minSalary) params.set('minSalary', minSalary);
    if (filterCurrency && filterFrequency && maxSalary) params.set('maxSalary', maxSalary);
    fetch(`${api}/api/salaries?${params}`, { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) throw new Error(await errorMessage(response));
        return response.json();
      })
      .then((result) => { if (active) { setData(result); setError(''); } })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load salaries'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [countryId, departmentId, filterCurrency, filterFrequency, maxSalary, minSalary, order, page, pageSize, refresh, search, sort]);

  useEffect(() => {
    Promise.all([
      fetch(`${api}/api/auth/me`, { credentials: 'include' }),
      fetch(`${api}/api/employees/options`, { credentials: 'include' }),
    ]).then(async ([userResponse, optionsResponse]) => {
      if (userResponse.ok) setRole((await userResponse.json()).role);
      if (optionsResponse.ok) setOptions(await optionsResponse.json());
    }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to load salary filters'));
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const timer = setTimeout(() => {
      fetch(`${api}/api/employees?search=${encodeURIComponent(employeeSearch)}&pageSize=20`, { credentials: 'include' })
        .then(async (response) => {
          if (!response.ok) throw new Error(await errorMessage(response));
          const result = await response.json();
          setEmployeeOptions(result.items);
        })
        .catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to search employees'));
    }, 250);
    return () => clearTimeout(timer);
  }, [employeeSearch, modalOpen]);

  function startRevision() {
    setSelectedEmployee(null);
    setEmployeeSearch('');
    setBaseSalary('');
    setCurrency('USD');
    setPayFrequency('ANNUAL');
    setEffectiveStart(new Date().toISOString().slice(0, 10));
    setRevisionReason('');
    setError('');
    setModalOpen(true);
  }

  async function submitRevision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedEmployee) {
      setError('Select an employee before saving the revision.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`${api}/api/employees/${selectedEmployee.id}/salaries/revisions`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseSalary, currency, payFrequency, effectiveStart, revisionReason }),
      });
      if (!response.ok) throw new Error(await errorMessage(response));
      setModalOpen(false);
      setSuccess(`Salary revision saved for ${selectedEmployee.employeeId}.`);
      setRefresh((value) => value + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save salary revision');
    } finally {
      setSaving(false);
    }
  }

  const canManage = role === 'SUPER_ADMIN' || role === 'HR_MANAGER';

  return (
    <AppShell>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div><h1 className="text-2xl font-semibold">Salary Management</h1><p className="mt-1 text-sm text-slate-500">{data.total.toLocaleString()} compensation records</p></div>
        {canManage && <button onClick={startRevision} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Revise salary</button>}
      </div>
      {error && !modalOpen && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>}
      <div className="mb-4 flex flex-wrap gap-3">
        <input aria-label="Search salary records" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search employee" className="rounded-lg border px-3 py-2 text-sm" />
        <select aria-label="Filter salaries by country" value={countryId} onChange={(event) => { setCountryId(event.target.value); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-sm">
          <option value="">All countries</option>{options.countries.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}
        </select>
        <select aria-label="Filter salaries by department" value={departmentId} onChange={(event) => { setDepartmentId(event.target.value); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-sm">
          <option value="">All departments</option>{options.departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
        </select>
        <select aria-label="Filter salaries by currency" value={filterCurrency} onChange={(event) => { const value = event.target.value; setFilterCurrency(value); if (!value) setSort((current) => current === 'baseSalary' ? 'effectiveStart' : current); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-sm">
          <option value="">All currencies</option>{['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD', 'SGD'].map((value) => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Filter salaries by pay frequency" value={filterFrequency} onChange={(event) => { const value = event.target.value; setFilterFrequency(value); if (!value) setSort((current) => current === 'baseSalary' ? 'effectiveStart' : current); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-sm">
          <option value="">All frequencies</option>{['MONTHLY', 'ANNUAL', 'HOURLY'].map((value) => <option key={value}>{value}</option>)}
        </select>
        <input aria-label="Minimum salary" type="number" min="0" step="0.01" disabled={!filterCurrency || !filterFrequency} value={minSalary} onChange={(event) => { setMinSalary(event.target.value); setPage(1); }} placeholder="Minimum" className="w-28 rounded-lg border px-3 py-2 text-sm disabled:bg-slate-100" />
        <input aria-label="Maximum salary" type="number" min="0" step="0.01" disabled={!filterCurrency || !filterFrequency} value={maxSalary} onChange={(event) => { setMaxSalary(event.target.value); setPage(1); }} placeholder="Maximum" className="w-28 rounded-lg border px-3 py-2 text-sm disabled:bg-slate-100" />
        <select aria-label="Sort salaries" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-sm">
          <option value="effectiveStart">Effective date</option><option value="baseSalary" disabled={!filterCurrency || !filterFrequency}>Salary (choose currency and frequency first)</option>
        </select>
        <select aria-label="Sort direction" value={order} onChange={(event) => { setOrder(event.target.value); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-sm">
          <option value="desc">Descending</option><option value="asc">Ascending</option>
        </select>
        <select aria-label="Salary rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-sm">
          {[10, 20, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}
        </select>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="px-5 py-3">Employee</th><th>Department</th><th>Country</th><th>Base salary</th><th>Currency</th><th>Frequency</th><th>Effective start</th><th>Record status</th></tr>
          </thead>
          <tbody className="divide-y">
            {data.items.map((record) => <tr key={record.id}>
              <td className="px-5 py-4 font-medium">{record.employee?.firstName} {record.employee?.lastName}<div className="text-xs text-slate-400">{record.employee?.employeeId}</div></td>
              <td>{record.employee?.department?.name ?? '—'}</td><td>{record.employee?.country?.name ?? '—'}</td>
              <td>{Number(record.baseSalary).toLocaleString()}</td><td>{record.currency}</td><td>{record.payFrequency}</td>
              <td>{new Date(record.effectiveStart).toLocaleDateString()}</td><td>{record.effectiveEnd ? 'Historical' : 'Current'}</td>
            </tr>)}
          </tbody>
        </table>
        {loading && <div className="py-12 text-center text-sm text-slate-500">Loading salary records…</div>}
        {!loading && !error && data.items.length === 0 && <div className="py-12 text-center text-sm text-slate-500">No salary records available</div>}
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <span>Page {page} of {Math.max(data.totalPages, 1)}</span>
        <div className="flex gap-2">
          <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border bg-white px-3 py-2 disabled:opacity-40">Previous</button>
          <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border bg-white px-3 py-2 disabled:opacity-40">Next</button>
        </div>
      </div>

      {canManage && modalOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
        <form onSubmit={submitRevision} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Revise salary</h2>
            <button type="button" onClick={() => setModalOpen(false)} className="text-sm text-slate-500 hover:text-slate-900">Close</button>
          </div>
          {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <label className="block text-sm font-medium">Find employee
            <input value={employeeSearch} onChange={(event) => { setEmployeeSearch(event.target.value); setSelectedEmployee(null); }}
              placeholder="Search by name, ID, or email" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <div className="mt-2 max-h-32 overflow-y-auto rounded-lg border border-slate-200">
            {employeeOptions.map((employee) => <button key={employee.id} type="button" onClick={() => setSelectedEmployee(employee)}
              className={`block w-full border-b px-3 py-2 text-left text-sm last:border-0 ${selectedEmployee?.id === employee.id ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50'}`}>
              {employee.firstName} {employee.lastName} <span className="text-slate-500">· {employee.employeeId}</span>
            </button>)}
            {employeeOptions.length === 0 && <p className="px-3 py-2 text-sm text-slate-500">No matching employees</p>}
          </div>
          {selectedEmployee && <p className="mt-2 text-sm text-indigo-700">Selected: {selectedEmployee.firstName} {selectedEmployee.lastName} ({selectedEmployee.employeeId})</p>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">Base salary
              <input type="number" min="0.01" step="0.01" required value={baseSalary} onChange={(event) => setBaseSalary(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="text-sm font-medium">Currency
              <select value={currency} onChange={(event) => setCurrency(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                {['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD', 'SGD'].map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">Pay frequency
              <select value={payFrequency} onChange={(event) => setPayFrequency(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                {['MONTHLY', 'ANNUAL', 'HOURLY'].map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">Effective start
              <input type="date" required value={effectiveStart} onChange={(event) => setEffectiveStart(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
          </div>
          <label className="mt-4 block text-sm font-medium">Revision reason
            <textarea required minLength={2} value={revisionReason} onChange={(event) => setRevisionReason(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" rows={3} />
          </label>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
            <button disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {saving ? 'Saving…' : 'Save revision'}
            </button>
          </div>
        </form>
      </div>}
    </AppShell>
  );
}
