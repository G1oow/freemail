import * as React from "react";
import { Moon, Sun } from "@phosphor-icons/react";
import { Icon } from "@freemail/ui/components/ui/icon";
import { IconButton } from "@freemail/ui/components/ui/icon-button";
import { applyTheme, getCurrentTheme, persistTheme, type ThemeName } from "@freemail/ui/theme/theme";

export function ThemeToggle() {
  const [theme, setTheme] = React.useState<ThemeName>(() => getCurrentTheme());

  const toggle = () => {
    const next: ThemeName = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    persistTheme(next);
    setTheme(next);
  };

  return (
    <IconButton
      label={theme === "dark" ? "切换到浅色模式" : "切换到深色模式"}
      variant="ghost"
      compact
      onClick={toggle}
    >
      <Icon icon={theme === "dark" ? Sun : Moon} />
    </IconButton>
  );
}
