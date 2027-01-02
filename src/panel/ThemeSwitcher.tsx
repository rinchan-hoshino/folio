import { WECHAT_THEMES } from '../themes/wechat-themes.ts'
import type { WechatThemeId } from '../types.ts'

interface ThemeSwitcherProps {
  value: WechatThemeId
  disabled: boolean
  onChange: (themeId: WechatThemeId) => void
}

export function ThemeSwitcher({ value, disabled, onChange }: ThemeSwitcherProps) {
  return (
    <div class="theme-row">
      <span class="theme-label">主题</span>
      <div class="theme-group" role="radiogroup" aria-label="公众号排版主题">
        {WECHAT_THEMES.map((theme) => {
          const active = value === theme.id
          return (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              data-cf-action=""
              class={active ? 'theme-btn active' : 'theme-btn'}
              style={{ '--theme-accent': theme.accent } as Record<string, string>}
              title={theme.name}
              onClick={() => onChange(theme.id)}
            >
              <span class="theme-dot" style={{ background: theme.accent }} />
              <span>{theme.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
