'use client';

import { FormEvent, useEffect, useState } from 'react';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type Employee = {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  city: string;
  dateOfJoining: string;
  countryId: string;
  departmentId: string;
  designation: string;
  employmentStatus: string;
  salaryRecords?: { baseSalary: string | number; currency: string; payFrequency: string }[];
  country?: { name: string };
  department?: { name: string };
};

type EmployeeForm = {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  dateOfJoining: string;
  countryId: string;
  departmentId: string;
  designation: string;
  employmentStatus: string;
};

type Options = {
  countries: { id: string; name: string; code: string }[];
  departments: { id: string; name: string }[];
};

const emptyForm: EmployeeForm = {
  employeeId: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  city: '',
  dateOfJoining: '',
  countryId: '',
  departmentId: '',
  designation: '',
  employmentStatus: 'ACTIVE',
};

async function responseMessage(response: Response) {
  const body = await response.json().catch(() => ({}));
  return Array.isArray(body.message) ? body.message.join(', ') : body.message ?? `Request failed (${response.status})`;
}

export default function EmployeesPage() {
  const [data, setData] = useState<{ items: Employee[]; total: number; totalPages: number }>({ items: [], total: 0, totalPages: 0 });
  const [options, setOptions] = useState<Options>({ countries: [], departments: [] });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [countryId, setCountryId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState('');
  const [currency, setCurrency] = useState('');
  const [payFrequency, setPayFrequency] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState('desc');
  const [refresh, setRefresh] = useState(0);
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<EmployeeForm>(emptyForm);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ search, page: String(page), pageSize: String(pageSize), sort, order });
    if (countryId) params.set('countryId', countryId);
    if (departmentId) params.set('departmentId', departmentId);
    if (employmentStatus) params.set('employmentStatus', employmentStatus);
    if (currency) params.set('currency', currency);
    if (payFrequency) params.set('payFrequency', payFrequency);
    fetch(`${api}/api/employees?${params}`, { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseMessage(response));
        return response.json();
      })
      .then((result) => {
        if (!active) return;
        setData(result);
        setError('');
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Unable to load employees');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [countryId, currency, departmentId, employmentStatus, order, page, pageSize, payFrequency, refresh, search, sort]);

  useEffect(() => {
    Promise.all([
      fetch(`${api}/api/auth/me`, { credentials: 'include' }),
      fetch(`${api}/api/employees/options`, { credentials: 'include' }),
    ]).then(async ([userResponse, optionsResponse]) => {
      if (userResponse.ok) {
        const user = await userResponse.json();
        setRole(user.role);
      }
      if (optionsResponse.ok) setOptions(await optionsResponse.json());
    }).catch(() => setError('Could not load employee form options'));
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setSuccess('');
    setModalOpen(true);
  }

  function openEdit(employee: Employee) {
    setEditing(employee);
    setForm({
      employeeId: employee.employeeId,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      phone: employee.phone ?? '',
      city: employee.city,
      dateOfJoining: employee.dateOfJoining.slice(0, 10),
      countryId: employee.countryId,
      departmentId: employee.departmentId,
      designation: employee.designation,
      employmentStatus: employee.employmentStatus,
    });
    setFormError('');
    setSuccess('');
    setModalOpen(true);
  }

  async function saveEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const response = await fetch(`${api}/api/employees${editing ? `/${editing.id}` : ''}`, {
        method: editing ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      setModalOpen(false);
      setSuccess(editing ? 'Employee updated.' : 'Employee created.');
      setPage(1);
      setRefresh((value) => value + 1);
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Unable to save employee');
    } finally {
      setSaving(false);
    }
  }

  const canManage = role === 'SUPER_ADMIN' || role === 'HR_MANAGER';

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Employees</h1>
          <p className="mt-1 text-sm text-slate-500">{data.total.toLocaleString()} records</p>
        </div>
        <div className="flex gap-3">
          <input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} placeholder="Search employees"
            className="w-72 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
          {canManage && <button onClick={openCreate} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Add employee</button>}
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <select aria-label="Filter by country" value={countryId} onChange={(event) => { setCountryId(event.target.value); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">All countries</option>
          {options.countries.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}
        </select>
        <select aria-label="Filter by department" value={departmentId} onChange={(event) => { setDepartmentId(event.target.value); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">All departments</option>
          {options.departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
        </select>
        <select aria-label="Filter by status" value={employmentStatus} onChange={(event) => { setEmploymentStatus(event.target.value); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED'].map((status) => <option key={status}>{status}</option>)}
        </select>
        <select aria-label="Filter by salary currency" value={currency} onChange={(event) => { const value = event.target.value; setCurrency(value); if (!value) setSort((current) => current === 'salary' ? 'createdAt' : current); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">All salary currencies</option>
          {['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD', 'SGD'].map((value) => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Filter by pay frequency" value={payFrequency} onChange={(event) => { const value = event.target.value; setPayFrequency(value); if (!value) setSort((current) => current === 'salary' ? 'createdAt' : current); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">All pay frequencies</option>{['MONTHLY', 'ANNUAL', 'HOURLY'].map((value) => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Sort employees" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="createdAt">Recently added</option>
          <option value="name">Name</option>
          <option value="joiningDate">Joining date</option>
          <option value="salary" disabled={!currency || !payFrequency}>Salary (choose currency and frequency first)</option>
        </select>
        <select aria-label="Sort direction" value={order} onChange={(event) => { setOrder(event.target.value); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="desc">Descending</option><option value="asc">Ascending</option>
        </select>
        <select aria-label="Rows per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
          {[10, 20, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}
        </select>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="px-5 py-3">Employee</th><th>Email</th><th>Department</th><th>Country</th><th>Status</th><th>Current salary</th>{canManage && <th className="pr-5">Actions</th>}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.map((employee) => (
              <tr key={employee.id}>
                <td className="px-5 py-4 font-medium">{employee.firstName} {employee.lastName}<div className="text-xs text-slate-400">{employee.employeeId}</div></td>
                <td>{employee.email}</td><td>{employee.department?.name}</td><td>{employee.country?.name}</td>
                <td><span className={`rounded-full px-2 py-1 text-xs font-medium ${employee.employmentStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>{employee.employmentStatus}</span></td>
                <td>{employee.salaryRecords?.[0] ? `${Number(employee.salaryRecords[0].baseSalary).toLocaleString()} ${employee.salaryRecords[0].currency} / ${employee.salaryRecords[0].payFrequency}` : '—'}</td>
                {canManage && <td className="pr-5"><button onClick={() => openEdit(employee)} className="font-medium text-indigo-600 hover:text-indigo-800">Edit</button></td>}
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <div className="px-5 py-12 text-center text-sm text-slate-500">Loading employees…</div>}
        {!loading && !error && data.items.length === 0 && <div className="px-5 py-12 text-center text-sm text-slate-500">No employee records found</div>}
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <span>Page {page} of {Math.max(data.totalPages, 1)}</span>
        <div className="flex gap-2">
          <button disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border bg-white px-3 py-2 disabled:opacity-40">Previous</button>
          <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border bg-white px-3 py-2 disabled:opacity-40">Next</button>
        </div>
      </div>

      {canManage && <EmployeeModal
        open={modalOpen}
        isEditing={editing !== null}
        form={form}
        options={options}
        error={formError}
        saving={saving}
        onChange={setForm}
        onClose={() => { setModalOpen(false); setFormError(''); }}
        onSubmit={saveEmployee}
      />}
    </AppShell>
  );
}

function EmployeeModal({
  open, isEditing, form, options, error, saving, onChange, onClose, onSubmit,
}: {
  open: boolean;
  isEditing: boolean;
  form: EmployeeForm;
  options: Options;
  error: string;
  saving: boolean;
  onChange: (form: EmployeeForm) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  if (!open) return null;
  const field = (name: keyof EmployeeForm, label: string, type = 'text', required = true) => (
    <label className="block text-sm font-medium text-slate-700">{label}
      <input type={type} required={required} value={form[name]} onChange={(event) => onChange({ ...form, [name]: event.target.value })}
        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
    </label>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <form onSubmit={onSubmit} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold">{isEditing ? 'Edit employee' : 'Add employee'}</h2>
          <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-900">Close</button>
        </div>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          {field('employeeId', 'Employee ID')}
          {field('firstName', 'First name')}
          {field('lastName', 'Last name')}
          {field('email', 'Email', 'email')}
          {field('phone', 'Phone', 'tel', false)}
          {field('city', 'City')}
          {field('designation', 'Designation')}
          {field('dateOfJoining', 'Date of joining', 'date')}
          <label className="block text-sm font-medium text-slate-700">Country
            <select required value={form.countryId} onChange={(event) => onChange({ ...form, countryId: event.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">Select country</option>
              {options.countries.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">Department
            <select required value={form.departmentId} onChange={(event) => onChange({ ...form, departmentId: event.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">Select department</option>
              {options.departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">Employment status
            <select value={form.employmentStatus} onChange={(event) => onChange({ ...form, employmentStatus: event.target.value })}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              {['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED'].map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
          <button disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create employee'}
          </button>
        </div>
      </form>
    </div>
  );
}
