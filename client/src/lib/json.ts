const TOKEN = /("(?:[^"\\]|\\.)*")(\s*:)?|(\b(?:true|false|null)\b)|(-?\d+\.?\d*(?:[eE][+-]?\d+)?)|([{}[\]])|([,:])/g;

/** Returns HTML. The text is escaped first, so markup inside JSON strings stays text. */
export function highlightJson(text: string): string {
  const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return safe.replace(TOKEN, (match, str, colon, bool, num, brace, punct) => {
    if (str) return colon ? `<span class="json-key">${str}</span>${colon}` : `<span class="json-string">${str}</span>`;
    if (bool) return `<span class="json-bool">${bool}</span>`;
    if (num) return `<span class="json-number">${num}</span>`;
    if (brace) return `<span class="json-brace">${brace}</span>`;
    if (punct) return `<span class="json-punct">${punct}</span>`;
    return match;
  });
}

export function jsonProblem(text: string): string | null {
  try {
    JSON.parse(text);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Invalid JSON';
  }
}

export const pretty = (value: unknown) => JSON.stringify(value, null, 2);
