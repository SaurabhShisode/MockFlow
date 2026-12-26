interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
}

const Switch = ({ checked, onChange, label, hint }: SwitchProps) => (
  <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
    className={`flex items-center gap-3 text-left ${hint ? 'w-full justify-between py-4' : 'min-h-10 px-2'}`}>
    <span className={hint ? '' : 'order-last'}>
      <span className="block font-semibold">{label}</span>
      {hint && <span className="block text-sm text-muted">{hint}</span>}
    </span>
    <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-go' : 'bg-muted'}`} aria-hidden="true">
      <span className={`absolute top-[3px] left-[3px] h-[18px] w-[18px] rounded-full bg-panel transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </span>
  </button>
);

export default Switch;
