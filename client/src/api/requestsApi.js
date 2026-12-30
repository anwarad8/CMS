import apiClient from './axios';
import { createRequestApi } from './requestApiCore';

export const {
  createRequest,
  listMyRequests,
  getMyRequest,
  editMyRequest,
  cancelMyRequest,
} = createRequestApi(apiClient);
