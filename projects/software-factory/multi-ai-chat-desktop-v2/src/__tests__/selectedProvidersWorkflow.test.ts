import { describe, expect, it } from 'vitest';
import type { AIProvider, RoundtableRoles, WorkflowPresetId } from '../../shared/types';
import { workflowGraphForProviderSelection } from '../workflow/graph/selectedProviders';
import { validateGraph } from '../workflow/graph/validator';

const selectedProviders: AIProvider[] = ['meta', 'chatgpt', 'claude', 'gemini', 'grok', 'deepseek'];

describe('workflows use selected AI connections', () => {
  it.each(['debate', 'consult', 'coding'] as const)(
    'includes additional selected providers in the %s graph',
    (presetId) => {
      const { graph, roles } = workflowGraphForProviderSelection(presetId, selectedProviders);
      const configured = new Set([
        ...Object.values(roles ?? {}),
        ...Object.values(graph.roles).map((role) => role.defaultProvider).filter((provider): provider is AIProvider => Boolean(provider)),
      ]);

      expect(configured).toEqual(new Set(selectedProviders));
      expect(graph.nodes.additionalSelectedProviders).toMatchObject({
        kind: 'fanout',
        over: { type: 'roles', roles: ['additional1', 'additional2'] },
      });
      expect(validateGraph(graph)).toEqual([]);
    },
  );

  it('creates a five-round seat for every selected provider in Roundtable', () => {
    const { graph } = workflowGraphForProviderSelection('roundtable', selectedProviders);

    expect(Object.keys(graph.roles)).toHaveLength(selectedProviders.length);
    expect(Object.keys(graph.nodes)).toHaveLength(5 * selectedProviders.length);
    expect(graph.preflight).toMatchObject({ requiredRoles: Object.keys(graph.roles) });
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

  it('creates a twelve-round contribution for every selected provider in Brainstorm', () => {
    const { graph } = workflowGraphForProviderSelection('brainstorm', selectedProviders);

    expect(Object.keys(graph.roles)).toHaveLength(selectedProviders.length);
    expect(Object.keys(graph.nodes)).toHaveLength(12 * selectedProviders.length);
    expect(graph.preflight).toMatchObject({ requiredRoles: Object.keys(graph.roles) });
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