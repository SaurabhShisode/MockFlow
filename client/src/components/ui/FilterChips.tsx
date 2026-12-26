interface FilterChipsProps {
  label: string;
  options: readonly string[];
  selected: Set<string>;
  onToggle: (option: string) => void;
}

export const toggled = (set: Set<string>, item: string) => {
  const next = new Set(set);
  if (!next.delete(item)) next.add(item);
  return next;
};

const FilterChips = ({ label, options, selected, onToggle }: FilterChipsProps) => (
  <div className="flex flex-wrap overflow-hidden rounded-[4px] border border-line bg-panel" role="group" aria-label={`Filter by ${label.toLowerCase()}`}>
    {options.map(option => {
      const on = selected.has(option);
      return (
        <button key={option} type="button" aria-pressed={on} onClick={() => onToggle(option)}
          className={`h-[42px] px-2.5 font-sign text-[0.9375rem] font-semibold tracking-wide focus-visible:-outline-offset-2 ${on ? 'bg-ink text-ground' : 'text-ink-2 hover:bg-well'}`}>
          {option}
        </button>
      );
    })}
  </div>
);

export default FilterChips;
