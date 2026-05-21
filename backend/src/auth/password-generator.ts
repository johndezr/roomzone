import { randomInt } from 'node:crypto';

// Alfabetos sin caracteres visualmente ambiguos (0/O, 1/l/I).
const LOWERCASE = 'abcdefghijkmnopqrstuvwxyz'; // sin l
const UPPERCASE = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin I, O
const DIGITS = '23456789'; // sin 0, 1
const SYMBOLS = '!@#$%&*?';

const PASSWORD_LENGTH = 12;

function pick(alphabet: string): string {
  return alphabet[randomInt(alphabet.length)];
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generatePassword(): string {
  // Garantizamos al menos un carácter de cada tipo y rellenamos hasta 12 con el alfabeto completo.
  const required = [
    pick(LOWERCASE),
    pick(UPPERCASE),
    pick(DIGITS),
    pick(SYMBOLS),
  ];
  const all = LOWERCASE + UPPERCASE + DIGITS + SYMBOLS;
  const rest = Array.from({ length: PASSWORD_LENGTH - required.length }, () =>
    pick(all),
  );
  return shuffle([...required, ...rest]).join('');
}
