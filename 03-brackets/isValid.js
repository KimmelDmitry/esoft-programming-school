const openingBrackets = new Set(['(', '[', '{']);
const matchingOpeningBracket = new Map([
  [')', '('],
  [']', '['],
  ['}', '{'],
]);

function isValid(sequence) {
  const stack = [];

  for (const bracket of sequence) {
    if (openingBrackets.has(bracket)) {
      stack.push(bracket);
      continue;
    }

    if (stack.length === 0 || stack.pop() !== matchingOpeningBracket.get(bracket)) {
      return false;
    }
  }

  return stack.length === 0;
}

module.exports = isValid;
