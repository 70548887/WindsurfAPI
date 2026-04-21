/**
 * Regression tests for 5 critical bug fixes in WindsurfAPI.
 * Each BUG has its own describe block.
 * Uses node:test + node:assert (zero external dependencies).
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEPRECATED_MODEL_UIDS } from '../helpers/mock.js';
import { MODELS } from '../../src/models.js';
import { isModelAllowedForAccount } from '../../src/auth.js';
import { buildMetadata } from '../../src/windsurf.js';

// Pre-load source files for text analysis
const chatSrc = readFileSync(
  new URL('../../src/handlers/chat.js', import.meta.url), 'utf8',
);
const langserverSrc = readFileSync(
  new URL('../../src/langserver.js', import.meta.url), 'utf8',
);
const windsurfSrc = readFileSync(
  new URL('../../src/windsurf.js', import.meta.url), 'utf8',
);

// ═══════════════════════════════════════════════════════════════════════
// BUG-1: _msgChars scope — was ReferenceError, now a parameter
// ═══════════════════════════════════════════════════════════════════════

describe('BUG-1 regression: _msgChars scope fix', () => {
  it('nonStreamResponse signature includes _msgChars parameter', () => {
    const sigMatch = /async\s+function\s+nonStreamResponse\s*\([^)]*_msgChars[^)]*\)/.test(chatSrc);
    assert.ok(sigMatch, 'nonStreamResponse must accept _msgChars as a parameter');
  });

  it('_msgChars has default value 0 (backward compat)', () => {
    const defaultMatch = /async\s+function\s+nonStreamResponse\s*\([^)]*_msgChars\s*=\s*0[^)]*\)/.test(chatSrc);
    assert.ok(defaultMatch, '_msgChars must default to 0');
  });

  it('caller passes _msgChars when invoking nonStreamResponse', () => {
    // The call site should pass _msgChars as the last positional arg
    const callMatch = /nonStreamResponse\s*\([^)]*_msgChars[^)]*\)/.test(chatSrc);
    assert.ok(callMatch, 'nonStreamResponse call must include _msgChars argument');
  });
});

// ═══════════════════════════════════════════════════════════════════════
// BUG-2: LS auto-restart mechanism
// ═══════════════════════════════════════════════════════════════════════

describe('BUG-2 regression: LS restart mechanism', () => {
  it('_restartTracker variable exists', () => {
    assert.ok(
      langserverSrc.includes('_restartTracker'),
      'langserver.js must define _restartTracker',
    );
  });

  it('MAX_AUTO_RESTARTS constant is 50', () => {
    const match = langserverSrc.match(/MAX_AUTO_RESTARTS\s*=\s*(\d+)/);
    assert.ok(match, 'MAX_AUTO_RESTARTS must be defined');
    assert.equal(Number(match[1]), 50);
  });

  it('RESTART_COOLDOWN_MS constant is 3000', () => {
    const match = langserverSrc.match(/RESTART_COOLDOWN_MS\s*=\s*(\d+)/);
    assert.ok(match, 'RESTART_COOLDOWN_MS must be defined');
    assert.equal(Number(match[1]), 3000);
  });

  it('LS spawns with --run_child argument', () => {
    assert.ok(
      langserverSrc.includes("'--run_child'"),
      'LS args must include --run_child',
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════
// BUG-3: PRO models not blocked by local tier filter
// ═══════════════════════════════════════════════════════════════════════

describe('BUG-3 regression: PRO models not locally intercepted', () => {
  it('free-tier account can access claude-4-sonnet (no local block)', () => {
    const account = { tier: 'free', blockedModels: [] };
    assert.equal(isModelAllowedForAccount(account, 'claude-4-sonnet'), true);
  });

  it('free-tier account can access claude-opus-4.6', () => {
    const account = { tier: 'free', blockedModels: [] };
    assert.equal(isModelAllowedForAccount(account, 'claude-opus-4.6'), true);
  });

  it('free-tier account can access gpt-5', () => {
    const account = { tier: 'free', blockedModels: [] };
    assert.equal(isModelAllowedForAccount(account, 'gpt-5'), true);
  });

  it('explicitly blocked model is still blocked', () => {
    const account = { tier: 'pro', blockedModels: ['claude-4-sonnet'] };
    assert.equal(isModelAllowedForAccount(account, 'claude-4-sonnet'), false);
  });

  it('non-blocked model on same account is allowed', () => {
    const account = { tier: 'pro', blockedModels: ['claude-4-sonnet'] };
    assert.equal(isModelAllowedForAccount(account, 'gpt-4o'), true);
  });
});

// ═══════════════════════════════════════════════════════════════════════
// BUG-4: Model UID mapping — deprecated UIDs removed
// ═══════════════════════════════════════════════════════════════════════

describe('BUG-4 regression: model UID mapping', () => {
  it('no model in MODELS uses a deprecated UID', () => {
    for (const [key, info] of Object.entries(MODELS)) {
      if (info.modelUid) {
        assert.ok(
          !DEPRECATED_MODEL_UIDS.includes(info.modelUid),
          `Model "${key}" still uses deprecated UID "${info.modelUid}"`,
        );
      }
    }
  });

  it('claude-4-sonnet uses MODEL_PRIVATE_2', () => {
    assert.equal(MODELS['claude-4-sonnet'].modelUid, 'MODEL_PRIVATE_2');
  });

  it('claude-4-sonnet-thinking uses MODEL_PRIVATE_3', () => {
    assert.equal(MODELS['claude-4-sonnet-thinking'].modelUid, 'MODEL_PRIVATE_3');
  });

  it('claude-4-opus uses MODEL_CLAUDE_4_5_OPUS', () => {
    assert.equal(MODELS['claude-4-opus'].modelUid, 'MODEL_CLAUDE_4_5_OPUS');
  });

  it('claude-4-opus-thinking uses MODEL_CLAUDE_4_5_OPUS_THINKING', () => {
    assert.equal(MODELS['claude-4-opus-thinking'].modelUid, 'MODEL_CLAUDE_4_5_OPUS_THINKING');
  });

  it('claude-4.1-opus uses MODEL_CLAUDE_4_5_OPUS', () => {
    assert.equal(MODELS['claude-4.1-opus'].modelUid, 'MODEL_CLAUDE_4_5_OPUS');
  });

  it('claude-4.1-opus-thinking uses MODEL_CLAUDE_4_5_OPUS_THINKING', () => {
    assert.equal(MODELS['claude-4.1-opus-thinking'].modelUid, 'MODEL_CLAUDE_4_5_OPUS_THINKING');
  });
});

// ═══════════════════════════════════════════════════════════════════════
// BUG-5: Version number in buildMetadata
// ═══════════════════════════════════════════════════════════════════════

describe('BUG-5 regression: version number', () => {
  it('buildMetadata default version parameter is 2.0.63', () => {
    const sigMatch = windsurfSrc.match(
      /export\s+function\s+buildMetadata\s*\(\s*apiKey\s*,\s*version\s*=\s*'([^']+)'/,
    );
    assert.ok(sigMatch, 'buildMetadata must have a version parameter with default');
    assert.equal(sigMatch[1], '2.0.63');
  });

  it('buildMetadata is callable and returns a Buffer', () => {
    const result = buildMetadata('test-key');
    assert.ok(Buffer.isBuffer(result), 'buildMetadata must return a Buffer');
  });

  it('buildMetadata output contains the version string', () => {
    const buf = buildMetadata('test-key');
    const str = buf.toString('utf8');
    assert.ok(str.includes('2.0.63'), 'Default version 2.0.63 must appear in output');
  });
});
