export const categories = [
  { slug: 'dev', name: '개발', note: '' },
  { slug: 'ctf', name: 'CTF/Wargame', note: '' },
  { slug: 'bugbounty', name: 'Bug Bounty', note: '' },
  { slug: 'docs', name: '블로그/기술문서', note: '' },
  { slug: 'paper', name: '논문/컨퍼런스', note: '' },
  { slug: 'cert', name: '공모전/자격증', note: '' },
] as const;

export type CategorySlug = (typeof categories)[number]['slug'];

export const categoryName = (slug: string) =>
  categories.find((c) => c.slug === slug)?.name ?? slug;

export const links = [
  { label: '소개', href: '/about/' },
  { label: 'GitHub', href: 'https://github.com/mallangmollangquokka' },
  { label: '포트폴리오', href: 'https://claude.ai/artifact/EbpcGWFCVQSPHVf6y7dqLT' },
  { label: '네이버 블로그', href: 'https://blog.naver.com/suj050611' },
];

export const fmtDate = (d: Date) =>
  `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
