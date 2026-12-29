import { useState, useEffect, useRef } from 'react';
import { ArrowUpRight, Menu, X, Sun, Moon } from 'lucide-react';
import { SasyaLogo } from '@/components/brand/Brand';
import { ModalDialog } from '@/components/ui/Feedback';
import { useTheme } from '@/app/theme';
export function LandingNavbar({
  start,
  technology,
}: {
  start: () => void;
  technology: () => void;
}) {
  const [open, setOpen] = useState(false),
    trigger = useRef<HTMLButtonElement>(null);
  const { preference, setPreference } = useTheme();
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  const signIn = (
    <ModalDialog
      title="Account access"
      description="Sign-in will be available in a later release. The warehouse explorer is open to everyone."
      trigger={<button className="sign-in">Sign In</button>}
    />
  );
  return (
    <header className="landing-header">
      <div className="landing-header-in">
        <a className="landing-logo" href="#platform" aria-label="SASYA home">
          <SasyaLogo />
        </a>
        <nav
          className={'landing-links ' + (open ? 'nav-open' : '')}
          id="landing-links"
          aria-label="Primary navigation"
        >
          <a href="#platform" onClick={() => setOpen(false)}>
            Platform
          </a>
          <ModalDialog
            title="How the explorer works"
            description="Open the roof to look inside the warehouse. Drag the model, or focus it and use the arrow keys. Select a numbered component to read its role."
            trigger={<button>How it Works</button>}
          />
          <button
            onClick={() => {
              technology();
              setOpen(false);
            }}
          >
            Technology
          </button>
          <span className="mobile-sign">{signIn}</span>
        </nav>
        <div className="header-actions">
          <button
            className="landing-theme"
            aria-label="Switch colour theme"
            title={'Theme preference: ' + preference}
            onClick={() =>
              setPreference(
                document.documentElement.dataset.theme === 'dark'
                  ? 'light'
                  : 'dark',
              )
            }
          >
            <Sun className="light-icon" size={16} />
            <Moon className="dark-icon" size={16} />
          </button>
          <span className="desktop-sign">{signIn}</span>
          <button className="get-started" onClick={start}>
            Get Started <ArrowUpRight size={15} />
          </button>
          <button
            ref={trigger}
            className="nav-toggle"
            aria-controls="landing-links"
            aria-expanded={open}
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
