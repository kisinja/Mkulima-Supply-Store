// components/admin/Sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Newspaper,
  Package,
  FileSpreadsheet,
  ShoppingBag,
  FolderTree,
  Users,
  Settings,
  Leaf,
  ExternalLink,
  X,
  type LucideIcon,
} from "lucide-react";

interface NavLink {
  name: string;
  href: string;
  icon: LucideIcon;
}

interface NavGroup {
  label: string | null; // null = no heading (top of the menu)
  items: NavLink[];
}

const groups: NavGroup[] = [
  {
    label: null,
    items: [{ name: "Overview", href: "/admin", icon: LayoutDashboard }],
  },
  {
    label: "Catalogue",
    items: [
      { name: "Products", href: "/admin/products", icon: Package },
      {
        name: "Bulk Product Edit",
        href: "/admin/products/import",
        icon: FileSpreadsheet,
      },
      {
        name: "Product Categories",
        href: "/admin/categories",
        icon: FolderTree,
      },
    ],
  },
  {
    label: "Sales",
    items: [
      { name: "Customer Orders", href: "/admin/orders", icon: ShoppingBag },
      { name: "Customers & Users", href: "/admin/users", icon: Users },
    ],
  },
  {
    label: "Content",
    items: [{ name: "Blog Articles", href: "/admin/blog", icon: Newspaper }],
  },
  {
    label: "Website",
    items: [
      { name: "Website Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

const links: NavLink[] = groups.flatMap((g) => g.items);

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();

  // The most specific matching link is the active one, so sub-pages keep
  // their parent highlighted (e.g. /admin/products/123/edit -> Products)
  // while /admin/products/import highlights only "Bulk Product Edit".
  const activeHref = links
    .filter((l) =>
      l.href === "/admin"
        ? pathname === "/admin"
        : pathname === l.href || pathname.startsWith(l.href + "/"),
    )
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <aside
      className={[
        // Base styles
        "fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-[color:var(--green-800)] text-white",
        "transition-transform duration-300 ease-in-out",
        // Mobile: slide in/out
        open ? "translate-x-0" : "-translate-x-full",
        // Desktop: always visible, static positioning
        "lg:static lg:translate-x-0",
      ].join(" ")}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
        {/* Close button — mobile only */}
        <button
          onClick={onClose}
          className="p-1.5 rounded-md text-white/70 hover:text-white hover:bg-white/10 transition-colors lg:hidden"
          aria-label="Close sidebar"
        >
          <X size={20} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
        {groups.map((group, gi) => (
          <div key={group.label ?? `group-${gi}`}>
            {group.label && (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                {group.label}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map(({ name, href, icon: Icon }) => {
                const isActive = href === activeHref;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={onClose} // auto-close on mobile after navigation
                    aria-current={isActive ? "page" : undefined}
                    className={[
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                      isActive
                        ? "bg-white/20 text-white"
                        : "text-white/75 hover:bg-white/10 hover:text-white",
                    ].join(" ")}
                  >
                    <Icon size={18} className="shrink-0" />
                    {name}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="space-y-3 px-6 py-4 border-t border-white/10">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-sm text-white/75 transition-colors hover:text-white"
        >
          <ExternalLink size={16} />
          View website
        </Link>
        <p className="text-xs text-white/40">Mkulima Supply Store Agrovet</p>
      </div>
    </aside>
  );
}
