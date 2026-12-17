'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateApplication } = require('../server/validation');

const validApplication = {
  fullName: 'Иванов Иван Иванович',
  phone: '+7(999)-123-45-67',
  email: 'ivan@example.com',
  direction: 'tango',
  consent: true
};

test('принимает корректную заявку', () => {
  const result = validateApplication(validApplication);
  assert.deepEqual(result.errors, {});
  assert.equal(result.values.direction, 'tango');
});

test('отклоняет ФИО с латинскими буквами', () => {
  assert.ok(validateApplication({ ...validApplication, fullName: 'Ivan Ivanov' }).errors.fullName);
});

test('отклоняет телефон, который не соответствует формату задания', () => {
  assert.ok(validateApplication({ ...validApplication, phone: '+7 999 123-45-67' }).errors.phone);
});

test('проверяет формат email и допустимый список направлений', () => {
  const result = validateApplication({ ...validApplication, email: 'непочта', direction: 'salsa' });
  assert.ok(result.errors.email);
  assert.ok(result.errors.direction);
});

test('требует согласие на обработку персональных данных', () => {
  assert.ok(validateApplication({ ...validApplication, consent: false }).errors.consent);
});

test('отклоняет пустые данные и массив вместо заявки', () => {
  const empty = validateApplication({});
  assert.equal(empty.values, null);
  for (const key of ['fullName', 'phone', 'email', 'direction', 'consent']) assert.ok(empty.errors[key]);
  assert.ok(validateApplication([validApplication]).errors.form);
});

test('нормализует пробелы в ФИО и приводит email к нижнему регистру', () => {
  const result = validateApplication({ ...validApplication, fullName: ' Иванов   Иван Иванович ', email: 'IVAN@EXAMPLE.COM ' });
  assert.equal(result.values.fullName, 'Иванов Иван Иванович');
  assert.equal(result.values.email, 'ivan@example.com');
});
