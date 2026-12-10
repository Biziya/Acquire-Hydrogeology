// src/utils/diameterConverter.ts

export function convertInchToMm(inchValue: string): string {
  if (!inchValue) return "";

  const trimmed = inchValue.trim();

  let decimalInch = 0;

  // Example: "8 1/2"
  const mixedFractionMatch = trimmed.match(/^(\d+)\s+(\d+)\/(\d+)$/);

  if (mixedFractionMatch) {
    const whole = Number(mixedFractionMatch[1]);
    const numerator = Number(mixedFractionMatch[2]);
    const denominator = Number(mixedFractionMatch[3]);

    decimalInch = whole + numerator / denominator;
  } else if (trimmed.includes("/")) {
    // Example: "1/2"
    const [numerator, denominator] = trimmed.split("/").map(Number);
    decimalInch = numerator / denominator;
  } else {
    // Example: "8.5"
    decimalInch = Number(trimmed);
  }

  // Not a number, or a zero denominator ("1/0" is Infinity): show nothing.
  if (!Number.isFinite(decimalInch)) return "";

  return (decimalInch * 25.4).toFixed(2);
}
