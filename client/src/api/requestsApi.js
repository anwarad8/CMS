import apiClient from './axios';
import { createRequestApi } from './requestApiCore';

export const { createRequest } = createRequestApi(apiClient);
