import { expect, test } from 'vitest'
import { formatMoney, parseMoney } from './money'

test.each([
  ['25', 'SGD', 2500],
  ['25.5', 'SGD', 2550],
  ['0.29', 'SGD', 29], // 0.29 * 100 is 28.999999999999996
  [' 1,234.56 ', 'SGD', 123456],
  ['2,500', 'JPY', 2500],
  ['1.234', 'KWD', 1234],
])('parses %s %s', (text, currency, expected) => expect(parseMoney(text, currency)).toBe(expected))

test.each([
  ['', 'SGD'],
  ['abc', 'SGD'],
  ['-5', 'SGD'],
  ['1e3', 'SGD'],
  ['1,50', 'SGD'],
  ['1.', 'SGD'],
  ['.5', 'SGD'],
  ['1.234', 'SGD'],
  ['1.5', 'JPY'],
])('refuses "%s" %s', (text, currency) => expect(parseMoney(text, currency)).toBeNull())

test('formats with the decimals of the currency', () => {
  expect(formatMoney(123456, 'SGD')).toBe('SGD 1,234.56')
  expect(formatMoney(2500, 'JPY')).toBe('JPY 2,500')
})
