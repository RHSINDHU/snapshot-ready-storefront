import { createContext, useContext, type ReactNode } from 'react';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { getStoreCatalog } from './catalog.functions';
export const catalogOptions = () => queryOptions({ queryKey: ['store-catalog'], queryFn: () => getStoreCatalog(), staleTime: 0, refetchInterval: 30000, refetchIntervalInBackground: false });
type Catalog = Awaited<ReturnType<typeof getStoreCatalog>>;
const CatalogContext = createContext<Catalog | null>(null);
export function CatalogProvider({ children }: { children: ReactNode }) {
  const { data } = useSuspenseQuery(catalogOptions());
  return <CatalogContext.Provider value={data}>{children}</CatalogContext.Provider>;
}
export function useCatalog() {
  const data = useContext(CatalogContext);
  if (!data) throw new Error('Catalogue provider missing.');
  return data;
}