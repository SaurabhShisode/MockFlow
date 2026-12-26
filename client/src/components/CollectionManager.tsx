import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { api, errorText } from '../lib/api';
import { notify } from '../lib/prefs';
import type { Collection } from '../lib/types';
import ConfirmModal from './ConfirmModal';

const COLORS = [
  ['#2f6fd6', 'Blue'], ['#1f9159', 'Green'], ['#d23a29', 'Red'], ['#e08a00', 'Orange'],
  ['#8250c4', 'Purple'], ['#0f8f9c', 'Teal'], ['#c2417f', 'Pink'], ['#6b7680', 'Grey'],
] as const;

interface CollectionManagerProps {
  active: string | null;
  onSelect: (id: string | null) => void;
}

const CollectionManager = ({ active, onSelect }: CollectionManagerProps) => {
  const { token } = useAuth();
  const { collections, mocks, refresh } = useWorkspace();
  const [form, setForm] = useState<{ id: string | null; name: string; color: string } | null>(null);
  const [removing, setRemoving] = useState<Collection | null>(null);
  const [saving, setSaving] = useState(false);
  const current = collections.find(c => c._id === active);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form?.name.trim()) return;
    setSaving(true);
    try {
      const body = { name: form.name.trim(), color: form.color };
      if (form.id) await api(`/collections/${form.id}`, token, { method: 'PUT', body });
      else await api('/collections', token, { method: 'POST', body });
      setForm(null);
      await refresh();
    } catch (err) {
      notify.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (collection: Collection) => {
    try {
      await api(`/collections/${collection._id}`, token, { method: 'DELETE' });
      onSelect(null);
      await refresh();
      notify.success('Collection deleted');
    } catch (err) {
      notify.error(errorText(err));
    }
    setRemoving(null);
  };

  const chip = (on: boolean) => `flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium ${on ? 'bg-ink text-ground' : 'text-ink-2 hover:bg-well'}`;

  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Collections">
        <button type="button" aria-pressed={!active} onClick={() => onSelect(null)} className={chip(!active)}>All endpoints</button>
        {collections.map(c => (
          <button key={c._id} type="button" aria-pressed={active === c._id} onClick={() => onSelect(active === c._id ? null : c._id)} className={chip(active === c._id)}>
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.color }} aria-hidden="true" />
            {c.name}
            <span className="tabular-nums opacity-70">{mocks.filter(m => m.collectionId === c._id).length}</span>
          </button>
        ))}
        {current && !form && (
          <>
            <button type="button" className="btn-icon" aria-label={`Edit ${current.name}`} title="Edit collection" onClick={() => setForm({ id: current._id, name: current.name, color: current.color })}><Pencil size={16} /></button>
            <button type="button" className="btn-icon" aria-label={`Delete ${current.name}`} title="Delete collection" onClick={() => setRemoving(current)}><Trash2 size={16} /></button>
          </>
        )}
        {!form && <button type="button" className={chip(false)} onClick={() => setForm({ id: null, name: '', color: COLORS[0][0] })}><Plus size={16} aria-hidden="true" /> New collection</button>}
      </div>

      {form && (
        <form onSubmit={save} className="sheet mt-3 flex flex-wrap items-end gap-4 p-4">
          <div className="min-w-48 flex-1">
            <label className="label" htmlFor="collection-name">Collection name</label>
            <input id="collection-name" autoFocus className="field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} onKeyDown={e => { if (e.key === 'Escape') setForm(null); }} />
          </div>
          <fieldset>
            <legend className="label">Colour</legend>
            <div className="flex h-11 items-center gap-1.5">
              {COLORS.map(([hex, name]) => (
                <button key={hex} type="button" aria-label={name} title={name} aria-pressed={form.color === hex} onClick={() => setForm({ ...form, color: hex })}
                  className={`h-7 w-7 rounded-full ${form.color === hex ? 'ring-2 ring-ink ring-offset-2 ring-offset-panel' : ''}`} style={{ backgroundColor: hex }} />
              ))}
            </div>
          </fieldset>
          <div className="flex gap-2">
            <button type="button" className="btn btn-line h-11" onClick={() => setForm(null)}>Cancel</button>
            <button type="submit" className="btn btn-sign h-11" disabled={saving || !form.name.trim()}>{form.id ? 'Save' : 'Create collection'}</button>
          </div>
        </form>
      )}

      {removing && (
        <ConfirmModal title={`Delete ${removing.name}?`} confirmLabel="Delete collection" onConfirm={() => remove(removing)} onClose={() => setRemoving(null)}>
          The endpoints in it stay live. They just won’t be grouped any more.
        </ConfirmModal>
      )}
    </div>
  );
};

export default CollectionManager;
