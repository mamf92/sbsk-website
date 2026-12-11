import { describe, expect, it } from 'vitest';
import { parsePushPayload, safeSameOriginUrl } from './pushPayload';

describe('parsePushPayload', () => {
  it('reads a well-formed message', () => {
    expect(
      parsePushPayload({
        title: 'Ny melding',
        body: 'Hei',
        url: '/styreportal/meldinger',
        tag: 't:1',
      }),
    ).toEqual({ title: 'Ny melding', body: 'Hei', url: '/styreportal/meldinger', tag: 't:1' });
  });
  it('drops junk', () => {
    expect(parsePushPayload(null)).toBeNull();
    expect(parsePushPayload('text')).toBeNull();
    expect(parsePushPayload({ body: 'no title' })).toBeNull();
    expect(parsePushPayload({ title: '', body: '' })).toBeNull();
    expect(parsePushPayload({ title: 'x'.repeat(81), body: '' })).toBeNull();
    expect(parsePushPayload({ title: 'x', body: 5 })).toBeNull();
  });
  it('fills in a start page and a tag when they are missing', () => {
    expect(parsePushPayload({ title: 'x', body: '' })).toEqual({
      title: 'x',
      body: '',
      url: '/',
      tag: 'sbsk',
    });
  });
});

describe('safeSameOriginUrl', () => {
  const scope = 'https://mamf92.github.io/sbsk-website/';
  it('keeps a path under the base', () => {
    expect(safeSameOriginUrl('/styreportal/meldinger', scope)).toBe(
      'https://mamf92.github.io/sbsk-website/styreportal/meldinger',
    );
  });
  it('works at the root of a domain too', () => {
    expect(safeSameOriginUrl('/kalender', 'https://sbsk.example/')).toBe(
      'https://sbsk.example/kalender',
    );
  });
  it.each([
    'javascript:alert(1)',
    'https://evil.example/',
    '//evil.example/x',
    'kalender',
    '/../../evil',
    42,
    undefined,
  ])('sends %s to the start page', (url) => {
    expect(safeSameOriginUrl(url, scope)).toBe(scope);
  });
});
