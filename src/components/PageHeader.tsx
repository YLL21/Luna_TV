'use client';

import { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  /** 右侧操作区（按钮、切换器等） */
  actions?: ReactNode;
  className?: string;
}

/**
 * 统一页面头部：左侧标题+描述，右侧操作区。
 * 窄屏时操作区换行到标题下方，保持与内容区左对齐。
 */
export default function PageHeader({
  title,
  description,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between ${className}`.trim()}
    >
      <div className='min-w-0'>
        <h1 className='text-2xl sm:text-3xl font-bold text-gray-800 mb-1 sm:mb-2 dark:text-gray-200'>
          {title}
        </h1>
        {description && (
          <p className='text-sm sm:text-base text-gray-600 dark:text-gray-400'>
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className='flex shrink-0 items-center gap-2'>{actions}</div>
      )}
    </div>
  );
}
