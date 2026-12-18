import {
  DEFAULT_THEME,
  SYSTEM_THEME_QUERY,
  THEME_ATTRIBUTE,
  THEME_META_COLORS,
  THEME_STORAGE_KEY,
} from "@freemail/ui/theme/theme";

const json = JSON.stringify;

/**
 * 在 <head> 里同步执行，首帧前就写好 data-theme，避免浅色主题闪一下深色。
 * 逻辑与 theme.ts 的 parseTheme/getSystemTheme/applyTheme 保持一致。
 */
export const THEME_INIT_SCRIPT =
  "(function(){try{var t;try{" +
  `t=window.localStorage.getItem(${json(THEME_STORAGE_KEY)});` +
  "}catch(e){}" +
  `if(t!=="light"&&t!=="dark"){t=${json(DEFAULT_THEME)};try{` +
  `if(window.matchMedia(${json(SYSTEM_THEME_QUERY)}).matches)t="light";` +
  "}catch(e){}}" +
  `var d=document.documentElement;d.setAttribute(${json(THEME_ATTRIBUTE)},t);` +
  `var m=document.querySelector('meta[name="theme-color"]');` +
  `if(m)m.setAttribute("content",t==="light"?${json(THEME_META_COLORS.light)}:${json(THEME_META_COLORS.dark)});` +
  "}catch(e){}})();";
