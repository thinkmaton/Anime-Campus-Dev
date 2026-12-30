import assert from 'node:assert/strict'
import test from 'node:test'
import { campusDay, examCountdown } from '../src/world/examDisplay.ts'

const countdown = (iso) => examCountdown(campusDay(Date.parse(iso)))

test('高考屏按北京时间零点换日，开考当天保留 0 天', () => {
  assert.deepEqual(countdown('2027-06-06T15:59:59.999Z'), { year: 2027, days: 1 })
  assert.deepEqual(countdown('2027-06-06T16:00:00.000Z'), { year: 2027, days: 0 })
  assert.deepEqual(countdown('2027-06-07T23:59:59+08:00'), { year: 2027, days: 0 })
  assert.deepEqual(countdown('2027-06-08T00:00:00+08:00'), { year: 2028, days: 365 })
})

test('高考屏跨年和闰年按日历天数计，不受设备时区影响', () => {
  assert.deepEqual(countdown('2026-12-30T00:00:00+08:00'), { year: 2027, days: 159 })
  assert.deepEqual(countdown('2027-12-31T08:00:00-08:00'), { year: 2028, days: 158 })
  assert.deepEqual(countdown('2028-02-29T15:00:00Z'), { year: 2028, days: 99 })
  assert.deepEqual(countdown('2028-03-01T00:00:00+08:00'), { year: 2028, days: 98 })
})
