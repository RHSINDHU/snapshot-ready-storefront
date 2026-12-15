import { queryOptions } from '@tanstack/react-query';
import { getAdminData } from './admin.functions';
export const adminOptions = () => queryOptions({ queryKey: ['admin-store'], queryFn: () => getAdminData(), staleTime: 0, retry: false });
export type AdminData = Awaited<ReturnType<typeof getAdminData>>;