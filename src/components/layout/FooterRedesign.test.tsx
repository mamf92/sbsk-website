import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import FooterRedesign from './FooterRedesign';
import { MotionProvider } from '../../hooks/motion/MotionProvider';

// The MVP (`live`) and /v2/ differ only by these flags in the footer.
const flags = vi.hoisted(() => ({
  memberPortalEnabled: true,
  pwaEnabled: true,
  footerGameEnabled: false,
  footerMiddleEnabled: false,
}));
vi.mock('../../utils/featureFlags', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/featureFlags')>()),
  get memberPortalEnabled() {
    return flags.memberPortalEnabled;
  },
  get pwaEnabled() {
    return flags.pwaEnabled;
  },
  get footerGameEnabled() {
    return flags.footerGameEnabled;
  },
  get footerMiddleEnabled() {
    return flags.footerMiddleEnabled;
  },
}));

function renderFooter(path = '/kalender') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <MotionProvider>
        <FooterRedesign />
      </MotionProvider>
    </MemoryRouter>,
  );
}

// The footer's app button is for touch devices only; most tests run as a phone.
function setInput(touch: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: touch && query.includes('coarse'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal('navigator', { ...navigator, maxTouchPoints: touch ? 5 : 0 });
}

beforeEach(() => setInput(true));

afterEach(() => {
  vi.unstubAllGlobals();
  flags.memberPortalEnabled = true;
  flags.pwaEnabled = true;
  flags.footerGameEnabled = false;
  flags.footerMiddleEnabled = false;
  localStorage.clear();
});

const link = (name: string | RegExp) => screen.getByRole('link', { name });

// Every layout carries the same links behind the same flags.
describe.each([
  { layout: 'without the game', game: false, middle: false },
  { layout: 'with «Tre på rad» under the logo', game: true, middle: false },
  { layout: 'with «Tre på rad» in the middle', game: true, middle: true },
])('FooterRedesign $layout', ({ game, middle }) => {
  beforeEach(() => {
    flags.footerGameEnabled = game;
    flags.footerMiddleEnabled = middle;
  });

  describe('links', () => {
    it('keeps every link of the old footer, with the same targets', () => {
      renderFooter();
      expect(link('Stavanger Brettspillklubb')).toHaveAttribute('href', '/');
      expect(link('Bli medlem nå!')).toHaveAttribute('href', '/bli-medlem');
      expect(link('Kalender')).toHaveAttribute('href', '/kalender');
      expect(link('Brettspill')).toHaveAttribute('href', '/våre-spill');
      expect(link('Om oss')).toHaveAttribute('href', '/om-oss');
      expect(link('Kontakt oss')).toHaveAttribute('href', '/kontakt-oss');
      expect(link('Logg inn')).toHaveAttribute('href', '/login');
      expect(link('Våre partnere')).toHaveAttribute('href', '/våre-partnere');
      expect(link(/^Outland\.no/)).toHaveAttribute('href', 'https://www.outland.no/');
      expect(link('Kjøp spill med rabatt')).toHaveAttribute('href', '/våre-spill');
      expect(link('Bli støttespiller')).toHaveAttribute('href', '/kontakt-oss');
      expect(link('sbsklubb@hotmail.com')).toHaveAttribute('href', 'mailto:sbsklubb@hotmail.com');
      expect(link(/^Facebook-gruppa vår/)).toHaveAttribute(
        'href',
        'https://www.facebook.com/groups/1699569943629396',
      );
      expect(link('Personvern')).toHaveAttribute('href', '/personvern');
      expect(link('Vilkår')).toHaveAttribute('href', '/vilkår');
    });

    it('lists «Kontakt oss» under «Kontakt», next to the email and Facebook, and only there', () => {
      renderFooter();
      const contact = screen.getByRole('navigation', { name: 'Kontakt' });
      expect(within(contact).getByRole('link', { name: 'Kontakt oss' })).toHaveAttribute(
        'href',
        '/kontakt-oss',
      );
      expect(within(contact).getByRole('link', { name: 'sbsklubb@hotmail.com' })).toBeVisible();
      const club = screen.getByRole('navigation', { name: 'Klubben' });
      expect(within(club).queryByRole('link', { name: 'Kontakt oss' })).toBeNull();
    });

    it('tells a screen reader which links open a new tab', () => {
      renderFooter();
      for (const name of [/^Outland\.no/, /^Facebook-gruppa vår/]) {
        expect(link(name)).toHaveAccessibleName(expect.stringContaining('(åpnes i ny fane)'));
        expect(link(name)).toHaveAttribute('target', '_blank');
      }
    });

    it('names each list with a plain heading, not a link', () => {
      renderFooter();
      for (const name of ['Klubben', 'Partnere', 'Kontakt']) {
        const heading = screen.getByRole('heading', { level: 2, name });
        expect(within(heading).queryByRole('link')).toBeNull();
        expect(screen.getByRole('navigation', { name })).toBeInTheDocument();
      }
    });

    it('marks the current page', () => {
      renderFooter('/kalender');
      expect(link('Kalender')).toHaveAttribute('aria-current', 'page');
    });

    it('marks only one link as the current page when two share a target', () => {
      renderFooter('/kontakt-oss');
      expect(link('Kontakt oss')).toHaveAttribute('aria-current', 'page');
      expect(link('Bli støttespiller')).not.toHaveAttribute('aria-current');
    });

    it('puts the settings before the legal links, as on a phone', () => {
      renderFooter();
      const toggle = screen.getByRole('button', { name: 'Reduser animasjoner' });
      expect(
        toggle.compareDocumentPosition(link('Personvern')) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  describe('the MVP at the root', () => {
    it('shows no sign-in, legal or app links when those features are off', () => {
      flags.memberPortalEnabled = false;
      flags.pwaEnabled = false;
      renderFooter();
      expect(screen.queryByRole('link', { name: 'Logg inn' })).toBeNull();
      expect(screen.queryByRole('link', { name: 'Personvern' })).toBeNull();
      expect(screen.queryByRole('link', { name: 'Vilkår' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Lagre siden som app' })).toBeNull();
      // The motion setting is not a feature: it stays.
      expect(screen.getByRole('button', { name: 'Reduser animasjoner' })).toBeInTheDocument();
    });

    it('hides the app button on a computer with a mouse', () => {
      setInput(false);
      renderFooter();
      expect(screen.queryByRole('button', { name: 'Lagre siden som app' })).toBeNull();
    });

    it('shows the app button only where the app exists', () => {
      renderFooter();
      expect(screen.getByRole('button', { name: 'Lagre siden som app' })).toBeInTheDocument();
    });
  });
});

describe('FooterRedesign — settings', () => {
  const toggle = () => screen.getByRole('button', { name: 'Reduser animasjoner' });

  it('uses one button size for both settings', () => {
    renderFooter();
    const app = screen.getByRole('button', { name: 'Lagre siden som app' });
    expect(toggle().className).toContain('h-control-sm');
    expect(app.className).toContain('h-control-sm');
  });

  it('reports the motion state through aria-pressed and looks pressed', async () => {
    const user = userEvent.setup();
    renderFooter();
    const off = toggle().className;
    expect(toggle()).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggle());

    expect(toggle()).toHaveAttribute('aria-pressed', 'true');
    expect(toggle().className).not.toBe(off);
    expect(document.documentElement).toHaveClass('reduce-motion');
    await user.click(toggle());
  });

  it('keeps the dice and the wordmark as two separate controls (#222)', () => {
    renderFooter();
    expect(link('Stavanger Brettspillklubb').querySelector('button')).toBeNull();
    expect(screen.getByRole('button', { name: /Klikk for å kaste/ }).closest('a')).toBeNull();
  });
});

describe('FooterRedesign — «Tre på rad»', () => {
  it('has no game without the flag', () => {
    renderFooter();
    expect(screen.queryByRole('region', { name: 'Tre på rad' })).toBeNull();
  });

  it('puts the game after every link, so a keyboard reaches the links first', () => {
    flags.footerGameEnabled = true;
    renderFooter();
    const game = screen.getByRole('region', { name: 'Tre på rad' });
    expect(within(game).getAllByRole('button', { name: /^Rute \d/ })).toHaveLength(9);
    for (const name of ['Bli støttespiller', /^Facebook-gruppa vår/]) {
      expect(
        link(name).compareDocumentPosition(game) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });
});

describe('FooterRedesign — «Tre på rad» under the logo', () => {
  it('puts the game in the brand column, below the logo, and not in the Kontakt list', () => {
    flags.footerGameEnabled = true;
    renderFooter();
    const game = screen.getByRole('region', { name: 'Tre på rad' });
    const logo = link('Stavanger Brettspillklubb');
    expect(logo.compareDocumentPosition(game) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Kontakt' })).not.toContainElement(game);
    // The third list's heading still reads «Kontakt», not «Tre på rad».
    expect(screen.getAllByRole('region', { name: 'Tre på rad' })).toHaveLength(1);
  });

  it('shows «Midtbordet» instead only when that flag is on too', () => {
    flags.footerGameEnabled = true;
    const { container, unmount } = renderFooter();
    expect(container.querySelector('footer')?.className).toContain('bg-darkestblue');
    unmount();
    flags.footerMiddleEnabled = true;
    const middle = renderFooter();
    expect(middle.container.querySelector('footer')?.className).toContain('bg-darkblue');
  });
});
