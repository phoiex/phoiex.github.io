export type Lang = 'zh' | 'en'
export type T = Record<Lang, string>
export type Link = { label: string; href: string }

export const headings = {
  about: { zh: '关于我', en: 'About' },
  research: { zh: '研究', en: 'Research' },
  works: { zh: '作品', en: 'Works' },
  exploring: { zh: '在研探索', en: 'Exploring' },
  publications: { zh: '代表论文', en: 'Publications' },
  journey: { zh: '经历', en: 'Journey' },
  gallery: { zh: '画廊', en: 'Gallery' },
  now: { zh: '近况', en: 'Now' },
  plans: { zh: '计划', en: 'Plans' },
} satisfies Record<string, T>

export const nav = [
  { id: 'research', label: headings.research },
  { id: 'works', label: headings.works },
  { id: 'publications', label: { zh: '论文', en: 'Papers' } },
  { id: 'gallery', label: headings.gallery },
  { id: 'journey', label: { zh: '履历', en: 'Journey' } },
  { id: 'plans', label: headings.plans },
]

export const gallery = {
  lead: { zh: '星空、雪山、山海与旅途光影。', en: 'Starlight, snow peaks, and passing light.' },
  empty: { zh: '整理中。', en: 'Photos coming soon.' },
}

const email = 'bingponingmeng@gmail.com'
const github = { label: 'GitHub', href: 'https://github.com/phoiex' }

export const profile = {
  brand: 'phoiex',
  eyebrow: {
    zh: 'MACAU · 22.19°N · 澳门大学 博士零年级',
    en: 'MACAU · 22.19°N · INCOMING PH.D. @ UNIVERSITY OF MACAU',
  },
  title: { zh: '冰柠檬', en: 'Ice Lemon' },
  subtitle: {
    zh: '长上下文架构、音频大模型与人机交互。',
    en: 'Long-context architectures, audio foundation models, and human-AI interaction.',
  },
  links: [
    github,
    { label: 'Papers', href: '#publications' },
    { label: 'Email', href: 'mailto:' + email },
  ],
  about: [
    {
      zh: '冰柠檬（phoiex），澳门大学人工智能硕士，澳门大学博士零年级。兼任 NLP2CT（人工智能与机器翻译）与 ANDLAB（认知科学与脑科学）实验室的研究助理，同时在银河智学（字节系 AI 教育创业公司）担任算法实习生。',
      en: 'Ice Lemon (phoiex). M.Sc. in AI & Incoming Ph.D. Student at the University of Macau. Research Assistant at NLP2CT (Natural Language Processing & Machine Translation) and ANDLAB (Cognitive Science & Brain Science), and Algorithm Intern at Yinhe Zhixue (a ByteDance-affiliated AI EdTech startup).',
    },
    {
      zh: '主攻底层模型与表征机理，日常用ai生产一些小垃圾。目前的工作主要沿着三条线索展开：',
      en: 'Focusing on foundational model mechanisms and representations, while casually making small AI side-junk on the side. Current work follows three threads:',
    },
  ],
  email,
  copyright: '© 2026 Ice Lemon (phoiex)',
  footerLinks: [{ label: email, href: 'mailto:' + email }, github],
}
