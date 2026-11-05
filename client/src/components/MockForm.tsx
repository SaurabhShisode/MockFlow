import { useState, useRef, useCallback, useEffect } from 'react';
import { toast } from 'react-toastify';
import BouncingDotsLoader from './BouncingDotsLoader';
import SchemaBuilder from './SchemaBuilder';
import AiResponseGenerator from './AiResponseGenerator';
import ApiPlayground from './ApiPlayground';
import {
  Server,
  UploadCloud,
  Hash,
  Clock,
  FileJson,
  Database,
  ClipboardCopy,
  Link as LinkIcon,
  ChevronDown,
  Check,
  AlertCircle,
  CheckCircle2,
  Rocket
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface EditingMock {
  _id: string;
  path: string;
  method: string;
  status: number;
  response: any;
  delay: number;
  isDynamic?: boolean;
}

interface TemplateInput {
  path: string;
  method: string;
  status: number;
  response: string;
  delay: number;
  isDynamic: boolean;
}

interface MockFormProps {
  onMockCreated?: () => void;
  editingMock?: EditingMock | null;
  onCancelEdit?: () => void;
  templateData?: TemplateInput | null;
}



const MockForm = ({ onMockCreated, editingMock, onCancelEdit, templateData }: MockFormProps) => {
  const [path, setPath] = useState('/mock/user');
  const [method, setMethod] = useState('GET');
  const [status, setStatus] = useState(200);
  const [delay, setDelay] = useState(0);
  const [response, setResponse] = useState('{\n  "message": "Hello, world!"\n}');
  const [isDynamic, setIsDynamic] = useState(false);
  const [curlCommand, setCurlCommand] = useState('');
  const [mockUrl, setMockUrl] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [methodOpen, setMethodOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'raw' | 'builder'>('raw');
  const { token } = useAuth();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);

  const highlightJson = useCallback((text: string) => {
    return text.replace(
      /("(?:[^"\\]|\\.)*")(\s*:)?|(\b(?:true|false|null)\b)|(-?\d+\.?\d*(?:[eE][+-]?\d+)?)|([{}\[\]])|([,:])/g,
      (match, str, colon, bool, num, brace, punct) => {
        if (str) {
          if (colon) return `<span class="json-key">${str}</span>${colon}`;
          return `<span class="json-string">${str}</span>`;
        }
        if (bool) return `<span class="json-bool">${bool}</span>`;
        if (num) return `<span class="json-number">${num}</span>`;
        if (brace) return `<span class="json-brace">${brace}</span>`;
        if (punct) return `<span class="json-punct">${punct}</span>`;
        return match;
      }
    );
  }, []);

  const syncScroll = () => {
    if (textareaRef.current && preRef.current) {
      preRef.current.scrollTop = textareaRef.current.scrollTop;
      preRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  useEffect(() => {
    if (editingMock) {
      setPath(editingMock.path);
      setMethod(editingMock.method);
      setStatus(editingMock.status);
      setDelay(editingMock.delay);
      setResponse(JSON.stringify(editingMock.response, null, 2));
      setIsDynamic(editingMock.isDynamic || false);
      setCurlCommand('');
      setMockUrl('');
      setShowSuccess(false);
    }
  }, [editingMock]);

  useEffect(() => {
    if (templateData) {
      setPath(templateData.path);
      setMethod(templateData.method);
      setStatus(templateData.status);
      setDelay(templateData.delay);
      setResponse(templateData.response);
      setIsDynamic(templateData.isDynamic);
      setCurlCommand('');
      setMockUrl('');
      setShowSuccess(false);
    }
  }, [templateData]);


  const handleStartMocking = async () => {
    if (!token) {
      toast.error("Please sign in to create mocks");
      return;
    }

    setIsCreating(true);

    try {
      const apiUrl = editingMock
        ? `https://mockflow-backend.onrender.com/mocks/${editingMock._id}`
        : 'https://mockflow-backend.onrender.com/start-mock';

      let parsedResponse;
      try {
        parsedResponse = JSON.parse(response);
      } catch {
        toast.error('Invalid JSON in response body');
        setIsCreating(false);
        return;
      }

      const res = await fetch(apiUrl, {
        method: editingMock ? 'PUT' : 'POST',
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          path,
          method,
          status: Number(status),
          response: parsedResponse,
          delay: Number(delay),
          isDynamic
        })
      });

      const data = await res.json().catch(() => null);

      const fullUrl = `https://mockflow-backend.onrender.com${path}`;
      setMockUrl(fullUrl);
      generateCurlCommand(method, fullUrl, response);

      if (!res.ok) {
        const msg =
          data?.error ||
          data?.message ||
          "An error occurred while creating the mock";
        toast.error(msg);
        return;
      }

      toast.success(data?.message || (editingMock ? 'Mock updated successfully' : 'Mock created successfully'));
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);

      if (editingMock && onCancelEdit) onCancelEdit();
      if (onMockCreated) onMockCreated();
    } catch (err: any) {
      toast.error(err?.message || "Failed to create mock");
    } finally {
      setIsCreating(false);
    }
  };



  const generateCurlCommand = (m: string, url: string, body: string) => {
    let cmd = `curl -X ${m} "${url}"`;
    if (['POST', 'PUT', 'PATCH'].includes(m)) {
      cmd += ` -H "Content-Type: application/json" -d '${body}'`;
    }
    setCurlCommand(cmd);
  };



  return (
    <div className="w-full font-sans mt-8">
      <div className="max-w-6xl items-center md:mx-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-7">

        <div className="mb-7 flex items-start gap-3 border-b border-slate-100 pb-4"><div className="mt-0.5 rounded-lg bg-indigo-50 p-2 text-indigo-700"><Server className="h-4 w-4"/></div><div><h2 className="text-sm font-semibold text-slate-900">Endpoint configuration</h2><p className="mt-1 text-xs text-slate-500">Choose a route and response behavior for this mock.</p></div></div>
        <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">

          <div className="space-y-2">
            <label className="text-xs font-semibold tracking-wide text-slate-600 uppercase flex items-center gap-2">
              <Server className="w-4 h-4 text-indigo-700" />
              Endpoint Path
            </label>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 h-12 flex items-center focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition">
              <input
                type="text"
                className="w-full bg-transparent outline-none text-sm text-slate-800 placeholder:text-slate-500"
                value={path}
                onChange={e => setPath(e.target.value)}
                disabled={isCreating}
                placeholder="/mock/users"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold tracking-wide text-slate-600 uppercase flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-indigo-700" />
              HTTP Method
            </label>

            <div
              className="relative rounded-xl bg-slate-50 border border-slate-200 h-12 flex items-center px-4 cursor-pointer select-none transition"
              onClick={() => setMethodOpen(o => !o)}
            >
              <span className="flex items-center gap-2 text-sm text-slate-800">
                <span className="inline-flex items-center justify-center rounded-md bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-700 font-mono">
                  {method}
                </span>
                <span className="text-slate-600">Request</span>
              </span>

              <ChevronDown
                className={`w-4 h-4 text-slate-500 ml-auto transition-transform ${methodOpen ? 'rotate-180' : ''}`}
              />

              {methodOpen && (
                <div className="absolute left-0 top-12 w-full rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden z-20">

                  {['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map(m => (
                    <button
                      key={m}
                      type="button"
                      onMouseDown={() => {
                        setMethod(m);
                        setMethodOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between hover:bg-slate-50 ${m === method ? 'text-indigo-700 bg-slate-50' : 'text-slate-700'
                        }`}
                    >
                      <span className="font-mono">{m}</span>
                      {m === method && <Check className="w-4 h-4 text-indigo-700" />}
                    </button>
                  ))}

                </div>
              )}
            </div>
          </div>


          <div className="space-y-2">
            <label className="text-xs font-semibold tracking-wide text-slate-600 uppercase flex items-center gap-2">
              <Hash className="w-4 h-4 text-indigo-700" />
              Status Code
            </label>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 h-12 flex items-center focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition">
              <input
                type="number"
                className="w-full bg-transparent outline-none text-sm text-slate-800 appearance-none no-spinner"
                value={status}
                onChange={e => setStatus(Number(e.target.value))}
                disabled={isCreating}
                min={100}
                max={599}
              />

            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold tracking-wide text-slate-600 uppercase flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-700" />
              Delay (ms)
            </label>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 h-12 flex items-center focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500 transition">
              <input
                type="number"
                className="w-full bg-transparent outline-none text-sm text-slate-800 noppearance-none no-spinner"
                value={delay}
                onChange={e => setDelay(Number(e.target.value))}
                disabled={isCreating}
                min={0}
              />
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-3 border-t border-slate-100 pt-6">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold tracking-wide text-slate-600 uppercase flex items-center gap-2">
              <FileJson className="w-4 h-4 text-indigo-700" />
              JSON Response
              {(() => {
                try { JSON.parse(response); return <span className="ml-2 flex items-center gap-1 text-emerald-700 normal-case text-[10px]"><CheckCircle2 className="w-3 h-3" />Valid JSON</span> } catch { return <span className="ml-2 flex items-center gap-1 text-rose-700 normal-case text-[10px]"><AlertCircle className="w-3 h-3" />Invalid JSON</span> }
              })()}
            </label>
            <div className="flex items-center gap-2">
              <AiResponseGenerator onInsert={(json) => setResponse(json)} />
              <div className="flex rounded-lg bg-slate-50 border border-slate-200 p-0.5">
                <button
                  type="button"
                  onClick={() => setEditorTab('raw')}
                  className={`px-3 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${editorTab === 'raw' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Raw JSON
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab('builder')}
                  className={`px-3 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${editorTab === 'builder' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Schema Builder
                </button>
              </div>
            </div>
          </div>

          {editorTab === 'raw' ? (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 transition focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500">
              <div className="flex">
                <div className="json-editor-line-numbers py-4 pl-3 pr-0 bg-slate-50 select-none border-r border-slate-200 flex-shrink-0">
                  {response.split('\n').map((_: string, i: number) => (
                    <span key={i} className="block text-slate-400 text-xs leading-6 text-right pr-3" style={{ minWidth: '2rem' }}></span>
                  ))}
                </div>
                <div className="relative flex-1">
                  <pre
                    ref={preRef}
                    className="absolute inset-0 p-4 font-mono text-sm leading-6 overflow-hidden whitespace-pre-wrap break-words pointer-events-none"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: highlightJson(response) + '\n' }}
                  />
                  <textarea
                    ref={textareaRef}
                    className="w-full bg-transparent outline-none text-sm text-transparent caret-slate-800 p-4 font-mono resize-none h-60 leading-6 relative z-10"
                    value={response}
                    onChange={e => setResponse(e.target.value)}
                    onScroll={syncScroll}
                    disabled={isCreating}
                    spellCheck={false}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <SchemaBuilder
                initialJson={response}
                onJsonChange={(json) => setResponse(json)}
              />
            </div>
          )}
        </div>

        {['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && (
          <div
            className="relative group inline-flex items-center gap-3 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 cursor-pointer hover:bg-slate-100 transition"
            onClick={() => !isCreating && setIsDynamic(v => !v)}
          >
            <div
              className={`w-5 h-5 rounded-md border flex items-center justify-center ${isDynamic ? 'border-indigo-500 bg-indigo-600/80' : 'border-gray-600 bg-white'
                }`}
            >
              {isDynamic && <Check className="w-3 h-3 text-white" />}
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Database className="w-4 h-4 text-indigo-700" />
              <span>Enable CRUD dynamic mock</span>
            </div>

            <div className="absolute left-0 top-full mt-2 hidden group-hover:block w-64 p-3 rounded-lg bg-white/90 text-slate-700 text-xs border border-slate-200 shadow-xl backdrop-blur-lg z-20">
              <p className="text-sm font-sans">
                When enabled, this endpoint behaves like a dynamic mock.
                Supports GET, POST, PUT, DELETE, and PATCH automatically with in-memory data.
              </p>
            </div>
          </div>
        )}
        <div className="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        {editingMock && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="w-full rounded-md border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 sm:w-auto"
          >
            Cancel Editing
          </button>
        )}

        <button
          onClick={handleStartMocking}
          disabled={isCreating}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-44"
        >
          {isCreating ? (
            <>
              <BouncingDotsLoader size="sm" color="text-white" />
              <span>{editingMock ? 'Updating mock' : 'Creating mock'}</span>
            </>
          ) : (
            <>
              <Rocket className="w-4 h-4" />
              {editingMock ? 'Update Mock' : 'Create Mock'}
            </>
          )}
        </button>
        </div>

        {showSuccess && (
          <div className="w-full rounded-xl bg-green-500/10 border border-green-500/30 p-4 flex items-center gap-3 animate-successSlide">
            <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center animate-successCheck">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <p className="text-emerald-800 font-semibold text-sm">Mock created successfully!</p>
              <p className="text-emerald-700 text-xs">Your endpoint is live and ready to use.</p>
            </div>
          </div>
        )}

        {mockUrl && (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-600 uppercase flex items-center gap-2">
              <LinkIcon className="w-4 h-4 text-indigo-700" />
              Your mock endpoint is live
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                readOnly
                value={mockUrl}
                className="flex-1 bg-transparent outline-none text-sm text-slate-700"
              />
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(mockUrl)}
                className="p-2 rounded-lg bg-slate-50 hover:bg-slate-50 text-indigo-700"
              >
                <ClipboardCopy className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {curlCommand && (
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-600 uppercase">
              CURL Command
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                readOnly
                value={curlCommand}
                className="flex-1 bg-transparent outline-none text-xs text-slate-700 font-mono"
              />
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(curlCommand)}
                className="p-2 rounded-lg bg-slate-50 hover:bg-slate-50 text-indigo-700"
              >
                <ClipboardCopy className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        {mockUrl && (
          <ApiPlayground mockUrl={mockUrl} method={method} />
        )}
      </div>
    </div>
  );
};

export default MockForm;
