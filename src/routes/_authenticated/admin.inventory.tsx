import { createFileRoute } from '@tanstack/react-router';
import { adminOptions } from '@/lib/admin-query';
import { InventoryManager } from '@/components/admin/InventoryManager';
import { adminHead, AdminError, AdminNotFound } from '@/components/admin/AdminCommon';
export const Route = createFileRoute('/_authenticated/admin/inventory')({ loader: ({ context }) => context.queryClient.ensureQueryData(adminOptions()).then(() => undefined), head: () => adminHead('Inventory'), component: InventoryManager, errorComponent: AdminError, notFoundComponent: AdminNotFound });
