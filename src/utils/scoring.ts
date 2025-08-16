export function calculateScore(
  isCorrect: boolean,
  timeSpent: number,
  timeLimit: number,
  maxPoints: number
): number {
  if (!isCorrect) {
    return 0;
  }

  const timeLimitMs = timeLimit * 1000;
  const timeBonus = Math.max(0, (timeLimitMs - timeSpent) / timeLimitMs);
  const baseScore = maxPoints * 0.5;
  const speedBonus = maxPoints * 0.5 * timeBonus;
  
  return Math.round(baseScore + speedBonus);
}