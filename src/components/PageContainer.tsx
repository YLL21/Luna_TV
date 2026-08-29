'use client';

import { ReactNode } from 'react';

interface PageContainerProps {
  children: ReactNode;
  /**
   * 是否使用标准顶部间距（移动端上提 24px 贴近紧凑头部，桌面端归零）。
   * 沉浸式页面（播放器等）可关闭。
   */
  standardTop?: boolean;
  /**
   * 是否避让移动端底部导航（默认开启）。
   */
  bottomNavSafe?: boolean;
  className?: string;
}

/**
 * 统一页面外壳：
 * - 水平内边距由根布局全局容器提供，此处不再叠加，避免双重留白
 * - 统一顶部对齐（-mt-6 md:mt-0）与底部移动端导航避让（pb-40 md:pb-safe-bottom）
 */
export default function PageContainer({
  children,
  standardTop = true,
  bottomNavSafe = true,
  className = '',
}: PageContainerProps) {
  const topClass = standardTop ? '-mt-6 md:mt-0' : '';
  const bottomClass = bottomNavSafe ? 'pb-40 md:pb-safe-bottom' : '';

  return (
    <div
      className={`overflow-visible ${topClass} ${bottomClass} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
