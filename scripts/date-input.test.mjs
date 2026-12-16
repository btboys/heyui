import test from 'node:test';
import assert from 'node:assert/strict';
import parseDateInput from '../src/utils/date-input.mjs';

test('支持横线与紧凑两种写法，允许同年同日', () => {
  assert.deepEqual(parseDateInput('2026-12-16'), {year: 2026, month: 12, day: 16});
  assert.deepEqual(parseDateInput('20261216'), {year: 2026, month: 12, day: 16});
  assert.deepEqual(parseDateInput(' 2026/2/9 '), {year: 2026, month: 2, day: 9});
});

test('闰年 2 月 29 日合法，平年不合法', () => {
  assert.deepEqual(parseDateInput('2024-02-29'), {year: 2024, month: 2, day: 29});
  assert.equal(parseDateInput('2026-02-29'), null);
  assert.equal(parseDateInput('20260229'), null);
});

test('拒绝越界与无法顺延的日期', () => {
  ['2026-04-31', '20261301', '2026-0101', '202601', '20260101x', 'abc', '2026-1'].forEach(value => {
    assert.equal(parseDateInput(value), null, value);
  });
});

test('空值表示未填写', () => {
  assert.equal(parseDateInput(''), '');
  assert.equal(parseDateInput('   '), '');
  assert.equal(parseDateInput(undefined), '');
});
