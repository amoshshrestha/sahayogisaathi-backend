import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import CustomTable, { type TableColumn } from '../../components/CustomTable';
import DialogBox from '../../components/DialogBox';
import { PageHeader, Pill, panelClass, secondaryButton } from '../../components/ui';
import { usePermissions } from '../../hooks/useAuth';
import api, { getApiErrorMessage } from '../../services/base/api';

type Volunteer = { _id: string; reference: string; name: string; email: string; phone: string; interest: string; availability: string; message: string; status: string; notes: string; createdAt: string };
type Donation = { _id: string; reference: string; name: string; email: string; phone: string; amount: number; currency: string; purpose: string; message: string; status: string; notes: string; createdAt: string };
type Props = { kind: 'volunteers' | 'donations' };
const STATUS: Record<Props['kind'], string[]> = { volunteers: ['New', 'Reviewed', 'Contacted', 'Accepted', 'Declined'], donations: ['New', 'Contacted', 'Received', 'Cancelled'] };

export default function SubmissionsAdmin({ kind }: Props) {
  const config = kind === 'volunteers' ? { title: 'Volunteer applications', description: 'Review and follow up with people who offered their time.' } : { title: 'Donation pledges', description: 'Follow up with supporters who have submitted a donation pledge. No online payments are processed.' };
  const permission = usePermissions(kind);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any | null>(null);
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const load = useCallback(async () => { try { setRows((await api.get<any[]>(`/api/${kind}/admin/all`)).data); } catch (error) { toast.error(getApiErrorMessage(error, 'Unable to load submissions')); } finally { setLoading(false); } }, [kind]);
  useEffect(() => { load(); }, [load]);
  const open = (row: any) => { setSelected(row); setStatus(row.status); setNotes(row.notes || ''); };
  const save = async () => { if (!selected) return; setSaving(true); try { await api.put(`/api/${kind}/${selected._id}`, { status, notes }); toast.success('Record updated'); setSelected(null); await load(); } catch (error) { toast.error(getApiErrorMessage(error, 'Unable to update record')); } finally { setSaving(false); } };
  const remove = async () => { if (!toDelete) return; setDeleting(true); try { await api.delete(`/api/${kind}/${toDelete._id}`); toast.success('Record deleted'); setToDelete(null); await load(); } catch (error) { toast.error(getApiErrorMessage(error, 'Unable to delete record')); } finally { setDeleting(false); } };
  const tone = (value: string) => value === 'Accepted' || value === 'Received' ? 'green' as const : value === 'Declined' || value === 'Cancelled' ? 'red' as const : value === 'New' ? 'blue' as const : 'amber' as const;
  const columns: TableColumn<any>[] = [
    { key: 'ref', header: 'Reference', render: (row) => <b className="text-ink">{row.reference}</b> },
    { key: 'name', header: 'Name', render: (row) => <span><b className="block text-ink">{row.name}</b><small>{row.email || row.phone}</small></span> },
    ...(kind === 'volunteers' ? [{ key: 'interest', header: 'Interest', render: (row: any) => row.interest || '—' }] : [{ key: 'amount', header: 'Pledge', render: (row: any) => <b className="text-ink">{row.currency || 'NPR'} {Number(row.amount).toLocaleString('en-IN')}</b> }]),
    { key: 'status', header: 'Status', render: (row) => <Pill tone={tone(row.status)}>{row.status}</Pill> },
    { key: 'created', header: 'Received', render: (row) => new Date(row.createdAt).toLocaleDateString() },
    { key: 'actions', header: 'Actions', align: 'right', render: (row) => <div className="flex justify-end gap-2">{permission.update && <button className={secondaryButton} onClick={() => open(row)}>Review</button>}{permission.delete && <button className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700" onClick={() => setToDelete(row)}>Delete</button>}</div> },
  ];
  return <>
    <PageHeader crumb={config.title} title={config.title} description={config.description} />
    <div className={panelClass}><div className="flex items-center justify-between border-b border-line px-4 py-3"><b className="text-sm text-ink">Submissions</b><span className="text-xs text-muted">{rows.length} total</span></div><CustomTable columns={columns} rows={rows} rowKey={(row) => row._id} loading={loading} emptyTitle="Nothing received yet" emptyMessage="Website submissions will appear here." minWidth="780px" /></div>
    {selected && <DialogBox open title={`Review ${selected.reference}`} description="Update the status and add internal notes. These notes are visible only to staff." confirmLabel={saving ? 'Saving…' : 'Save changes'} onConfirm={save} onClose={() => setSelected(null)} submitting={saving}>
      <div className="mt-4 space-y-3"><label className="block text-xs font-semibold text-ink">Status<select className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>{STATUS[kind].map((value) => <option key={value}>{value}</option>)}</select></label><label className="block text-xs font-semibold text-ink">Internal notes<textarea className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} /></label><div className="rounded-lg bg-soft p-3 text-xs leading-relaxed text-muted"><b className="text-ink">{selected.name}</b><br />{selected.email} {selected.phone && `· ${selected.phone}`}<br />{kind === 'volunteers' ? `${selected.interest || ''} ${selected.availability || ''}` : `${selected.currency || 'NPR'} ${Number(selected.amount).toLocaleString('en-IN')} · ${selected.purpose}`}<p className="mb-0 whitespace-pre-wrap">{selected.message}</p></div></div>
    </DialogBox>}
    {toDelete && <DialogBox open title="Delete this record?" description={`${toDelete.reference} will be permanently deleted.`} confirmLabel={deleting ? 'Deleting…' : 'Delete'} onConfirm={remove} onClose={() => setToDelete(null)} destructive submitting={deleting}><p className="text-sm text-muted">This action cannot be undone.</p></DialogBox>}
  </>;
}
