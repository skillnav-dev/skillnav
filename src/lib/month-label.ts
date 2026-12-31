/** "2026-12-31" → "2026 年 12 月". Pass the date the data was checked, never the build date. */
export function monthLabel(isoDate: string): string {
  return `${isoDate.slice(0, 4)} 年 ${Number(isoDate.slice(5, 7))} 月`;
}
