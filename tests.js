const assert = require('node:assert/strict');
const { test } = require('node:test');
const deepClone = require('./02-deep-clone/deepClone');
const isValid = require('./03-brackets/isValid');

test('deepClone копирует вложенные данные, даты и регулярные выражения', () => {
  const source = {
    items: [{ name: 'first' }],
    createdAt: new Date('2025-01-01T00:00:00Z'),
    pattern: /word/gi,
  };
  source.pattern.lastIndex = 3;
  const getMatch = () => {
    throw new Error('Геттер не должен выполняться при копировании');
  };
  Object.defineProperty(source.pattern, Symbol.match, { get: getMatch });

  const copy = deepClone(source);
  assert.deepEqual(copy, source);
  assert.notEqual(copy.createdAt, source.createdAt);
  assert.notEqual(copy.pattern, source.pattern);
  assert.equal(copy.pattern.lastIndex, 3);
  assert.equal(Object.getOwnPropertyDescriptor(copy.pattern, Symbol.match).get, getMatch);

  copy.items[0].name = 'changed';
  assert.equal(source.items[0].name, 'first');

  source.items.push({ name: 'second' });
  assert.equal(copy.items.length, 1);
});

test('deepClone сохраняет циклы и общие ссылки в объектах, Map и Set', () => {
  const item = { id: 1 };
  const source = { item, map: new Map(), set: new Set() };
  source.self = source;
  source.map.set(item, source.set);
  source.set.add(item);
  source.set.add(source.map);

  const copy = deepClone(source);
  assert.equal(copy.self, copy);
  assert.notEqual(copy.item, item);
  assert.notEqual(copy.map, source.map);
  assert.notEqual(copy.set, source.set);
  assert.equal(copy.map.get(copy.item), copy.set);
  assert.equal(copy.map.has(item), false);
  assert.equal(copy.set.has(copy.item), true);
  assert.equal(copy.set.has(copy.map), true);
});

test('deepClone сохраняет прототип, символьные ключи и свойства-функции', () => {
  class User {
    constructor(name) {
      this.name = name;
    }

    greet() {
      return `Привет, ${this.name}!`;
    }
  }

  const secret = Symbol('secret');
  const source = new User('Саша');
  source[secret] = { value: secret };
  source.getName = function () {
    return this.name;
  };
  const getHidden = () => {
    throw new Error('Геттер не должен выполняться при копировании');
  };
  Object.defineProperty(source, 'hidden', { get: getHidden });
  Object.freeze(source);

  const copy = deepClone(source);
  assert.equal(Object.getPrototypeOf(copy), User.prototype);
  assert.equal(copy.greet(), 'Привет, Саша!');
  assert.equal(copy.getName, source.getName);
  assert.equal(copy.getName(), 'Саша');
  assert.notEqual(copy[secret], source[secret]);
  assert.equal(copy[secret].value, secret);
  assert.equal(Object.getOwnPropertyDescriptor(copy, 'hidden').get, getHidden);
  assert.equal(Object.isFrozen(copy), true);
});

test('deepClone обрабатывает 10 000 уровней вложенности', () => {
  const source = {};
  let original = source;

  for (let level = 0; level < 10_000; level++) {
    original.next = {};
    original = original.next;
  }
  original.next = source;

  const copy = deepClone(source);
  let current = copy;

  for (let level = 0; level < 10_000; level++) {
    current = current.next;
  }

  assert.notEqual(current, original);
  assert.equal(current.next, copy);
});

test('isValid проверяет вложенность, порядок и пустую строку', () => {
  const examples = [
    ['', true],
    ['()', true],
    ['()[]{}', true],
    ['(]', false],
    ['([)]', false],
    ['{[]}', true],
    [']', false],
    ['(()', false],
  ];

  for (const [sequence, expected] of examples) {
    assert.equal(isValid(sequence), expected, JSON.stringify(sequence));
  }
});

test('isValid обрабатывает строки длиной 10 000 символов', () => {
  const opening = '('.repeat(5_000);

  assert.equal(isValid(opening + ')'.repeat(5_000)), true);
  assert.equal(isValid(opening + ')'.repeat(4_999) + ']'), false);
});
