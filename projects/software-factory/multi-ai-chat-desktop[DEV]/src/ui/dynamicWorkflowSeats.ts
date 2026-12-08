import type { AIProvider, WorkflowPresetId } from '../../shared/types';

export type TemporaryWorkflowSeats = Partial<Record<WorkflowPresetId, Partial<Record<string, AIProvider>>>>;

export interface WorkflowSeatGroup {
  id: 'pro' | 'con' | 'judge' | 'initial' | 'reviewer' | 'speaker';
  prefix: string;
  firstNumber: number;
  baseRole: string;
  labelVi: string;
  labelEn: string;
  seatLabelVi: string;
  seatLabelEn: string;
}

const DEBATE_SEAT_GROUPS: readonly WorkflowSeatGroup[] = [
  { id: 'pro', prefix: 'pro', firstNumber: 2, baseRole: 'pro', labelVi: 'Thêm AI lập luận ủng hộ', labelEn: 'Add supporting argument AI', seatLabelVi: 'Lập luận ủng hộ', seatLabelEn: 'Supporting argument' },
  { id: 'con', prefix: 'con', firstNumber: 2, baseRole: 'con', labelVi: 'Thêm AI phản biện', labelEn: 'Add counterargument AI', seatLabelVi: 'Lập luận phản biện', seatLabelEn: 'Counterargument' },
  { id: 'judge', prefix: 'judge', firstNumber: 2, baseRole: 'judge', labelVi: 'Thêm AI thẩm định', labelEn: 'Add reviewer AI', seatLabelVi: 'Thẩm định', seatLabelEn: 'Review' },
];

const CONSULT_SEAT_GROUPS: readonly WorkflowSeatGroup[] = [
  { id: 'initial', prefix: 'initial', firstNumber: 3, baseRole: 'first', labelVi: 'Thêm câu trả lời ban đầu', labelEn: 'Add initial answer', seatLabelVi: 'Câu trả lời ban đầu', seatLabelEn: 'Initial answer' },
  { id: 'reviewer', prefix: 'reviewer', firstNumber: 2, baseRole: 'reviewer', labelVi: 'Thêm AI rà soát', labelEn: 'Add reviewer AI', seatLabelVi: 'Rà soát', seatLabelEn: 'Review' },
];

const SPEAKER_SEAT_GROUP: WorkflowSeatGroup = {
  id: 'speaker',
  prefix: 'speaker',
  firstNumber: 5,
  baseRole: 'fourth',
  labelVi: 'Thêm AI phát biểu',
  labelEn: 'Add AI speaker',
  seatLabelVi: 'AI phát biểu',
  seatLabelEn: 'AI speaker',
};

export function workflowSeatGroups(presetId: WorkflowPresetId): readonly WorkflowSeatGroup[] {
  if (presetId === 'debate') return DEBATE_SEAT_GROUPS;
  if (presetId === 'consult') return CONSULT_SEAT_GROUPS;
  if (presetId === 'roundtable' || presetId === 'brainstorm') return [SPEAKER_SEAT_GROUP];
  return [];
}

export function nextTemporarySeatKey(group: WorkflowSeatGroup, assignments: Readonly<Record<string, unknown>>): string {
  const pattern = new RegExp(`^${group.prefix}(\\d+)$`);
  const lastNumber = Object.keys(assignments).reduce((max, role) => {
    const match = pattern.exec(role);
    return match ? Math.max(max, Number(match[1])) : max;
  }, group.firstNumber - 1);
  return `${group.prefix}${lastNumber + 1}`;
}

export function removeTemporarySeatAssignments(
  group: WorkflowSeatGroup,
  assignments: Readonly<Partial<Record<string, AIProvider>>>,
  roleToRemove: string,
): Partial<Record<string, AIProvider>> {
  const next = { ...assignments };
  delete next[roleToRemove];
  const pattern = new RegExp(`^${group.prefix}\\d+$`);
  const remaining = Object.entries(next)
    .filter(([role]) => pattern.test(role))
    .sort(([left], [right]) => Number(left.slice(group.prefix.length)) - Number(right.slice(group.prefix.length)));

  remaining.forEach(([role]) => delete next[role]);
  remaining.forEach(([, provider], index) => {
    if (provider) next[`${group.prefix}${group.firstNumber + index}`] = provider;
  });
  return next;
}