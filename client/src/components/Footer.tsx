import { FaGithub, FaInstagram, FaLinkedin, FaXTwitter } from 'react-icons/fa6';

const LINKS = [
  { name: 'GitHub', href: 'https://github.com/SaurabhShisode', Icon: FaGithub },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/in/saurabh-shisode-686476248/', Icon: FaLinkedin },
  { name: 'X', href: 'https://x.com/NotSaurabh_?t=9cnJ8PnEbgz4XIixYymSeA&s=09', Icon: FaXTwitter },
  { name: 'Instagram', href: 'https://www.instagram.com/saurabh_shisode_?igsh=MWZ3cHRwNmM0NTJxNA==', Icon: FaInstagram },
];

/** `onCoal` is for the landing page, where the footer sits on the dark band. */
const Footer = ({ onCoal = false }: { onCoal?: boolean }) => (
  <footer className={`flex flex-wrap items-center justify-between gap-4 border-t py-6 text-sm ${onCoal ? 'border-[#313c46] text-chalk-2' : 'mt-14 border-line text-muted'}`}>
    <p>
      © {new Date().getFullYear()} MockFlow. Made by{' '}
      <a className={`underline underline-offset-2 ${onCoal ? 'hover:text-sign' : 'hover:text-ink'}`} href={LINKS[1].href} target="_blank" rel="noopener noreferrer">Saurabh Shisode</a>
    </p>
    <ul className="flex gap-1">
      {LINKS.map(({ name, href, Icon }) => (
        <li key={name}>
          <a href={href} target="_blank" rel="noopener noreferrer" aria-label={name} className={`grid h-10 w-10 place-items-center rounded-[4px] ${onCoal ? 'hover:text-sign' : 'hover:bg-well hover:text-ink'}`}><Icon size={18} /></a>
        </li>
      ))}
    </ul>
  </footer>
);

export default Footer;
