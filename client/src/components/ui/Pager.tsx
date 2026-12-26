import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pager = ({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) => {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center gap-2 text-sm text-ink-2">
      <button type="button" className="btn btn-line min-h-9 px-2.5" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
      <span className="tabular-nums">Page {page} of {pages}</span>
      <button type="button" className="btn btn-line min-h-9 px-2.5" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
    </nav>
  );
};

export default Pager;
