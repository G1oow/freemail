import type { ThemeName } from "@freemail/ui/theme/theme";

/**
 * 邮件正文是独立 iframe 文档，不会继承应用主题。
 * 深色模式用经典的反色 + 色相旋转让白色邮件背景变暗；图片/视频再反色一次保持原样。
 */
const LIGHT_THEME_CSS = `
:root { color-scheme: light; }
html, body { background: #ffffff !important; color: #0f172a !important; }
`;

// 内部先按浅色默认值渲染，再由 filter 整体反色，避免 UA 的深色默认白字被反成黑字
const DARK_THEME_CSS = `
:root { color-scheme: light; }
html { background: #141414 !important; }
body { background: #ebebeb !important; color: #000000 !important; filter: invert(1) hue-rotate(180deg); }
img, video, picture, canvas, svg { filter: invert(1) hue-rotate(180deg); }
`;

/** 给邮件 HTML 注入主题样式；兼容完整文档与 HTML 片段 */
export function buildThemedEmailHtml(html: string, theme: ThemeName): string {
  const css = theme === "dark" ? DARK_THEME_CSS : LIGHT_THEME_CSS;
  const styleTag = `<style data-freemail-email-theme>${css}</style>`;

  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (match) => `${match}${styleTag}`);
  }
  if (/<html[^>]*>/i.test(html)) {
    return html.replace(/<html[^>]*>/i, (match) => `${match}<head>${styleTag}</head>`);
  }
  return `${styleTag}${html}`;
}
