import {
  isResponseLanguageSetting,
  type Locale,
  type ResponseLanguageSetting,
} from '../i18n/resolve';

export const RESPONSE_LANGUAGE_POLICY_VERSION = 1 as const;

export interface ResponseLanguagePolicy {
  version: typeof RESPONSE_LANGUAGE_POLICY_VERSION;
  setting: ResponseLanguageSetting;
  interfaceLocale: Locale;
}

const LOCALES = new Set<Locale>(['en', 'vi']);
const POLICY_TAG_PATTERN = /<response-language-policy version="(\d+)" setting="([^"]+)" interface-locale="([^"]+)">/g;

export function createResponseLanguagePolicy(
  setting: ResponseLanguageSetting,
  interfaceLocale: Locale,
): ResponseLanguagePolicy {
  return {
    version: RESPONSE_LANGUAGE_POLICY_VERSION,
    setting,
    interfaceLocale,
  };
}

export function addResponseLanguageGuidance(prompt: string, policy?: ResponseLanguagePolicy): string {
  if (!policy) return prompt;

  const guidance = policy.setting === 'auto'
    ? `Answer in the same natural language as the user's latest message. Determine it from the user's actual message, not this instruction, the app interface, or previous replies. If the user explicitly requests another output language, follow that request. If the message is too short or ambiguous to identify a language, use ${policy.interfaceLocale === 'vi' ? 'Vietnamese' : 'English'}.`
    : `Answer in ${policy.setting === 'vi' ? 'Vietnamese' : 'English'}, unless the user explicitly requests another output language.`;

  return `${prompt}\n\n[Response language guidance]\n${guidance}`;
}

export function isResponseLanguagePolicy(value: unknown): value is ResponseLanguagePolicy {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const policy = value as Partial<Record<keyof ResponseLanguagePolicy, unknown>>;
  return (
    policy.version === RESPONSE_LANGUAGE_POLICY_VERSION &&
    isResponseLanguageSetting(policy.setting) &&
    typeof policy.interfaceLocale === 'string' &&
    LOCALES.has(policy.interfaceLocale as Locale)
  );
}

export function responseLanguagePolicyFromPrompt(prompt: unknown): ResponseLanguagePolicy | undefined {
  if (typeof prompt !== 'string') return undefined;
  const matches = [...prompt.matchAll(POLICY_TAG_PATTERN)];
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index];
    const candidate = {
      version: Number(match[1]),
      setting: match[2],
      interfaceLocale: match[3],
    };
    if (isResponseLanguagePolicy(candidate)) return candidate;
  }
  return undefined;
}

