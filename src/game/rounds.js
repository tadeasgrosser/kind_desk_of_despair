import { QUALIFIER_ROUND_COUNT } from './constants.js'

export const ROUNDS = [
  {
    id: 'round-1',
    topic: 'int / float · division',
    image: './rounds/round-1.jpg',
    zones: [{ x: 0.3065, y: 0.1625, w: 0.077, h: 0.2067, label: 'b = 0' }],
    explanation:
      'b is set to 0 and then used as the divisor in a / b. Division by zero is not allowed for ints or floats, so Python crashes with ZeroDivisionError: division by zero.',
    fix: 'Give b a non-zero value (e.g. b = 4), or guard the division with if b != 0:.',
  },
  {
    id: 'round-2',
    topic: 'str / variables · NameError',
    image: './rounds/round-2.jpg',
    zones: [
      { x: 0.533, y: 0.535, w: 0.0565, h: 0.1383, label: 'c' },
      { x: 0.131, y: 0.2208, w: 0.0465, h: 0.125, label: 'b' },
    ],
    explanation:
      'obsah = a * c uses the name c, but only a and b were ever created. Python has no variable c, so it raises NameError: name \'c\' is not defined.',
    fix: 'Use the variable that exists: obsah = a * b.',
  },
  {
    id: 'round-3',
    topic: 'for loop · indentation',
    image: './rounds/round-3.jpg',
    zones: [{ x: 0.027, y: 0.635, w: 0.135, h: 0.08, label: 'print(i)' }],
    explanation:
      'print(i) is not indented, so it is not inside the for loop. Python expects an indented block after the colon and raises IndentationError: expected an indented block.',
    fix: 'Indent the loop body: for i in range(1, 6): then 4 spaces, then print(i).',
  },
  {
    id: 'round-4',
    topic: 'lists · average',
    image: './rounds/round-4.jpg',
    zones: [{ x: 0.7001, y: 0.4667, w: 0.07, h: 0.1616, label: '/ 2' }],
    explanation:
      'sum(znamky) / 2 divides by the fixed number 2, but the list has 3 grades. The "average" is wrong for any list whose length is not 2.',
    fix: 'Divide by how many grades there are: sum(znamky) / len(znamky).',
  },
  {
    id: 'round-5',
    topic: 'if / elif / else · logic',
    image: './rounds/round-5.jpg',
    zones: [{ x: 0.354, y: 0.8667, w: 0.031, h: 0.0591, label: 'elif cislo > 0' }],
    explanation:
      'The last branch repeats cislo > 0, which was already handled by the first if. The number 0 matches none of the branches, so nothing is printed for it.',
    fix: 'Make the last branch else: (it catches everything left), or elif cislo == 0:.',
  },
  {
    id: 'round-6',
    topic: 'if · comparison',
    image: './rounds/round-6.jpg',
    zones: [{ x: 0.4275, y: 0.5483, w: 0.0255, h: 0.0575, label: '180' }],
    explanation:
      'vek >= 180 treats you as an adult only from age 180. Adulthood starts at 18, so the comparison value is wrong. (The if line is also missing its colon.)',
    fix: 'if vek >= 18: (with the colon at the end).',
  },
  {
    id: 'round-7',
    topic: 'while loop · infinite loop',
    image: './rounds/round-7.jpg',
    zones: [{ x: 0.596, y: 0.4567, w: 0.2935, h: 0.3041, label: 'while cislo <= 5' }],
    explanation:
      'The loop only prints cislo and never increases it, so the condition cislo <= 5 stays true forever — an infinite loop that never ends.',
    fix: 'Add cislo += 1 as the last line inside the loop body.',
  },
  {
    id: 'round-8',
    topic: 'float · operator precedence',
    image: './rounds/round-8.jpg',
    zones: [{ x: 0.3445, y: 0.465, w: 0.4125, h: 0.28, label: 'a + b / 2' }],
    explanation:
      'a + b / 2 is evaluated as a + (b / 2) because / binds tighter than +. For a = 10 and b = 20 that gives 20.0, not the average 15.0.',
    fix: 'Use parentheses: prumer = (a + b) / 2.',
  },
]

export const PLACEHOLDER_ROUND = {
  id: 'placeholder',
  topic: 'any topic',
  image: './rounds/placeholder.svg',
  zones: [{ x: 0.3, y: 0.42, w: 0.4, h: 0.16, label: 'example bug zone' }],
  explanation: 'This is the placeholder round used while you prepare real screenshots.',
  fix: 'Swap this entry in src/game/rounds.js with your own image and zones.',
}

export function getQualifierRounds(count = QUALIFIER_ROUND_COUNT) {
  return ROUNDS.slice(0, count)
}

export function getRoundById(id) {
  return ROUNDS.find((r) => r.id === id) || PLACEHOLDER_ROUND
}

export function zonesToRect(zones) {
  if (!zones || zones.length === 0) return null
  const x0 = Math.min(...zones.map((z) => z.x))
  const y0 = Math.min(...zones.map((z) => z.y))
  const x1 = Math.max(...zones.map((z) => z.x + z.w))
  const y1 = Math.max(...zones.map((z) => z.y + z.h))
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}
