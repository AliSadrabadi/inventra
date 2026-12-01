import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor for JWT auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('inventra_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  getCurrentUser: (role = 'manager') => api.get(`/auth/current-user/?role=${role}`),
  getUsers: () => api.get('/auth/users/'),
  createUser: (data) => api.post('/auth/users/', data),
  updateUser: (id, data) => api.patch(`/auth/users/${id}/`, data),
  deleteUser: (id) => api.delete(`/auth/users/${id}/`),
  getRoles: () => api.get('/auth/roles/'),
  createRole: (data) => api.post('/auth/roles/', data),
  updateRole: (id, data) => api.patch(`/auth/roles/${id}/`, data),
  deleteRole: (id) => api.delete(`/auth/roles/${id}/`),
  resetDefaultRoles: () => api.post('/auth/roles/reset-defaults/'),
  getPermissions: () => api.get('/auth/permissions/'),
  getOrgConfig: () => api.get('/auth/organization/1/').catch(() => api.get('/auth/organization/')),
  updateOrgConfig: (id, data) => api.patch(`/auth/organization/${id || 1}/`, data),
  getAuditLogs: () => api.get('/auth/audit-logs/'),
  createAuditLog: (data) => api.post('/auth/audit-logs/', data),
};

export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats/'),
};

export const warehousesApi = {
  getWarehouses: () => api.get('/warehouses/warehouses/'),
  updateWarehouse: (id, data) => api.patch(`/warehouses/warehouses/${id}/`, data),
  getShelves: () => api.get('/warehouses/shelves/'),
  createShelf: (data) => api.post('/warehouses/shelves/', data),
  updateShelf: (id, data) => api.patch(`/warehouses/shelves/${id}/`, data),
  deleteShelf: (id) => api.delete(`/warehouses/shelves/${id}/`),
};

export const inventoryApi = {
  getCategories: () => api.get('/inventory/categories/'),
  getUoms: () => api.get('/inventory/uom/'),
  getCatalog: () => api.get('/inventory/catalog/'),
  createCatalogItem: (data) => api.post('/inventory/catalog/', data),
  updateCatalogItem: (id, data) => api.patch(`/inventory/catalog/${id}/`, data),
  deleteCatalogItem: (id) => api.delete(`/inventory/catalog/${id}/`),
  getStocks: (params = {}) => api.get('/inventory/stocks/', { params }),
  createStock: (data) => api.post('/inventory/stocks/', data),
  updateStock: (id, data) => api.patch(`/inventory/stocks/${id}/`, data),
  deleteStock: (id) => api.delete(`/inventory/stocks/${id}/`),
  getCardex: () => api.get('/inventory/cardex/'),
};

export const inboundApi = {
  getSuppliers: () => api.get('/inbound/suppliers/'),
  createSupplier: (data) => api.post('/inbound/suppliers/', data),
  updateSupplier: (id, data) => api.patch(`/inbound/suppliers/${id}/`, data),
  deleteSupplier: (id) => api.delete(`/inbound/suppliers/${id}/`),
  getReceipts: () => api.get('/inbound/receipts/'),
  createReceipt: (data) => api.post('/inbound/receipts/', data),
  updateReceipt: (id, data) => api.patch(`/inbound/receipts/${id}/`, data),
  deleteReceipt: (id) => api.delete(`/inbound/receipts/${id}/`),
};

export const putawayApi = {
  getQueue: () => api.get('/putaway/queue/'),
  updateQueueItem: (id, data) => api.patch(`/putaway/queue/${id}/`, data),
  deleteQueueItem: (id) => api.delete(`/putaway/queue/${id}/`),
  executePutaway: (id, data) => api.post(`/putaway/queue/${id}/execute_putaway/`, data),
  getAlerts: () => api.get('/putaway/alerts/'),
};

export const dispatchApi = {
  getDestinations: () => api.get('/dispatch/destinations/'),
  createDestination: (data) => api.post('/dispatch/destinations/', data),
  updateDestination: (id, data) => api.patch(`/dispatch/destinations/${id}/`, data),
  deleteDestination: (id) => api.delete(`/dispatch/destinations/${id}/`),
  getRequests: () => api.get('/dispatch/requests/'),
  createRequest: (data) => api.post('/dispatch/requests/', data),
  updateRequest: (id, data) => api.patch(`/dispatch/requests/${id}/`, data),
  deleteRequest: (id) => api.delete(`/dispatch/requests/${id}/`),
  allocateRequest: (id) => api.post(`/dispatch/requests/${id}/auto_allocate/`),
  getDispatches: () => api.get('/dispatch/dispatches/'),
  createDispatch: (data) => api.post('/dispatch/dispatches/', data),
  updateDispatch: (id, data) => api.patch(`/dispatch/dispatches/${id}/`, data),
  deleteDispatch: (id) => api.delete(`/dispatch/dispatches/${id}/`),
  getReturns: () => api.get('/dispatch/returns/'),
  createReturn: (data) => api.post('/dispatch/returns/', data),
  updateReturn: (id, data) => api.patch(`/dispatch/returns/${id}/`, data),
  deleteReturn: (id) => api.delete(`/dispatch/returns/${id}/`),
};

export const pickingApi = {
  getTasks: () => api.get('/picking/tasks/'),
  scanItem: (taskId, data) => api.post(`/picking/tasks/${taskId}/scan_item/`, data),
};

export const quarantineApi = {
  getRecords: (source) => api.get('/quarantine/records/', { params: source ? { source } : {} }),
  createRecord: (data) => api.post('/quarantine/records/', data),
  updateRecord: (id, data) => api.patch(`/quarantine/records/${id}/`, data),
  deleteRecord: (id) => api.delete(`/quarantine/records/${id}/`),
};

export const financeApi = {
  getBanks: () => api.get('/finance/banks/'),
  createBank: (data) => api.post('/finance/banks/', data),
  updateBank: (id, data) => api.patch(`/finance/banks/${id}/`, data),
  deleteBank: (id) => api.delete(`/finance/banks/${id}/`),
  getCoa: () => api.get('/finance/coa/'),
  createCoa: (data) => api.post('/finance/coa/', data),
  updateCoa: (id, data) => api.patch(`/finance/coa/${id}/`, data),
  deleteCoa: (id) => api.delete(`/finance/coa/${id}/`),
  getProcurements: () => api.get('/finance/procurements/'),
  createProcurement: (data) => api.post('/finance/procurements/', data),
  updateProcurement: (id, data) => api.patch(`/finance/procurements/${id}/`, data),
  deleteProcurement: (id) => api.delete(`/finance/procurements/${id}/`),
  getPettyCash: () => api.get('/finance/petty-cash/'),
  createPettyCash: (data) => api.post('/finance/petty-cash/', data),
  updatePettyCash: (id, data) => api.patch(`/finance/petty-cash/${id}/`, data),
  deletePettyCash: (id) => api.delete(`/finance/petty-cash/${id}/`),
};

export const reportsApi = {
  getValuation: () => api.get('/reports/valuation/'),
  getTurnoverAlerts: () => api.get('/reports/turnover-alerts/'),
};

export const driveTasksApi = {
  getArchive: () => api.get('/drive-tasks/drive/'),
  createArchive: (data) => api.post('/drive-tasks/drive/', data),
  updateArchive: (id, data) => api.patch(`/drive-tasks/drive/${id}/`, data),
  deleteArchive: (id) => api.delete(`/drive-tasks/drive/${id}/`),
  getTasks: () => api.get('/drive-tasks/tasks/'),
  createTask: (data) => api.post('/drive-tasks/tasks/', data),
  updateTask: (id, data) => api.patch(`/drive-tasks/tasks/${id}/`, data),
  deleteTask: (id) => api.delete(`/drive-tasks/tasks/${id}/`),
  getComments: () => api.get('/drive-tasks/comments/'),
  createComment: (data) => api.post('/drive-tasks/comments/', data),
  updateComment: (id, data) => api.patch(`/drive-tasks/comments/${id}/`, data),
  deleteComment: (id) => api.delete(`/drive-tasks/comments/${id}/`),
};

export default api;
