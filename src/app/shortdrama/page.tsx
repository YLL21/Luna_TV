/* eslint-disable react-hooks/exhaustive-deps, no-console */

'use client';

import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query';
import { ChevronUp, Filter, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  getShortDramaCategories,
  getShortDramaList,
} from '@/lib/shortdrama.client';
import { cleanExpiredCache } from '@/lib/shortdrama-cache';
import { ShortDramaCategory } from '@/lib/types';

import PageContainer from '@/components/PageContainer';
import PageLayout from '@/components/PageLayout';
import ShortDramaCard from '@/components/ShortDramaCard';
import VirtualGrid from '@/components/VirtualGrid';

const PAGE_SIZE = 20;

// Query Options 工厂函数
// 注意：上游 API 不支持搜索，搜索只在已加载的数据里本地过滤，不参与 queryKey
const shortDramaListOptions = (selectedCategory: number | null) =>
  infiniteQueryOptions({
    queryKey: ['shortdramas', selectedCategory],
    queryFn: async ({ pageParam = 1 }) => {
      if (selectedCategory) {
        return await getShortDramaList(selectedCategory, pageParam, PAGE_SIZE);
      }
      return { list: [], hasMore: false };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.hasMore ? allPages.length + 1 : undefined;
    },
    enabled: !!selectedCategory,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

export default function ShortDramaPage() {
  const [categories, setCategories] = useState<ShortDramaCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [useVirtualization, setUseVirtualization] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('useShortDramaVirtualization');
      return saved !== null ? JSON.parse(saved) : true;
    }
    return true;
  });

  // 使用 useInfiniteQuery 替代手动状态管理
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery(shortDramaListOptions(selectedCategory));

  // 扁平化所有页面的数据
  const allDramas = useMemo(
    () => data?.pages.flatMap((page) => page.list) ?? [],
    [data],
  );

  // 本地搜索：只在当前分类已加载的数据里按名称过滤
  const trimmedQuery = searchQuery.trim();
  const isSearchMode = trimmedQuery.length > 0;
  const filteredDramas = useMemo(() => {
    if (!isSearchMode) return allDramas;
    const keyword = trimmedQuery.toLowerCase();
    return allDramas.filter((drama) =>
      drama.name?.toLowerCase().includes(keyword),
    );
  }, [allDramas, isSearchMode, trimmedQuery]);

  // 加载完成后如果当前分类是空的，自动跳到下一个有内容的分类
  useEffect(() => {
    if (
      isLoading ||
      isSearchMode ||
      !selectedCategory ||
      categories.length === 0
    )
      return;
    if (data && allDramas.length === 0) {
      const currentIndex = categories.findIndex(
        (c) => c.type_id === selectedCategory,
      );
      const next = categories[currentIndex + 1];
      if (next) {
        setSelectedCategory(next.type_id);
      }
    }
  }, [isLoading, data, allDramas, selectedCategory, categories, isSearchMode]);

  const observer = useRef<IntersectionObserver | undefined>(undefined);
  const lastDramaElementRef = useCallback(
    (node: HTMLDivElement) => {
      if (useVirtualization) return;
      if (isLoading) return;
      if (observer.current) observer.current.disconnect();
      // 搜索时不自动翻页，避免为了凑结果连续请求上游
      if (isSearchMode) return;
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      });
      if (node) observer.current.observe(node);
    },
    [
      isLoading,
      hasNextPage,
      isFetchingNextPage,
      useVirtualization,
      fetchNextPage,
      isSearchMode,
    ],
  );

  // 获取分类列表
  useEffect(() => {
    cleanExpiredCache().catch(console.error);

    const fetchCategories = async () => {
      const cats = await getShortDramaCategories();
      setCategories(cats);
      if (cats.length > 0 && !selectedCategory) {
        setSelectedCategory(cats[0].type_id);
      }
    };
    fetchCategories();
  }, []);

  // 监听滚动位置，控制返回顶部按钮显示
  useEffect(() => {
    const getScrollTop = () => {
      return document.body.scrollTop || 0;
    };

    let isRunning = false;
    const checkScrollPosition = () => {
      if (!isRunning) return;

      const scrollTop = getScrollTop();
      const shouldShow = scrollTop > 300;
      setShowBackToTop(shouldShow);

      requestAnimationFrame(checkScrollPosition);
    };

    isRunning = true;
    checkScrollPosition();

    const handleScroll = () => {
      const scrollTop = getScrollTop();
      setShowBackToTop(scrollTop > 300);
    };

    document.body.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      isRunning = false;
      document.body.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // 处理搜索
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  // 返回顶部功能
  const scrollToTop = () => {
    try {
      document.body.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } catch {
      document.body.scrollTop = 0;
    }
  };

  const toggleVirtualization = () => {
    const newValue = !useVirtualization;
    setUseVirtualization(newValue);
    if (typeof window !== 'undefined') {
      localStorage.setItem(
        'useShortDramaVirtualization',
        JSON.stringify(newValue),
      );
    }
  };

  return (
    <PageLayout activePath='/shortdrama'>
      <PageContainer>
        <div>
          {/* 页面标题 */}
          <div className='mb-6'>
            <h1 className='text-2xl sm:text-3xl font-bold text-gray-800 dark:text-gray-200'>
              短剧频道
            </h1>
            <p className='mt-1 text-sm text-gray-600 dark:text-gray-400'>
              精彩短剧，一刷到底
            </p>
          </div>

          {/* 搜索栏 */}
          <div className='mb-6'>
            <div className='relative group'>
              <Search className='absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 dark:text-gray-500 transition-all duration-300 group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400 group-focus-within:scale-110' />
              <input
                type='text'
                placeholder='搜索短剧名称...'
                className='w-full rounded-xl border border-gray-200 bg-white/80 pl-11 pr-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent focus:bg-white shadow-sm hover:shadow-md focus:shadow-lg dark:bg-gray-800/80 dark:text-white dark:placeholder-gray-500 dark:border-gray-700 dark:focus:bg-gray-800 dark:focus:ring-blue-500 transition-all duration-300'
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
          </div>

          {/* 分类筛选 */}
          {categories.length > 0 && (
            <div className='mb-6'>
              <div className='flex items-center space-x-2.5 mb-4'>
                <div className='w-9 h-9 rounded-xl bg-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/30'>
                  <Filter className='h-4 w-4 text-white' />
                </div>
                <span className='text-base font-bold text-gray-900 dark:text-gray-100'>
                  分类筛选
                </span>
                <div className='flex-1'></div>
                <span className='text-xs px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-medium'>
                  {categories.length} 个分类
                </span>
              </div>
              <div className='flex flex-wrap gap-2.5'>
                {categories.map((category, index) => (
                  <button
                    key={category.type_id}
                    onClick={() => setSelectedCategory(category.type_id)}
                    className={`group relative overflow-hidden rounded-xl px-5 py-2.5 text-sm font-medium transition-all duration-300 transform hover:scale-105 ${
                      selectedCategory === category.type_id
                        ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/40'
                        : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-2 border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-md'
                    }`}
                    style={{
                      animation: `fadeInUp 0.3s ease-out ${index * 0.03}s both`,
                    }}
                  >
                    {/* 激活状态的光泽效果 */}
                    {selectedCategory === category.type_id && (
                      <div className='absolute inset-0 bg-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700'></div>
                    )}

                    {/* 未激活状态的悬停背景 */}
                    {selectedCategory !== category.type_id && (
                      <div className='absolute inset-0 bg-blue-50 dark:bg-blue-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300'></div>
                    )}

                    <span className='relative z-10'>{category.type_name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 虚拟化开关 */}
          <div className='flex justify-end mb-4'>
            <label className='flex items-center gap-3 cursor-pointer select-none group'>
              <span className='text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors'>
                虚拟滑动
              </span>
              <div className='relative'>
                <input
                  type='checkbox'
                  className='sr-only peer'
                  checked={useVirtualization}
                  onChange={toggleVirtualization}
                />
                <div className='w-11 h-6 bg-gray-200 rounded-full peer-checked:from-blue-400 peer-checked:to-blue-600 transition-all duration-300 dark:bg-gray-600 dark:peer-checked:from-blue-500 dark:peer-checked:to-blue-700 shadow-inner'></div>
                <div className='absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-all duration-300 peer-checked:translate-x-5 shadow-lg peer-checked:shadow-blue-300 dark:peer-checked:shadow-blue-500/50 peer-checked:scale-105'></div>
                <div className='absolute top-1.5 left-1.5 w-3 h-3 flex items-center justify-center pointer-events-none transition-all duration-300 peer-checked:translate-x-5'>
                  <span className='text-[10px] peer-checked:text-white text-gray-500'>
                    {useVirtualization ? '' : '○'}
                  </span>
                </div>
              </div>
            </label>
          </div>

          {/* 短剧网格 */}
          {useVirtualization ? (
            <VirtualGrid
              items={filteredDramas}
              className='grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
              rowGapClass='pb-4'
              estimateRowHeight={280}
              endReached={() => {
                // 搜索时不自动翻页，由用户点击"加载更多"
                if (!isSearchMode && hasNextPage && !isFetchingNextPage) {
                  fetchNextPage();
                }
              }}
              endReachedThreshold={3}
              restoreKey={`shortdrama:cat:${selectedCategory ?? ''}${isSearchMode ? `:search:${trimmedQuery}` : ''}`}
              renderItem={(drama, index) => (
                <ShortDramaCard drama={drama} priority={index < 30} />
              )}
            />
          ) : (
            <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'>
              {filteredDramas.map((drama, index) => (
                <div
                  key={`${drama.id}-${index}`}
                  ref={
                    index === filteredDramas.length - 1
                      ? lastDramaElementRef
                      : null
                  }
                >
                  <ShortDramaCard drama={drama} />
                </div>
              ))}
            </div>
          )}

          {/* 加载状态 */}
          {(isLoading || isFetchingNextPage) && (
            <div className='mt-8'>
              <div className='flex justify-center mb-6'>
                <div className='flex items-center gap-3 px-6 py-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200/50 dark:border-blue-700/50 shadow-md'>
                  <div className='animate-spin rounded-full h-5 w-5 border-2 border-blue-300 border-t-blue-600 dark:border-blue-700 dark:border-t-blue-400'></div>
                  <span className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                    加载更多短剧...
                  </span>
                </div>
              </div>
              <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'>
                {Array.from({ length: 12 }).map((_, index) => (
                  <div key={index} className='relative overflow-hidden'>
                    <div className='aspect-[2/3] w-full rounded-lg bg-gray-100 dark:bg-gray-800'>
                      <div className='absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-transparent'></div>
                    </div>
                    <div className='mt-2 h-4 rounded bg-gray-100 dark:bg-gray-800 relative overflow-hidden'>
                      <div className='absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-transparent'></div>
                    </div>
                    <div className='mt-1 h-3 w-2/3 rounded bg-gray-100 dark:bg-gray-800 relative overflow-hidden'>
                      <div className='absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-transparent'></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 搜索范围提示：仅搜索已加载内容，可手动加载更多 */}
          {isSearchMode && !isLoading && hasNextPage && (
            <div className='flex flex-col items-center gap-3 mt-6 text-center'>
              <p className='text-xs sm:text-sm text-gray-600 dark:text-gray-400'>
                仅搜索当前分类已加载的 {allDramas.length}{' '}
                部短剧，找不到可以加载更多后再搜
              </p>
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className='px-5 py-2 rounded-lg text-sm font-medium bg-blue-500 hover:bg-blue-600 text-white shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-300'
              >
                {isFetchingNextPage ? '加载中...' : '加载更多'}
              </button>
            </div>
          )}

          {/* 无更多数据提示 */}
          {!isLoading && !hasNextPage && filteredDramas.length > 0 && (
            <div className='flex justify-center mt-12 py-8'>
              <div className='relative px-8 py-5 rounded-2xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200/50 dark:border-blue-700/50 shadow-lg backdrop-blur-sm overflow-hidden'>
                {/* 装饰性背景 */}
                <div className='absolute inset-0 bg-blue-100/20 dark:bg-blue-800/10'></div>

                {/* 内容 */}
                <div className='relative flex flex-col items-center gap-2'>
                  {/* 完成图标 */}
                  <div className='relative'>
                    <div className='w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center shadow-lg'>
                      <svg
                        className='w-7 h-7 text-white'
                        fill='none'
                        stroke='currentColor'
                        viewBox='0 0 24 24'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth='2.5'
                          d='M5 13l4 4L19 7'
                        ></path>
                      </svg>
                    </div>
                    {/* 光圈效果 */}
                  </div>

                  {/* 文字 */}
                  <div className='text-center'>
                    <p className='text-base font-semibold text-gray-800 dark:text-gray-200 mb-1'>
                      已经到底了～
                    </p>
                    <p className='text-xs text-gray-600 dark:text-gray-400'>
                      共 {filteredDramas.length} 部短剧
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 无搜索结果 */}
          {!isLoading && filteredDramas.length === 0 && isSearchMode && (
            <div className='flex justify-center py-16'>
              <div className='relative px-12 py-10 rounded-3xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200/50 dark:border-gray-700/50 shadow-xl backdrop-blur-sm overflow-hidden max-w-md'>
                {/* 装饰性元素 */}

                {/* 内容 */}
                <div className='relative flex flex-col items-center gap-4'>
                  {/* 搜索图标 */}
                  <div className='relative'>
                    <div className='w-24 h-24 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center shadow-lg'>
                      <svg
                        className='w-12 h-12 text-gray-400 dark:text-gray-500'
                        fill='none'
                        stroke='currentColor'
                        viewBox='0 0 24 24'
                      >
                        <path
                          strokeLinecap='round'
                          strokeLinejoin='round'
                          strokeWidth='1.5'
                          d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z'
                        ></path>
                      </svg>
                    </div>
                    {/* 浮动小点装饰 */}
                  </div>

                  {/* 文字内容 */}
                  <div className='text-center space-y-2'>
                    <h3 className='text-xl font-bold text-gray-800 dark:text-gray-200'>
                      没有找到相关短剧
                    </h3>
                    <p className='text-sm text-gray-600 dark:text-gray-400 max-w-xs'>
                      {hasNextPage
                        ? '当前分类已加载的内容里没有匹配项，可以加载更多、换个关键词或切换分类'
                        : '换个关键词试试，或者切换其他分类'}
                    </p>
                  </div>

                  {/* 按钮 */}
                  <button
                    onClick={() => handleSearch('')}
                    className='mt-2 px-6 py-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all duration-300 hover:scale-105'
                  >
                    清除搜索条件
                  </button>

                  {/* 装饰线 */}
                  <div className='w-16 h-1 bg-transparent rounded-full'></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </PageContainer>

      {/* 返回顶部悬浮按钮 */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 md:bottom-6 right-6 z-500 w-12 h-12 bg-blue-500/90 hover:bg-blue-500 text-white rounded-full shadow-lg backdrop-blur-sm transition-all duration-300 ease-in-out flex items-center justify-center group ${
          showBackToTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        aria-label='返回顶部'
      >
        <ChevronUp className='w-6 h-6 transition-transform group-hover:scale-110' />
      </button>
    </PageLayout>
  );
}
