import { useMemo, useState } from 'react';
import { snippet, SNIPPET_KINDS, toTypeScript, type SnippetKind, type SnippetSource } from '../lib/snippets';
import CopyButton from './ui/CopyButton';

const TYPES = 'TypeScript types';
type Tab = SnippetKind | typeof TYPES;

/** The call to this endpoint in several languages, and types for its reply. */
const ConnectPanel = (source: SnippetSource) => {
  const [tab, setTab] = useState<Tab>('fetch');
  const { path, method, response, isDynamic } = source;
  const code = useMemo(
    () => (tab === TYPES ? toTypeScript(path, response) : snippet(tab, { path, method, response, isDynamic })),
    [tab, path, method, response, isDynamic],
  );

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Language">
          {[...SNIPPET_KINDS, TYPES].map(kind => (
            <button key={kind} type="button" aria-pressed={tab === kind} onClick={() => setTab(kind as Tab)}
              className={`rounded-[4px] px-3 py-1.5 text-sm font-medium ${tab === kind ? 'bg-ink text-ground' : 'text-ink-2 hover:bg-well'}`}>
              {kind}
            </button>
          ))}
        </div>
        <CopyButton text={code} label="Copy code" />
      </div>
      <pre className="code max-h-96">{code}</pre>
    </div>
  );
};

export default ConnectPanel;
