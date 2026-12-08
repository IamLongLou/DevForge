import { afterEach, describe, expect, it, vi } from 'vitest';
import { compareVersions, fetchLatestRelease } from '../ui/updateCheck';

afterEach(() => vi.unstubAllGlobals());

describe('update version comparison', () => {
  it('treats equal versions as not newer', () => {
    expect(compareVersions('1.2.3', '1.2.3')).toBe(false);
    expect(compareVersions('v1.2.3', '1.2.3')).toBe(false);
    expect(compareVersions('1.2.3', 'v1.2.3')).toBe(false);
  });

  it('detects newer patch, minor, and major releases', () => {
    expect(compareVersions('1.2.3', '1.2.4')).toBe(true);
    expect(compareVersions('1.2.3', '1.3.0')).toBe(true);
    expect(compareVersions('1.2.3', '2.0.0')).toBe(true);
  });

  it('does not report older versions as newer', () => {
    expect(compareVersions('1.2.3', '1.2.2')).toBe(false);
    expect(compareVersions('1.2.3', '1.1.9')).toBe(false);
    expect(compareVersions('1.2.3', '0.9.9')).toBe(false);
  });

  it('tolerates leading v prefixes', () => {
    expect(compareVersions('v1.2.3', 'v1.2.4')).toBe(true);
    expect(compareVersions('v1.2.3', 'v1.3.0')).toBe(true);
    expect(compareVersions('v1.2.3', 'v2.0.0')).toBe(true);
  });

  it('compares prerelease identifiers and ignores build metadata', () => {
    expect(compareVersions('1.2.3-beta.1', '1.2.4-beta.1')).toBe(true);
    expect(compareVersions('1.2.3', '1.2.3-beta.1')).toBe(false);
    expect(compareVersions('1.2.3-beta.1', '1.2.3')).toBe(true);
    expect(compareVersions('1.2.3-beta.1', '1.2.3-beta.2')).toBe(true);
    expect(compareVersions('1.2.3-beta.9', '1.2.3-beta.10')).toBe(true);
    expect(compareVersions('1.2.3+build.1', '1.2.3+build.2')).toBe(false);
    expect(compareVersions('1.2.3-alpha.1', '1.3.0-alpha.1')).toBe(true);
    expect(compareVersions('1.9.9-beta.1', 'multi-ai-chat-desktop-v1.9.9-beta.2')).toBe(true);
  });

  it('treats malformed input as not newer', () => {
    expect(compareVersions('1.2.x', '1.2.4')).toBe(false);
    expect(compareVersions('1.2.3', 'latest')).toBe(false);
    expect(compareVersions('', '1.2.4')).toBe(false);
    expect(compareVersions('1.2.3.4', '1.2.5')).toBe(false);
  });
});

describe('project release lookup', () => {
  it('selects the newest published MultiAIChat tag, not another monorepo release', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        {
          tag_name: 'other-project-v99.0.0',
          html_url: 'https://github.com/IamLongLou/Dev_Forge-/releases/tag/other-project-v99.0.0',
          draft: false,
        },
        {
          tag_name: 'multi-ai-chat-desktop-updates',
          html_url: 'https://github.com/IamLongLou/Dev_Forge-/releases/tag/multi-ai-chat-desktop-updates',
          draft: false,
        },
        {
          tag_name: 'multi-ai-chat-desktop-v1.9.9-beta.1',
          html_url: 'https://github.com/IamLongLou/Dev_Forge-/releases/tag/multi-ai-chat-desktop-v1.9.9-beta.1',
          draft: false,
        },
        {
          tag_name: 'multi-ai-chat-desktop-v1.9.9-beta.2',
          html_url: 'https://github.com/IamLongLou/Dev_Forge-/releases/tag/multi-ai-chat-desktop-v1.9.9-beta.2',
          draft: false,
        },
        {
          tag_name: 'multi-ai-chat-desktop-v2.0.0',
          html_url: 'https://github.com/IamLongLou/Dev_Forge-/releases/tag/multi-ai-chat-desktop-v2.0.0',
          draft: true,
        },
      ],
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchLatestRelease()).resolves.toEqual({
      tagName: 'v1.9.9-beta.2',
      htmlUrl: 'https://github.com/IamLongLou/Dev_Forge-/releases/tag/multi-ai-chat-desktop-v1.9.9-beta.2',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.github.com/repos/IamLongLou/Dev_Forge-/releases?per_page=100',
      expect.objectContaining({ headers: { Accept: 'application/vnd.github+json' } }),
    );
  });

  it('returns no project update when the release list has no matching published tag', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => [] }));

    await expect(fetchLatestRelease()).resolves.toBeNull();
  });
});
