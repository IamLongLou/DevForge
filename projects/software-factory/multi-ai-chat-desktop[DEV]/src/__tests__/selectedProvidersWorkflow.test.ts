import { describe, expect, it } from 'vitest';
import type { AIProvider, RoundtableRoles, WorkflowPresetId } from '../../shared/types';
import { DEFAULT_DEBATE_ROLES, DEFAULT_ROUNDTABLE_ROLES } from '../../shared/constants';
import { workflowGraphForProviderSelection } from '../workflow/graph/selectedProviders';
import { validateGraph } from '../workflow/graph/validator';

const selectedProviders: AIProvider[] = ['meta', 'chatgpt', 'claude', 'gemini', 'grok', 'deepseek'];

describe('workflows use selected AI connections', () => {
  it.each(['debate', 'consult'] as const)(
    'does not add selected but unassigned providers to the %s graph',
    (presetId) => {
      const { graph, roles } = workflowGraphForProviderSelection(presetId, selectedProviders);
      const configured = new Set([
        ...Object.values(roles ?? {}),
        ...Object.values(graph.roles).map((role) => role.defaultProvider).filter((provider): provider is AIProvider => Boolean(provider)),
      ]);

      expect(configured).not.toContain('deepseek');
      expect(graph.nodes.additionalSelectedProviders).toBeUndefined();
      expect(Object.keys(graph.roles)).toHaveLength(4);
      expect(validateGraph(graph)).toEqual([]);
    },
  );

  it('keeps Roundtable at four seats when extra providers are selected but not assigned', () => {
    const { graph } = workflowGraphForProviderSelection('roundtable', selectedProviders);

    expect(Object.keys(graph.roles)).toHaveLength(4);
    expect(Object.keys(graph.nodes)).toHaveLength(20);
    expect(graph.preflight).toMatchObject({ requiredRoles: Object.keys(graph.roles) });
    expect(validateGraph(graph)).toEqual([]);
  });

  it('adds a Roundtable seat only when a temporary role assignment names it', () => {
    const temporaryRoles = { ...DEFAULT_ROUNDTABLE_ROLES, speaker5: 'deepseek' as const };
    const { graph } = workflowGraphForProviderSelection('roundtable', selectedProviders, temporaryRoles);

    expect(Object.keys(graph.roles)).toHaveLength(5);
    expect(Object.keys(graph.nodes)).toHaveLength(25);
    expect(Object.values(graph.roles).map(({ defaultProvider }) => defaultProvider)).toContain('deepseek');
    expect(validateGraph(graph)).toEqual([]);
  });

  it('keeps every selected provider in Roundtable when saved role assignments repeat one', () => {
    const selected: AIProvider[] = ['meta', 'chatgpt', 'gemini', 'grok'];
    const repeatedRoles: RoundtableRoles = { first: 'meta', second: 'meta', third: 'gemini', fourth: 'grok' };
    const { graph } = workflowGraphForProviderSelection('roundtable', selected, repeatedRoles);

    expect(new Set(Object.values(graph.roles).map(({ defaultProvider }) => defaultProvider))).toEqual(new Set(selected));
    expect(Object.keys(graph.nodes)).toHaveLength(20);
    expect(validateGraph(graph)).toEqual([]);
  });

  it('keeps Brainstorm at four seats when extra providers are selected but not assigned', () => {
    const { graph } = workflowGraphForProviderSelection('brainstorm', selectedProviders);

    expect(Object.keys(graph.roles)).toHaveLength(4);
    expect(Object.keys(graph.nodes)).toHaveLength(48);
    expect(graph.preflight).toMatchObject({ requiredRoles: Object.keys(graph.roles) });
    expect(validateGraph(graph)).toEqual([]);
  });

  it('adds a Brainstorm seat only when a temporary role assignment names it', () => {
    const temporaryRoles = { ...DEFAULT_ROUNDTABLE_ROLES, speaker5: 'deepseek' as const };
    const { graph } = workflowGraphForProviderSelection('brainstorm', selectedProviders, temporaryRoles);

    expect(Object.keys(graph.roles)).toHaveLength(5);
    expect(Object.keys(graph.nodes)).toHaveLength(60);
    expect(Object.values(graph.roles).map(({ defaultProvider }) => defaultProvider)).toContain('deepseek');
    expect(validateGraph(graph)).toEqual([]);
  });

  it('adds Debate seats only when temporary role assignments name them', () => {
    const selected: AIProvider[] = [...selectedProviders, 'notebooklm'];
    const temporaryRoles = {
      ...DEFAULT_DEBATE_ROLES,
      pro2: 'claude',
      con2: 'deepseek',
      judge2: 'notebooklm',
    } as const;
    const { graph, roles } = workflowGraphForProviderSelection('debate', selected, temporaryRoles);

    expect(graph.roles.pro2?.defaultProvider).toBe('claude');
    expect(graph.roles.con2?.defaultProvider).toBe('deepseek');
    expect(graph.roles.judge2?.defaultProvider).toBe('notebooklm');
    expect(roles?.pro2).toBe('claude');
    expect(roles?.con2).toBe('deepseek');
    expect(roles?.judge2).toBe('notebooklm');
    expect(graph.nodes.additionalSelectedProviders).toBeUndefined();
    expect(graph.edges).toEqual([
      { from: 'pro', to: 'con' },
      { from: 'con', to: 'pro2' },
      { from: 'pro2', to: 'con2' },
      { from: 'con2', to: 'judge' },
      { from: 'con2', to: 'judge2' },
      { from: ['judge', 'judge2'], to: 'summary' },
    ]);
    expect(validateGraph(graph)).toEqual([]);
  });

  it('adds numbered Consult answer and review seats from temporary role assignments', () => {
    const temporaryRoles = {
      first: 'meta',
      second: 'chatgpt',
      reviewer: 'claude',
      summary: 'gemini',
      initial3: 'deepseek',
      reviewer2: 'grok',
    } as const;
    const { graph, roles } = workflowGraphForProviderSelection('consult', selectedProviders, temporaryRoles);

    expect(graph.roles.initial3?.defaultProvider).toBe('deepseek');
    expect(graph.roles.reviewer2?.defaultProvider).toBe('grok');
    expect(roles?.initial3).toBe('deepseek');
    expect(roles?.reviewer2).toBe('grok');
    expect(graph.nodes.additionalSelectedProviders).toBeUndefined();
    expect(graph.edges[0]).toMatchObject({ from: ['first', 'second', 'initial3'], to: 'reviewer' });
    expect(graph.edges[1]).toMatchObject({ from: ['first', 'second', 'initial3'], to: 'reviewer2' });
    expect(graph.edges[2]).toMatchObject({ from: ['reviewer', 'reviewer2'], to: 'summary' });
    expect(validateGraph(graph)).toEqual([]);
  });

  it('keeps additional selected providers in Coding unchanged', () => {
    const { graph } = workflowGraphForProviderSelection('coding', selectedProviders);

    expect(graph.nodes.additionalSelectedProviders).toMatchObject({
      kind: 'fanout',
      over: { type: 'roles', roles: ['additional1', 'additional2'] },
    });
    expect(validateGraph(graph)).toEqual([]);
  });

  it('keeps every selected provider in Brainstorm when saved role assignments repeat one', () => {
    const selected: AIProvider[] = ['meta', 'chatgpt', 'gemini', 'grok'];
    const repeatedRoles: RoundtableRoles = { first: 'meta', second: 'meta', third: 'gemini', fourth: 'grok' };
    const { graph } = workflowGraphForProviderSelection('brainstorm', selected, repeatedRoles);

    expect(new Set(Object.values(graph.roles).map(({ defaultProvider }) => defaultProvider))).toEqual(new Set(selected));
    expect(Object.keys(graph.nodes)).toHaveLength(48);
    expect(validateGraph(graph)).toEqual([]);
  });

  it('keeps the existing graph when the selected list contains only the role providers', () => {
    const selected: AIProvider[] = ['meta', 'chatgpt', 'gemini', 'grok'];
    const { graph } = workflowGraphForProviderSelection('debate' satisfies WorkflowPresetId, selected);

    expect(graph.nodes.additionalSelectedProviders).toBeUndefined();
    expect(validateGraph(graph)).toEqual([]);
  });
});