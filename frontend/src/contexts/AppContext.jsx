import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { authApi, warehousesApi } from '../api/client';
import { FALLBACK_ROLES } from '../data/rbacCatalog';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [activeRole, setActiveRole] = useState(() => localStorage.getItem('inventra_role') || 'manager');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('inventra_theme') === 'dark');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [orgConfig, setOrgConfig] = useState(null);
  const [roles, setRoles] = useState(FALLBACK_ROLES);
  const [warehouses, setWarehouses] = useState([]);
  const [activeWarehouse, setActiveWarehouse] = useState(null);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const toastTimerRef = useRef(null);

  // Sync theme
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode);
    root.classList.toggle('light', !darkMode);
    root.style.colorScheme = darkMode ? 'dark' : 'light';
    localStorage.setItem('inventra_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const toggleDarkMode = () => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    setDarkMode((prev) => !prev);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  };

  // Sync role & load current user
  useEffect(() => {
    localStorage.setItem('inventra_role', activeRole);
    authApi
      .getCurrentUser(activeRole)
      .then((res) => setCurrentUser(res.data))
      .catch((err) => console.error('Error loading current user:', err));
  }, [activeRole]);

  const refreshRoles = useCallback(async () => {
    try {
      const res = await authApi.getRoles();
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      if (data.length > 0) {
        setRoles(data);
      }
      return data;
    } catch (err) {
      console.error('Error loading roles:', err);
      return null;
    }
  }, []);

  const refreshWarehouses = useCallback(async () => {
    try {
      const res = await warehousesApi.getWarehouses();
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setWarehouses(data);
      if (data.length > 0) {
        setActiveWarehouse((prev) => data.find((w) => w.id === prev?.id) || data[0]);
      }
      return data;
    } catch (err) {
      console.error('Error loading warehouses:', err);
      return null;
    }
  }, []);

  useEffect(() => {
    authApi
      .getOrgConfig()
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data[0] : res.data;
        setOrgConfig(data);
      })
      .catch((err) => console.error('Error loading org config:', err));

    refreshWarehouses();
    refreshRoles();
  }, [refreshWarehouses, refreshRoles]);

  const activeRoleObj = roles.find((r) => r.key === activeRole) || roles[0];

  const hasPageAccess = useCallback(
    (pageKey) => {
      if (activeRole === 'manager' || activeRoleObj?.is_locked) return true;
      if (!activeRoleObj) return true;
      return (activeRoleObj.page_permissions || []).includes(pageKey);
    },
    [activeRole, activeRoleObj]
  );

  const hasActionAccess = useCallback(
    (actionKey) => {
      if (activeRole === 'manager' || activeRoleObj?.is_locked) return true;
      if (!activeRoleObj) return false;
      return Boolean(activeRoleObj.action_permissions?.[actionKey]);
    },
    [activeRole, activeRoleObj]
  );

  const updateOrgConfig = async (payload) => {
    try {
      const res = await authApi.updateOrgConfig(orgConfig?.id || 1, payload);
      setOrgConfig(res.data);
      return res.data;
    } catch (err) {
      const merged = { ...(orgConfig || {}), ...payload };
      setOrgConfig(merged);
      throw err;
    }
  };

  const showToast = (message, type = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ show: true, message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' });
    }, 4000);
  };

  const hideToast = () => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ show: false, message: '', type: 'success' });
  };

  return (
    <AppContext.Provider
      value={{
        activeRole,
        setActiveRole,
        activeRoleObj,
        roles,
        setRoles,
        refreshRoles,
        hasPageAccess,
        hasActionAccess,
        darkMode,
        toggleDarkMode,
        mobileSidebarOpen,
        setMobileSidebarOpen,
        currentUser,
        setCurrentUser,
        orgConfig,
        setOrgConfig,
        updateOrgConfig,
        warehouses,
        setWarehouses,
        refreshWarehouses,
        activeWarehouse,
        setActiveWarehouse,
        isWizardOpen,
        setIsWizardOpen,
        searchQuery,
        setSearchQuery,
        toast,
        showToast,
        hideToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
