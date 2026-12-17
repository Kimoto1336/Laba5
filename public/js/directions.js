'use strict';

const tariffLabels = { beginner: 'начальный', basic: 'базовый', advanced: 'продвинутый' };
const formatMoney = new Intl.NumberFormat('ru-RU');

document.addEventListener('DOMContentLoaded', async () => {
  const form = document.querySelector('#price-calculator');
  if (!form) return;
  const directionField = document.querySelector('#calc-direction');
  const levelField = document.querySelector('#calc-level');
  const lessonsField = document.querySelector('#calc-lessons');
  const lessonsOutput = document.querySelector('#calc-lessons-output');
  const total = document.querySelector('#calc-total');
  const details = document.querySelector('#calc-details');
  let directions = [];

  const recalculate = async () => {
    const direction = directionField.value;
    const level = levelField.value;
    const lessons = Number(lessonsField.value);
    lessonsOutput.value = String(lessons);
    lessonsOutput.textContent = String(lessons);
    try {
      const response = await fetch('/api/calculate', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ direction, level, lessons })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Не удалось выполнить расчёт.');
      total.textContent = `${formatMoney.format(result.total)} ₽`;
      details.textContent = `${formatMoney.format(result.pricePerLesson)} ₽ × ${result.lessons} занятий · ${tariffLabels[level]} уровень`;
    } catch (error) {
      total.textContent = '—';
      details.textContent = error.message || 'Калькулятор временно недоступен.';
    }
  };

  try {
    const response = await fetch('/api/directions', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('Не удалось загрузить направления.');
    directions = await response.json();
    if (!Array.isArray(directions) || directions.length !== 4) throw new Error('Проверьте данные направлений.');
    form.addEventListener('input', recalculate);
    form.addEventListener('change', recalculate);
    await recalculate();
  } catch (error) {
    total.textContent = '—';
    details.textContent = error.message || 'Калькулятор временно недоступен.';
  }
});
