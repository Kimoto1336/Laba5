'use strict';

// Демонстрационные тексты слайдера: реальные отзывы в исходных приложениях отсутствуют.
const reviews = [
  { text: '«Пришла без опыта, а теперь с удовольствием жду каждое занятие. Особенно нравится поддержка педагога и атмосфера в группе.»', name: 'Анна', course: 'Аргентинское танго', initials: 'А' },
  { text: '«Латина помогает зарядиться энергией. На занятиях можно учиться в своём темпе и постепенно чувствовать музыку.»', name: 'Мария', course: 'Латина', initials: 'М' },
  { text: '«Давно хотел попробовать бальные танцы. Плавность и точность движений во фокстроте оказались невероятно интересными.»', name: 'Илья', course: 'Фокстрот', initials: 'И' }
];

document.addEventListener('DOMContentLoaded', () => {
  const text = document.querySelector('[data-review-text]');
  const name = document.querySelector('[data-review-name]');
  const course = document.querySelector('[data-review-course]');
  const initials = document.querySelector('[data-review-initials]');
  const dots = [...document.querySelectorAll('[data-review-dot]')];
  if (!text || !name || !course || !initials || dots.length === 0) return;

  let activeIndex = 0;
  const showReview = (index) => {
    activeIndex = (index + reviews.length) % reviews.length;
    const review = reviews[activeIndex];
    text.textContent = review.text;
    name.textContent = review.name;
    course.textContent = review.course;
    initials.textContent = review.initials;
    dots.forEach((dot, dotIndex) => {
      const active = dotIndex === activeIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-pressed', String(active));
    });
  };
  document.querySelector('[data-review-prev]')?.addEventListener('click', () => showReview(activeIndex - 1));
  document.querySelector('[data-review-next]')?.addEventListener('click', () => showReview(activeIndex + 1));
  dots.forEach((dot, index) => dot.addEventListener('click', () => showReview(index)));
  showReview(0);
});
