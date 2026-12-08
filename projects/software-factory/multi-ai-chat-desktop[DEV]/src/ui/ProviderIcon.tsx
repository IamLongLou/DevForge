import type { SimpleIcon } from 'simple-icons';
import {
  siClaude,
  siDeepseek,
  siGithubcopilot,
  siGoogle,
  siGooglegemini,
  siKimi,
  siMetaai,
  siNotebooklm,
  siPerplexity,
  siQwen,
} from 'simple-icons';
import type { AIProvider } from '../../shared/types';
import { AI_PROVIDERS } from '../../shared/constants';

const PROVIDER_ICONS: Partial<Record<AIProvider, SimpleIcon>> = {
  claude: siClaude,
  gemini: siGooglegemini,
  meta: siMetaai,
  deepseek: siDeepseek,
  qwen: siQwen,
  copilot: siGithubcopilot,
  kimi: siKimi,
  perplexity: siPerplexity,
  aistudio: siGoogle,
  notebooklm: siNotebooklm,
};

const ICON_SIZES = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
} as const;

export type ProviderIconSize = keyof typeof ICON_SIZES;

export function ProviderIcon({
  provider,
  active = false,
  size = 'sm',
  className = '',
}: {
  provider: AIProvider;
  active?: boolean;
  size?: ProviderIconSize;
  className?: string;
}) {
  const icon = PROVIDER_ICONS[provider];

  return (
    <span
      className={`provider-brand-icon inline-grid shrink-0 place-items-center ${ICON_SIZES[size]} ${className}`}
      data-provider={provider}
      data-active={active ? 'true' : 'false'}
      aria-hidden="true"
    >
      {icon ? (
        <svg viewBox="0 0 24 24" className="h-full w-full" focusable="false">
          <path fill={`#${icon.hex}`} d={icon.path} />
        </svg>
      ) : (
        <FallbackProviderIcon provider={provider} />
      )}
    </span>
  );
}

function FallbackProviderIcon({ provider }: { provider: AIProvider }) {
  if (provider === 'grok') {
    return (
      <svg viewBox="0 0 24 24" className="h-full w-full" focusable="false">
        <rect x="1" y="1" width="22" height="22" rx="6" fill="#111827" />
        <path d="M7 6.5 17 17.5M17 6.5 7 17.5M9 12h6" fill="none" stroke="white" strokeLinecap="round" strokeWidth="2" />
      </svg>
    );
  }

  if (provider === 'chatgpt') {
    return (
      <svg viewBox="0 0 24 24" className="h-full w-full" focusable="false">
        <g fill="none" stroke="#10a37f" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7">
          <path d="M12 3.2 16.1 5.6v4.8L12 12.8 7.9 10.4V5.6L12 3.2Z" />
          <path d="m7.9 5.6-4.1 2.4v4.8l4.1 2.4 4.1-2.4v-4.8" />
          <path d="m16.1 5.6 4.1 2.4v4.8l-4.1 2.4-4.1-2.4" />
          <path d="M7.9 14.8v3.6l4.1 2.4 4.1-2.4v-3.6" />
        </g>
      </svg>
    );
  }

  const color = AI_PROVIDERS[provider].color;
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" focusable="false">
      <circle cx="12" cy="12" r="11" fill={color} />
      <path d="M12 5.5v13M5.5 12h13M7.4 7.4l9.2 9.2m0-9.2-9.2 9.2" stroke="white" strokeLinecap="round" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2" fill="white" />
    </svg>
  );
}