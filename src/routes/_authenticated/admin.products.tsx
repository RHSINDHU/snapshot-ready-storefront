import { createFileRoute } from '@tanstack/react-router';
import { adminOptions } from '@/lib/admin-query';
import { ProductManager } from '@/components/admin/ProductManager';
import { adminHead, AdminError, AdminNotFound } from '@/components/admin/AdminCommon';
export const Route = createFileRoute('/_authenticated/admin/products')({ loader: ({ context }) => context.queryClient.ensureQueryData(adminOptions()).then(() => undefined), head: () => adminHead('Products'), component: ProductManager, errorComponent: AdminError, notFoundComponent: AdminNotFound });
