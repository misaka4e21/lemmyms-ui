export function durationSeconds(value: string): number {
  const match =
    /^(\d+(?:\.\d+)?)(seconds|minutes|hours|days|weeks|months|years)$/.exec(
      value,
    );
  if (!match) return 0;
  const factors: Record<string, number> = {
    seconds: 1,
    minutes: 60,
    hours: 3600,
    days: 86400,
    weeks: 604800,
    months: 2678400,
    years: 31536000,
  };
  return Number(match[1]) * factors[match[2]];
}
