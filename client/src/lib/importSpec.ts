import { METHODS, type Method, type MockDraft } from './types';
import { pretty } from './json';

type Json = Record<string, any>;

export interface ImportResult {
  kind: 'openapi' | 'mockflow';
  title: string;
  /** Path prefix the API declares for itself, such as /v1. Empty when there is none. */
  prefix: string;
  routes: MockDraft[];
  /** Operations that were left out, with the reason. */
  skipped: string[];
}

export async function parseImport(text: string): Promise<ImportResult> {
  let doc: any;
  try {
    doc = JSON.parse(text);
  } catch {
    // YAML is only needed for some specs, so load the parser on demand.
    const { parse } = await import('yaml');
    try {
      doc = parse(text);
    } catch {
      throw new Error('This file is neither valid JSON nor valid YAML.');
    }
  }
  if (doc?.paths && (doc.openapi || doc.swagger)) return fromOpenApi(doc);

  const items = Array.isArray(doc) ? doc : [doc];
  if (items.length && items.every(i => i && typeof i.path === 'string' && typeof i.method === 'string')) return fromExport(items);
  throw new Error('Choose an OpenAPI or Swagger file, or a file exported from MockFlow.');
}

function fromExport(items: Json[]): ImportResult {
  const skipped: string[] = [];
  const routes: MockDraft[] = [];
  for (const item of items) {
    const method = String(item.method).toUpperCase() as Method;
    if (!METHODS.includes(method)) {
      skipped.push(`${item.method} ${item.path}: method not supported`);
      continue;
    }
    routes.push({
      path: item.path,
      method,
      status: Number(item.status) || 200,
      response: pretty(item.response ?? {}),
      delay: Number(item.delay) || 0,
      isDynamic: Boolean(item.isDynamic),
      failRate: Number(item.failRate) || 0,
      failStatus: Number(item.failStatus) || 503,
    });
  }
  return { kind: 'mockflow', title: 'MockFlow export', prefix: '', routes, skipped };
}

function fromOpenApi(doc: Json): ImportResult {
  const routes: MockDraft[] = [];
  const skipped: string[] = [];

  for (const [rawPath, rawItem] of Object.entries<Json>(doc.paths)) {
    const item = deref(doc, rawItem) ?? {};
    // OpenAPI writes {userId}; Express wants :userId, with word characters only.
    const path = rawPath.replace(/\{([^}]+)\}/g, (_, name: string) => ':' + name.replace(/\W/g, '_').replace(/^(\d)/, '_$1'));

    for (const [verb, op] of Object.entries<Json>(item)) {
      const method = verb.toUpperCase() as Method;
      if (['HEAD', 'OPTIONS', 'TRACE'].includes(method)) skipped.push(`${method} ${rawPath}: method not supported`);
      if (!METHODS.includes(method) || !op) continue;

      const { status, body } = pickResponse(doc, op.responses ?? {});
      routes.push({ path, method, status, response: pretty(body ?? {}), delay: 0, isDynamic: false });
    }
  }
  return { kind: 'openapi', title: String(doc.info?.title ?? 'Imported API'), prefix: basePath(doc), routes, skipped };
}

function basePath(doc: Json): string {
  const raw: string = doc.basePath ?? doc.servers?.[0]?.url ?? '';
  let path = raw;
  try {
    path = new URL(raw, 'http://local').pathname;
  } catch { /* keep the raw value */ }
  path = decodeURI(path).replace(/\/+$/, '');
  return /[{}]/.test(path) ? '' : path;
}

function pickResponse(doc: Json, responses: Json): { status: number; body: unknown } {
  const codes = Object.keys(responses);
  const code = codes.filter(c => /^2/.test(c)).sort()[0] ?? (codes.includes('default') ? 'default' : codes.sort()[0]);
  const status = /^\d{3}$/.test(code ?? '') ? Number(code) : 200;
  const response = deref(doc, responses[code ?? '']) ?? {};

  // Swagger 2 keeps the schema and examples on the response itself.
  if (response.examples?.['application/json'] !== undefined) return { status, body: response.examples['application/json'] };
  if (response.schema) return { status, body: sample(doc, response.schema) };

  const content: Json = response.content ?? {};
  const type = Object.keys(content).find(t => /json/i.test(t));
  const media = type ? content[type] : null;
  if (!media) return { status, body: {} };
  if (media.example !== undefined) return { status, body: media.example };
  const named = deref(doc, Object.values<Json>(media.examples ?? {})[0]);
  if (named?.value !== undefined) return { status, body: named.value };
  return { status, body: sample(doc, media.schema) };
}

function deref(doc: Json, node: any, hops = 0): any {
  if (!node || typeof node !== 'object' || typeof node.$ref !== 'string') return node;
  if (hops > 10 || !node.$ref.startsWith('#/')) return undefined;
  const target = node.$ref.slice(2).split('/').reduce(
    (at: any, key: string) => at?.[decodeURIComponent(key).replace(/~1/g, '/').replace(/~0/g, '~')],
    doc,
  );
  return deref(doc, target, hops + 1);
}

/** Builds a believable value from a schema. `within` holds the refs being built, so a schema that contains itself stops. */
function sample(doc: Json, raw: any, name = '', within: string[] = []): unknown {
  const schema = deref(doc, raw);
  if (!schema || within.length > 40 || (raw.$ref && within.includes(raw.$ref))) return null;
  const inside = [...within, raw.$ref ?? ''];
  if (schema.example !== undefined) return schema.example;
  if (Array.isArray(schema.examples) && schema.examples.length) return schema.examples[0];
  if (schema.default !== undefined) return schema.default;
  if (schema.const !== undefined) return schema.const;
  if (schema.enum?.length) return schema.enum[0];

  const choice = schema.oneOf ?? schema.anyOf;
  if (choice?.length) return sample(doc, choice.find((c: Json) => c.type !== 'null') ?? choice[0], name, inside);

  if (schema.allOf || schema.properties) {
    const out: Json = {};
    for (const part of schema.allOf ?? []) {
      const value = sample(doc, part, name, inside);
      if (value && typeof value === 'object') Object.assign(out, value);
    }
    for (const [key, prop] of Object.entries(schema.properties ?? {})) out[key] = sample(doc, prop, key, inside);
    return out;
  }

  const type = Array.isArray(schema.type) ? schema.type.find((t: string) => t !== 'null') : schema.type;
  switch (type) {
    case 'array': {
      const item = sample(doc, schema.items, name, inside);
      return item === null || item === undefined ? [] : [item];
    }
    case 'integer': return Math.max(schema.minimum ?? 1, 1);
    case 'number': return schema.minimum ?? 9.99;
    case 'boolean': return true;
    case 'string': return sampleString(schema, name);
    default: return {};
  }
}

function sampleString(schema: Json, name: string): string {
  switch (schema.format) {
    case 'date-time': return '2026-01-15T10:30:00Z';
    case 'date': return '2026-01-15';
    case 'uuid': return '3f2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b';
    case 'email': return 'asha@example.com';
    case 'uri':
    case 'url': return 'https://example.com';
  }
  const key = name.toLowerCase();
  if (key.includes('email')) return 'asha@example.com';
  if (key.includes('phone')) return '+91 98765 43210';
  if (key.includes('url') || key.includes('image') || key.includes('avatar')) return 'https://example.com/image.png';
  if (key === 'id' || key.endsWith('id')) return 'a1b2c3';
  if (key.includes('name')) return 'Asha Verma';
  if (key.includes('city')) return 'Indore';
  return name || 'text';
}
