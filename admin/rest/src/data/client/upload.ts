import { HttpClient } from './http-client';
import { API_ENDPOINTS } from './api-endpoints';
import { Attachment } from '@/types';

export const uploadClient = {
  upload: async (variables: any) => {
    let formData = new FormData();
    variables.forEach((attachment: any) => {
      formData.append('attachment[]', attachment);
    });
    const options = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    };
    // return HttpClient.post<Attachment>(
    //   API_ENDPOINTS.ATTACHMENTS,
    //   formData,
    //   options
    // );
    return HttpClient.post(API_ENDPOINTS.UPLOADS, formData, options);
  },
  // Add this delete method
  delete: (id: number) => {
    return HttpClient.delete(`${API_ENDPOINTS.UPLOADS}/${id}`);
  },
};
