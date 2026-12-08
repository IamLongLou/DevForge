export const PROVIDERS_PER_PAGE = 4;

export function getProviderFitCount(providerWidths: readonly number[], availableWidth: number, gap = 0): number {
  const width = Number.isFinite(availableWidth) ? Math.max(0, availableWidth) : 0;
  const itemGap = Number.isFinite(gap) ? Math.max(0, gap) : 0;
  let usedWidth = 0;
  let fitCount = 0;

  for (const itemWidth of providerWidths) {
    const nextWidth = usedWidth + (fitCount > 0 ? itemGap : 0) + Math.max(0, itemWidth);
    if (fitCount > 0 && nextWidth > width) break;
    usedWidth = nextWidth;
    fitCount += 1;
  }

  return Math.max(1, fitCount);
}

export function getProviderPageCount(providerCount: number, providersPerPage = PROVIDERS_PER_PAGE): number {
  const pageSize = Number.isFinite(providersPerPage) ? Math.max(1, Math.floor(providersPerPage)) : PROVIDERS_PER_PAGE;
  return Math.max(1, Math.ceil(providerCount / pageSize));
}

export function getProvidersForPage<T>(providers: readonly T[], page: number, providersPerPage = PROVIDERS_PER_PAGE): T[] {
  const pageSize = Number.isFinite(providersPerPage) ? Math.max(1, Math.floor(providersPerPage)) : PROVIDERS_PER_PAGE;
  const pageCount = getProviderPageCount(providers.length, pageSize);
  const safePage = Math.max(0, Math.min(Math.floor(page), pageCount - 1));
  const start = safePage * pageSize;
  return providers.slice(start, start + pageSize);
}

export function getProviderPage<T>(providers: readonly T[], provider: T | undefined, providersPerPage = PROVIDERS_PER_PAGE): number {
  if (provider === undefined) return 0;
  const index = providers.indexOf(provider);
  const pageSize = Number.isFinite(providersPerPage) ? Math.max(1, Math.floor(providersPerPage)) : PROVIDERS_PER_PAGE;
  return index < 0 ? 0 : Math.floor(index / pageSize);
}