'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type AuditEntry = {
  id: string;
  action: string;
  createdAt: string;
  entityType: string;
  entityId: string;
  user?: { name: string };
};

export default function AuditPage() {
  const [items, setItems] = useState<AuditEntry[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`${api}/api/audit-logs?pageSize=50`, { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Unable to load audit logs (${response.status})`);
        return response.json();
      })
      .then((data: { items: AuditEntry[] }) => { if (active) setItems(data.items); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load audit logs'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold">Audit Logs</h1>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {items.map((item) => <div key={item.id} className="border-b px-5 py-4 text-sm">
          <div className="flex justify-between"><span className="font-semibold">{item.action}</span><span className="text-slate-400">{new Date(item.createdAt).toLocaleString()}</span></div>
          <p className="mt-1 text-slate-500">{item.entityType} · {item.entityId} · {item.user?.name}</p>
        </div>)}
        {!loading && !error && items.length === 0 && <div className="py-12 text-center text-sm text-slate-500">No audit records available</div>}
        {loading && <div className="py-12 text-center text-sm text-slate-500">Loading audit logs…</div>}
      </div>
    </AppShell>
  );
}
