import { constants } from 'node:zlib';

/** Reject runtimes with the vulnerable native Brotli HTTP decoder. */
export function requireSecureNode(
  version = process.versions.node,
  blockSwitchError: unknown = Reflect.get(
    constants,
    'BROTLI_DECODER_ERROR_FORMAT_BLOCK_SWITCH',
  ),
): void {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  const [major, minor, patch] = match ? match.slice(1).map(Number) : [];
  const minimum = { 22: [23, 4], 24: [22, 1], 26: [12, 1] }[
    major as 22 | 24 | 26
  ];
  const supported =
    major > 26 ||
    (minimum &&
      (minor > minimum[0] || (minor === minimum[0] && patch >= minimum[1])));
  if (!supported || blockSwitchError !== -17) {
    throw new Error(
      `Node.js ${version} lacks the required Brotli security fix. Use Node.js 22.23.4+, 24.22.1+, or 26.12.1+ in a supported release line.`,
    );
  }
}
