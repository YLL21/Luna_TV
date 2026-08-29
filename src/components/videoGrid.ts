/**
 * 全站统一的海报网格布局类。
 * - 移动端固定 3 列、小间距
 * - sm 起按最小 11rem 自适应列数（auto-fill），间距放大
 * 各页面（首页/豆瓣/搜索/短剧/源浏览器等）直接引用，保证跨页对齐一致。
 */
export const VIDEO_GRID_CLASS =
  'justify-start grid grid-cols-3 gap-x-2 gap-y-14 sm:gap-y-20 px-0 sm:grid-cols-[repeat(auto-fill,_minmax(11rem,_1fr))] sm:gap-x-8';

/** 虚拟化网格变体（VirtualGrid 自带行距控制，无 justify-start） */
export const VIDEO_GRID_GRID_CLASS = VIDEO_GRID_CLASS.replace(
  'justify-start ',
  '',
);

/** 骨架屏网格（与 VIDEO_GRID_CLASS 相同，供 loading 态使用） */
export const VIDEO_GRID_SKELETON_CLASS = VIDEO_GRID_CLASS;
