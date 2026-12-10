export const DEFAULT_RELEASE_REPO = 'IamLongLou/Dev_Forge-';
const PROJECT_RELEASE_TAG_PREFIX = 'multi-ai-chat-desktop-v';

export interface LatestRelease {
  tagName: string;
  htmlUrl: string;
}

interface ParsedVersion {
  major: number;
  minor: number;
  patch: number;
  prerelease?: string[];
}

function parseVersion(value: string): ParsedVersion | null {
  const normalized = value.trim().replace(/^multi-ai-chat-desktop-v/i, '').replace(/^v/i, '');
  const match = normalized.match(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z.-]+)?$/);
  if (!match) return null;

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4]?.split('.'),
  };
}

export function compareVersions(current: string, latest: string): boolean {
  const currentVersion = parseVersion(current);
  const latestVersion = parseVersion(latest);
  if (!currentVersion || !latestVersion) return false;

  if (latestVersion.major !== currentVersion.major) return latestVersion.major > currentVersion.major;
  if (latestVersion.minor !== currentVersion.minor) return latestVersion.minor > currentVersion.minor;
  if (latestVersion.patch !== currentVersion.patch) return latestVersion.patch > currentVersion.patch;

  if (!currentVersion.prerelease) return false;
  if (!latestVersion.prerelease) return true;

  const identifiers = Math.max(currentVersion.prerelease.length, latestVersion.prerelease.length);
  for (let index = 0; index < identifiers; index += 1) {
    const currentIdentifier = currentVersion.prerelease[index];
    const latestIdentifier = latestVersion.prerelease[index];
    if (currentIdentifier === latestIdentifier) continue;
    if (currentIdentifier === undefined) return true;
    if (latestIdentifier === undefined) return false;

    const currentNumeric = /^\d+$/.test(currentIdentifier);
    const latestNumeric = /^\d+$/.test(latestIdentifier);
    if (currentNumeric && latestNumeric) return Number(latestIdentifier) > Number(currentIdentifier);
    if (currentNumeric !== latestNumeric) return currentNumeric;
    return latestIdentifier > currentIdentifier;
  }

  return false;
}

function isReleaseRepo(value: string): boolean {
  return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value);
}

function releaseFromJson(value: unknown, repo: string): LatestRelease | null {
  if (!value || typeof value !== 'object') return null;
  const release = value as Partial<Record<'tag_name' | 'html_url' | 'draft', unknown>>;
  if (
    typeof release.tag_name !== 'string' ||
    !release.tag_name.startsWith(PROJECT_RELEASE_TAG_PREFIX) ||
    typeof release.html_url !== 'string' ||
    release.draft === true
  ) return null;

  try {
    const url = new URL(release.html_url);
    if (url.origin !== 'https://github.com' || url.pathname !== `/${repo}/releases/tag/${release.tag_name}`) return null;
  } catch {
    return null;
  }

  return {
    tagName: release.tag_name.replace(PROJECT_RELEASE_TAG_PREFIX, 'v'),
    htmlUrl: release.html_url,
  };
}

export async function fetchLatestRelease(repo = DEFAULT_RELEASE_REPO, signal?: AbortSignal): Promise<LatestRelease | null> {
  if (signal?.aborted || !isReleaseRepo(repo)) return null;

  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal,
    });
    if (!response.ok) return null;

    const data: unknown = await response.json();
    if (!Array.isArray(data)) return null;

    return data.reduce<LatestRelease | null>((latest, item) => {
      const candidate = releaseFromJson(item, repo);
      if (!candidate) return latest;
      return !latest || compareVersions(latest.tagName, candidate.tagName) ? candidate : latest;
    }, null);
  } catch {
    return null;
  }
}
