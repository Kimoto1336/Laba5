'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const directions = require('../data/directions.json');
const { calculateSubscriptionCost } = require('../server/calculator');

test('пример из приложения: Латина, базовый уровень, 8 занятий = 5600 рублей', () => {
  assert.deepEqual(calculateSubscriptionCost(directions, 'latina', 'basic', 8), { pricePerLesson: 700, lessons: 8, total: 5600 });
});

test('разрешает минимальные и максимальные 6 и 14 занятий', () => {
  assert.equal(calculateSubscriptionCost(directions, 'tango', 'beginner', 6).total, 4800);
  assert.equal(calculateSubscriptionCost(directions, 'tango', 'beginner', 14).total, 11200);
});

test('отклоняет количество занятий вне диапазона и неизвестный уровень', () => {
  assert.throws(() => calculateSubscriptionCost(directions, 'latina', 'basic', 5));
  assert.throws(() => calculateSubscriptionCost(directions, 'latina', 'basic', 15));
  assert.throws(() => calculateSubscriptionCost(directions, 'latina', 'expert', 8));
});
