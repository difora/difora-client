import { requireSecureNode } from './node-runtime';

describe('native Brotli runtime requirement', () => {
  it.each([
    '22.23.4',
    '22.24.0',
    '24.22.1',
    '24.23.0',
    '26.12.1',
    '26.13.0',
    '28.0.0',
  ])('accepts patched release %s', (version) =>
    expect(() => requireSecureNode(version, -17)).not.toThrow(),
  );

  it.each([
    '18.20.3',
    '20.99.0',
    '22.23.3',
    '24.18.0',
    '24.20.0',
    '24.22.0',
    '25.9.0',
    '26.12.0',
    '24.22.1-rc.1',
    'unknown',
  ])(
    'rejects unpatched or unsupported release %s before HTTP processing',
    (version) =>
      expect(() => requireSecureNode(version, -17)).toThrow(
        /Brotli security fix/,
      ),
  );

  it('rejects a runtime without the backported decoder fix even with a patched version string', () => {
    expect(() => requireSecureNode('24.22.1', null)).toThrow(
      /Brotli security fix/,
    );
  });

  it('accepts the actual runtime used for this test suite', () => {
    expect(() => requireSecureNode()).not.toThrow();
  });
});
