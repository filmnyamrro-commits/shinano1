import { Difficulty, MathOperator, MathQuestion } from '../types/game';

const recentHistory: string[] = [];
const MAX_HISTORY = 30;

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildEquation(difficulty: Difficulty): {
  a: number;
  b: number;
  operator: MathOperator;
  correctAnswer: number;
} {
  if (difficulty === 'EASY') {
    const op: MathOperator = Math.random() < 0.5 ? '+' : '-';
    if (op === '+') {
      const a = randInt(1, 20);
      const b = randInt(1, 20);
      return { a, b, operator: '+', correctAnswer: a + b };
    } else {
      const a = randInt(2, 20);
      const b = randInt(1, a);
      return { a, b, operator: '-', correctAnswer: a - b };
    }
  }

  if (difficulty === 'MEDIUM') {
    const roll = Math.random();
    if (roll < 0.35) {
      const a = randInt(8, 100);
      const b = randInt(4, 100);
      return { a, b, operator: '+', correctAnswer: a + b };
    } else if (roll < 0.7) {
      const a = randInt(15, 100);
      const b = randInt(4, a - 1);
      return { a, b, operator: '-', correctAnswer: a - b };
    } else {
      // Multiplication with products within 1-100 range
      const a = randInt(2, 10);
      const b = randInt(2, 10);
      return { a, b, operator: '×', correctAnswer: a * b };
    }
  }

  // HARD
  const roll = Math.random();
  if (roll < 0.25) {
    const a = randInt(45, 320);
    const b = randInt(28, 240);
    return { a, b, operator: '+', correctAnswer: a + b };
  } else if (roll < 0.5) {
    const a = randInt(95, 420);
    const b = randInt(26, a - 12);
    return { a, b, operator: '-', correctAnswer: a - b };
  } else if (roll < 0.75) {
    const a = randInt(6, 18);
    const b = randInt(4, 14);
    return { a, b, operator: '×', correctAnswer: a * b };
  } else {
    const divisor = randInt(3, 15);
    const quotient = randInt(4, 18);
    const dividend = divisor * quotient;
    return { a: dividend, b: divisor, operator: '÷', correctAnswer: quotient };
  }
}

function generateDistractors(
  correct: number,
  a: number,
  b: number,
  operator: MathOperator,
  difficulty: Difficulty
): number[] {
  const candidates = new Set<number>();

  const tryAdd = (val: number) => {
    if (Number.isInteger(val) && val >= 0 && val !== correct) {
      candidates.add(val);
    }
  };

  // Plausible mental-math mistakes first
  if (operator === '+') {
    tryAdd(correct + 10);
    tryAdd(correct - 10);
    tryAdd(correct + 1);
    tryAdd(correct - 1);
    tryAdd(correct + 2);
    tryAdd(correct - 2);
  } else if (operator === '-') {
    tryAdd(correct + 10);
    tryAdd(correct - 10);
    tryAdd(correct + 1);
    tryAdd(correct - 1);
    tryAdd(correct + 2);
    tryAdd(a + b);
  } else if (operator === '×') {
    tryAdd(a * (b + 1));
    tryAdd(a * (b - 1));
    tryAdd((a + 1) * b);
    tryAdd((a - 1) * b);
    tryAdd(correct + 10);
    tryAdd(correct - 10);
  } else {
    tryAdd(correct + 1);
    tryAdd(correct - 1);
    tryAdd(correct + 2);
    tryAdd(correct - 2);
    tryAdd(correct + 3);
    tryAdd(b);
  }

  const candidateList = shuffle(Array.from(candidates));
  const chosen: number[] = [];

  for (const val of candidateList) {
    if (chosen.length >= 3) break;
    chosen.push(val);
  }

  const spread = difficulty === 'EASY' ? 5 : difficulty === 'MEDIUM' ? 12 : 20;
  let guard = 0;
  while (chosen.length < 3 && guard < 100) {
    guard++;
    const delta = randInt(1, spread) * (Math.random() < 0.5 ? 1 : -1);
    const fallback = correct + delta;
    if (fallback >= 0 && fallback !== correct && !chosen.includes(fallback)) {
      chosen.push(fallback);
    }
  }

  // Absolute safety fallback
  let step = 1;
  while (chosen.length < 3) {
    const val = correct + step;
    if (!chosen.includes(val) && val !== correct) {
      chosen.push(val);
    }
    step++;
  }

  return chosen;
}

export function generateMathQuestion(difficulty: Difficulty): MathQuestion {
  let eq = buildEquation(difficulty);
  let signature = `${eq.a}${eq.operator}${eq.b}`;

  // Avoid repeating recent questions
  let attempts = 0;
  while (recentHistory.includes(signature) && attempts < 20) {
    eq = buildEquation(difficulty);
    signature = `${eq.a}${eq.operator}${eq.b}`;
    attempts++;
  }

  recentHistory.push(signature);
  if (recentHistory.length > MAX_HISTORY) {
    recentHistory.shift();
  }

  const distractors = generateDistractors(
    eq.correctAnswer,
    eq.a,
    eq.b,
    eq.operator,
    difficulty
  );

  const choices = shuffle([eq.correctAnswer, ...distractors]);

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    a: eq.a,
    b: eq.b,
    operator: eq.operator,
    prompt: `${eq.a} ${eq.operator} ${eq.b} = ?`,
    correctAnswer: eq.correctAnswer,
    choices,
  };
}

export function clearQuestionHistory(): void {
  recentHistory.length = 0;
}
