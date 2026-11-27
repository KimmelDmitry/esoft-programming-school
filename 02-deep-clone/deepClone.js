function deepClone(source) {
  const copies = new WeakMap();
  const pending = [];

  function getCopy(value) {
    if (value === null || typeof value !== 'object') {
      return value;
    }

    if (copies.has(value)) {
      return copies.get(value);
    }

    let copy;

    if (Array.isArray(value)) {
      copy = [];
    } else if (value instanceof Date || value instanceof RegExp) {
      // Копируем внутренние данные. Собственные свойства перенесём отдельно.
      copy = structuredClone(value);
    } else if (value instanceof Map) {
      copy = new Map();
    } else if (value instanceof Set) {
      copy = new Set();
    } else {
      copy = {};
    }

    // Запоминаем заготовку до обхода её содержимого, чтобы сохранить циклы.
    copies.set(value, copy);
    pending.push([value, copy]);
    return copy;
  }

  const result = getCopy(source);

  while (pending.length > 0) {
    const [original, copy] = pending.pop();

    if (copy instanceof Map) {
      for (const [key, value] of Map.prototype.entries.call(original)) {
        copy.set(getCopy(key), getCopy(value));
      }
    } else if (copy instanceof Set) {
      for (const value of Set.prototype.values.call(original)) {
        copy.add(getCopy(value));
      }
    }

    Object.setPrototypeOf(copy, Object.getPrototypeOf(original));

    for (const key of Reflect.ownKeys(original)) {
      const descriptor = Object.getOwnPropertyDescriptor(original, key);

      if (Object.hasOwn(descriptor, 'value')) {
        descriptor.value = getCopy(descriptor.value);
      }

      Object.defineProperty(copy, key, descriptor);
    }

    if (!Object.isExtensible(original)) {
      Object.preventExtensions(copy);
    }
  }

  return result;
}

module.exports = deepClone;
