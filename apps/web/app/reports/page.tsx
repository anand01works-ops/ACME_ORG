'use client';

import { ChangeEvent, useEffect, useState } from 'react';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const currencies = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD', 'SGD'];

type Options = {
  countries: { id: string; name: string; code: string }[];
  departments: { id: string; name: string }[];
};
type ImportRow = Record<string, string>;
type PreviewEntry = { row: number; data: ImportRow; valid: boolean; errors: string[] };
type ImportPreview = { preview: PreviewEntry[]; validCount: number; invalidCount: number };

async function responseMessage(response: Response) {
  const body = await response.json().catch(() => ({}));
  if (Array.isArray(body.message)) return body.message.join(', ');
  return body.message ?? `Request failed (${response.status})`;
}

export default function ReportsPage() {
  const [options, setOptions] = useState<Options>({ countries: [], departments: [] });
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [countryId, setCountryId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [currency, setCurrency] = useState('');
  const [payFrequency, setPayFrequency] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${api}/api/auth/me`, { credentials: 'include' }),
      fetch(`${api}/api/employees/options`, { credentials: 'include' }),
    ]).then(async ([userResponse, optionsResponse]) => {
      if (userResponse.ok) {
        const user = await userResponse.json();
        if (active) setRole(user.role);
      }
      if (optionsResponse.ok && active) setOptions(await optionsResponse.json());
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Unable to load report filters');
    });
    return () => { active = false; };
  }, []);

  const canManage = role === 'SUPER_ADMIN' || role === 'HR_MANAGER';

  function queryParams(includeStatus: boolean, includeSalaryRange = false) {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (countryId) params.set('countryId', countryId);
    if (departmentId) params.set('departmentId', departmentId);
    if (includeStatus && status) params.set('employmentStatus', status);
    if (currency) params.set('currency', currency);
    if (payFrequency) params.set('payFrequency', payFrequency);
    if (includeSalaryRange && minSalary) params.set('minSalary', minSalary);
    if (includeSalaryRange && maxSalary) params.set('maxSalary', maxSalary);
    return params;
  }

  async function download(path: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${api}${path}`, { credentials: 'include' });
      if (!response.ok) throw new Error(await responseMessage(response));
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = path.includes('salaries') ? 'salaries.csv' : 'employees.csv';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Report downloaded.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to download report');
    } finally {
      setBusy(false);
    }
  }

  async function previewImport() {
    if (!file) return;
    setBusy(true);
    setError('');
    setNotice('');
    setPreview(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`${api}/api/imports/employees/preview`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      setPreview(await response.json());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to validate this CSV');
    } finally {
      setBusy(false);
    }
  }

  async function confirmImport() {
    if (!preview || preview.invalidCount > 0 || !file) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch(`${api}/api/imports/employees/confirm`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      const result = await response.json();
      setNotice(`${result.imported.toLocaleString()} employees imported successfully.`);
      setPreview(null);
      setFile(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to import employees');
    } finally {
      setBusy(false);
    }
  }

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    setPreview(null);
    setError('');
    setNotice('');
  }

  function downloadTemplate() {
    const contents = 'employeeId,firstName,lastName,email,countryCode,department,dateOfJoining,city,designation,phone\r\n';
    const url = URL.createObjectURL(new Blob([contents], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'employee-import-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell>
      <h1 className="mb-2 text-2xl font-semibold">Reports & Data Import</h1>
      <p className="mb-6 text-sm text-slate-500">Export complete filtered datasets, or validate an employee CSV before importing it.</p>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Report filters</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <input aria-label="Search reports" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, or ID" className="rounded-lg border px-3 py-2 text-sm" />
          <select aria-label="Filter report by country" value={countryId} onChange={(event) => setCountryId(event.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm">
            <option value="">All countries</option>{options.countries.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}
          </select>
          <select aria-label="Filter report by department" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm">
            <option value="">All departments</option>{options.departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
          </select>
          <select aria-label="Filter report by status" value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm">
            <option value="">All employee statuses</option>{['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED'].map((value) => <option key={value}>{value}</option>)}
          </select>
          <select aria-label="Filter report by currency" value={currency} onChange={(event) => setCurrency(event.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm">
            <option value="">All salary currencies</option>{currencies.map((value) => <option key={value}>{value}</option>)}
          </select>
          <select aria-label="Filter report by pay frequency" value={payFrequency} onChange={(event) => setPayFrequency(event.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm">
            <option value="">All pay frequencies</option>{['MONTHLY', 'ANNUAL', 'HOURLY'].map((value) => <option key={value}>{value}</option>)}
          </select>
          <input aria-label="Minimum salary" type="number" min="0" step="0.01" disabled={!currency || !payFrequency} value={minSalary} onChange={(event) => setMinSalary(event.target.value)} placeholder="Minimum salary" className="rounded-lg border px-3 py-2 text-sm disabled:bg-slate-100" />
          <input aria-label="Maximum salary" type="number" min="0" step="0.01" disabled={!currency || !payFrequency} value={maxSalary} onChange={(event) => setMaxSalary(event.target.value)} placeholder="Maximum salary" className="rounded-lg border px-3 py-2 text-sm disabled:bg-slate-100" />
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button disabled={busy} onClick={() => void download(`/api/exports/employees?${queryParams(true)}`)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Download employee CSV</button>
          {canManage && <button disabled={busy} onClick={() => void download(`/api/exports/salaries?${queryParams(false, true)}`)} className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50">Download salary CSV</button>}
        </div>
        <p className="mt-3 text-xs text-slate-500">Salary amounts are only comparable within the same currency and pay frequency. Salary export is available to HR Managers and Super Admins.</p>
      </section>

      {canManage && <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><h2 className="font-semibold">Import employees from CSV</h2><p className="mt-1 text-sm text-slate-500">The preview does not create records. All rows must be valid before the atomic import can be confirmed.</p></div>
          <button onClick={downloadTemplate} className="rounded-lg border px-3 py-2 text-sm">Download CSV template</button>
        </div>
        <p className="mt-3 text-xs text-slate-500">Required columns: employeeId, firstName, lastName, email, countryCode, department, dateOfJoining, city, designation. Optional: phone. Maximum 10,000 rows and 10 MB.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <input aria-label="Employee CSV file" type="file" accept=".csv,text/csv" onChange={selectFile} className="max-w-full rounded-lg border p-2 text-sm" />
          <button disabled={!file || busy} onClick={() => void previewImport()} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Working…' : 'Validate preview'}</button>
        </div>
        {preview && <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm"><span className="font-semibold text-emerald-700">{preview.validCount} valid</span> · <span className="font-semibold text-red-700">{preview.invalidCount} invalid</span></p>
            <button disabled={busy || preview.invalidCount > 0} onClick={() => void confirmImport()} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Confirm import</button>
          </div>
          <div className="max-h-96 overflow-auto rounded-lg border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-slate-500"><tr><th className="px-3 py-2">CSV row</th><th>Employee</th><th>Email</th><th>Result</th></tr></thead>
              <tbody className="divide-y">
                {preview.preview.filter((item, index) => !item.valid || index < 100).map((item) => <tr key={item.row} className={item.valid ? '' : 'bg-red-50'}>
                  <td className="px-3 py-2">{item.row}</td><td>{item.data.employeeId} · {item.data.firstName} {item.data.lastName}</td><td>{item.data.email}</td>
                  <td className={item.valid ? 'text-emerald-700' : 'text-red-700'}>{item.valid ? 'Valid' : item.errors.join('; ')}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
          {preview.preview.filter((item) => item.valid).length > 100 && <p className="mt-2 text-xs text-slate-500">Showing the first 100 valid rows and all invalid rows.</p>}
        </div>}
      </section>}
    </AppShell>
  );
}
