import test from 'node:test';
import assert from 'node:assert/strict';
import {addWarrantyMonths, localDateISO} from './dates.js';

test('Month end clamps to February instead of overflowing into March', () => {
  assert.equal(addWarrantyMonths('2026-01-31', 1), '2026-02-28');
});
test('Leap-day warranty remains within February next year', () => {
  assert.equal(addWarrantyMonths('2024-02-29', 12), '2025-02-28');
  assert.equal(addWarrantyMonths('2024-01-31', 1), '2024-02-29');
});
test('Zero-month policy remains zero', () => {
  assert.equal(addWarrantyMonths('2026-11-29', 0), '2026-11-29');
});
test('Calendar date retains the local date near midnight', () => {
  assert.equal(localDateISO(new Date(2026, 0, 1, 0, 5)), '2026-01-01');
});
