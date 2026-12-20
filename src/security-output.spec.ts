import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { postCommitStatus, type StatusTarget } from './status';

describe('credential boundaries', () => {
  it('does not print an upload token echoed by an API error', async () => {
    const token = 'df_' + 's'.repeat(43);
    const dir = await mkdtemp(join(tmpdir(), 'difora-cli-output-'));
    const server = createServer((_req, res) => {
      res.writeHead(401, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: `Bearer ${token}` }));
    });
    try {
      await writeFile(join(dir, 'sample.png'), Buffer.from('synthetic image'));
      const bundle = await build({
        entryPoints: [join(__dirname, 'main.ts')],
        bundle: true,
        platform: 'node',
        target: 'node24',
        format: 'cjs',
        write: false,
      });
      const script = join(dir, 'cli.cjs');
      await writeFile(script, bundle.outputFiles[0].contents);
      await new Promise<void>((resolve) =>
        server.listen(0, '127.0.0.1', resolve),
      );
      const address = server.address();
      if (!address || typeof address === 'string')
        throw new Error('No local port');
      for (const jsonMode of [false, true]) {
        const result = await new Promise<{
          code: number | null;
          output: string;
        }>((resolve, reject) => {
          const child = spawn(
            process.execPath,
            [
              script,
              'upload',
              dir,
              '--branch',
              'main',
              '--base-branch',
              'main',
              '--api-url',
              `http://127.0.0.1:${address.port}/api`,
              '--token',
              token,
              ...(jsonMode ? ['--json'] : []),
            ],
            { env: { PATH: process.env['PATH'] ?? '' } },
          );
          let output = '';
          child.stdout.on('data', (data: Buffer) => {
            output += data.toString();
          });
          child.stderr.on('data', (data: Buffer) => {
            output += data.toString();
          });
          child.once('error', reject);
          child.once('close', (code) => resolve({ code, output }));
        });
        expect(result.code).toBe(2);
        expect(result.output).not.toContain(token);
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('does not follow a status API redirect with a provider credential', async () => {
    let receivedToken: string | undefined;
    const destination = createServer((req, res) => {
      receivedToken = req.headers['private-token'] as string | undefined;
      res.writeHead(200);
      res.end();
    });
    const origin = createServer((_req, res) => {
      const address = destination.address();
      if (!address || typeof address === 'string')
        throw new Error('No destination port');
      res.writeHead(302, {
        location: `http://127.0.0.1:${address.port}/redirected`,
      });
      res.end();
    });
    await new Promise<void>((resolve) =>
      destination.listen(0, '127.0.0.1', resolve),
    );
    await new Promise<void>((resolve) =>
      origin.listen(0, '127.0.0.1', resolve),
    );
    const address = origin.address();
    if (!address || typeof address === 'string')
      throw new Error('No origin port');
    const target: StatusTarget = {
      provider: 'gitlab',
      url: `http://127.0.0.1:${address.port}/statuses/abcdef0`,
      headers: { 'PRIVATE-TOKEN': 'synthetic-provider-secret' },
      body: () => ({}),
      hint: 'test',
    };
    try {
      const outcome = await postCommitStatus(
        target,
        'success',
        'done',
        'https://example.test/',
      ).then(
        () => 'resolved',
        () => 'rejected',
      );
      expect(receivedToken).toBeUndefined();
      expect(outcome).toBe('rejected');
    } finally {
      await new Promise<void>((resolve) => origin.close(() => resolve()));
      await new Promise<void>((resolve) => destination.close(() => resolve()));
    }
  });

  it('does not reveal any project-token prefix in doctor output', async () => {
    const token = 'df_' + 'q'.repeat(43);
    const dir = await mkdtemp(join(tmpdir(), 'difora-cli-doctor-'));
    const server = createServer((req, res) => {
      res.writeHead(req.url?.endsWith('/health') ? 200 : 404);
      res.end();
    });
    try {
      const bundle = await build({
        entryPoints: [join(__dirname, 'main.ts')],
        bundle: true,
        platform: 'node',
        target: 'node24',
        format: 'cjs',
        write: false,
      });
      const script = join(dir, 'cli.cjs');
      await writeFile(script, bundle.outputFiles[0].contents);
      await new Promise<void>((resolve) =>
        server.listen(0, '127.0.0.1', resolve),
      );
      const address = server.address();
      if (!address || typeof address === 'string')
        throw new Error('No local port');
      const result = await new Promise<{ code: number | null; output: string }>(
        (resolve, reject) => {
          const child = spawn(
            process.execPath,
            [
              script,
              'doctor',
              '--api-url',
              `http://127.0.0.1:${address.port}/api`,
              '--token',
              token,
            ],
            { env: { PATH: process.env['PATH'] ?? '' } },
          );
          let output = '';
          child.stdout.on('data', (data: Buffer) => {
            output += data.toString();
          });
          child.stderr.on('data', (data: Buffer) => {
            output += data.toString();
          });
          child.once('error', reject);
          child.once('close', (code) => resolve({ code, output }));
        },
      );
      expect(result.code).toBe(0);
      expect(result.output).toContain('project token:   set');
      expect(result.output).not.toContain(token.slice(0, 6));
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(dir, { recursive: true, force: true });
    }
  });
});
