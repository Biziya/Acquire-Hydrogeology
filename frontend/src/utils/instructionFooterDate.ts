/**
 * Date printed in the instruction footer, based on a database UTC timestamp.
 * SQL Server datetime2 has no timezone and .NET may serialize it without Z.
 * Only use this for CreatedDate/ModifiedDate stored via SYSUTCDATETIME().
 * Date-only values contain no instant: preserve their calendar date.
 */
export function formatInstructionFooterDate(
  value: string | null | undefined,
): string {
  if (!value) return "";

  const input = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) return input;

  // Accept ISO/SQL datetime2 with optional 1-7 fractional digits and zone.
  const match = input.match(
    /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})(?:\.(\d{1,7}))?(Z|[+-]\d{2}:\d{2})?$/i,
  );
  if (!match) return "";

  const [, day, time, fraction, offset] = match;
  const iso = `${day}T${time}${fraction ? `.${fraction.slice(0, 3).padEnd(3, "0")}` : ""}${offset ?? "Z"}`;
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return "";

  const fields = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ulaanbaatar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const part = (type: string) => fields.find((field) => field.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
