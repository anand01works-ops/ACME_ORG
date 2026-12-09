'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '../components/app-shell';

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export default function AuditPage() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    fetch(`${api}/api/audit-logs?pageSize=50`, { credentials: 'include' }).then((r) => r.ok ? r.json() : null).then((data) => data && setItems(data.items));
  }, []);
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-semibold">Audit Logs</h1>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {items.map((item) => <div key={item.id} className="border-b px-5 py-4 text-sm"><div className="flex justify-between"><span className="font-semibold">{item.action}</span><span className="text-slate-400">{new Date(item.createdAt).toLocaleString()}</span></div><p className="mt-1 text-slate-500">{item.entityType} · {item.entityId} · {item.user?.name}</p></div>)}
        {items.length === 0 && <div className="py-12 text-center text-sm text-slate-500">No audit records available</div>}
      </div>
    </AppShell>
  );
}
