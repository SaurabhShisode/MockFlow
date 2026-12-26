import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

interface Field {
    id: string;
    name: string;
    type: 'string' | 'number' | 'boolean' | 'null' | 'array' | 'object';
    value: string;
}

interface SchemaBuilderProps {
    onJsonChange: (json: string) => void;
    initialJson: string;
}

let fieldCounter = 0;

const createField = (): Field => ({
    id: `field-${++fieldCounter}`,
    name: '',
    type: 'string',
    value: '',
});

const TYPE_OPTIONS = [
    { value: 'string', label: 'String' },
    { value: 'number', label: 'Number' },
    { value: 'boolean', label: 'Boolean' },
    { value: 'null', label: 'Null' },
    { value: 'array', label: 'Array (JSON)' },
    { value: 'object', label: 'Object (JSON)' },
] as const;

const buildJson = (fields: Field[]): string => {
    const obj: Record<string, any> = {};
    for (const field of fields) {
        if (!field.name.trim()) continue;
        switch (field.type) {
            case 'string':
                obj[field.name] = field.value;
                break;
            case 'number':
                obj[field.name] = Number(field.value) || 0;
                break;
            case 'boolean':
                obj[field.name] = field.value === 'true';
                break;
            case 'null':
                obj[field.name] = null;
                break;
            case 'array':
            case 'object':
                try {
                    obj[field.name] = JSON.parse(field.value);
                } catch {
                    obj[field.name] = field.type === 'array' ? [] : {};
                }
                break;
        }
    }
    return JSON.stringify(obj, null, 2);
};

/** Null when the JSON isn't a single object, which is all this builder can edit. */
const parseJsonToFields = (json: string): Field[] | null => {
    try {
        const parsed = JSON.parse(json);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
        const fields = Object.entries(parsed).map(([key, val]) => {
            const field = createField();
            field.name = key;
            if (val === null) {
                field.type = 'null';
                field.value = '';
            } else if (typeof val === 'string') {
                field.type = 'string';
                field.value = val;
            } else if (typeof val === 'number') {
                field.type = 'number';
                field.value = String(val);
            } else if (typeof val === 'boolean') {
                field.type = 'boolean';
                field.value = String(val);
            } else if (Array.isArray(val)) {
                field.type = 'array';
                field.value = JSON.stringify(val, null, 2);
            } else {
                field.type = 'object';
                field.value = JSON.stringify(val, null, 2);
            }
            return field;
        });
        return fields.length ? fields : [createField()];
    } catch {
        return null;
    }
};

const SchemaBuilder = ({ onJsonChange, initialJson }: SchemaBuilderProps) => {
    const [fields, setFields] = useState(() => parseJsonToFields(initialJson));

    const change = (next: Field[]) => {
        setFields(next);
        onJsonChange(buildJson(next));
    };

    if (!fields) {
        return (
            <div className="rounded-[4px] border-2 border-dashed border-line px-5 py-10 text-center">
                <p className="font-semibold">The builder edits one JSON object at a time</p>
                <p className="mx-auto mt-1 max-w-[46ch] text-ink-2">Your response is a list, a plain value, or not valid yet. Keep editing it as JSON, or replace it with a new object.</p>
                <button type="button" className="btn btn-line mt-4" onClick={() => change([createField()])}>Replace with a new object</button>
            </div>
        );
    }

    const update = (id: string, updates: Partial<Field>) => change(fields.map(f => (f.id === id ? { ...f, ...updates } : f)));
    const small = 'field h-10 min-w-0 px-2.5 text-sm';

    return (
        <div>
            <div className="mb-1.5 hidden grid-cols-[1fr_9rem_1fr_2.25rem] gap-2 text-sm text-muted sm:grid" aria-hidden="true">
                <span>Field</span><span>Type</span><span>Value</span><span />
            </div>
            <div className="space-y-4 sm:space-y-2">
                {fields.map(field => (
                    <div key={field.id} className="grid grid-cols-[1fr_1fr_2.25rem] items-start gap-2 sm:grid-cols-[1fr_9rem_1fr_2.25rem]">
                        <input className={`${small} font-mono`} aria-label="Field name" value={field.name} placeholder="name" onChange={e => update(field.id, { name: e.target.value })} />
                        <select className={small} aria-label="Type" value={field.type} onChange={e => update(field.id, { type: e.target.value as Field['type'], value: '' })}>
                            {TYPE_OPTIONS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                        <div className="order-last col-span-2 sm:order-none sm:col-span-1">
                            {field.type === 'boolean' ? (
                                <select className={small} aria-label="Value" value={field.value || 'false'} onChange={e => update(field.id, { value: e.target.value })}>
                                    <option value="true">true</option>
                                    <option value="false">false</option>
                                </select>
                            ) : field.type === 'null' ? (
                                <span className="flex h-10 items-center px-2.5 font-mono text-sm text-muted">null</span>
                            ) : field.type === 'array' || field.type === 'object' ? (
                                <textarea className="field px-2.5 font-mono text-sm" aria-label="Value" rows={2} value={field.value} placeholder={field.type === 'array' ? '["one", "two"]' : '{"nested": "value"}'} onChange={e => update(field.id, { value: e.target.value })} />
                            ) : (
                                <input className={`${small} font-mono`} aria-label="Value" type={field.type === 'number' ? 'number' : 'text'} step="any" value={field.value} placeholder={field.type === 'number' ? '0' : 'value'} onChange={e => update(field.id, { value: e.target.value })} />
                            )}
                        </div>
                        <button type="button" className="btn-icon" disabled={fields.length === 1} aria-label={`Remove ${field.name || 'field'}`} onClick={() => change(fields.filter(f => f.id !== field.id))}><Trash2 size={16} /></button>
                    </div>
                ))}
            </div>
            <button type="button" className="btn btn-quiet mt-3" onClick={() => change([...fields, createField()])}><Plus size={16} aria-hidden="true" /> Add field</button>
        </div>
    );
};

export default SchemaBuilder;
