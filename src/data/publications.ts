import type { Link, T } from './profile'

export type PaperTopic = 'all' | 'affective' | 'long-context' | 'audio' | 'multimodal'

export type Publication = {
  venue: string
  status?: 'accepted' | 'review' | 'published'
  topics: Exclude<PaperTopic, 'all'>[]
  role: T
  title: string
  description: T
  links: Link[]
}

export const paperFilters: { id: PaperTopic; label: T }[] = [
  { id: 'all', label: { zh: '全部', en: 'All' } },
  { id: 'affective', label: { zh: '情感与共情', en: 'Affective' } },
  { id: 'long-context', label: { zh: '长上下文', en: 'Long-Context' } },
  { id: 'audio', label: { zh: '音频模型', en: 'Audio' } },
  { id: 'multimodal', label: { zh: '多模态', en: 'Multimodal' } },
]

const coFirst = { zh: '共同第一作者', en: 'Co-first Author' }

export const publications: Publication[] = [
  {
    venue: 'ACL 2026 Main',
    status: 'published',
    topics: ['affective', 'multimodal'],
    role: coFirst,
    title:
      'EmoS: A High-Fidelity Multimodal Benchmark for Fine-grained Streaming Emotional Understanding',
    description: {
      zh: '构建 9,403 条静态样本与 50 段连续独白的中英双语流式情感基准，设计双层标注、分歧聚合与情感转折评测。',
      en: 'A bilingual streaming emotional understanding benchmark with 9,403 static samples and 50 continuous monologues, featuring two-level annotation, disagreement aggregation, and emotion transition evaluation.',
    },
    links: [
      { label: 'Paper', href: 'https://aclanthology.org/2026.acl-long.1813/' },
      { label: 'Code', href: 'https://github.com/NLP2CT/EmoS' },
    ],
  },
  {
    venue: 'AACL-IJCNLP 2026 Main · Oral',
    status: 'published',
    topics: ['affective', 'audio'],
    role: coFirst,
    title:
      'Encoded but Not Express: Probing Subtle Speech-Conditioned Emotion in Large Audio Language Models',
    description: {
      zh: '通过逐层线性探针、副语言扰动与残差回注，分析大音频语言模型各层对细微语音情感的编码与表达鸿沟（约 5,200 条细粒度样本）。',
      en: 'Layer-wise linear probing, paralinguistic perturbations, and residual patching revealing the gap between encoding and expressing subtle speech emotions across ~5,200 fine-grained samples.',
    },
    links: [
      { label: 'Paper', href: 'https://aclanthology.org/2026.aacl-long.262/' },
      {
        label: 'Program',
        href: 'https://2026.aaclnet.org/program/oral_program/#session-52-multimodal-medical-and-embodied-models',
      },
    ],
  },
  {
    venue: 'Findings of AACL-IJCNLP 2026',
    status: 'published',
    topics: ['affective', 'audio'],
    role: coFirst,
    title:
      'BAEmpEval: A Framework for Probing Large Audio Language Models on Multidimensional Empathetic Response Assessment',
    description: {
      zh: '构建六维共情评测与 1,007 条人工金标准，分析大音频语言模型的判断偏置与模态依赖。',
      en: 'A six-dimensional empathy evaluation framework with 1,007 human gold standards analyzing judgment biases and modality dependence in LALMs.',
    },
    links: [{ label: 'Paper', href: 'https://aclanthology.org/2026.findings-aacl.121/' }],
  },
  {
    venue: 'Under Review',
    status: 'review',
    topics: ['long-context'],
    role: { zh: '第一作者', en: 'First Author' },
    title: 'Stateful Long-Context Knowledge Tracing: Generalizing Beyond Closed Question Banks',
    description: {
      zh: '结合大模型长上下文窗口与持久状态记忆机制，摆脱封闭题库 ID 与手工知识点标签限制，从完整题面与长文本作答轨迹建模跨领域学习状态。',
      en: 'Combining long-context foundation models with persistent stateful memory to move beyond closed question-ID banks and manual knowledge tags, modeling cross-domain learner trajectories directly from full problems and responses.',
    },
    links: [],
  },
  {
    venue: 'Under Review',
    status: 'review',
    topics: ['affective', 'multimodal'],
    role: { zh: '第一作者', en: 'First Author' },
    title:
      'Beyond Average Contribution: Class-Conditional Modality-Missingness Signatures Across Emotion Datasets, Models, and Humans',
    description: {
      zh: '在 6 个数据集与 90 人实验中研究模态缺失引起的样本级决策迁移与跨模态融合机制。',
      en: 'Investigating sample-level decision shifts under modality missingness across 6 datasets and a 90-participant human study.',
    },
    links: [],
  },
  {
    venue: 'AIAHPC 2024',
    status: 'published',
    topics: ['multimodal'],
    role: { zh: '本科研究', en: 'Undergraduate Research' },
    title: 'Fine-Grained Classification via Knowledge Distillation & Multi-Model Pyramid Training',
    description: {
      zh: '知识蒸馏、多模型金字塔训练框架与细粒度分类研究。',
      en: 'Knowledge distillation, multi-model pyramid training framework, and fine-grained classification.',
    },
    links: [],
  },
]
