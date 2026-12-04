// Routes a spoken question to the right advanced-maths topic. Separate from
// the command parser because these questions have a different shape: a
// command is about an EXPRESSION and what to do with it, whereas "is 91
// prime", "factor 360", "area of a circle with radius 3" name a topic and
// carry their own arguments. Trying to force both through one parser made
// the expression grammar swallow phrases it had no business touching.

import { type MathExpression, variablesOf } from "./expression";
import { parseSpoken } from "./parser";
import { applyNumberWords } from "./normalizer";
import { plain } from "./text-renderer";
import { describeNumber, formatInt, fromDecimal } from "./math-number";
import {
  type MathConstantName,
  MAXIMUM_COMPUTED_DIGITS,
  constantDisplayName,
  constantNamed,
  constantSpokenName,
} from "./constant-digits";
import {
  countDigits as countDigitsIn,
  digitsAt,
  expectedFirstPosition,
  findDigits,
  highlightedMatch,
} from "./digit-search";
import { type MathWorkload } from "./workload";
import {
  binomial,
  factorizationText,
  fibonacci,
  greatestCommonDivisor,
  integerReport,
  isPrime,
  leastCommonMultiple,
  modularInverse,
} from "./number-theory";
import {
  type Shape,
  pythagoras,
  shapeName,
  shapeSummary,
  triangleAnglesInDegrees,
  triangleArea,
  triangleFromSides,
  triangleKind,
  trianglePerimeter,
} from "./geometry";
import { TRIG_IDENTITIES, familyText, identityMatching, solveTrig } from "./trigonometry";
import { criticalPointLabel, criticalPointText, criticalPoints, limit, limitText, taylor } from "./calculus";
import { definite, integrateWithConstant } from "./symbolic-integral";
import { tr, trFormat } from "./copy";

// ---------------------------------------------------------------------------
// Topics

export type AdvancedTopic =
  | { kind: "integerReport"; value: number }
  | { kind: "primality"; value: number }
  | { kind: "factorize"; value: number }
  | { kind: "gcd"; a: number; b: number }
  | { kind: "lcm"; a: number; b: number }
  | { kind: "modularInverse"; value: number; modulus: number }
  | { kind: "fibonacci"; n: number }
  | { kind: "binomial"; n: number; k: number }
  | { kind: "symbolicIntegral"; expression: MathExpression; variable: string }
  | { kind: "definiteIntegral"; expression: MathExpression; variable: string; from: number; to: number }
  | { kind: "limit"; expression: MathExpression; variable: string; at: number }
  | { kind: "taylor"; expression: MathExpression; variable: string; order: number }
  | { kind: "criticalPoints"; expression: MathExpression; variable: string }
  | { kind: "trigSolve"; fn: "sin" | "cos" | "tan"; value: number }
  | { kind: "trigIdentity"; query: string }
  /** "where does 11 first appear in pi" */
  | { kind: "digitSearch"; pattern: string; constant: MathConstantName; occurrence: number }
  /** "how many times does 42 appear in pi" */
  | { kind: "digitCount"; pattern: string; constant: MathConstantName }
  /** "what are digits 100 to 110 of pi" */
  | { kind: "digitsAt"; constant: MathConstantName; from: number; to: number }
  | { kind: "shapeArea"; shape: Shape }
  | { kind: "triangleFromSides"; a: number; b: number; c: number }
  | { kind: "pythagoras"; a: number | null; b: number | null; c: number | null };

export type AdvancedAnswer = {
  headline: string;
  detail: string;
  /** Extra rows for the answer view, and for a longer readback. */
  fields: [string, string][];
  /**
   * Set when this answer is only as good as the fast expansion allowed, and
   * a deeper opted-in run would do better. The router itself never starts
   * one: it is pure and synchronous, and the wait is a decision belonging to
   * the caller.
   */
  unresolvedWorkload: MathWorkload | null;
};

// ---------------------------------------------------------------------------
// Parsing

/**
 * null when the utterance is not an advanced-maths question, so the caller
 * can fall through to the ordinary expression path.
 */
export function parseAdvanced(utterance: string): AdvancedTopic | null {
  const text = applyNumberWords(utterance.toLowerCase()).replace(/^[ .,!?]+|[ .,!?]+$/g, "");

  // Constants first: "the first 11 in pi" contains digits and the word "in",
  // which the geometry and number-theory matchers would both take a swing at.
  const constantTopic = parseConstantDigits(text);
  if (constantTopic) return constantTopic;
  const numberTopic = parseNumberTheory(text);
  if (numberTopic) return numberTopic;
  const calculusTopic = parseCalculus(text, utterance);
  if (calculusTopic) return calculusTopic;
  const trigTopic = parseTrigonometry(text);
  if (trigTopic) return trigTopic;
  return parseGeometry(text);
}

// Constant digits ------------------------------------------------------------

function parseConstantDigits(text: string): AdvancedTopic | null {
  // Must name a constant AND talk about its expansion, or "area of a circle"
  // (which contains pi implicitly) would land here.
  const constant = constantNamed(text);
  if (!constant) return null;
  const mentionsDigits =
    text.includes("digit") ||
    text.includes("appear") ||
    text.includes("occur") ||
    text.includes("within") ||
    text.includes("inside") ||
    text.includes("expansion") ||
    text.includes("decimal place") ||
    text.includes("position") ||
    text.includes("show up") ||
    text.includes("found in");
  if (!mentionsDigits) return null;

  const numbers = allInts(text);

  // "digits 100 to 110 of pi"
  if (
    text.includes("digit") &&
    text.includes(" to ") &&
    numbers.length >= 2 &&
    !text.includes("appear") &&
    !text.includes("occur")
  ) {
    const sorted = [numbers[0]!, numbers[1]!].sort((a, b) => a - b);
    return { kind: "digitsAt", constant, from: sorted[0]!, to: sorted[1]! };
  }

  // "how many times does 42 appear"
  if (text.includes("how many") || text.includes("count")) {
    const pattern = numbers[0];
    if (pattern === undefined) return null;
    return { kind: "digitCount", pattern: String(pattern), constant };
  }

  const pattern = numbers[0];
  if (pattern === undefined) return null;
  // "the third time 11 appears"
  const occurrence = ordinalIn(text) ?? 1;
  return { kind: "digitSearch", pattern: String(pattern), constant, occurrence };
}

/**
 * "3rd", not "3th". Cheap to get right and jarring to get wrong on a line
 * someone reads aloud.
 */
export function ordinalWord(value: number): string {
  switch (value) {
    case 1:
      return tr("first");
    case 2:
      return tr("second");
    case 3:
      return tr("third");
    default:
      break;
  }
  const mod100 = value % 100;
  const mod10 = value % 10;
  if (mod100 === 11 || mod100 === 12 || mod100 === 13) return trFormat("{0}th", value);
  if (mod10 === 1) return trFormat("{0}st", value);
  if (mod10 === 2) return trFormat("{0}nd", value);
  if (mod10 === 3) return trFormat("{0}rd", value);
  return trFormat("{0}th", value);
}

function ordinalIn(text: string): number | null {
  const words: [string, number][] = [
    ["first", 1],
    ["second", 2],
    ["third", 3],
    ["fourth", 4],
    ["fifth", 5],
    ["sixth", 6],
    ["seventh", 7],
    ["eighth", 8],
    ["ninth", 9],
    ["tenth", 10],
  ];
  for (const [word, value] of words) {
    if (text.includes(word)) return value;
  }
  return null;
}

// Number theory --------------------------------------------------------------

function parseNumberTheory(text: string): AdvancedTopic | null {
  if (text.includes("prime") && !text.includes("factor")) {
    const value = firstInt(text);
    if (value !== null) return { kind: "primality", value };
  }
  if (text.includes("factor")) {
    const value = firstInt(text);
    if (value !== null) return { kind: "factorize", value };
  }
  if (text.includes("gcd") || text.includes("greatest common") || text.includes("highest common")) {
    const values = allInts(text);
    if (values.length >= 2) return { kind: "gcd", a: values[0]!, b: values[1]! };
  }
  if (
    text.includes("lcm") ||
    text.includes("lowest common multiple") ||
    text.includes("least common multiple")
  ) {
    const values = allInts(text);
    if (values.length >= 2) return { kind: "lcm", a: values[0]!, b: values[1]! };
  }
  if (text.includes("inverse") && text.includes("mod")) {
    const values = allInts(text);
    if (values.length >= 2) return { kind: "modularInverse", value: values[0]!, modulus: values[1]! };
  }
  if (text.includes("fibonacci")) {
    const value = firstInt(text);
    if (value !== null) return { kind: "fibonacci", n: value };
  }
  if (text.includes("choose") || text.includes("binomial") || text.includes("combinations")) {
    const values = allInts(text);
    if (values.length >= 2) return { kind: "binomial", n: values[0]!, k: values[1]! };
  }
  if (text.includes("tell me about") || text.includes("facts about")) {
    const value = firstInt(text);
    if (value !== null) return { kind: "integerReport", value };
  }
  return null;
}

// Calculus -------------------------------------------------------------------

function parseCalculus(text: string, original: string): AdvancedTopic | null {
  if (text.includes("integral") || text.includes("integrate") || text.includes("antiderivative")) {
    const expression = expressionTail(original, ["integral of", "integrate", "antiderivative of", "integral"]);
    if (!expression) return null;
    const variable = variablesOf(expression)[0] ?? "x";
    const bounds = boundsIn(text);
    if (bounds) {
      return { kind: "definiteIntegral", expression, variable, from: bounds[0], to: bounds[1] };
    }
    return { kind: "symbolicIntegral", expression, variable };
  }

  if (text.includes("limit")) {
    const expression = expressionTail(original, ["limit of", "the limit of", "limit"]);
    if (!expression) return null;
    // "as x approaches 0"
    const point = firstDoubleAfter(["approaches", "approaching", "tends to", "goes to"], text) ?? 0;
    return { kind: "limit", expression, variable: variablesOf(expression)[0] ?? "x", at: point };
  }

  if (text.includes("taylor") || text.includes("maclaurin") || text.includes("series")) {
    const expression = expressionTail(original, [
      "series of",
      "series for",
      "expansion of",
      "taylor",
      "maclaurin",
    ]);
    if (!expression) return null;
    const orderValue = firstDoubleAfter(["order", "to order", "terms"], text);
    const order = orderValue !== null ? Math.trunc(orderValue) : 5;
    return { kind: "taylor", expression, variable: variablesOf(expression)[0] ?? "x", order };
  }

  if (
    text.includes("critical point") ||
    text.includes("turning point") ||
    text.includes("maximum") ||
    text.includes("minimum") ||
    text.includes("extrema")
  ) {
    const expression = expressionTail(original, [
      "critical points of",
      "turning points of",
      "extrema of",
      "maximum of",
      "minimum of",
      "of",
    ]);
    if (!expression) return null;
    return { kind: "criticalPoints", expression, variable: variablesOf(expression)[0] ?? "x" };
  }
  return null;
}

// Trigonometry ---------------------------------------------------------------

function parseTrigonometry(text: string): AdvancedTopic | null {
  if (text.includes("identity") || text.includes("law of")) {
    return { kind: "trigIdentity", query: text };
  }
  // "solve sin x = 0.5"
  for (const name of ["sin", "cos", "tan"] as const) {
    if (!text.includes(name)) continue;
    if (!text.includes("=") && !text.includes("equals")) continue;
    const value = lastDouble(text);
    if (value === null) continue;
    return { kind: "trigSolve", fn: name, value };
  }
  return null;
}

// Geometry -------------------------------------------------------------------

function parseGeometry(text: string): AdvancedTopic | null {
  const numbers = allDoubles(text);

  if (text.includes("pythagoras") || text.includes("hypotenuse")) {
    if (numbers.length < 2) return null;
    return text.includes("hypotenuse") && text.includes("find")
      ? { kind: "pythagoras", a: numbers[0]!, b: numbers[1]!, c: null }
      : { kind: "pythagoras", a: numbers[0]!, b: null, c: numbers[1]! };
  }
  if (text.includes("triangle") && numbers.length >= 3 && text.includes("side")) {
    return { kind: "triangleFromSides", a: numbers[0]!, b: numbers[1]!, c: numbers[2]! };
  }

  // Shapes, longest name first so "rectangular prism" is not read as
  // "rectangle".
  const shapes: [string, (values: number[]) => Shape | null][] = [
    [
      "rectangular prism",
      (values) =>
        values.length >= 3
          ? { kind: "rectangularPrism", length: values[0]!, width: values[1]!, height: values[2]! }
          : null,
    ],
    ["sphere", (values) => (values.length >= 1 ? { kind: "sphere", radius: values[0]! } : null)],
    [
      "cylinder",
      (values) => (values.length >= 2 ? { kind: "cylinder", radius: values[0]!, height: values[1]! } : null),
    ],
    ["cone", (values) => (values.length >= 2 ? { kind: "cone", radius: values[0]!, height: values[1]! } : null)],
    ["cube", (values) => (values.length >= 1 ? { kind: "cube", side: values[0]! } : null)],
    ["circle", (values) => (values.length >= 1 ? { kind: "circle", radius: values[0]! } : null)],
    [
      "rectangle",
      (values) => (values.length >= 2 ? { kind: "rectangle", width: values[0]!, height: values[1]! } : null),
    ],
    ["square", (values) => (values.length >= 1 ? { kind: "square", side: values[0]! } : null)],
    [
      "trapezoid",
      (values) =>
        values.length >= 3 ? { kind: "trapezoid", a: values[0]!, b: values[1]!, height: values[2]! } : null,
    ],
    ["ellipse", (values) => (values.length >= 2 ? { kind: "ellipse", a: values[0]!, b: values[1]! } : null)],
  ];
  const wantsMeasurement =
    text.includes("area") ||
    text.includes("volume") ||
    text.includes("perimeter") ||
    text.includes("circumference") ||
    text.includes("surface");
  if (!wantsMeasurement) return null;
  for (const [name, build] of shapes) {
    if (!text.includes(name)) continue;
    const shape = build(numbers);
    if (shape) return { kind: "shapeArea", shape };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Answering

export function answerAdvanced(topic: AdvancedTopic): AdvancedAnswer {
  switch (topic.kind) {
    case "integerReport": {
      const report = integerReport(topic.value);
      const yes = tr("yes");
      const fields: [string, string][] = [
        [tr("Prime"), report.isPrime ? yes : tr("no")],
        [tr("Factorisation"), factorizationText(report)],
        [tr("Divisors"), String(report.divisorCount)],
        [tr("Divisor sum"), String(report.divisorSum)],
        [tr("Totient"), String(report.totient)],
        [tr("Digit sum"), String(report.digitSum)],
        [tr("Digital root"), String(report.digitalRoot)],
      ];
      if (report.isPerfect) fields.push([tr("Perfect"), yes]);
      return answer(
        `${topic.value} = ${factorizationText(report)}`,
        report.isPrime
          ? trFormat("{0} is prime, with {1} divisors summing to {2}.", topic.value, report.divisorCount, report.divisorSum)
          : trFormat("{0} is composite, with {1} divisors summing to {2}.", topic.value, report.divisorCount, report.divisorSum),
        fields,
      );
    }

    case "primality": {
      const prime = isPrime(topic.value);
      const report = prime ? "" : factorizationText(integerReport(topic.value));
      return answer(
        trFormat(prime ? "{0} is prime" : "{0} is not prime", topic.value),
        prime
          ? trFormat("{0} has no divisors other than 1 and itself.", topic.value)
          : `${topic.value} = ${report}.`,
      );
    }

    case "factorize": {
      const report = integerReport(topic.value);
      return answer(
        `${topic.value} = ${factorizationText(report)}`,
        trFormat("{0} factors into {1}.", topic.value, factorizationText(report)),
      );
    }

    case "gcd": {
      const gcd = greatestCommonDivisor(topic.a, topic.b);
      return answer(
        `gcd(${topic.a}, ${topic.b}) = ${gcd}`,
        trFormat("The greatest common divisor of {0} and {1} is {2}.", topic.a, topic.b, gcd),
      );
    }

    case "lcm": {
      const lcm = leastCommonMultiple(topic.a, topic.b);
      return answer(
        `lcm(${topic.a}, ${topic.b}) = ${lcm}`,
        trFormat("The least common multiple of {0} and {1} is {2}.", topic.a, topic.b, lcm),
      );
    }

    case "modularInverse": {
      const inverse = modularInverse(topic.value, topic.modulus);
      if (inverse === null) {
        return answer(
          tr("No inverse"),
          trFormat("{0} and {1} share a factor, so no modular inverse exists.", topic.value, topic.modulus),
        );
      }
      return answer(
        `${topic.value}⁻¹ ≡ ${inverse} (mod ${topic.modulus})`,
        `${topic.value} × ${inverse} ≡ 1 (mod ${topic.modulus}).`,
      );
    }

    case "fibonacci": {
      const value = fibonacci(topic.n);
      if (value === null) {
        return answer(tr("Too large"), trFormat("F({0}) does not fit in an exact integer.", topic.n));
      }
      return answer(`F(${topic.n}) = ${value}`, trFormat("The {0}th Fibonacci number is {1}.", topic.n, value));
    }

    case "binomial": {
      const value = binomial(topic.n, topic.k);
      if (value === null) {
        return answer(tr("Undefined"), trFormat("{0} choose {1} is not defined.", topic.n, topic.k));
      }
      return answer(
        `C(${topic.n}, ${topic.k}) = ${value}`,
        trFormat("There are {0} ways to choose {1} from {2}.", value, topic.k, topic.n),
      );
    }

    case "symbolicIntegral": {
      const antiderivative = integrateWithConstant(topic.expression, topic.variable);
      if (!antiderivative) {
        return answer(
          tr("No closed form"),
          tr(
            "This has no elementary antiderivative that this build can find. " +
              "Ask for a definite integral and it will be computed numerically.",
          ),
        );
      }
      return answer(
        `∫ = ${plain(antiderivative)}`,
        `∫ ${plain(topic.expression)} d${topic.variable} = ${plain(antiderivative)}`,
      );
    }

    case "definiteIntegral": {
      const result = definite(topic.expression, topic.variable, topic.from, topic.to);
      switch (result.kind) {
        case "exact":
          return answer(
            `∫ = ${describeNumber(result.value)}`,
            trFormat(
              "Using F = {0}, the definite integral is {1}.",
              plain(result.antiderivative),
              describeNumber(result.value),
            ),
          );
        case "numeric":
          return answer(
            `∫ ≈ ${describeNumber(fromDecimal(result.value))}`,
            tr("No closed form was found, so this was integrated numerically."),
          );
        case "failed":
          return answer(tr("Could not integrate"), result.reason);
      }
      break;
    }

    case "limit": {
      const result = limit(topic.expression, topic.variable, topic.at);
      // The arrows go in as values: the sentence around them is what translates.
      let detail = trFormat(
        "As {0}, {1}.",
        `${topic.variable} → ${format(topic.at)}`,
        `${plain(topic.expression)} → ${limitText(result)}`,
      );
      if (result.kind === "doesNotExist") {
        detail = trFormat(
          "The one-sided limits disagree ({0} from the left, {1} from the right), so the limit does not exist.",
          format(result.left ?? 0),
          format(result.right ?? 0),
        );
      }
      return answer(trFormat("limit = {0}", limitText(result)), detail);
    }

    case "taylor": {
      const series = taylor(topic.expression, topic.variable, topic.order);
      if (!series) {
        return answer(tr("No series"), tr("Could not expand that about 0."));
      }
      return answer(
        plain(series),
        trFormat("{0} to order {1}.", `${plain(topic.expression)} ≈ ${plain(series)}`, topic.order),
      );
    }

    case "criticalPoints": {
      const points = criticalPoints(topic.expression, topic.variable);
      if (points.length === 0) {
        return answer(tr("No critical points"), tr("The derivative never vanishes in the search window."));
      }
      return answer(
        points
          .slice(0, 2)
          .map(criticalPointText)
          .join(", "),
        points.map(criticalPointText).join("; "),
        points.map((point) => [criticalPointLabel(point.kind), `(${format(point.x)}, ${format(point.y)})`]),
      );
    }

    case "trigSolve": {
      const solution = solveTrig(topic.fn, topic.value);
      switch (solution.kind) {
        case "none":
          return answer(tr("No solution"), trFormat("{0} never reaches {1}.", topic.fn, format(topic.value)));
        case "all":
          return answer(tr("True for every angle"), tr("Any value works."));
        case "families": {
          const text = solution.families.map(familyText).join(",  ");
          return answer(
            `x = ${text}`,
            trFormat("{0} x = {1} for x = {2}, where n is any integer.", topic.fn, format(topic.value), text),
            solution.families.map((family, index) => [trFormat("Family {0}", index + 1), familyText(family)]),
          );
        }
      }
      break;
    }

    case "trigIdentity": {
      const identity = identityMatching(topic.query);
      if (!identity) {
        return answer(
          tr("Not in the sheet"),
          trFormat("Known identities: {0}", TRIG_IDENTITIES.map((entry) => tr(entry.name)).join(", ")),
        );
      }
      return answer(identity.plain, `${tr(identity.name)}: ${identity.plain}`);
    }

    case "digitSearch": {
      const outcome = findDigits(topic.pattern, topic.constant, topic.occurrence);
      switch (outcome.kind) {
        case "invalidPattern":
          return answer(tr("Cannot search"), outcome.reason);
        case "notFound": {
          // "Not in pi" and "not in the first 10,000 digits of pi" are very
          // different claims, and only the second one is true.
          let detail = trFormat(
            "{0} does not appear in the first {1} digits of {2}.",
            topic.pattern,
            formatInt(outcome.searchedDigits),
            constantSpokenName(topic.constant),
          );
          const expected = expectedFirstPosition(topic.pattern.length);
          if (expected !== null && expected > outcome.searchedDigits) {
            const expectation = [8, 11, 18].includes(topic.pattern.length)
              ? "An {0}-digit run turns up around the {1}th place on average, so this needs a deeper expansion."
              : "A {0}-digit run turns up around the {1}th place on average, so this needs a deeper expansion.";
            detail = `${detail} ${trFormat(expectation, topic.pattern.length, formatInt(expected))}`;
          }
          return {
            headline: trFormat("Not in the first {0} digits", formatInt(outcome.searchedDigits)),
            detail,
            fields: [],
            unresolvedWorkload: {
              kind: "digitSearch",
              constant: topic.constant,
              pattern: topic.pattern,
              occurrence: topic.occurrence,
            },
          };
        }
        case "found": {
          const match = outcome.match;
          const places =
            match.start === match.end
              ? trFormat("place {0}", match.start)
              : trFormat("places {0}–{1}", match.start, match.end);
          return answer(
            `${constantDisplayName(topic.constant)}: ${places}`,
            trFormat(
              "The {0} appearance of {1} in {2} is at decimal {3}, in …{4}…",
              ordinalWord(topic.occurrence),
              topic.pattern,
              constantSpokenName(topic.constant),
              places,
              highlightedMatch(match),
            ),
            [
              [tr("Start"), String(match.start)],
              // Not tr(): the table's "End" would be the keyboard key's name.
              ["End", String(match.end)],
              [tr("Context"), highlightedMatch(match)],
            ],
          );
        }
      }
      break;
    }

    case "digitCount": {
      const counted = countDigitsIn(topic.pattern, topic.constant);
      const once = counted.occurrences === 1;
      return {
        headline: trFormat(once ? "{0} time" : "{0} times", counted.occurrences),
        detail: trFormat(
          once
            ? "{0} appears {1} time in the first {2} digits of {3}."
            : "{0} appears {1} times in the first {2} digits of {3}.",
          topic.pattern,
          counted.occurrences,
          formatInt(counted.searchedDigits),
          constantSpokenName(topic.constant),
        ),
        fields: [[tr("Searched"), trFormat("{0} digits", formatInt(counted.searchedDigits))]],
        unresolvedWorkload: { kind: "digitCount", constant: topic.constant, pattern: topic.pattern },
      };
    }

    case "digitsAt": {
      if (topic.to - topic.from >= 200) {
        return answer(tr("Too many digits"), tr("Ask for a span under 200 digits."));
      }
      const digits = digitsAt(topic.constant, topic.from, topic.to);
      if (!digits) {
        return {
          headline: tr("Out of range"),
          detail: trFormat("That is past the {0} digits computed on device.", formatInt(MAXIMUM_COMPUTED_DIGITS)),
          fields: [],
          unresolvedWorkload: { kind: "constantDigits", constant: topic.constant, count: topic.to },
        };
      }
      return answer(
        digits,
        trFormat(
          "Decimal places {0}–{1} of {2} are {3}.",
          topic.from,
          topic.to,
          constantSpokenName(topic.constant),
          digits,
        ),
        // Not tr(): the table's "Places" would be the Files app's (locations).
        [["Places", `${topic.from}–${topic.to}`]],
      );
    }

    case "shapeArea": {
      const parts = shapeSummary(topic.shape);
      if (parts.length === 0) {
        return answer(tr("Not enough measurements"), tr("That shape needs more values."));
      }
      return answer(
        parts.map(([label, value]) => `${label} ${format(value)}`).join(", "),
        trFormat(
          "For that {0}: {1}.",
          shapeName(topic.shape),
          parts.map(([label, value]) => `${label.toLowerCase()} ${format(value)}`).join(", "),
        ),
        parts.map(([label, value]) => [label, format(value)]),
      );
    }

    case "triangleFromSides": {
      const result = triangleFromSides(topic.a, topic.b, topic.c);
      switch (result.kind) {
        case "impossible":
          return answer(tr("No such triangle"), result.reason);
        case "one":
        case "two": {
          const triangle = result.kind === "one" ? result.triangle : result.first;
          const [angleA, angleB, angleC] = triangleAnglesInDegrees(triangle);
          return answer(
            trFormat("Area {0}, {1}", format(triangleArea(triangle)), triangleKind(triangle)),
            trFormat(
              "Angles {0}°, {1}°, {2}°; area {3}; perimeter {4}.",
              format(angleA),
              format(angleB),
              format(angleC),
              format(triangleArea(triangle)),
              format(trianglePerimeter(triangle)),
            ),
            [
              [tr("Angle A"), `${format(angleA)}°`],
              [tr("Angle B"), `${format(angleB)}°`],
              [tr("Angle C"), `${format(angleC)}°`],
              [tr("Area"), format(triangleArea(triangle))],
              [tr("Perimeter"), format(trianglePerimeter(triangle))],
              [tr("Type"), triangleKind(triangle)],
            ],
          );
        }
      }
      break;
    }

    case "pythagoras": {
      const missing = pythagoras(topic.a, topic.b, topic.c);
      if (missing === null) {
        return answer(
          tr("Cannot solve"),
          tr("Give two of the three sides, and a leg must be shorter than the hypotenuse."),
        );
      }
      return answer(format(missing), trFormat("The missing side is {0}.", format(missing)));
    }
  }
}

function answer(headline: string, detail: string, fields: [string, string][] = []): AdvancedAnswer {
  return { headline, detail, fields, unresolvedWorkload: null };
}

// ---------------------------------------------------------------------------
// Extraction helpers

export function firstInt(text: string): number | null {
  return allInts(text)[0] ?? null;
}

export function allInts(text: string): number[] {
  return (text.match(/-?\d+/g) ?? []).map(Number).filter(Number.isSafeInteger);
}

export function allDoubles(text: string): number[] {
  return (text.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).filter(Number.isFinite);
}

export function lastDouble(text: string): number | null {
  const values = allDoubles(text);
  return values.length > 0 ? values[values.length - 1]! : null;
}

function firstDoubleAfter(keywords: string[], text: string): number | null {
  for (const keyword of keywords) {
    const index = text.indexOf(keyword);
    if (index < 0) continue;
    const tail = text.slice(index + keyword.length);
    const value = allDoubles(tail)[0];
    if (value !== undefined) return value;
  }
  return null;
}

/** "from 0 to 5" */
export function boundsIn(text: string): [number, number] | null {
  const match = text.match(/from\s+(-?[0-9.]+)\s+to\s+(-?[0-9.]+)/);
  if (!match) return null;
  const lower = Number(match[1]);
  const upper = Number(match[2]);
  if (!Number.isFinite(lower) || !Number.isFinite(upper)) return null;
  return [lower, upper];
}

/** Take everything after the topic keyword and parse it as an expression. */
function expressionTail(original: string, keywords: string[]): MathExpression | null {
  const lowered = original.toLowerCase();
  for (const keyword of [...keywords].sort((a, b) => b.length - a.length)) {
    const index = lowered.indexOf(keyword);
    if (index < 0) continue;
    let tail = original.slice(index + keyword.length);
    // Drop trailing clauses that belong to the command, not the maths.
    for (const terminator of [" from ", " as ", " with respect to ", " to order ", " dx"]) {
      const cut = tail.toLowerCase().indexOf(terminator);
      if (cut >= 0) tail = tail.slice(0, cut);
    }
    const trimmed = tail.replace(/^[ .,?]+|[ .,?]+$/g, "");
    if (!trimmed) continue;
    try {
      return parseSpoken(trimmed);
    } catch {
      continue;
    }
  }
  return null;
}

function format(value: number): string {
  return describeNumber(fromDecimal(value));
}
