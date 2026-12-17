'use strict';

const phonePattern = /^\+7\(\d{3}\)-\d{3}-\d{2}-\d{2}$/u;
const namePattern = /^[А-ЯЁа-яё]+(?:\s+[А-ЯЁа-яё]+)*$/u;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u;

function formatRussianPhone(value) {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('7') || digits.startsWith('8')) digits = digits.slice(1);
  digits = digits.slice(0, 10);
  if (!digits) return '';
  let result = '+7(' + digits.slice(0, 3);
  if (digits.length >= 3) result += ')';
  if (digits.length > 3) result += '-' + digits.slice(3, 6);
  if (digits.length > 6) result += '-' + digits.slice(6, 8);
  if (digits.length > 8) result += '-' + digits.slice(8, 10);
  return result;
}

function showFieldError(field, message) {
  const errorNode = document.getElementById(`${field.id}-error`);
  field.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (errorNode) errorNode.textContent = message || '';
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('#booking-form');
  if (!form) return;
  const fields = {
    fullName: document.querySelector('#full-name'),
    phone: document.querySelector('#phone'),
    email: document.querySelector('#email'),
    direction: document.querySelector('#direction'),
    consent: document.querySelector('#consent')
  };
  const status = document.querySelector('#form-status');
  const submitButton = form.querySelector('button[type="submit"]');
  const submitText = form.querySelector('[data-submit-text]');

  const validate = () => {
    const errors = {};
    const fullName = fields.fullName.value.trim().replace(/\s+/gu, ' ');
    const phone = fields.phone.value.trim();
    const email = fields.email.value.trim();
    if (!fullName) errors.fullName = 'Укажите фамилию, имя и отчество.';
    else if (fullName.length < 5 || fullName.length > 150 || !namePattern.test(fullName)) errors.fullName = 'Используйте кириллицу и пробелы.';
    if (!phone) errors.phone = 'Укажите номер телефона.';
    else if (!phonePattern.test(phone)) errors.phone = 'Формат: +7(XXX)-XXX-XX-XX.';
    if (!email) errors.email = 'Укажите адрес электронной почты.';
    else if (email.length > 254 || !emailPattern.test(email)) errors.email = 'Проверьте формат электронной почты.';
    if (!fields.direction.value) errors.direction = 'Выберите танцевальное направление.';
    if (!fields.consent.checked) errors.consent = 'Необходимо согласие с политикой школы.';

    showFieldError(fields.fullName, errors.fullName);
    showFieldError(fields.phone, errors.phone);
    showFieldError(fields.email, errors.email);
    showFieldError(fields.direction, errors.direction);
    const consentError = document.querySelector('#consent-error');
    consentError.textContent = errors.consent || '';
    fields.consent.setAttribute('aria-invalid', errors.consent ? 'true' : 'false');
    return { errors, values: { fullName, phone, email: email.toLowerCase(), direction: fields.direction.value, consent: fields.consent.checked } };
  };

  fields.phone.addEventListener('input', () => {
    fields.phone.value = formatRussianPhone(fields.phone.value);
    if (fields.phone.value) showFieldError(fields.phone, '');
  });
  Object.values(fields).forEach((field) => {
    const eventName = field.type === 'checkbox' || field.tagName === 'SELECT' ? 'change' : 'input';
    field.addEventListener(eventName, () => {
      status.className = 'form-status';
      status.textContent = '';
      validate();
    });
  });

  const requestedDirection = new URLSearchParams(window.location.search).get('direction');
  if (requestedDirection && [...fields.direction.options].some((option) => option.value === requestedDirection)) {
    fields.direction.value = requestedDirection;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.className = 'form-status';
    status.textContent = '';
    const { errors, values } = validate();
    if (Object.keys(errors).length) {
      status.className = 'form-status is-visible is-error';
      status.textContent = 'Пожалуйста, исправьте отмеченные поля.';
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    submitButton.disabled = true;
    submitText.textContent = 'Отправка заявки…';
    try {
      const response = await fetch('/api/applications', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(values)
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.errors) {
          for (const [fieldName, message] of Object.entries(result.errors)) {
            if (fields[fieldName]) showFieldError(fields[fieldName], message);
          }
        }
        throw new Error(result.message || 'Не удалось отправить заявку.');
      }
      status.className = 'form-status is-visible is-success';
      status.textContent = `${result.message} Номер заявки: ${result.applicationId}.`;
      form.reset();
      Object.values(fields).forEach((field) => field.setAttribute('aria-invalid', 'false'));
      document.querySelectorAll('.field-error').forEach((node) => { node.textContent = ''; });
    } catch (error) {
      status.className = 'form-status is-visible is-error';
      status.textContent = error.message || 'Произошла ошибка при отправке.';
    } finally {
      submitButton.disabled = false;
      submitText.textContent = 'Записаться';
    }
  });
});
