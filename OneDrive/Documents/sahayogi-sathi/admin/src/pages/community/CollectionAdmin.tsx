import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Save, Trash2, X } from 'lucide-react';
import CustomTable, { type TableColumn } from '../../components/CustomTable';
import DialogBox from '../../components/DialogBox';
import { PageHeader, Pill, inputClass, panelClass, primaryButton, secondaryButton } from '../../components/ui';
import { usePermissions } from '../../hooks/useAuth';
import api, { getApiErrorMessage } from '../../services/base/api';

type Kind = 'programs' | 'events' | 'impact' | 'gallery';
type Item = { _id: string; title: string; slug: string; summary: string; description: string; category: string; image: string; location: string; date: string; targetAmount: number; raisedAmount: number; featured: boolean; published: boolean; order: number; createdAt: string };
type Draft = Omit<Item, '_id' | 'createdAt'>;
const emptyDraft: Draft = { title: '', slug: '', summary: '', description: '', category: '', image: '', location: '', date: '', targetAmount: 0, raisedAmount: 0, featured: false, published: false, order: 0 };
const CONFIG: Record<Kind, { title: string; description: string; singular: string }> = {
  programs: { title: 'Programs & projects', description: 'Create and publish the initiatives shown on the public website.', singular: 'program' },
  events: { title: 'Events', description: 'Publish upcoming and past community events.', singular: 'event' },
  impact: { title: 'Impact stories', description: 'Share outcomes, milestones and stories from the community.', singular: 'impact story' },
  gallery: { title: 'Photo gallery', description: 'Manage photos and captions shown in the website gallery.', singular: 'gallery item' },
};

const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function CollectionAdmin({ kind }: { kind: Kind }) {
  const config = CONFIG[kind];
  const permission = usePermissions(kind);
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Item | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    try { setItems((await api.get<Item[]>(`/api/${kind}/admin/all`)).data); }
    catch (error) { toast.error(getApiErrorMessage(error, `Unable to load ${kind}`)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); /* kind is a stable page prop */ }, [kind]);

  const update = (key: keyof Draft, value: string | number | boolean) => setDraft((old) => ({ ...old, [key]: value }));
  const startNew = () => { setEditing(null); setDraft({ ...emptyDraft }); setFormOpen(true); };
  const startEdit = (item: Item) => {
    setEditing(item._id); setFormOpen(true);
    const { _id, createdAt, ...rest } = item;
    setDraft({ ...emptyDraft, ...rest });
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true);
    const payload = { ...draft, slug: draft.slug || slugify(draft.title) };
    try {
      if (editing) await api.put(`/api/${kind}/${editing}`, payload);
      else await api.post(`/api/${kind}`, payload);
      toast.success(`${config.singular} ${editing ? 'updated' : 'created'}`);
      setEditing(null); setDraft({ ...emptyDraft }); setFormOpen(false); await load();
    } catch (error) { toast.error(getApiErrorMessage(error, `Unable to save ${config.singular}`)); }
    finally { setSaving(false); }
  };
  const remove = async () => {
    if (!toDelete) return; setDeleting(true);
    try { await api.delete(`/api/${kind}/${toDelete._id}`); toast.success('Item deleted'); setToDelete(null); await load(); }
    catch (error) { toast.error(getApiErrorMessage(error, 'Unable to delete item')); }
    finally { setDeleting(false); }
  };

  const columns: TableColumn<Item>[] = [
    { key: 'title', header: 'Title', render: (row) => <span className="font-semibold text-ink">{row.title}<small className="block text-[11px] font-normal text-muted">/{row.slug}</small></span> },
    { key: 'category', header: 'Category', render: (row) => row.category || '—' },
    ...(kind === 'events' ? [{ key: 'date', header: 'Date', render: (row: Item) => row.date || '—' }] : []),
    { key: 'published', header: 'Visibility', render: (row) => <Pill tone={row.published ? 'green' : 'amber'}>{row.published ? 'Published' : 'Draft'}</Pill> },
    { key: 'featured', header: 'Featured', render: (row) => row.featured ? <Pill tone="blue">Featured</Pill> : '—' },
    { key: 'actions', header: 'Actions', align: 'right', render: (row) => <div className="flex justify-end gap-2">{permission.update && <button className={secondaryButton} onClick={() => startEdit(row)}>Edit</button>}{permission.delete && <button className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50" onClick={() => setToDelete(row)} aria-label="Delete"><Trash2 size={14} /></button>}</div> },
  ];

  return <>
    <PageHeader crumb={config.title} title={config.title} description={config.description} action={permission.create ? <button className={primaryButton} onClick={startNew}><Plus size={16} /> Add {config.singular}</button> : undefined} />
    {formOpen && <form onSubmit={save} className={`${panelClass} mb-4 p-5`}>
      <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-base font-semibold text-ink">{editing ? `Edit ${config.singular}` : `Add ${config.singular}`}</h2><button type="button" className="text-muted hover:text-ink" onClick={() => { setFormOpen(false); setEditing(null); }} aria-label="Close"><X size={18} /></button></div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-xs font-semibold text-ink">Title<input required className={`${inputClass} mt-1.5`} value={draft.title} onChange={(e) => { update('title', e.target.value); if (!editing && !draft.slug) update('slug', slugify(e.target.value)); }} /></label>
        <label className="text-xs font-semibold text-ink">URL slug<input required className={`${inputClass} mt-1.5`} value={draft.slug} onChange={(e) => update('slug', slugify(e.target.value))} /></label>
        <label className="text-xs font-semibold text-ink">Category<input className={`${inputClass} mt-1.5`} value={draft.category} onChange={(e) => update('category', e.target.value)} /></label>
        <label className="text-xs font-semibold text-ink">Image URL<input className={`${inputClass} mt-1.5`} value={draft.image} onChange={(e) => update('image', e.target.value)} placeholder="https://… or /images/photo.jpg" /></label>
        {kind === 'events' && <label className="text-xs font-semibold text-ink">Event date<input className={`${inputClass} mt-1.5`} value={draft.date} onChange={(e) => update('date', e.target.value)} placeholder="e.g. 12 December 2026" /></label>}
        {kind === 'events' && <label className="text-xs font-semibold text-ink">Location<input className={`${inputClass} mt-1.5`} value={draft.location} onChange={(e) => update('location', e.target.value)} /></label>}
        <label className="text-xs font-semibold text-ink md:col-span-2">Short summary<textarea rows={2} className={`${inputClass} mt-1.5`} value={draft.summary} onChange={(e) => update('summary', e.target.value)} /></label>
        <label className="text-xs font-semibold text-ink md:col-span-2">Full description<textarea rows={5} className={`${inputClass} mt-1.5`} value={draft.description} onChange={(e) => update('description', e.target.value)} /></label>
        <label className="text-xs font-semibold text-ink">Sort order<input type="number" className={`${inputClass} mt-1.5`} value={draft.order} onChange={(e) => update('order', Number(e.target.value))} /></label>
      </div>
      <div className="mt-4 flex flex-wrap gap-5"><label className="flex items-center gap-2 text-xs text-ink"><input type="checkbox" checked={draft.featured} onChange={(e) => update('featured', e.target.checked)} /> Featured</label><label className="flex items-center gap-2 text-xs text-ink"><input type="checkbox" checked={draft.published} onChange={(e) => update('published', e.target.checked)} /> Published on website</label></div>
      <div className="mt-5 flex gap-2"><button className={primaryButton} disabled={saving}><Save size={15} />{saving ? 'Saving…' : 'Save item'}</button><button type="button" className={secondaryButton} onClick={() => { setFormOpen(false); setEditing(null); }}>Cancel</button></div>
    </form>}
    <div className={panelClass}><div className="flex items-center justify-between border-b border-line px-4 py-3"><b className="text-sm text-ink">All {config.title.toLowerCase()}</b><span className="text-xs text-muted">{items.length} total</span></div><CustomTable columns={columns} rows={items} rowKey={(row) => row._id} loading={loading} emptyTitle={`No ${config.title.toLowerCase()} yet`} emptyMessage="Add your first item to publish it on the website." minWidth="780px" /></div>
    {toDelete && <DialogBox open title="Delete this item?" description={`“${toDelete.title}” will be permanently removed.`} confirmLabel={deleting ? 'Deleting…' : 'Delete'} onConfirm={remove} onClose={() => setToDelete(null)} destructive submitting={deleting}><p className="text-sm text-muted">This action cannot be undone.</p></DialogBox>}
  </>;
}
