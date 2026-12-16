// Mode: one icon button toggling dark and light with a crisp resolved Sun/Moon icon
// (System mode is selectable inside ColorPanel). The icon is drawn from <html data-theme>
// (studio.css), which the head script sets before first paint, so the server's placeholder
// never shows a wrong icon. The label settles on hydration; each change is announced.
import { useState } from 'react';
import { Tooltip } from '../../../react/tooltip';
import { applyTheme, resolveMode, useHydrated, useTheme } from '../theme';
import { MoonIcon, SunIcon } from './icons';

export function ModeButton() {
  const theme = useTheme();
  const hydrated = useHydrated();
  const [said, setSaid] = useState('');
  const resolved = hydrated ? resolveMode(theme.mode) : (theme.mode === 'light' ? 'light' : 'dark');
  const next = resolved === 'dark' ? 'light' : 'dark';
  const toggle = () => {
    applyTheme({ ...theme, mode: next });
    setSaid(`Theme: ${next}`);
  };
  const tip = resolved === 'dark' ? 'Theme: Dark' : 'Theme: Light';
  return (
    <>
      <Tooltip text={tip}>
        <button
          type="button"
          className="ibtn modebtn"
          data-pending={hydrated ? undefined : ''}
          aria-label={`Theme: ${resolved}. Switch to ${next}`}
          onClick={toggle}
        >
          <SunIcon className="mi mi-light" />
          <MoonIcon className="mi mi-dark" />
        </button>
      </Tooltip>
      <span className="sr-only" role="status" aria-live="polite">{said}</span>
    </>
  );
}
