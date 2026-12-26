/* Method badges are solid line-colour plates. Status is a signal lamp plus the code. */

const METHOD_TONE: Record<string, string> = {
  GET: 'bg-[#14693f]',
  POST: 'bg-[#1b4fa8]',
  PUT: 'bg-[#8f4d00]',
  PATCH: 'bg-[#63389a]',
  DELETE: 'bg-[#b32618]',
};

export const methodTone = (method: string) => METHOD_TONE[method] ?? 'bg-[#4a5660]';

export const MethodBadge = ({ method, className = '' }: { method: string; className?: string }) => (
  <span className={`inline-block w-[4.25rem] shrink-0 rounded-[3px] py-0.5 text-center font-sign text-[0.9375rem] leading-5 font-semibold tracking-wide text-white ${methodTone(method)} ${className}`}>
    {method}
  </span>
);

const lamp = (status: number) =>
  status >= 400 || status === 0 ? { dot: 'bg-stop', text: 'text-stop' }
    : status >= 300 ? { dot: 'bg-caution', text: 'text-caution' }
      : { dot: 'bg-go', text: 'text-go' };

export const StatusLamp = ({ status, className = '' }: { status: number; className?: string }) => {
  const { dot, text } = lamp(status);
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tabular-nums ${text} ${className}`}>
      <span className={`h-2.5 w-2.5 rounded-full ${dot}`} aria-hidden="true" />
      {status || 'No reply'}
    </span>
  );
};
