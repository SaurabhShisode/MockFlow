import { mockUrl } from './api';
import { pretty } from './json';
import type { Method } from './types';

export interface SnippetSource {
  path: string;
  method: Method;
  response: unknown;
  isDynamic?: boolean;
}

const hasBody = (method: Method) => method === 'POST' || method === 'PUT' || method === 'PATCH';

/** A request body worth pasting: a CRUD mock's own record without its id, or a placeholder. */
function sampleBody({ response, isDynamic }: SnippetSource): unknown {
  const first = Array.isArray(response) ? response[0] : null;
  if (isDynamic && first && typeof first === 'object') {
    const { id: _id, ...rest } = first as Record<string, unknown>;
    return rest;
  }
  return { example: 'value' };
}

const indent = (text: string, by: number) => text.replace(/\n/g, '\n' + ' '.repeat(by));

const python = (value: unknown, depth = 1): string => {
  const pad = '    '.repeat(depth);
  const end = '    '.repeat(depth - 1);
  if (value === null || value === undefined) return 'None';
  if (value === true) return 'True';
  if (value === false) return 'False';
  if (Array.isArray(value)) return value.length ? `[\n${value.map(v => pad + python(v, depth + 1)).join(',\n')}\n${end}]` : '[]';
  if (typeof value === 'object') {
    const entries = Object.entries(value);
    return entries.length ? `{\n${entries.map(([k, v]) => `${pad}${JSON.stringify(k)}: ${python(v, depth + 1)}`).join(',\n')}\n${end}}` : '{}';
  }
  return JSON.stringify(value);
};

export const SNIPPET_KINDS = ['fetch', 'Axios', 'React', 'cURL', 'Python'] as const;
export type SnippetKind = (typeof SNIPPET_KINDS)[number];

export function snippet(kind: SnippetKind, source: SnippetSource): string {
  const { method } = source;
  const url = mockUrl(source.path);
  const body = hasBody(method) ? sampleBody(source) : undefined;
  const { root } = typeNames(source.path, source.response);

  switch (kind) {
    case 'fetch':
      if (method === 'GET') return `const res = await fetch('${url}');\nconst data = await res.json();`;
      return [
        `const res = await fetch('${url}', {`,
        `  method: '${method}',`,
        ...(body ? [`  headers: { 'Content-Type': 'application/json' },`, `  body: JSON.stringify(${indent(pretty(body), 2)}),`] : []),
        `});`,
        `const data = await res.json();`,
      ].join('\n');
    case 'Axios':
      return `import axios from 'axios';\n\nconst { data } = await axios.${method.toLowerCase()}('${url}'${body ? `, ${pretty(body)}` : ''});`;
    case 'React':
      if (method !== 'GET') {
        return `async function send${root}(body) {\n  const res = await fetch('${url}', {\n    method: '${method}',\n${body ? `    headers: { 'Content-Type': 'application/json' },\n    body: JSON.stringify(body),\n` : ''}  });\n  if (!res.ok) throw new Error(\`Request failed: \${res.status}\`);\n  return res.json();\n}`;
      }
      return `import { useEffect, useState } from 'react';\n\nexport function use${root}() {\n  const [data, setData] = useState(null);\n  const [error, setError] = useState(null);\n\n  useEffect(() => {\n    const controller = new AbortController();\n    fetch('${url}', { signal: controller.signal })\n      .then(res => {\n        if (!res.ok) throw new Error(\`Request failed: \${res.status}\`);\n        return res.json();\n      })\n      .then(setData)\n      .catch(err => err.name !== 'AbortError' && setError(err));\n    return () => controller.abort();\n  }, []);\n\n  return { data, error, loading: !data && !error };\n}`;
    case 'cURL':
      return `curl${method === 'GET' ? '' : ` -X ${method}`} "${url}"${body ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(body).replace(/'/g, `'\\''`)}'` : ''}`;
    case 'Python':
      return `import requests\n\nres = requests.${method.toLowerCase()}("${url}"${body ? `, json=${python(body)}` : ''})\nres.raise_for_status()\ndata = res.json()`;
  }
}

/* ---------- TypeScript types from a JSON response ---------- */

const pascal = (text: string) => {
  const name = text.split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('');
  return /^[A-Za-z]/.test(name) ? name : `Type${name}`;
};
const singular = (name: string) =>
  /ies$/i.test(name) ? name.slice(0, -3) + 'y' : /(ss|us|is)$/i.test(name) ? name : name.replace(/s$/i, '');

function typeNames(path: string, response: unknown) {
  const segment = path.split('/').filter(s => s && !s.startsWith(':')).pop() ?? 'Response';
  const base = pascal(segment);
  if (!Array.isArray(response)) return { root: base, item: base };
  const item = singular(base);
  return { root: item === base ? `${base}List` : base, item };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function toTypeScript(path: string, response: unknown): string {
  const { root, item } = typeNames(path, response);
  const blocks: string[] = [];
  const taken = new Set<string>([root]);

  const claim = (wanted: string) => {
    let name = wanted;
    for (let n = 2; taken.has(name); n++) name = wanted + n;
    taken.add(name);
    return name;
  };

  /** One type that covers every sample. Keys missing from some samples become optional. */
  const typeOf = (samples: unknown[], name: string): string => {
    const parts = new Set<string>();
    const objects = samples.filter(isObject);
    const arrays = samples.filter(Array.isArray) as unknown[][];

    if (objects.length) parts.add(declare(objects, name));
    if (arrays.length) {
      const items = arrays.flat();
      const inner = items.length ? typeOf(items, singular(name)) : 'unknown';
      parts.add(inner.includes(' | ') ? `(${inner})[]` : `${inner}[]`);
    }
    for (const s of samples) {
      if (s === null) parts.add('null');
      else if (typeof s !== 'object') parts.add(typeof s);
    }
    return [...parts].join(' | ') || 'unknown';
  };

  const declare = (objects: Record<string, unknown>[], wanted: string, exact = false): string => {
    const name = exact ? wanted : claim(wanted);
    const slot = blocks.push('') - 1;
    const keys = [...new Set(objects.flatMap(Object.keys))];
    const lines = keys.map(key => {
      const present = objects.filter(o => key in o);
      const type = typeOf(present.map(o => o[key]), pascal(key));
      const safe = /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
      return `  ${safe}${present.length < objects.length ? '?' : ''}: ${type};`;
    });
    blocks[slot] = `export interface ${name} {\n${lines.join('\n')}\n}`;
    return name;
  };

  if (isObject(response)) {
    declare([response], root, true);
    return blocks.join('\n\n');
  }
  const type = typeOf([response], item);
  return [`export type ${root} = ${type};`, ...blocks].join('\n\n');
}
