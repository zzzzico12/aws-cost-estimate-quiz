export class ValidationError extends Error {}

export function requireInt(
  value: unknown,
  { min, max }: { min: number; max: number },
  label: string
): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new ValidationError(`invalid ${label}`);
  }
  return value;
}

export function requireHttpUrl(value: unknown, maxLength: number, label: string): string {
  if (typeof value !== "string" || value.length === 0 || value.length > maxLength) {
    throw new ValidationError(`invalid ${label}`);
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new ValidationError(`invalid ${label}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ValidationError(`invalid ${label}`);
  }
  return value;
}
