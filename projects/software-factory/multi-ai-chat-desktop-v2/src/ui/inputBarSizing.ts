export function inputBarTextareaHeight(scrollHeight: number, isEmpty: boolean): number {
  if (isEmpty) return 24;
  return Math.min(224, Math.max(24, scrollHeight));
}