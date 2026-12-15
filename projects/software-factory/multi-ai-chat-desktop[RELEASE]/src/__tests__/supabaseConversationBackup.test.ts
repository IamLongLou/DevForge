import { describe, expect, it } from 'vitest';
import {
  isSupabaseProjectUrl,
  isSupabasePublishableKey,
} from '../ui/supabaseConversationBackup';

describe('Supabase conversation backup configuration', () => {
  it('accepts HTTPS Supabase project URLs and rejects unrelated or unsafe URLs', () => {
    expect(isSupabaseProjectUrl('https://aibfrpresfzqrozazpio.supabase.co')).toBe(true);
    expect(isSupabaseProjectUrl('https://project.supabase.co/')).toBe(true);
    expect(isSupabaseProjectUrl('http://project.supabase.co')).toBe(false);
    expect(isSupabaseProjectUrl('https://example.com')).toBe(false);
    expect(isSupabaseProjectUrl('https://project.supabase.co.evil.example')).toBe(false);
    expect(isSupabaseProjectUrl('https://project.supabase.co/path')).toBe(false);
  });

  it('rejects secret and service_role keys while allowing public key formats', () => {
    expect(isSupabasePublishableKey('sb_publishable_public-key')).toBe(true);
    expect(isSupabasePublishableKey('eyJhbGciOiJub25lIn0.eyJyb2xlIjoiYW5vbiJ9.signature')).toBe(true);
    expect(isSupabasePublishableKey('sb_secret_private-key')).toBe(false);
    expect(isSupabasePublishableKey('eyJhbGciOiJub25lIn0.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature')).toBe(false);
    expect(isSupabasePublishableKey('')).toBe(false);
  });
});
