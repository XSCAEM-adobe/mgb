import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchRule } from '../scripts/cohorts.js';
import rules from '../scripts/cohort-rules.js';

const signals = (overrides = {}) => ({
  refHost: '',
  source: 'direct',
  utm: {},
  paid: [],
  device: 'desktop',
  bot: false,
  memory: {},
  ...overrides,
});

test('synthetic homepage scenarios select the intended cohorts', () => {
  assert.equal(matchRule(rules, signals({ source: 'ai' })).rule, 'ai-referred');
  assert.equal(matchRule(rules, signals({ source: 'search' })).rule, 'search-visitor');
  assert.equal(matchRule(rules, signals({ device: 'mobile' })).rule, 'mobile-visitor');
  assert.equal(matchRule(rules, signals()).rule, null);
});
