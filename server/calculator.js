'use strict';

const levels = new Set(['beginner', 'basic', 'advanced']);
const MIN_LESSONS = 6;
const MAX_LESSONS = 14;

function calculateSubscriptionCost(directions, directionId, level, lessons) {
  const direction = directions.find((item) => item.id === directionId);
  const count = Number(lessons);
  if (!direction || !levels.has(level) || !Number.isInteger(count) || count < MIN_LESSONS || count > MAX_LESSONS) {
    throw new Error('Параметры расчёта не соответствуют условиям задания.');
  }
  const price = direction.prices[level];
  if (!Number.isFinite(price) || price <= 0) throw new Error('Для выбранного тарифа не задана цена.');
  return { pricePerLesson: price, lessons: count, total: price * count };
}

module.exports = { calculateSubscriptionCost, MIN_LESSONS, MAX_LESSONS };
