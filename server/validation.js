'use strict';

const patternName = /^[А-ЯЁа-яё]+(?:\s+[А-ЯЁа-яё]+)*$/u;
const patternPhone = /^\+7\(\d{3}\)-\d{3}-\d{2}-\d{2}$/u;
const patternEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u;
const allowedDirections = new Set(['tango', 'latina', 'foxtrot', 'viennese-waltz']);

/** Проверяет данные заявки на пробное занятие. */
function validateApplication(input) {
  const errors = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { values: null, errors: { form: 'Переданы некорректные данные.' } };
  }

  const values = {
    fullName: typeof input.fullName === 'string' ? input.fullName.trim().replace(/\s+/gu, ' ') : '',
    phone: typeof input.phone === 'string' ? input.phone.trim() : '',
    email: typeof input.email === 'string' ? input.email.trim().toLowerCase() : '',
    direction: typeof input.direction === 'string' ? input.direction.trim() : '',
    consent: input.consent === true
  };

  if (!values.fullName) errors.fullName = 'Укажите фамилию, имя и отчество.';
  else if (values.fullName.length < 5 || values.fullName.length > 150 || !patternName.test(values.fullName)) {
    errors.fullName = 'Используйте только кириллицу и пробелы.';
  }

  if (!values.phone) errors.phone = 'Укажите номер телефона.';
  else if (!patternPhone.test(values.phone)) errors.phone = 'Формат: +7(XXX)-XXX-XX-XX.';

  if (!values.email) errors.email = 'Укажите адрес электронной почты.';
  else if (values.email.length > 254 || !patternEmail.test(values.email)) errors.email = 'Проверьте формат адреса электронной почты.';

  if (!values.direction) errors.direction = 'Выберите танцевальное направление.';
  else if (!allowedDirections.has(values.direction)) errors.direction = 'Выбрано неизвестное направление.';

  if (!values.consent) errors.consent = 'Необходимо согласие на обработку персональных данных.';

  return { values: Object.keys(errors).length === 0 ? values : null, errors };
}

module.exports = { validateApplication, allowedDirections };
