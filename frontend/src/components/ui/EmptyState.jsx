import React from 'react';

const EmptyState = ({
  icon = 'fa-inbox',
  title = 'موردی برای نمایش یافت نشد',
  description,
  action,
  compact = false,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-8 px-4' : 'py-12 px-6'
      }`}
    >
      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center text-lg mb-3">
        <i className={`fa-solid ${icon}`} aria-hidden="true"></i>
      </div>
      <div className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-200">{title}</div>
      {description && (
        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};

export default EmptyState;
