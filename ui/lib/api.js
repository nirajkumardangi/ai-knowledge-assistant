import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const askQuestion = async (question, sourceFilter = null) => {
  const payload = sourceFilter ? { question, source_filter: sourceFilter } : { question };
  const response = await client.post('/ask', payload);
  return response.data;
};

export const ingestYoutubeVideo = async (url) => {
  const response = await client.post('/youtube', { url });
  return response.data;
};

export const reindexDocuments = async () => {
  const response = await client.post('/reindex');
  return response.data;
};

export const getDocuments = async () => {
  const response = await client.get('/documents');
  return response.data;
};

export const deleteDocument = async (filename) => {
  const response = await client.delete('/documents', { params: { filename } });
  return response.data;
};

export const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await client.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};


export const getExportWordUrl = (queryId) => {
  return `${API_BASE_URL}/export/word?query_id=${queryId}`;
};

export const getExportPdfUrl = (queryId) => {
  return `${API_BASE_URL}/export/pdf?query_id=${queryId}`;
};

export const downloadExportFile = async (url, filename) => {
  const response = await axios.get(url, { responseType: 'blob' });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
};
