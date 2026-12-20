import type { Link, T } from './profile'

type Project = {
  title: string
  tag: string
  repo: string
  description: T
  note?: T
  links: Link[]
}

export const projects: Project[] = [
  {
    title: 'AAAAGENT',
    tag: 'Independent',
    repo: 'AAAAGENT',
    description: {
      zh: '独立开发的桌面数字人 Agent，融合 Live2D、实时语音与日常工作流，支持 macOS 与 Windows。',
      en: 'Independent desktop companion Agent combining Live2D, real-time voice, and daily workflows across macOS and Windows.',
    },
    links: [
      { label: 'GitHub', href: 'https://github.com/phoiex/AAAAGENT' },
    ],
  },
  {
    title: 'CogniAND',
    tag: 'ANDLAB',
    repo: 'CogniAND-An-online-platform-for-cognitive-psychological-neuroscience-experiments-and-assessment',
    description: {
      zh: '面向认知、心理学与神经科学实验及评估的在线平台，涵盖实验任务、评估量表、3D 脑模型与研究数据管理。',
      en: 'An online platform for cognitive, psychological, and neuroscience experiments and assessments, featuring interactive tasks, scales, 3D brain visualization, and research data workflows.',
    },
    links: [
      { label: 'Website', href: 'https://cogniand.com/' },
      { label: 'Docs', href: 'https://docs.cogniand.com/' },
      {
        label: 'GitHub',
        href: 'https://github.com/phoiex/CogniAND-An-online-platform-for-cognitive-psychological-neuroscience-experiments-and-assessment',
      },
    ],
  },
  {
    title: 'deslop-zh',
    tag: 'Open Source Skill',
    repo: 'deslop-zh',
    description: {
      zh: '自己写的一套中文写作去 AI 味 Skill。',
      en: 'A custom skill for removing AI writing slop in Chinese.',
    },
    note: {
      zh: '备注：对 Gemini 有用，对 GPT 目前还没找到很好的办法。',
      en: "Note: works well on Gemini; still haven't found a reliable way to tame GPT.",
    },
    links: [{ label: 'GitHub', href: 'https://github.com/phoiex/deslop-zh' }],
  },
  {
    title: 'S3 Gallery',
    tag: 'Web Archive',
    repo: 's3-gallery',
    description: {
      zh: '持续维护的网站收藏画廊，收录 87 个独立与创意网站，每站配有一张原创海报，用于留存网页设计参考。',
      en: 'An ongoing curated archive of 87 indie & creative websites, each paired with an original poster for web-design reference.',
    },
    links: [
      { label: 'Gallery', href: 'https://phoiex.github.io/s3-gallery/' },
      { label: 'GitHub', href: 'https://github.com/phoiex/s3-gallery' },
    ],
  },
]

export const exploring = [
  {
    title: {
      zh: '开放式长上下文知识追踪（KT）',
      en: 'Open-Ended Long-Context Knowledge Tracing (KT)',
    },
    description: {
      zh: '探索摆脱封闭题库 ID，以长上下文与持久状态建模刻画跨领域学习者的动态知识演变。',
      en: 'Moving beyond closed question-ID banks by modeling cross-domain learner states with long-context and persistent state representations.',
    },
  },
  {
    title: {
      zh: '音频基础模型与可控表达',
      en: 'Audio Foundation Models & Controllable Speech',
    },
    description: {
      zh: '面向音频理解、声学表征与自然韵律语音合成的持续探索。',
      en: 'Ongoing exploration across audio understanding, acoustic representation probing, and natural prosody speech synthesis.',
    },
  },
]
