import React from 'react';

export const PageContainer = ({ children, className = '' }) => (
  <div className={`min-h-screen bg-[#F7F8F6] pb-14 ${className}`}>
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {children}
    </div>
  </div>
);

export const PageHeader = ({ badge, title, subtitle, actions }) => (
  <header className="bg-white rounded-2xl border border-[#E5E9E5] shadow-sm p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
    <div className="space-y-1.5">
      {badge && (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F0EA] text-[#174D3A] text-xs font-semibold">
          {badge}
        </span>
      )}
      <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight leading-tight">
        {title}
      </h1>
      {subtitle && <p className="text-sm text-[#64748B] max-w-2xl">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
  </header>
);

export default PageContainer;
