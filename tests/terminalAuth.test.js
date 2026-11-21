const config = require('../config/env');
const {
  getCookieToken,
  isTrustedOrigin,
  resolveAuthToken,
} = require('../utils/terminalGateway');

describe('Terminal WebSocket authentication credentials', () => {
  it('accepts a cookie only from the configured frontend origin', () => {
    expect(isTrustedOrigin(config.corsOrigin)).toBe(true);
    expect(isTrustedOrigin('https://untrusted.example')).toBe(false);
  });

  it('extracts the authentication cookie without decoding or logging it', () => {
    expect(getCookieToken({ headers: { cookie: 'other=value; token=jwt.value; flag=1' } })).toBe('jwt.value');
    expect(getCookieToken({ headers: { cookie: 'other=value' } })).toBe('');
  });

  it('uses the cookie for trusted browser auth messages without a token field', () => {
    const req = {
      headers: {
        origin: config.corsOrigin,
        cookie: 'token=browser.jwt.token',
      },
    };

    expect(resolveAuthToken({ type: 'auth' }, req)).toBe('browser.jwt.token');
  });

  it('rejects cookie auth from untrusted origins', () => {
    const req = {
      headers: {
        origin: 'https://untrusted.example',
        cookie: 'token=browser.jwt.token',
      },
    };

    expect(resolveAuthToken({ type: 'auth' }, req)).toBe('');
  });

  it('preserves explicit JWT message auth for existing WebSocket clients', () => {
    const req = { headers: { origin: 'https://untrusted.example', cookie: '' } };

    expect(resolveAuthToken({ type: 'auth', token: 'legacy.jwt.token' }, req)).toBe('legacy.jwt.token');
    expect(resolveAuthToken({ type: 'ping' }, req)).toBe('');
  });
});