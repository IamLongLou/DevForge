import { describe, expect, it } from 'vitest';
import { removeTemporarySeatAssignments, workflowSeatGroups } from '../ui/dynamicWorkflowSeats';

describe('temporary workflow seats', () => {
  it('renumbers remaining seats in a group after removing a middle seat', () => {
    const group = workflowSeatGroups('consult').find((seatGroup) => seatGroup.id === 'initial');
    if (!group) throw new Error('Consult initial-answer seat group is missing');

    expect(removeTemporarySeatAssignments(group, {
      initial3: 'deepseek',
      initial4: 'grok',
      initial5: 'notebooklm',
      reviewer2: 'claude',
    }, 'initial4')).toEqual({
      initial3: 'deepseek',
      initial4: 'notebooklm',
      reviewer2: 'claude',
    });
  });
});