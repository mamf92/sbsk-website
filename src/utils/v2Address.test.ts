import { describe, expect, it } from 'vitest';
import { v2Href } from './v2Address';

describe('v2Href', () => {
  it('puts the page under /v2/ on github.io and on the domain', () => {
    expect(v2Href('/styreportal', '', '', '/sbsk-website/')).toBe('/sbsk-website/v2/styreportal');
    expect(v2Href('/login', '', '', '/')).toBe('/v2/login');
  });

  it('keeps the query and the hash, so a reset link keeps its token', () => {
    expect(v2Href('/nytt-passord', '?a=1', '#access_token=x&type=recovery', '/')).toBe(
      '/v2/nytt-passord?a=1#access_token=x&type=recovery',
    );
  });
});
