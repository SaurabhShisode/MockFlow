import { highlightJson } from '../lib/json';

interface JsonEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * A transparent textarea over a coloured copy of its text. Both sit in one grid
 * cell, so the copy sets the height and the outer box does all the scrolling.
 */
const JsonEditor = ({ id, value, onChange, invalid, describedBy }: JsonEditorProps) => {
  const text = 'col-start-1 row-start-1 min-h-full p-4 font-mono text-[0.8125rem] leading-6 whitespace-pre-wrap break-words [tab-size:2]';
  return (
    <div className={`h-80 resize-y overflow-auto rounded-[4px] bg-board focus-within:outline-2 focus-within:outline-offset-2 ${invalid ? 'outline-2 outline-stop' : 'focus-within:outline-rail'}`}>
      <div className="grid min-h-full">
        <pre className={`${text} text-chalk`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: highlightJson(value) + '\n' }} />
        <textarea
          id={id}
          value={value}
          onChange={e => onChange(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={`${text} resize-none overflow-hidden bg-transparent text-transparent caret-sign outline-none`}
        />
      </div>
    </div>
  );
};

export default JsonEditor;
