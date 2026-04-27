'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', label: '仪表盘', icon: '◈' },
  { href: '/setup', label: '环境设置', icon: '⚙' },
  { href: '/tokens', label: '代币管理', icon: '◆' },
  { href: '/pool', label: '池子管理', icon: '◉' },
  { href: '/learn', label: 'CLMM 学习', icon: '◎' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 border-r border-border flex flex-col shrink-0 bg-card">
      <div className="p-4 border-b border-border">
        <h1 className="text-sm font-bold tracking-tight">Raydium CLMM</h1>
        <p className="text-xs text-muted-foreground mt-0.5">教学探索器</p>
      </div>

      <nav className="flex-1 p-2 space-y-0.5">
        {navItems.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground font-medium'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-border">
        <p className="text-[10px] text-muted-foreground">
          Solana Localnet
        </p>
      </div>
    </aside>
  );
}
