import { describe, expect, it } from 'vitest';
import { withInitialMessageGuidance } from '../ui/initialMessageGuidance';

describe('initial message guidance', () => {
  it('does not append conversation guidance to the first prompt or follow-ups', () => {
    const firstQuestion = 'thử nghiệm';
    const followUpQuestion = 'A follow-up question';

    expect(withInitialMessageGuidance(firstQuestion, false)).toBe(firstQuestion);
    expect(withInitialMessageGuidance(followUpQuestion, true)).toBe(followUpQuestion);
  });
});