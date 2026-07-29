'use client';

import React from 'react';

export interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => {
  return (
    <div
      className={`animate-pulse bg-slate-200/80 rounded-2xl ${className}`}
    />
  );
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-2xs space-y-4 w-full">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="space-y-2 flex-1">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>

      <div className="space-y-3">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <div className="flex space-x-2">
          <Skeleton className="h-6 w-24 rounded-lg" />
          <Skeleton className="h-6 w-32 rounded-lg" />
        </div>
      </div>

      <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-100">
        <Skeleton className="h-9 w-28 rounded-xl" />
        <Skeleton className="h-9 w-40 rounded-xl" />
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => {
  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
      <div className="p-4 bg-slate-50/80 border-b border-slate-200/80 flex justify-between items-center">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="divide-y divide-slate-100 p-2 space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between p-3.5 space-x-4">
            <div className="flex items-center space-x-3 flex-1">
              <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-60" />
              </div>
            </div>
            <Skeleton className="h-6 w-24 rounded-lg hidden sm:block" />
            <Skeleton className="h-6 w-28 rounded-lg hidden md:block" />
            <Skeleton className="h-8 w-8 rounded-xl shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
};

export const DocumentViewerSkeleton: React.FC = () => {
  return (
    <div className="bg-slate-900 rounded-3xl p-6 max-w-3xl w-full h-[700px] space-y-6 flex flex-col justify-between">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <Skeleton className="h-6 w-56 bg-slate-800" />
        <Skeleton className="h-8 w-24 bg-slate-800 rounded-xl" />
      </div>
      <div className="space-y-4 flex-1 pt-6">
        <Skeleton className="h-10 w-3/4 bg-slate-800 mx-auto" />
        <Skeleton className="h-4 w-full bg-slate-800" />
        <Skeleton className="h-4 w-5/6 bg-slate-800" />
        <Skeleton className="h-40 w-full bg-slate-800 rounded-2xl" />
      </div>
      <div className="flex justify-between border-t border-slate-800 pt-4">
        <Skeleton className="h-4 w-32 bg-slate-800" />
        <Skeleton className="h-8 w-28 bg-slate-800 rounded-xl" />
      </div>
    </div>
  );
};
