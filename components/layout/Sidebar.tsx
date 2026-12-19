'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  FileSpreadsheet,
  LayoutDashboard,
  UserPlus,
  Baby,
  Menu,
  X,
  UserCog,
  Users,
  ShieldCheck,
  ChevronDown,
  LogOut,
} from 'lucide-react';
import { hasPermission } from '@/lib/permissions';

interface ActiveUser {
  userId: number;
  username: string;
  fullName: string;
  roleName: string;
  permissions: string[];
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [imageError, setImageError] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [userMgmtOpen, setUserMgmtOpen] = useState(
    pathname.startsWith('/users') || pathname.startsWith('/roles')
  );
  const [user, setUser] = useState<ActiveUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        setUser(data?.user ?? null);
        setAuthLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setAuthLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (pathname.startsWith('/users') || pathname.startsWith('/roles')) {
      setUserMgmtOpen(true);
    }
    setIsMobileOpen(false);
  }, [pathname]);

  const toggleMobileNav = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    setIsMobileOpen((prev) => !prev);
  };

  const closeMobileNav = () => {
    setIsMobileOpen(false);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setIsMobileOpen(false);
      router.push('/login');
      router.refresh();
    }
  };

  const perms = Array.isArray(user?.permissions) ? user.permissions : [];

  const checkPerm = (perm: string) => {
    if (!authLoaded || !user) return false;
    return hasPermission(perms, perm) && perms.includes(perm);
  };

  const navItems = [
    {
      label: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      visible:
        !authLoaded ||
        !user ||
        checkPerm('sewadar:view') ||
        checkPerm('dashboard:view'),
    },
    {
      label: 'Add new',
      href: '/add-new',
      icon: UserPlus,
      visible: checkPerm('sewadar:add') || checkPerm('sewadar:create'),
    },
    {
      label: 'Baal Satsang',
      href: '/baal-satsang',
      icon: Baby,
      visible: checkPerm('bal_satsang:view') || checkPerm('baal_satsang:view'),
    },
    {
      label: 'Bulk Import',
      href: '/bulk-import',
      icon: FileSpreadsheet,
      visible: checkPerm('sewadar:import') || checkPerm('bulk_import:access'),
    },
  ];

  const canManageUsers = checkPerm('users:manage');
  const canManageRoles = checkPerm('roles:manage');
  const showUserMgmt = Boolean(user && (canManageUsers || canManageRoles));
  const isUserMgmtActive =
    pathname.startsWith('/users') || pathname.startsWith('/roles');

  const renderLogo = () => (
    <div className="w-14 h-14 flex items-center justify-center mb-2 relative">
      {!imageError ? (
        <Image
          src="/logo.jpg"
          alt="Logo"
          width={56}
          height={56}
          priority
          className="object-contain w-full h-full mix-blend-multiply"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className="text-xs font-bold text-[#7A1315]">LOGO</span>
      )}
    </div>
  );

  const renderNavLinks = (isMobile: boolean) => (
    <nav className={`${isMobile ? 'px-3' : 'px-2'} space-y-1`}>
      {navItems
        .filter((item) => item.visible)
        .map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={isMobile ? closeMobileNav : undefined}
              className={`flex items-center gap-3 px-3.5 ${
                isMobile ? 'py-3' : 'py-2.5'
              } rounded text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#F8EBEB] text-[#7A1315] font-semibold'
                  : 'text-[#374151] hover:bg-[#E2E2E2] hover:text-[#111827]'
              }`}
            >
              <Icon
                size={isMobile ? 20 : 18}
                className={`pointer-events-none ${
                  isActive ? 'text-[#7A1315]' : 'text-[#4B5563]'
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}

      {/* Expandable User Management Section */}
      {showUserMgmt && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setUserMgmtOpen((prev) => !prev)}
            className={`w-full flex items-center justify-between px-3.5 ${
              isMobile ? 'py-3' : 'py-2.5'
            } rounded text-sm font-medium transition-colors cursor-pointer ${
              isUserMgmtActive
                ? 'bg-[#F8EBEB]/70 text-[#7A1315] font-semibold'
                : 'text-[#374151] hover:bg-[#E2E2E2] hover:text-[#111827]'
            }`}
          >
            <span className="flex items-center gap-3">
              <UserCog
                size={isMobile ? 20 : 18}
                className={isUserMgmtActive ? 'text-[#7A1315]' : 'text-[#4B5563]'}
              />
              <span>User Management</span>
            </span>
            <ChevronDown
              size={15}
              className={`text-[#6B7280] transition-transform ${
                userMgmtOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {userMgmtOpen && (
            <div className="mt-1 ml-5 pl-3 border-l border-[#D1D5DB] space-y-1">
              {canManageUsers && (
                <Link
                  href="/users"
                  onClick={isMobile ? closeMobileNav : undefined}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium transition-colors ${
                    pathname.startsWith('/users')
                      ? 'bg-[#F8EBEB] text-[#7A1315] font-semibold'
                      : 'text-[#4B5563] hover:bg-[#E2E2E2] hover:text-[#111827]'
                  }`}
                >
                  <Users size={15} />
                  <span>Manage Users</span>
                </Link>
              )}
              {canManageRoles && (
                <Link
                  href="/roles"
                  onClick={isMobile ? closeMobileNav : undefined}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium transition-colors ${
                    pathname.startsWith('/roles')
                      ? 'bg-[#F8EBEB] text-[#7A1315] font-semibold'
                      : 'text-[#4B5563] hover:bg-[#E2E2E2] hover:text-[#111827]'
                  }`}
                >
                  <ShieldCheck size={15} />
                  <span>Roles &amp; Rights</span>
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </nav>
  );

  return (
    <>
      {/* 1. Mobile Fixed Top Bar */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-14 bg-[#ECECEC] border-b border-[#D1D5DB] px-4 flex items-center justify-between z-40 select-none">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMobileNav}
            className="w-10 h-10 flex items-center justify-center rounded text-[#1F2937] hover:bg-[#DCDCDC] active:bg-[#D1D5DB] cursor-pointer touch-manipulation"
            aria-label="Open navigation menu"
          >
            <Menu size={24} className="pointer-events-none text-[#1F2937]" />
          </button>
          <span className="text-xs font-bold uppercase tracking-wider text-[#7A1315]">
            Portal Management
          </span>
        </div>
      </header>

      {/* 2. Mobile Backdrop */}
      {isMobileOpen && (
        <div
          onClick={closeMobileNav}
          className="fixed inset-0 bg-black/60 z-50 md:hidden touch-manipulation backdrop-blur-xs transition-opacity duration-200"
          aria-hidden="true"
        />
      )}

      {/* 3. Mobile Slide-Out Drawer */}
      <aside
        className={`fixed top-0 bottom-0 left-0 w-72 max-w-[80vw] bg-[#ECECEC] border-r border-[#D1D5DB] z-50 flex flex-col justify-between shadow-2xl transition-transform duration-300 ease-in-out md:hidden select-none touch-manipulation ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="pt-6 pb-4 px-4 flex flex-col items-center justify-center text-center relative border-b border-[#D1D5DB]/60">
            <button
              type="button"
              onClick={closeMobileNav}
              className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full text-[#4B5563] hover:text-[#7A1315] hover:bg-[#DCDCDC] cursor-pointer touch-manipulation"
              aria-label="Close menu"
            >
              <X size={20} className="pointer-events-none" />
            </button>

            {renderLogo()}
            <h1 className="text-xs font-bold tracking-wider text-[#1F2937] uppercase">
              Portal Management
            </h1>
          </div>

          <div className="h-[3px] bg-[#7A1315] w-full mb-3" />

          {renderNavLinks(true)}
        </div>

        <div className="p-4 border-t border-[#DCDCDC] text-xs text-[#6B7280] space-y-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span className="font-semibold text-[#374151]">System Ready</span>
            </div>
            <p className="text-[11px] text-[#6B7280]">Next.js Full-Stack App</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold border border-rose-200 transition-colors disabled:opacity-60"
          >
            <LogOut size={14} />
            <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* 4. Desktop Persistent Sidebar */}
      <aside className="hidden md:flex w-64 bg-[#ECECEC] border-r border-[#D1D5DB] flex-col justify-between h-screen sticky top-0 select-none z-30 flex-shrink-0">
        <div className="overflow-y-auto">
          <div className="pt-6 pb-4 px-4 flex flex-col items-center justify-center text-center">
            {renderLogo()}
            <h1 className="text-xs font-bold tracking-wider text-[#1F2937] uppercase">
              Portal Management
            </h1>
          </div>

          <div className="h-[3px] bg-[#7A1315] w-full mb-3" />

          {renderNavLinks(false)}
        </div>

        <div className="p-4 border-t border-[#DCDCDC] text-xs text-[#6B7280]">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            <span className="font-semibold text-[#374151]">System Ready</span>
          </div>
          <p className="text-[11px] text-[#6B7280]">Next.js Full-Stack App</p>
        </div>
      </aside>
    </>
  );
}