'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Sidebar from '@/components/layout/Sidebar';
import { ChevronDown, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';

interface ActiveUser {
  userId: number;
  username: string;
  fullName: string;
  roleName: string;
  permissions: string[];
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/login';

  const [user, setUser] = useState<ActiveUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isLoginPage) return;

    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
      })
      .catch(() => {});
  }, [isLoginPage, pathname]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setMenuOpen(false);
      router.push('/login');
      router.refresh();
    }
  };

  if (isLoginPage) {
    return <div className="min-h-screen w-full bg-[#F6F6F6]">{children}</div>;
  }

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row">
      {/* Responsive Sidebar (Drawer on mobile, fixed column on desktop) */}
      <Sidebar />

      {/* Main View Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto pt-14 md:pt-0">
        {/* Responsive Top Bar */}
        <header className="flex h-14 bg-white border-b border-[#E5E7EB] px-4 md:px-8 items-center justify-between sticky top-0 z-20">
          {/* Left: Page Title */}
          <div className="min-w-0">
            <h2 className="text-sm md:text-base font-semibold text-[#1F2937] truncate">
              Records Overview
            </h2>
          </div>

          {/* Right: User Dropdown (works on both mobile & desktop) */}
          <div className="relative flex-shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-md text-xs font-semibold text-[#374151] hover:bg-[#F8EBEB] hover:text-[#7A1315] transition-colors"
            >
              <span className="w-7 h-7 md:w-6 md:h-6 rounded-full bg-[#F8EBEB] text-[#7A1315] border border-[#7A1315]/20 flex items-center justify-center">
                <UserIcon size={13} />
              </span>
              <span className="hidden sm:inline">{user?.fullName || 'Account'}</span>
              <ChevronDown
                size={14}
                className={`text-[#6B7280] transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#D1D5DB] rounded-lg shadow-lg py-1.5 z-50 text-xs">
                <div className="px-3.5 py-2.5 border-b border-[#E5E7EB]">
                  <p className="font-bold text-[#111827] truncate">
                    {user?.fullName || 'Admin User'}
                  </p>
                  <p className="text-[11px] text-[#6B7280] truncate">@{user?.username || 'admin'}</p>
                  <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#F8EBEB] text-[#7A1315] border border-[#7A1315]/20">
                    <ShieldCheck size={11} />
                    {user?.roleName || 'System Admin'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="w-full px-3.5 py-2 text-left flex items-center gap-2 font-semibold text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-60"
                >
                  <LogOut size={14} />
                  <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Dynamic Content */}
        <main className="p-4 sm:p-6 lg:p-8 flex-1">{children}</main>
      </div>
    </div>
  );
}