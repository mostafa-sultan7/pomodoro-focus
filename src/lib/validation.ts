export type Errors<T> = Partial<Record<keyof T, string>>;

export function hasErrors<T>(errors: Errors<T>): boolean {
  return Object.values(errors).some(Boolean);
}

export function requiredText(value: string, label: string, max = 80): string | undefined {
  const v = value.trim();
  if (!v) return `${label} is required.`;
  if (v.length > max) return `${label} must be ${max} characters or fewer.`;
  return undefined;
}

export function parsePositiveNumber(input: string): number | null {
  const cleaned = input.trim().replace(/,/g, '');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function parseInteger(input: string): number | null {
  const cleaned = input.trim().replace(/,/g, '');
  if (!/^-?\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isSafeInteger(n) ? n : null;
}
