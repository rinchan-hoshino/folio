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

interface ThemeStyleSpec {
  lineHeight: string
  bodyColor: string
  headingColor: string
  h1: string
  h2: string
  extraHeadings?: string
  blockquote: string
  blockquoteColor: string
  thBg: string
  thColor: string
  thBorder: string
  thBorderBottom: string
  tdBorder: string
  pre: string
  codeBg: string
  codeColor: string
  codeExtra?: string
  preCodeColor: string
  preCodeExtra?: string
  hrBorder: string
  linkColor: string
  linkBorder: string
}

function buildThemeCss(spec: ThemeStyleSpec): string {
  return `
p,
ul,
ol,
li p {
  line-height: ${spec.lineHeight};
  color: ${spec.bodyColor};
}

h1,
h2,
h3,
h4,
h5,
h6,
strong {
  color: ${spec.headingColor};
}

h1 {
${spec.h1}
}

h2 {
${spec.h2}
}
${spec.extraHeadings ?? ''}
blockquote {
${spec.blockquote}
  line-height: ${spec.lineHeight};
  color: ${spec.blockquoteColor};
}

blockquote p {
  line-height: ${spec.lineHeight};
  color: ${spec.blockquoteColor};
}

table {
  color: ${spec.bodyColor};
}

th {
  background: ${spec.thBg};
  color: ${spec.thColor};
  border: 1px solid ${spec.thBorder};
  border-bottom: ${spec.thBorderBottom};
}

td {
  border: 1px solid ${spec.tdBorder};
}

pre {
${spec.pre}
}

code {
  background: ${spec.codeBg};
  color: ${spec.codeColor};
${spec.codeExtra ?? ''}}

pre code {
  background: transparent;
  color: ${spec.preCodeColor};
${spec.preCodeExtra ?? ''}}

hr {
  border-top: 1px solid ${spec.hrBorder};
}

a {
  color: ${spec.linkColor};
  border-bottom: 1px solid ${spec.linkBorder};
}
`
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
    css: buildThemeCss({
      lineHeight: '1.80',
      bodyColor: '#1e293b',
      headingColor: '#0f172a',
      h1: '  padding-bottom: 10px;\n  border-bottom: 2px solid #2563eb;',
      h2: '  font-size: 17px;\n  background: #f0f6ff;\n  border-left: 4px solid #2563eb;\n  padding: 7px 12px;\n  border-radius: 0 4px 4px 0;\n  color: #0f172a;',
      extraHeadings: '\nh3,\nh3 strong {\n  color: #1d4ed8;\n}\n',
      blockquote:
        '  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  border-top: 3px solid #2563eb;\n  border-radius: 4px;\n  padding: 12px 16px;',
      blockquoteColor: '#334155',
      thBg: '#eff6ff',
      thColor: '#1e3a8a',
      thBorder: '#dbeafe',
      thBorderBottom: '2px solid #93c5fd',
      tdBorder: '#e2e8f0',
      pre: '  background: #f8fafc;\n  border: 1px solid #e2e8f0;',
      codeBg: '#eff6ff',
      codeColor: '#1e40af',
      preCodeColor: '#1e293b',
      hrBorder: '#dbeafe',
      linkColor: '#2563eb',
      linkBorder: 'rgba(37, 99, 235, 0.35)',
    }),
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
    css: buildThemeCss({
      lineHeight: '1.78',
      bodyColor: '#27272a',
      headingColor: '#09090b',
      h1: '  padding-bottom: 8px;\n  border-bottom: 1.5px solid #18181b;',
      h2: '  font-size: 18px;\n  padding-bottom: 6px;\n  border-bottom: 1px solid #e4e4e7;\n  color: #09090b;',
      blockquote:
        '  background: #f4f4f5;\n  border-left: 3px solid #18181b;\n  border-radius: 0;\n  padding: 10px 14px;',
      blockquoteColor: '#3f3f46',
      thBg: '#f4f4f5',
      thColor: '#09090b',
      thBorder: '#e4e4e7',
      thBorderBottom: '1.5px solid #a1a1aa',
      tdBorder: '#e4e4e7',
      pre: '  background: #f4f4f5;\n  border: 1px solid #d4d4d8;\n  border-left: 3px solid #0284c7;\n  border-radius: 4px;\n  padding: 14px 16px;',
      codeBg: '#eef6fb',
      codeColor: '#0369a1',
      codeExtra: '  padding: 2px 5px;\n  border-radius: 3px;\n',
      preCodeColor: '#18181b',
      preCodeExtra: '  padding: 0;\n  border-radius: 0;\n',
      hrBorder: '#e4e4e7',
      linkColor: '#0369a1',
      linkBorder: 'rgba(3, 105, 161, 0.35)',
    }),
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
    css: buildThemeCss({
      lineHeight: '1.84',
      bodyColor: '#26332b',
      headingColor: '#14261c',
      h1: '  text-align: center;\n  padding-bottom: 12px;\n  border-bottom: 1px solid #dce8e0;',
      h2: '  font-size: 17px;\n  display: table;\n  padding: 4px 10px;\n  background: #ecfdf3;\n  color: #14532d;\n  border-bottom: 2px solid #15803d;\n  border-radius: 2px;',
      extraHeadings: '\nh2 strong {\n  color: #14532d;\n}\n',
      blockquote:
        '  background: #f2f8f4;\n  border-left: 3px solid #15803d;\n  border-radius: 0 4px 4px 0;\n  padding: 12px 16px;',
      blockquoteColor: '#3f5247',
      thBg: '#f2f8f4',
      thColor: '#14532d',
      thBorder: '#dce8e0',
      thBorderBottom: '1.5px solid #86efac',
      tdBorder: '#dce8e0',
      pre: '  background: #f2f8f4;\n  border: 1px solid #dce8e0;',
      codeBg: '#ecfdf3',
      codeColor: '#166534',
      preCodeColor: '#14261c',
      hrBorder: '#dce8e0',
      linkColor: '#15803d',
      linkBorder: 'rgba(21, 128, 61, 0.35)',
    }),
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
