import React from 'react';

export const TableSkeleton = ({ rows = 5, cols = 6 }) => {
  return (
    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60" aria-busy="true">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="animate-pulse">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <td key={cIdx} className="py-3.5 px-4">
              <div
                className={`h-3 rounded-md bg-slate-200/80 dark:bg-slate-800 ${
                  cIdx === 0 ? 'w-20' : cIdx === 1 ? 'w-36' : 'w-16'
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
};

export const CardGridSkeleton = ({ count = 3, colsClass = 'grid-cols-1 md:grid-cols-3' }) => {
  return (
    <div className={`grid ${colsClass} gap-4`} aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-5 w-14 rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      ))}
    </div>
  );
};

export default TableSkeleton;
