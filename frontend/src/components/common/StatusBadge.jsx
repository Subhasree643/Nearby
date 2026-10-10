import React from 'react';
export const StatusBadge = ({ status = '', className = '', size = 'md' }) => {
    const normalized = (status || '').toUpperCase().replace(/\s+/g, '_');
    const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs font-semibold';
    let colorClasses = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700';
    switch (normalized) {
        // Deliveries Completed / Verified
        case 'DELIVERED':
        case 'APPROVED':
        case 'RESOLVED':
        case 'MATCHED':
        case 'ACTIVE':
            colorClasses = 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40';
            break;
        // Active / Ongoing
        case 'IN_TRANSIT':
        case 'PICKED_UP':
        case 'ACCEPTED':
        case 'IN_PROGRESS':
            colorClasses = 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/40';
            break;
        // Pending / Queued
        case 'PLACED':
        case 'PENDING':
        case 'PENDING_REMITTANCE':
        case 'NEAR_LIMIT':
        case 'OPEN':
            colorClasses = 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40';
            break;
        // Cancelled / Issue
        case 'CANCELLED':
        case 'REJECTED':
        case 'BLOCKED':
        case 'INVESTIGATING':
            colorClasses = 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40';
            break;
        case 'KHATA':
        case 'CREDIT':
            colorClasses = 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/40';
            break;
        default:
            colorClasses = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700';
    }
    const formatText = (text) => {
        return (text || '').replace(/_/g, ' ');
    };
    return (<span className={`inline-flex items-center rounded-full tracking-wide font-medium ${sizeClasses} ${colorClasses} ${className}`}>
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-80"/>
      {formatText(status || '')}
    </span>);
};
