import type { T } from './profile'

export type GalleryCategory = 'featured' | 'all' | 'alpine' | 'aerial' | 'japan' | 'moments'

export const galleryCategories: { id: GalleryCategory; label: T }[] = [
  { id: 'featured', label: { zh: '精选', en: 'Featured' } },
  { id: 'alpine', label: { zh: '星空与山海', en: 'Alpine & Sky' } },
  { id: 'aerial', label: { zh: '航拍俯瞰', en: 'Aerial' } },
  { id: 'japan', label: { zh: '京都与东京', en: 'Japan' } },
  { id: 'moments', label: { zh: '光影瞬间', en: 'Moments' } },
  { id: 'all', label: { zh: '全部', en: 'All' } },
]

export const viewerLabels = {
  album: { zh: '画册', en: 'Folio' },
  reel: { zh: '横卷', en: 'Film reel' },
  open: { zh: '查看大图', en: 'View photo' },
  viewer: { zh: '照片浏览', en: 'Photo viewer' },
  close: { zh: '关闭', en: 'Close' },
  previous: { zh: '上一张', en: 'Previous' },
  next: { zh: '下一张', en: 'Next' },
  viewAll: { zh: '浏览全部摄影作品', en: 'Explore all photographs' },
  backFeatured: { zh: '回到主页精选', en: 'Back to curated selection' },
}
