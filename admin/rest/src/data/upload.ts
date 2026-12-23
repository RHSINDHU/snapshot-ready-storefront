import { useMutation, useQueryClient } from 'react-query';
import { API_ENDPOINTS } from '@/data/client/api-endpoints';
import { uploadClient } from '@/data/client/upload';
import { toast } from 'react-toastify';
import { useTranslation } from 'next-i18next';

export const useUploadMutation = () => {
  const queryClient = useQueryClient();

  return useMutation(
    (input: any) => {
      return uploadClient.upload(input);
    },
    {
      // Always refetch after error or success:
      onSettled: () => {
        queryClient.invalidateQueries(API_ENDPOINTS.SETTINGS);
      },
    }
  );
};

// Add this new delete mutation hook
export const useDeleteUploadMutation = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation(
    (id: number) => uploadClient.delete(id),
    {
      onSuccess: () => {
        toast.success(t('common:successfully-deleted'));
      },
      onError: (error) => {
        console.error('Error deleting attachment:', error);
        toast.error('Failed to delete attachment');
      },
      onSettled: () => {
        queryClient.invalidateQueries(API_ENDPOINTS.UPLOADS);
      },
    }
  );
};
