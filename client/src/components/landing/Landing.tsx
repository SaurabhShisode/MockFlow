import { ArrowDown, ArrowRight } from 'lucide-react';
import Footer from '../Footer';
import { GoogleIcon, Logo } from '../ui/Logo';
import ThemeToggle from '../ui/ThemeToggle';
import RouteMap from './RouteMap';
import SignalDemo from './SignalDemo';
import TryBoard from './TryBoard';
import type { MockDraft } from '../../lib/types';

interface LandingProps {
  signedIn: boolean;
  onEnter: () => void;
  onKeepDraft: (draft: MockDraft) => void;
}

const WIDTH = 'mx-auto w-full max-w-[1200px] px-4 sm:px-8';

const Landing = ({ signedIn, onEnter, onKeepDraft }: LandingProps) => {
  const enterLabel = signedIn ? 'Open workspace' : 'Sign in with Google';
  const icon = signedIn ? null : <GoogleIcon />;

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* The hero is a station name board: yellow enamel, black letters, black keyline. */}
      <header className="bg-sign text-coal">
        <div className="p-2 pb-0 sm:p-3 sm:pb-0">
          <div className="rounded-t-[14px] border-[3px] border-b-0 border-coal pb-40 sm:pb-48">
            <nav className={`${WIDTH} flex items-center justify-between gap-4 py-4`} aria-label="Main">
              <Logo />
              <div className="flex items-center gap-2">
                <ThemeToggle className="grid h-10 w-10 place-items-center rounded-[4px] hover:bg-coal/10" />
                <button type="button" onClick={onEnter} className="btn btn-coal px-3 sm:px-4">
                  {icon}<span className="sm:hidden">{signedIn ? 'Workspace' : 'Sign in'}</span><span className="hidden sm:inline">{enterLabel}</span>
                </button>
              </div>
            </nav>

            <div className={`${WIDTH} pt-8 sm:pt-12`}>
              <h1 className="font-sign text-[clamp(3.25rem,9.6vw,7.75rem)] leading-[0.88] font-extrabold tracking-[-0.01em] uppercase">
                <span className="block text-balance">Your backend is running late.</span>{' '}
                <span className="block text-balance">Leave without it.</span>
              </h1>
              <div className="mt-8 grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
                <div>
                  <p className="max-w-[52ch] text-xl leading-snug font-medium">
                    MockFlow puts a stand-in API on the line: a live URL that returns your JSON, with the status code and delay you choose.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button type="button" onClick={onEnter} className="btn btn-coal h-12 px-6 text-base">{signedIn ? enterLabel : 'Create an endpoint'} <ArrowRight size={18} aria-hidden="true" /></button>
                    <a href="#board" onClick={e => { e.preventDefault(); document.getElementById('board')?.scrollIntoView(); }} className="btn h-12 border-2 border-coal px-6 text-base hover:bg-coal/10">Try it without an account <ArrowDown size={18} aria-hidden="true" /></a>
                  </div>
                </div>
                {/* Indian station boards carry the name in Devanagari and the height above mean sea level. */}
                <div className="hidden text-right lg:block">
                  <p lang="hi" className="font-deva text-5xl leading-none font-extrabold">मॉकफ़्लो</p>
                  <p className="mt-3 font-sign text-2xl leading-none font-semibold">M.S.L. 0 ms</p>
                  <p className="mt-1.5 text-sm font-medium">Mock server latency, until you add some</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main>
        <section id="board" className={`${WIDTH} -mt-32 scroll-mt-4 sm:-mt-36`} aria-label="Try MockFlow">
          <TryBoard onKeep={onKeepDraft} keepLabel="Give this route a real URL" />
        </section>

        <section className={`${WIDTH} py-20 lg:py-28`}>
          <h2 className="mb-10 max-w-[16ch] font-sign text-5xl leading-[0.98] font-extrabold md:text-6xl lg:mb-4">Five stops from JSON to production</h2>
          <RouteMap />
        </section>

        <section className="bg-panel py-20 lg:py-28">
          <div className={WIDTH}><SignalDemo /></div>
        </section>

        <section className="bg-coal text-chalk">
          <div className={`${WIDTH} pt-20 lg:pt-28`}>
            <Ticket onEnter={onEnter} label={enterLabel} icon={icon} />
            <div className="mt-20"><Footer onCoal /></div>
          </div>
        </section>
      </main>
    </div>
  );
};

/** An old card railway ticket, with a punch hole and a tear-off stub. */
const Ticket = ({ onEnter, label, icon }: { onEnter: () => void; label: string; icon: React.ReactNode }) => (
  <div className="mx-auto max-w-3xl -rotate-1">
    <div
      className="grid bg-[#cfe5d6] text-coal sm:grid-cols-[1fr_9rem]"
      style={{ mask: 'radial-gradient(circle 16px at 0 50%, #0000 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 16px at 100% 50%, #0000 98%, #000) right / 51% 100% no-repeat' }}
    >
      <div className="px-8 py-8 sm:px-12 sm:py-10">
        <p className="font-sign text-xl font-semibold">MockFlow single</p>
        <h2 className="mt-1 font-sign text-[clamp(2.5rem,7vw,4.25rem)] leading-[0.92] font-extrabold uppercase">localhost <span className="whitespace-nowrap">to production</span></h2>
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
          <dt className="text-[#3c5346]">Fare</dt><dd className="font-semibold">₹0</dd>
          <dt className="text-[#3c5346]">Class</dt><dd className="font-semibold">Any frontend</dd>
          <dt className="text-[#3c5346]">Valid until</dt><dd className="font-semibold">Your real API ships</dd>
        </dl>
        <button type="button" onClick={onEnter} className="btn btn-coal mt-8 h-12 px-6 text-base">{icon}{label}</button>
      </div>
      <div className="hidden flex-col items-center justify-between border-l-2 border-dashed border-coal/50 py-10 sm:flex" aria-hidden="true">
        <span className="font-sign text-6xl font-extrabold text-[#b32618]">200</span>
        <span className="h-9 w-9 rounded-full bg-coal" />
        <span className="font-sign text-2xl font-semibold">OK</span>
      </div>
    </div>
  </div>
);

export default Landing;
