import { expect, it } from 'vitest';
import { formatDiagnosticReport } from './diagnosticReport';

it('joins filled sections and leaves out empty ones', () => {
  const report = formatDiagnosticReport([
    ['ERROR LOG', 'crash\n'],
    ['EVENTS', ' '],
    ['SCAN', 'packages'],
  ]);
  expect(report).toMatch(/^Sync 3 Launcher v/);
  expect(report).toContain('=== ERROR LOG ===\ncrash\n\n=== SCAN ===\npackages');
  expect(report).not.toContain('EVENTS');
});
