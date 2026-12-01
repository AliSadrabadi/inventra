import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './contexts/AppContext';
import Shell from './components/layout/Shell';

// Dashboard & Locations
import DashboardPage from './pages/dashboard/DashboardPage';
import LocationsPage from './pages/locations/LocationsPage';

// Inventory
import InventoryStockPage from './pages/inventory/InventoryStockPage';
import InventoryCatalogPage from './pages/inventory/InventoryCatalogPage';

// Inbound Receiving & Suppliers
import ReceivingNewPage from './pages/receiving/ReceivingNewPage';
import ReceivingListPage from './pages/receiving/ReceivingListPage';
import SuppliersDonorsPage from './pages/receiving/SuppliersDonorsPage';

// Putaway
import PutawayQueuePage from './pages/putaway/PutawayQueuePage';
import PutawayExecutionPage from './pages/putaway/PutawayExecutionPage';

// Dispatch & Allocation
import DispatchNewRequestPage from './pages/dispatch/DispatchNewRequestPage';
import DispatchAllocationPage from './pages/dispatch/DispatchAllocationPage';
import DispatchDeliveryListPage from './pages/dispatch/DispatchDeliveryListPage';
import DispatchReturnsPage from './pages/dispatch/DispatchReturnsPage';
import DispatchDestinationsPage from './pages/dispatch/DispatchDestinationsPage';

// Picking
import PickingExecutionPage from './pages/picking/PickingExecutionPage';
import PickingMonitorPage from './pages/picking/PickingMonitorPage';

// Quarantine & QC
import QuarantineInboundPage from './pages/quarantine/QuarantineInboundPage';
import QuarantineReturnsPage from './pages/quarantine/QuarantineReturnsPage';
import QuarantineStockPage from './pages/quarantine/QuarantineStockPage';

// Reports & Audit
import ReportsValuationPage from './pages/reports/ReportsValuationPage';
import ReportsTurnoverAlertsPage from './pages/reports/ReportsTurnoverAlertsPage';
import ReportsTraceabilityPage from './pages/reports/ReportsTraceabilityPage';
import ReportsAuditLogPage from './pages/reports/ReportsAuditLogPage';

// Finance & Budget
import FinanceBudgetAccountsPage from './pages/finance/FinanceBudgetAccountsPage';
import FinanceProcurementPage from './pages/finance/FinanceProcurementPage';
import FinancePettyCashPage from './pages/finance/FinancePettyCashPage';

// Operations Coordination & Archive
import TasksPage from './pages/coordination/TasksPage';
import CommentsPage from './pages/coordination/CommentsPage';
import DrivePage from './pages/coordination/DrivePage';

// Settings & Administration
import SettingsBasePage from './pages/settings/SettingsBasePage';
import SettingsUsersPage from './pages/settings/SettingsUsersPage';
import SettingsRolesPage from './pages/settings/SettingsRolesPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Shell />}>
            {/* Dashboard & Overview */}
            <Route path="/" element={<DashboardPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            
            {/* Physical Inventory & Master Data */}
            <Route path="/inventory" element={<InventoryStockPage />} />
            <Route path="/inventory-catalog" element={<InventoryCatalogPage />} />
            <Route path="/locations" element={<LocationsPage />} />

            {/* Inbound & Suppliers */}
            <Route path="/receiving-new" element={<ReceivingNewPage />} />
            <Route path="/receiving-list" element={<ReceivingListPage />} />
            <Route path="/suppliers-donors" element={<SuppliersDonorsPage />} />

            {/* Putaway Queue & Execution */}
            <Route path="/putaway-queue" element={<PutawayQueuePage />} />
            <Route path="/putaway-execution" element={<PutawayExecutionPage />} />

            {/* Crisis Allocation & Outbound Dispatch */}
            <Route path="/dispatch-new-request" element={<DispatchNewRequestPage />} />
            <Route path="/dispatch-allocation" element={<DispatchAllocationPage />} />
            <Route path="/dispatch-delivery-list" element={<DispatchDeliveryListPage />} />
            <Route path="/dispatch-returns" element={<DispatchReturnsPage />} />
            <Route path="/dispatch-destinations" element={<DispatchDestinationsPage />} />

            {/* Picking Tasks & Quality Audit */}
            <Route path="/picking-execution" element={<PickingExecutionPage />} />
            <Route path="/picking-monitor" element={<PickingMonitorPage />} />

            {/* Quarantine & Quality Control */}
            <Route path="/quarantine-inbound" element={<QuarantineInboundPage />} />
            <Route path="/quarantine-returns" element={<QuarantineReturnsPage />} />
            <Route path="/quarantine-stock" element={<QuarantineStockPage />} />

            {/* Reports & Analytics */}
            <Route path="/reports-valuation" element={<ReportsValuationPage />} />
            <Route path="/reports-turnover-alerts" element={<ReportsTurnoverAlertsPage />} />
            <Route path="/reports-traceability" element={<ReportsTraceabilityPage />} />
            <Route path="/reports-audit-log" element={<ReportsAuditLogPage />} />

            {/* Finance, Budget & Petty Cash */}
            <Route path="/finance-budget-accounts" element={<FinanceBudgetAccountsPage />} />
            <Route path="/finance-procurement" element={<FinanceProcurementPage />} />
            <Route path="/finance-petty-cash" element={<FinancePettyCashPage />} />

            {/* Operational Collaboration & Drive */}
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/comments" element={<CommentsPage />} />
            <Route path="/drive" element={<DrivePage />} />

            {/* System Base Configuration & RBAC */}
            <Route path="/settings" element={<Navigate to="/settings-base" replace />} />
            <Route path="/settings-base" element={<SettingsBasePage />} />
            <Route path="/settings-users" element={<SettingsUsersPage />} />
            <Route path="/settings-roles" element={<SettingsRolesPage />} />

            {/* Fallback to Dashboard */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
