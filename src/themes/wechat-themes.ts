import type { WechatThemeId } from '../types.ts'

export const DEFAULT_WECHAT_THEME: WechatThemeId = 'editorial'
export const WECHAT_THEME_STORAGE_KEY = 'rin-folio:wechat-theme'

export interface WechatThemeDefinition {
  id: WechatThemeId
  label: string
  name: string
  accent: string
  headingSizes: readonly [number, number, number, number, number, number]
  css: string
  mermaidThemeVariables: Record<string, string>
}

export const WECHAT_THEMES: readonly WechatThemeDefinition[] = [
  {
    id: 'editorial',
    label: '纸本',
    name: '纸本暖珀',
    accent: '#b45309',
    headingSizes: [20, 18, 16, 15, 15, 15],
    css: `
h1 {
  padding-bottom: 10px;
  border-bottom: 1px solid #e7e5e4;
}

h2 {
  padding-left: 10px;
  border-left: 3px solid #b45309;
}

blockquote {
  background: #faf8f5;
  border-left: 3px solid #d6d3d1;
  border-radius: 0 4px 4px 0;
  color: #525252;
}

blockquote p {
  color: #525252;
}
`,
    mermaidThemeVariables: {
      background: '#ffffff',
      primaryColor: '#faf8f5',
      primaryBorderColor: '#b45309',
      primaryTextColor: '#1c1917',
      lineColor: '#78716c',
      secondaryColor: '#f5f2ed',
      tertiaryColor: '#ffffff',
    },
  },
  {
    id: 'enterprise',
    label: '企微',
    name: '澄澈企微',
    accent: '#2563eb',
    headingSizes: [20, 17, 16, 15, 15, 15],
    css: `
p,
ul,
ol,
li p {
  line-height: 1.80;
  color: #1e293b;
}

h1,
h2,
h3,
h4,
h5,
h6,
strong {
  color: #0f172a;
}

h1 {
  padding-bottom: 10px;
  border-bottom: 2px solid #2563eb;
}

h2 {
  font-size: 17px;
  background: #f0f6ff;
  border-left: 4px solid #2563eb;
  padding: 7px 12px;
  border-radius: 0 4px 4px 0;
  color: #0f172a;
}

h3 {
  color: #1d4ed8;
}

h3 strong {
  color: #1d4ed8;
}

blockquote {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-top: 3px solid #2563eb;
  border-radius: 4px;
  padding: 12px 16px;
  line-height: 1.80;
  color: #334155;
}

blockquote p {
  line-height: 1.80;
  color: #334155;
}

table {
  color: #1e293b;
}

th {
  background: #eff6ff;
  color: #1e3a8a;
  border: 1px solid #dbeafe;
  border-bottom: 2px solid #93c5fd;
}

td {
  border: 1px solid #e2e8f0;
}

pre {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

code {
  background: #eff6ff;
  color: #1e40af;
}

pre code {
  background: transparent;
  color: #1e293b;
}

hr {
  border-top: 1px solid #dbeafe;
}

a {
  color: #2563eb;
  border-bottom: 1px solid rgba(37, 99, 235, 0.35);
}
`,
    mermaidThemeVariables: {
      background: '#ffffff',
      primaryColor: '#f0f6ff',
      primaryBorderColor: '#2563eb',
      primaryTextColor: '#0f172a',
      lineColor: '#64748b',
      secondaryColor: '#eff6ff',
      tertiaryColor: '#ffffff',
    },
  },
  {
    id: 'geek',
    label: '极客',
    name: '冷岩极客',
    accent: '#0284c7',
    headingSizes: [20, 18, 16, 15, 15, 15],
    css: `
p,
ul,
ol,
li p {
  line-height: 1.78;
  color: #27272a;
}

h1,
h2,
h3,
h4,
h5,
h6,
strong {
  color: #09090b;
}

h1 {
  padding-bottom: 8px;
  border-bottom: 1.5px solid #18181b;
}

h2 {
  font-size: 18px;
  padding-bottom: 6px;
  border-bottom: 1px solid #e4e4e7;
  color: #09090b;
}

blockquote {
  background: #f4f4f5;
  border-left: 3px solid #18181b;
  border-radius: 0;
  padding: 10px 14px;
  line-height: 1.78;
  color: #3f3f46;
}

blockquote p {
  line-height: 1.78;
  color: #3f3f46;
}

table {
  color: #27272a;
}

th {
  background: #f4f4f5;
  color: #09090b;
  border: 1px solid #e4e4e7;
  border-bottom: 1.5px solid #a1a1aa;
}

td {
  border: 1px solid #e4e4e7;
}

pre {
  background: #f4f4f5;
  border: 1px solid #d4d4d8;
  border-left: 3px solid #0284c7;
  border-radius: 4px;
  padding: 14px 16px;
}

code {
  background: #eef6fb;
  color: #0369a1;
  padding: 2px 5px;
  border-radius: 3px;
}

pre code {
  background: transparent;
  color: #18181b;
  padding: 0;
  border-radius: 0;
}

hr {
  border-top: 1px solid #e4e4e7;
}

a {
  color: #0369a1;
  border-bottom: 1px solid rgba(3, 105, 161, 0.35);
}
`,
    mermaidThemeVariables: {
      background: '#ffffff',
      primaryColor: '#f4f4f5',
      primaryBorderColor: '#0284c7',
      primaryTextColor: '#09090b',
      lineColor: '#52525b',
      secondaryColor: '#eef6fb',
      tertiaryColor: '#ffffff',
    },
  },
  {
    id: 'forest',
    label: '松烟',
    name: '松烟人文',
    accent: '#15803d',
    headingSizes: [20, 17, 16, 15, 15, 15],
    css: `
p,
ul,
ol,
li p {
  line-height: 1.84;
  color: #26332b;
}

h1,
h2,
h3,
h4,
h5,
h6,
strong {
  color: #14261c;
}

h1 {
  text-align: center;
  padding-bottom: 12px;
  border-bottom: 1px solid #dce8e0;
}

h2 {
  font-size: 17px;
  display: table;
  padding: 4px 10px;
  background: #ecfdf3;
  color: #14532d;
  border-bottom: 2px solid #15803d;
  border-radius: 2px;
}

h2 strong {
  color: #14532d;
}

blockquote {
  background: #f2f8f4;
  border-left: 3px solid #15803d;
  border-radius: 0 4px 4px 0;
  padding: 12px 16px;
  line-height: 1.84;
  color: #3f5247;
}

blockquote p {
  line-height: 1.84;
  color: #3f5247;
}

table {
  color: #26332b;
}

th {
  background: #f2f8f4;
  color: #14532d;
  border: 1px solid #dce8e0;
  border-bottom: 1.5px solid #86efac;
}

td {
  border: 1px solid #dce8e0;
}

pre {
  background: #f2f8f4;
  border: 1px solid #dce8e0;
}

code {
  background: #ecfdf3;
  color: #166534;
}

pre code {
  background: transparent;
  color: #14261c;
}

hr {
  border-top: 1px solid #dce8e0;
}

a {
  color: #15803d;
  border-bottom: 1px solid rgba(21, 128, 61, 0.35);
}
`,
    mermaidThemeVariables: {
      background: '#ffffff',
      primaryColor: '#f2f8f4',
      primaryBorderColor: '#15803d',
      primaryTextColor: '#14261c',
      lineColor: '#4d5e54',
      secondaryColor: '#ecfdf3',
      tertiaryColor: '#ffffff',
    },
  },
] as const

const THEME_MAP = new Map<string, WechatThemeDefinition>(
  WECHAT_THEMES.map((theme) => [theme.id, theme]),
)

export function isWechatThemeId(value: unknown): value is WechatThemeId {
  return typeof value === 'string' && THEME_MAP.has(value)
}

export function normalizeWechatThemeId(value: unknown): WechatThemeId {
  return isWechatThemeId(value) ? value : DEFAULT_WECHAT_THEME
}

export function getWechatTheme(id?: unknown): WechatThemeDefinition {
  return THEME_MAP.get(normalizeWechatThemeId(id))!
}

export function loadWechatTheme(storage?: Pick<Storage, 'getItem'> | null): WechatThemeId {
  try {
    return normalizeWechatThemeId(storage?.getItem(WECHAT_THEME_STORAGE_KEY))
  } catch {
    return DEFAULT_WECHAT_THEME
  }
}

export function saveWechatTheme(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  themeId: WechatThemeId,
): void {
  try {
    storage?.setItem(WECHAT_THEME_STORAGE_KEY, normalizeWechatThemeId(themeId))
  } catch {
    /* localStorage unavailable */
  }
}
