import React from 'react';
import { cn } from '@/lib/utils';

export type SkeletonVariant = 'full' | 'dashboard' | 'cards' | 'list' | 'clock';

interface SkeletonScreenProps {
  variant?: SkeletonVariant;
  className?: string;
}

export const SkeletonProfileHeader: React.FC = () => (
  <div className="flex items-center gap-4">
    <div
      aria-hidden="true"
      className="skeleton skeleton--circle shrink-0"
      style={{ width: 56, height: 56 }}
    />
    <div className="flex-1 flex flex-col gap-3">
      <div aria-hidden="true" className="skeleton skeleton--text w-[40%]" />
      <div aria-hidden="true" className="skeleton skeleton--text-sm w-[65%]" />
    </div>
  </div>
);

export const SkeletonCardGrid: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="flex flex-col gap-3 rounded-[12px] p-[14px]"
        style={{ border: '1px solid var(--skeleton-border)' }}
      >
        <div aria-hidden="true" className="skeleton skeleton--image" />
        <div aria-hidden="true" className="skeleton skeleton--text w-full" />
        <div aria-hidden="true" className="skeleton skeleton--text w-[80%]" />
        <div aria-hidden="true" className="skeleton skeleton--text-sm w-[50%]" />
      </div>
    ))}
  </div>
);

export const SkeletonContentList: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="flex flex-col">
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="flex items-center gap-3.5 py-[14px]"
        style={
          idx < rows - 1
            ? { borderBottom: '1px solid var(--skeleton-border)' }
            : undefined
        }
      >
        <div
          aria-hidden="true"
          className="skeleton skeleton--circle shrink-0"
          style={{ width: 40, height: 40 }}
        />
        <div className="flex-1 flex flex-col gap-2">
          <div aria-hidden="true" className="skeleton skeleton--text w-[55%]" />
          <div aria-hidden="true" className="skeleton skeleton--text-sm w-[35%]" />
        </div>
      </div>
    ))}
  </div>
);

export const SkeletonScreen: React.FC<SkeletonScreenProps> = ({
  variant = 'full',
  className,
}) => {
  return (
    <div
      aria-busy="true"
      aria-label="Loading content"
      className={cn(
        'w-full rounded-xl p-6 flex flex-col gap-6 transition-opacity duration-200',
        className
      )}
      style={{ backgroundColor: 'var(--skeleton-surface)' }}
    >
      {(variant === 'full' || variant === 'dashboard') && (
        <SkeletonProfileHeader />
      )}
      {(variant === 'full' || variant === 'dashboard' || variant === 'cards') && (
        <SkeletonCardGrid count={variant === 'cards' ? 6 : 3} />
      )}
      {(variant === 'full' || variant === 'dashboard' || variant === 'list') && (
        <SkeletonContentList rows={4} />
      )}
      {variant === 'clock' && (
        <>
          <SkeletonProfileHeader />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div
              className="rounded-[12px] p-[14px] flex flex-col gap-4"
              style={{ border: '1px solid var(--skeleton-border)' }}
            >
              <div aria-hidden="true" className="skeleton h-12 w-full" />
              <div className="grid grid-cols-3 gap-3">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} aria-hidden="true" className="skeleton h-12 w-full" />
                ))}
              </div>
            </div>
            <SkeletonContentList rows={4} />
          </div>
        </>
      )}
    </div>
  );
};

export default SkeletonScreen;
