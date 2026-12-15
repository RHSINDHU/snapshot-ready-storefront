import { createFileRoute } from '@tanstack/react-router';
import { adminOptions } from '@/lib/admin-query';
import { CategoryManager } from '@/components/admin/CategoryManager';
import { adminHead, AdminError, AdminNotFound } from '@/components/admin/AdminCommon';
export const Route = createFileRoute('/_authenticated/admin/categories')({ loader: ({ context }) => context.queryClient.ensureQueryData(adminOptions()).then(() => undefined), head: () => adminHead('Categories'), component: CategoryManager, errorComponent: AdminError, notFoundComponent: AdminNotFound });
