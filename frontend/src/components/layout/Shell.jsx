import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import WizardModal from '../modals/WizardModal';
import { useApp } from '../../contexts/AppContext';

const Shell = () => {
  const { toast, hideToast } = useApp();

  return (
    <div
      id="app-shell"
      className="h-dvh w-full flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
    >
      <a
        href="#main-content-area"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:right-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-blue-600 focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        پرش به محتوای اصلی
      </a>

      {/* Top Header */}
      <Header />

      {/* Main Layout Area */}
      <div id="app-layout" className="flex-1 flex overflow-hidden relative">
        {/* Right Collapsible / Responsive Sidebar */}
        <Sidebar />

        {/* Content Wrapper */}
        <div id="main-wrapper" className="flex-1 flex flex-col overflow-hidden min-w-0">
          <main
            id="main-content-area"
            tabIndex={-1}
            className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6 space-y-5 lg:space-y-6 outline-none"
          >
            <Outlet />
          </main>
        </div>
      </div>

      {/* Global Modals */}
      <WizardModal />

      {/* Toast Alert */}
      {toast.show && (
        <div
          id="toast-msg"
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-5 right-5 sm:right-auto sm:max-w-md z-[60] px-4 py-3 rounded-2xl shadow-xl border flex items-center justify-between gap-3 text-xs font-bold animate-toast-in ${
            toast.type === 'error'
              ? 'bg-rose-600 border-rose-500 text-white'
              : toast.type === 'info'
              ? 'bg-blue-600 border-blue-500 text-white'
              : 'bg-emerald-600 border-emerald-500 text-white'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <i
              aria-hidden="true"
              className={`fa-solid shrink-0 ${
                toast.type === 'error'
                  ? 'fa-circle-xmark'
                  : toast.type === 'info'
                  ? 'fa-circle-info'
                  : 'fa-circle-check'
              } text-base`}
            ></i>
            <span className="leading-relaxed">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={hideToast}
            aria-label="بستن اعلان"
            className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-white/15 transition shrink-0"
          >
            <i className="fa-solid fa-xmark text-xs" aria-hidden="true"></i>
          </button>
        </div>
      )}
    </div>
  );
};

export default Shell;
