import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SAFARI_HANDOFF_MS,
  buildIcs,
  downloadIcs,
  isAndroidBrowser,
  isIosSafariOrInstalledApp,
  openInAppleCalendar,
} from './ics';

describe('buildIcs', () => {
  it('builds a well-formed VEVENT with CRLF line endings', () => {
    const ics = buildIcs({
      title: 'Board Game Masters 2026',
      description: 'Fire dager med brettspill.',
      location: 'Tasta bydelshus, Stavanger',
      start: new Date('2026-01-23T17:00:00Z'),
      end: new Date('2026-01-23T23:45:00Z'),
      url: 'https://sbsk.no/arrangementer/bgm',
    });

    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('DTSTART:20260123T170000Z');
    expect(ics).toContain('DTEND:20260123T234500Z');
    expect(ics).toContain('SUMMARY:Board Game Masters 2026');
    expect(ics).toContain('LOCATION:Tasta bydelshus\\, Stavanger');
    expect(ics).toContain('URL:https://sbsk.no/arrangementer/bgm');
    expect(ics.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('METHOD:PUBLISH\r\n');
  });

  it('escapes commas, semicolons and newlines in text fields', () => {
    const ics = buildIcs({
      title: 'Turnering; finale, runde 1\nekstra',
      start: new Date('2026-03-01T18:00:00Z'),
      end: new Date('2026-03-01T22:00:00Z'),
    });

    expect(ics).toContain('SUMMARY:Turnering\\; finale\\, runde 1\\nekstra');
  });

  it('omits optional fields that are not given', () => {
    const ics = buildIcs({
      title: 'Spillkveld',
      start: new Date('2026-03-01T18:00:00Z'),
      end: new Date('2026-03-01T22:00:00Z'),
    });

    expect(ics).not.toContain('DESCRIPTION:');
    expect(ics).not.toContain('LOCATION:');
    expect(ics).not.toContain('URL:');
  });

  it('gives two events at the same time different UIDs when titles differ', () => {
    const start = new Date('2026-03-01T18:00:00Z');
    const end = new Date('2026-03-01T22:00:00Z');
    const a = buildIcs({ title: 'Dag 1', start, end });
    const b = buildIcs({ title: 'Dag 2', start, end });

    const uid = (ics: string) => ics.match(/UID:(.+)/)?.[1];
    expect(uid(a)).not.toBe(uid(b));
  });
});

const UA = {
  safari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
  chromeIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  facebookIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/495.0.0.0]',
  androidChrome:
    'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  androidWebView:
    'Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36',
};

function as(ua: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua);
}

describe('opening the event in Apple Calendar on iPhone', () => {
  const event = {
    title: 'Spillkveld',
    start: new Date('2026-12-03T16:00:00Z'),
    end: new Date('2026-12-03T21:00:00Z'),
  };
  const file = 'https://mamf92.github.io/sbsk-website/ics/abc.ics';
  let assign: ReturnType<typeof vi.fn>;

  function stubLocation() {
    assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign, href: window.location.href });
  }

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('opens the prebuilt file as a page in Safari, which shows the Add sheet', () => {
    as(UA.safari);
    stubLocation();
    openInAppleCalendar(event, 'x.ics', file);
    expect(assign).toHaveBeenCalledWith(file);
  });

  it('sends Vivaldi, Chrome and in-app browsers to Safari, then subscribes if Safari never opened', () => {
    vi.useFakeTimers();
    for (const ua of [UA.chromeIos, UA.facebookIos]) {
      as(ua);
      stubLocation();
      openInAppleCalendar(event, 'x.ics', file);
      expect(assign).toHaveBeenCalledWith(
        'x-safari-https://mamf92.github.io/sbsk-website/ics/abc.ics',
      );
      vi.advanceTimersByTime(SAFARI_HANDOFF_MS);
      expect(assign).toHaveBeenLastCalledWith('webcal://mamf92.github.io/sbsk-website/ics/abc.ics');
    }
    vi.useRealTimers();
  });

  it('does not subscribe once Safari has taken over', () => {
    vi.useFakeTimers();
    as(UA.chromeIos);
    stubLocation();
    openInAppleCalendar(event, 'x.ics', file);
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(SAFARI_HANDOFF_MS);
    expect(assign).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('opens a file made in the page when the build has none', () => {
    as(UA.safari);
    stubLocation();
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:x', revokeObjectURL: () => {} });
    openInAppleCalendar(event, 'x.ics');
    expect(assign).toHaveBeenCalledWith('blob:x');
  });

  it('tells Safari from other browsers', () => {
    as(UA.safari);
    expect(isIosSafariOrInstalledApp()).toBe(true);
    as(UA.chromeIos);
    expect(isIosSafariOrInstalledApp()).toBe(false);
    as(UA.facebookIos);
    expect(isIosSafariOrInstalledApp()).toBe(false);
  });

  it('counts the installed home-screen app as Safari', () => {
    as(UA.facebookIos);
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    expect(isIosSafariOrInstalledApp()).toBe(true);
    delete (navigator as Navigator & { standalone?: boolean }).standalone;
  });
});

describe('isAndroidBrowser', () => {
  afterEach(() => vi.restoreAllMocks());

  it("is true in Chrome on Android, false in an app's built-in browser and on iPhone", () => {
    as(UA.androidChrome);
    expect(isAndroidBrowser()).toBe(true);
    as(UA.androidWebView);
    expect(isAndroidBrowser()).toBe(false);
    as(UA.safari);
    expect(isAndroidBrowser()).toBe(false);
  });
});

describe('downloadIcs', () => {
  it('downloads the prebuilt file itself when there is one', () => {
    const clicked: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(`${this.href} ${this.download}`);
    });
    downloadIcs(
      { title: 'x', start: new Date(), end: new Date() },
      'x.ics',
      'https://mamf92.github.io/sbsk-website/ics/abc.ics',
    );
    expect(clicked).toEqual(['https://mamf92.github.io/sbsk-website/ics/abc.ics x.ics']);
    click.mockRestore();
  });
});
