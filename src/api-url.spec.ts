import { secureApiUrl } from './api-url';

describe('secureApiUrl', () => {
  it('accepts HTTPS and loopback HTTP and removes trailing slashes', () => {
    expect(secureApiUrl('https://app.difora.eu/api///')).toBe(
      'https://app.difora.eu/api',
    );
    expect(secureApiUrl('http://127.0.0.1:3400/api/')).toBe(
      'http://127.0.0.1:3400/api',
    );
  });

  it.each([
    'http://example.org/api',
    'http://192.168.1.1/api',
    'https://user:pass@example.org/api',
    'https://example.org/api?token=secret',
    'https://example.org/api#fragment',
    'ftp://example.org/api',
  ])('rejects unsafe API URL %s', (url) => {
    expect(() => secureApiUrl(url)).toThrow('must use HTTPS');
  });
});
