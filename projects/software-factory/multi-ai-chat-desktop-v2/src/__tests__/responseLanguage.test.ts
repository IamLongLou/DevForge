import { describe, expect, it } from 'vitest';
import {
  addResponseLanguageGuidance,
  createResponseLanguagePolicy,
  isResponseLanguagePolicy,
  responseLanguagePolicyFromPrompt,
} from '../workflow/responseLanguage';

describe('response language snapshot metadata', () => {
  it('restores the last valid policy tag from a retained snapshot prompt', () => {
    const policy = createResponseLanguagePolicy('auto', 'vi');
    const prompt = [
      '<response-language-policy version="1" setting="en" interface-locale="en">',
      '<response-language-policy version="1" setting="auto" interface-locale="vi">',
      'original prompt',
    ].join('\n');

    expect(responseLanguagePolicyFromPrompt(prompt)).toEqual(policy);
    expect(responseLanguagePolicyFromPrompt('<response-language-policy version="99" setting="auto" interface-locale="en">')).toBeUndefined();
    expect(isResponseLanguagePolicy(policy)).toBe(true);
  });

  it('asks every provider to match the latest user message language in automatic mode', () => {
    const prompt = addResponseLanguageGuidance('What is this?', createResponseLanguagePolicy('auto', 'vi'));

    expect(prompt).toContain("same natural language as the user's latest message");
    expect(prompt).toContain('If the message is too short or ambiguous');
    expect(prompt).not.toContain('<response-language-policy');
  });

  it('honors a fixed response language unless the user requests another one', () => {
    expect(addResponseLanguageGuidance('Question', createResponseLanguagePolicy('en', 'vi'))).toContain(
      'Answer in English, unless the user explicitly requests another output language.',
    );
  });
});
