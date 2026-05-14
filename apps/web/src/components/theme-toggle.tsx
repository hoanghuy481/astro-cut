"use client";

import { useEffect, useState } from "react"; // Thêm dòng này
import { Button } from "./ui/button";
import { useTheme } from "next-themes";
import { cn } from "@/utils/ui";
import { Sun03Icon, Moon02Icon } from "@hugeicons/core-free-icons"; // Nên thêm icon mặt trăng
import { HugeiconsIcon } from "@hugeicons/react";

interface ThemeToggleProps {
  className?: string;
  iconClassName?: string;
  onToggle?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function ThemeToggle({
  className,
  iconClassName,
  onToggle,
}: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // useEffect này chỉ chạy sau khi component đã mounted trên trình duyệt
  useEffect(() => {
    setMounted(true);
  }, []);

  // Nếu chưa mounted, render một bản "giữ chỗ" để tránh lệch HTML giữa Server và Client
  if (!mounted) {
    return (
      <Button size="icon" variant="ghost" className={cn("size-8", className)} disabled>
        <HugeiconsIcon icon={Sun03Icon} className={cn("!size-[1.1rem]", iconClassName)} />
      </Button>
    );
  }

  return (
    <Button
      size="icon"
      variant="ghost"
      className={cn("size-8", className)}
      onClick={(e) => {
        setTheme(theme === "dark" ? "light" : "dark");
        onToggle?.(e);
      }}
    >
      {/* Logic đổi icon tùy theo theme (tùy chọn) */}
      <HugeiconsIcon 
        icon={theme === "dark" ? Sun03Icon : Moon02Icon} 
        className={cn("!size-[1.1rem]", iconClassName)} 
      />
      
      <span className="sr-only">
        {theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
      </span>
    </Button>
  );
}