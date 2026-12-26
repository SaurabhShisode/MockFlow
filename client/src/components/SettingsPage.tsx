import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api, errorText } from '../lib/api';
import { getPref, notify, setPref, type Pref } from '../lib/prefs';
import ConfirmModal from './ConfirmModal';
import PageHeader from './ui/PageHeader';
import Switch from './ui/Switch';

const PrefSwitch = ({ pref, label, hint }: { pref: Pref; label: string; hint: string }) => {
  const [on, setOn] = useState(() => getPref(pref));
  return <Switch checked={on} label={label} hint={hint} onChange={next => { setOn(next); setPref(pref, next); }} />;
};

const SettingsPage = () => {
  const { user, token, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [deleting, setDeleting] = useState(false);

  const deleteAccount = async () => {
    try {
      await api('/user/delete', token, { method: 'DELETE' });
      setDeleting(false);
      await logout();
      notify.success('Your account data was deleted');
    } catch (err) {
      setDeleting(false);
      notify.error(errorText(err));
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" />

      <section>
        <h2 className="section-title">Account</h2>
        <div className="mt-3 flex items-center gap-4 border-y border-line py-4">
          {user?.photoURL && <img src={user.photoURL} alt="" className="h-12 w-12 rounded-full" referrerPolicy="no-referrer" />}
          <div className="min-w-0">
            <p className="truncate font-semibold">{user?.displayName || 'Signed in'}</p>
            <p className="truncate text-ink-2">{user?.email}</p>
          </div>
        </div>
        <p className="mt-3 text-ink-2">
          You sign in with Google, so your password lives there.{' '}
          <a className="font-semibold text-rail hover:underline" href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer">Open Google security settings</a>
        </p>
      </section>

      <section className="mt-12">
        <h2 className="section-title">Preferences</h2>
        <div className="mt-3 divide-y divide-line border-y border-line">
          <Switch checked={theme === 'dark'} onChange={toggleTheme} label="Dark theme" hint="Follows your system until you change it here." />
          <PrefSwitch pref="pref_showToasts" label="Show confirmations" hint="A short message when something is saved or deleted. Errors always show." />
          <PrefSwitch pref="pref_autoRefresh" label="Keep request logs live" hint="Checks for new requests every 5 seconds while the page is open." />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="section-title">Delete account data</h2>
        <p className="mt-2 text-ink-2">Removes every endpoint, collection and request log you have. Your endpoints stop answering, and this can’t be undone.</p>
        <button type="button" className="btn btn-stop mt-4" onClick={() => setDeleting(true)}>Delete account data</button>
      </section>

      {deleting && (
        <ConfirmModal title="Delete all your data?" confirmLabel="Delete account data" onConfirm={deleteAccount} onClose={() => setDeleting(false)}>
          All your endpoints, collections and request logs will be deleted, and you’ll be signed out. This can’t be undone.
        </ConfirmModal>
      )}
    </div>
  );
};

export default SettingsPage;
