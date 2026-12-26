/** A single split-flap cell, mid-turn. The same drawing is used for the favicon. */
export const LogoMark = ({ className = 'h-9 w-9' }: { className?: string }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path d="M8 3h32a5 5 0 0 1 5 5v13h-2v6h2v13a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V27h2v-6H3V8a5 5 0 0 1 5-5z" fill="#14191f" />
    <path d="M12 36V12h5.6L24 24.2 30.4 12H36v24h-5.4V21.6L25.8 31h-3.6l-4.8-9.4V36z" fill="#ffcb05" />
    <path d="M3 24h42" stroke="#14191f" strokeWidth="2" />
  </svg>
);

export const Logo = ({ className = '' }: { className?: string }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <LogoMark />
    <span className="font-sign text-2xl leading-none font-extrabold tracking-wide uppercase">MockFlow</span>
  </span>
);

export const GoogleIcon = ({ className = 'h-[18px] w-[18px]' }: { className?: string }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.7 7.2l7.7 6C44.4 38 47 32 47 24.6z" />
    <path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 9.8 24c0-1.6.3-3.1.8-4.6l-8-6.2A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
  </svg>
);
