import type { AIProvider } from '../../../shared/types';
import type { GraphEdge, GraphNode, PromptArg, PromptSpec, StepNode, TextCondition, WorkflowGraph } from './types';
import { SKIP_RESPONSE } from '../state';

type RoleAssignments = Partial<Record<string, AIProvider>>;

function stepNode(graph: WorkflowGraph, nodeId: string): StepNode {
  const node = graph.nodes[nodeId];
  if (!node || node.kind !== 'step') throw new Error(`Expected workflow step: ${nodeId}`);
  return node;
}

function numberedRoles(assignments: RoleAssignments, prefix: string): string[] {
  return Object.keys(assignments)
    .filter((role) => new RegExp(`^${prefix}\\d+$`).test(role))
    .sort((left, right) => Number(left.slice(prefix.length)) - Number(right.slice(prefix.length)));
}

function output(node: string): PromptArg {
  return { kind: 'output', node };
}

function inputQuestion(): PromptArg {
  return { kind: 'input', name: 'question' };
}

function roleProvider(role: string): PromptArg {
  return { kind: 'providerName', provider: { type: 'role', role } };
}

function dynamicStep(
  base: StepNode,
  roleKey: string,
  outputName: string,
  parallelGroup: string,
  prompt?: PromptSpec,
  label?: PromptSpec,
): StepNode {
  return {
    ...base,
    provider: { type: 'role', role: roleKey },
    role: roleKey,
    output: outputName,
    ...(parallelGroup ? { parallelGroup } : {}),
    ...(prompt ? { prompt } : {}),
    ...(label ? { label } : {}),
  };
}

function roleLabelBuilder(group: string, roleKey: string): PromptSpec {
  const number = Number(roleKey.replace(group, ''));
  return {
    builder: group === 'initial' || group === 'reviewer' ? 'label.consult.numbered' : 'label.debate.numbered',
    args: [
      { kind: 'literal', value: group },
      { kind: 'literal', value: number },
    ],
  };
}

const ERROR_RESPONSE_PATTERN = '^\\[Error:\\s*[\\s\\S]*?\\]$';

function responseUnavailable(node: string): TextCondition {
  return {
    type: 'any',
    conditions: [
      { type: 'regex', ref: { kind: 'output', node }, pattern: ERROR_RESPONSE_PATTERN },
      { type: 'equals', left: { kind: 'output', node }, right: { kind: 'literal', text: SKIP_RESPONSE } },
    ],
  };
}

export function createDebateGraphWithSeats(graph: WorkflowGraph, assignments: RoleAssignments): WorkflowGraph {
  const extraPro = numberedRoles(assignments, 'pro');
  const extraCon = numberedRoles(assignments, 'con');
  const extraJudges = numberedRoles(assignments, 'judge');
  const proRoles = ['pro', ...extraPro];
  const conRoles = ['con', ...extraCon];
  const judgeRoles = ['judge', ...extraJudges];
  const nodes: Record<string, GraphNode> = { ...graph.nodes };
  const roles = { ...graph.roles };
  const proTemplate = stepNode(graph, 'pro');
  const conTemplate = stepNode(graph, 'con');
  const judgeTemplate = stepNode(graph, 'judge');
  const summaryTemplate = stepNode(graph, 'summary');

  nodes.pro = { ...proTemplate };
  nodes.con = { ...conTemplate };

  extraPro.forEach((roleKey) => {
    const number = Number(roleKey.slice('pro'.length));
    roles[roleKey] = { defaultProvider: assignments[roleKey], uiLabel: `Pro ${number}` };
    nodes[roleKey] = dynamicStep(
      proTemplate,
      roleKey,
      `${roleKey}Response`,
      '',
      {
        builder: 'debate.dynamicPro',
        args: [
          inputQuestion(),
          output(conRoles[Math.min(number - 2, conRoles.length - 1)]),
          output(proRoles[Math.max(0, number - 2)]),
        ],
      },
      roleLabelBuilder('pro', roleKey),
    );
  });

  extraCon.forEach((roleKey) => {
    const number = Number(roleKey.slice('con'.length));
    const pairedPro = proRoles[Math.min(number - 1, proRoles.length - 1)];
    roles[roleKey] = { defaultProvider: assignments[roleKey], uiLabel: `Con ${number}` };
    nodes[roleKey] = dynamicStep(
      conTemplate,
      roleKey,
      `${roleKey}Response`,
      '',
      {
        builder: 'debate.con',
        args: [inputQuestion(), output(pairedPro)],
      },
      roleLabelBuilder('con', roleKey),
    );
  });

  const argumentsForReview: PromptArg[] = [
    inputQuestion(),
    output('pro'),
    output('con'),
    ...[...proRoles.slice(1), ...conRoles.slice(1)].map(output),
  ];
  judgeRoles.forEach((roleKey) => {
    if (roleKey !== 'judge') {
      const number = Number(roleKey.slice('judge'.length));
      roles[roleKey] = { defaultProvider: assignments[roleKey], uiLabel: `Judge ${number}` };
      nodes[roleKey] = dynamicStep(
        judgeTemplate,
        roleKey,
        `${roleKey}Response`,
        'debate-judges',
        { builder: 'debate.dynamicJudge', args: argumentsForReview },
        roleLabelBuilder('judge', roleKey),
      );
    }
  });
  nodes.judge = {
    ...judgeTemplate,
    parallelGroup: 'debate-judges',
    prompt: { builder: 'debate.dynamicJudge', args: argumentsForReview },
  };

  const summaryArgs: PromptArg[] = [
    inputQuestion(),
    output('pro'),
    output('con'),
    output('judge'),
    ...[...proRoles.slice(1), ...conRoles.slice(1), ...judgeRoles.slice(1)].map(output),
  ];
  nodes.summary = { ...summaryTemplate, prompt: { builder: 'debate.dynamicSummary', args: summaryArgs } };

  const edges: GraphEdge[] = [{ from: 'pro', to: 'con' }];
  let previousRole = 'con';
  const maxDebateNumber = Math.max(proRoles.length, conRoles.length);
  for (let number = 2; number <= maxDebateNumber; number += 1) {
    const proRole = `pro${number}`;
    if (proRoles.includes(proRole)) {
      edges.push({ from: previousRole, to: proRole });
      previousRole = proRole;
    }
    const conRole = `con${number}`;
    if (conRoles.includes(conRole)) {
      edges.push({ from: previousRole, to: conRole });
      previousRole = conRole;
    }
  }
  edges.push(...judgeRoles.map((role) => ({ from: previousRole, to: role })));
  edges.push({ from: judgeRoles, to: 'summary' });
  const requiredRoles = Array.isArray(graph.preflight.requiredRoles)
    ? [...graph.preflight.requiredRoles, ...extraPro, ...extraCon, ...extraJudges]
    : [...Object.keys(roles)];

  return {
    ...graph,
    version: (graph.version ?? 1) + 1,
    start: 'pro',
    roles,
    preflight: {
      ...graph.preflight,
      requiredRoles,
      aliasRules: [
        { roles: judgeRoles, unique: true, reason: 'parallel' },
      ],
    },
    nodes,
    edges,
  };
}

export function createConsultGraphWithSeats(graph: WorkflowGraph, assignments: RoleAssignments): WorkflowGraph {
  const extraInitials = numberedRoles(assignments, 'initial');
  const extraReviewers = numberedRoles(assignments, 'reviewer');
  const initialRoles = ['first', 'second', ...extraInitials];
  const reviewerRoles = ['reviewer', ...extraReviewers];
  const nodes: Record<string, GraphNode> = { ...graph.nodes };
  const roles = { ...graph.roles };
  const initialTemplate = stepNode(graph, 'first');
  const reviewerTemplate = stepNode(graph, 'reviewer');
  const summaryTemplate = stepNode(graph, 'summary');

  nodes.first = { ...stepNode(graph, 'first'), parallelGroup: 'consult-initials' };
  nodes.second = { ...stepNode(graph, 'second'), parallelGroup: 'consult-initials' };

  extraInitials.forEach((roleKey) => {
    const number = Number(roleKey.slice('initial'.length));
    roles[roleKey] = { defaultProvider: assignments[roleKey], uiLabel: `Initial answer ${number}` };
    nodes[roleKey] = dynamicStep(
      initialTemplate,
      roleKey,
      `${roleKey}Response`,
      'consult-initials',
      undefined,
      roleLabelBuilder('initial', roleKey),
    );
  });

  const reviewerPromptArgs: PromptArg[] = [
    inputQuestion(),
    output('first'),
    roleProvider('first'),
    output('second'),
    roleProvider('second'),
    ...extraInitials.map(output),
  ];
  reviewerRoles.forEach((roleKey) => {
    if (roleKey === 'reviewer') return;
    const number = Number(roleKey.slice('reviewer'.length));
    roles[roleKey] = { defaultProvider: assignments[roleKey], uiLabel: `Reviewer ${number}` };
    nodes[roleKey] = dynamicStep(
      reviewerTemplate,
      roleKey,
      `${roleKey}Response`,
      'consult-reviewers',
      { builder: 'consult.dynamicReviewer', args: reviewerPromptArgs },
      roleLabelBuilder('reviewer', roleKey),
    );
  });
  nodes.reviewer = {
    ...reviewerTemplate,
    parallelGroup: 'consult-reviewers',
    prompt: { builder: 'consult.dynamicReviewer', args: reviewerPromptArgs },
  };

  const summaryArgs: PromptArg[] = [
    inputQuestion(),
    output('first'),
    roleProvider('first'),
    output('second'),
    roleProvider('second'),
    output('reviewer'),
    roleProvider('reviewer'),
    ...[...extraInitials, ...extraReviewers].map(output),
  ];
  nodes.summary = { ...summaryTemplate, prompt: { builder: 'consult.dynamicSummary', args: summaryArgs } };

  const onlyWhenAnInitialAnswerExists: TextCondition = {
    type: 'not',
    condition: { type: 'all', conditions: initialRoles.map(responseUnavailable) },
  };
  const edges: GraphEdge[] = [
    ...reviewerRoles.map((role) => ({ from: initialRoles, to: role, when: onlyWhenAnInitialAnswerExists })),
    { from: reviewerRoles, to: 'summary' },
  ];
  const requiredRoles = Array.isArray(graph.preflight.requiredRoles)
    ? [...graph.preflight.requiredRoles, ...extraInitials, ...extraReviewers]
    : [...Object.keys(roles)];

  return {
    ...graph,
    version: (graph.version ?? 1) + 1,
    start: 'first',
    roles,
    preflight: {
      ...graph.preflight,
      requiredRoles,
      aliasRules: [
        { roles: initialRoles, unique: true, reason: 'parallel' },
        { roles: reviewerRoles, unique: true, reason: 'parallel' },
      ],
    },
    nodes,
    edges,
  };
}