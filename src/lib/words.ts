/** 30 → "30 seconds", 60 → "1 minute" */
export function clock(seconds: number) {
  if (seconds === 60) return '1 minute'
  if (seconds === 120) return '2 minutes'
  return `${Math.round(seconds)} seconds`
}