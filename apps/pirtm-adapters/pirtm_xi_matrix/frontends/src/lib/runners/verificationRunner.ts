import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import path from 'node:path';

export interface RunnerResult {
  command: string;
  args: string[];
  cwd: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  durationMs: number;
  passed: boolean;
}

export type StreamCallback = (chunk: string, isError: boolean) => void;

export function runCommandAsync(
  command: string,
  args: string[],
  cwd: string = process.cwd(),
  onStream?: StreamCallback
): Promise<RunnerResult> {
  return new Promise((resolve) => {
    const startTime = Date.now();
    let stdout = '';
    let stderr = '';

    const proc: ChildProcessWithoutNullStreams = spawn(command, args, {
      cwd,
      env: { ...process.env, FORCE_COLOR: '0' }
    });

    proc.stdout.on('data', (data: Buffer) => {
      const text = data.toString();
      stdout += text;
      if (onStream) onStream(text, false);
    });

    proc.stderr.on('data', (data: Buffer) => {
      const text = data.toString();
      stderr += text;
      if (onStream) onStream(text, true);
    });

    proc.on('close', (code: number | null) => {
      const durationMs = Date.now() - startTime;
      const exitCode = code ?? 1;
      resolve({
        command,
        args,
        cwd,
        exitCode,
        stdout,
        stderr,
        durationMs,
        passed: exitCode === 0
      });
    });

    proc.on('error', (err: Error) => {
      const durationMs = Date.now() - startTime;
      stderr += `\nFailed to start process: ${err.message}`;
      if (onStream) onStream(`\nFailed to start process: ${err.message}`, true);
      resolve({
        command,
        args,
        cwd,
        exitCode: 1,
        stdout,
        stderr,
        durationMs,
        passed: false
      });
    });
  });
}

export async function runLeanVerification(
  repoRoot: string = process.cwd(),
  onStream?: StreamCallback
): Promise<RunnerResult> {
  const leanDir = path.resolve(repoRoot, 'lean');
  return runCommandAsync('lake', ['build', '--rehash'], leanDir, onStream);
}

export async function runCargoTests(
  crate?: string,
  repoRoot: string = process.cwd(),
  onStream?: StreamCallback
): Promise<RunnerResult> {
  const args = crate ? ['test', '-p', crate] : ['test', '--workspace'];
  return runCommandAsync('cargo', args, repoRoot, onStream);
}

export async function runKaniHarness(
  crate?: string,
  repoRoot: string = process.cwd(),
  onStream?: StreamCallback
): Promise<RunnerResult> {
  const args = crate ? ['kani', '-p', crate] : ['kani', '--workspace'];
  return runCommandAsync('cargo', args, repoRoot, onStream);
}
