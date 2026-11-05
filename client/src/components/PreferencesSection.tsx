import { useState, useEffect, SetStateAction } from 'react';

const PreferencesSection = () => {
  const [showToasts, setShowToasts] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);

  useEffect(() => {
    const storedToasts = localStorage.getItem('pref_showToasts');
    const storedRefresh = localStorage.getItem('pref_autoRefresh');

    if (storedToasts !== null) setShowToasts(storedToasts === 'true');
    if (storedRefresh !== null) setAutoRefresh(storedRefresh === 'true');
  }, []);

  const toggle = (setter: { (value: SetStateAction<boolean>): void; (value: SetStateAction<boolean>): void; (arg0: boolean): void; }, key: string, value: boolean) => {
    setter(!value);
    localStorage.setItem(key, (!value).toString());
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 border-b border-slate-100 pb-3"><h2 className="text-base font-semibold text-slate-900">Notifications & activity</h2><p className="mt-1 text-xs text-slate-500">Choose how MockFlow keeps you up to date.</p></div>

      <div
        role="button" tabIndex={0} aria-pressed={showToasts}
        className="flex cursor-pointer items-center justify-between border-b border-slate-100 py-4 group"
        onClick={() => toggle(setShowToasts, 'pref_showToasts', showToasts)}
      >
        <div><p className="text-sm font-medium text-slate-800 group-hover:text-slate-900 transition-colors">Show toast notifications</p><p className="mt-1 text-xs text-slate-500">Show confirmations and errors as they happen.</p></div>
        <div
          className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${showToasts ? 'bg-indigo-600' : 'bg-slate-300'}`}
        >
          <div
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-200 ${showToasts ? 'translate-x-5' : 'translate-x-0'}`}
          />
        </div>
      </div>

      <div
        role="button" tabIndex={0} aria-pressed={autoRefresh}
        className="flex cursor-pointer items-center justify-between py-4 group"
        onClick={() => toggle(setAutoRefresh, 'pref_autoRefresh', autoRefresh)}
      >
        <div><p className="text-sm font-medium text-slate-800 group-hover:text-slate-900 transition-colors">Refresh request logs automatically</p><p className="mt-1 text-xs text-slate-500">Keep the request log current while you work.</p></div>
        <div
          className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${autoRefresh ? 'bg-indigo-600' : 'bg-slate-300'}`}
        >
          <div
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-200 ${autoRefresh ? 'translate-x-5' : 'translate-x-0'}`}
          />
        </div>
      </div>
    </div>
  );
};

export default PreferencesSection;
