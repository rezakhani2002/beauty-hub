'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck, LogOut, LayoutDashboard } from 'lucide-react';
import { UserRole } from '@beautyhub/shared';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/staff/login?redirect=/admin');
      } else if (user.role !== UserRole.SUPER_ADMIN) {
        router.push('/dashboard');
      }
    }
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== UserRole.SUPER_ADMIN) {
    return <div className="loading-screen">در حال احراز هویت...</div>;
  }

  return (
    <div className="dashboard-layout" style={{ backgroundColor: '#f8fafc' }}>
      {/* Sidebar */}
      <aside className="dashboard-sidebar" style={{ backgroundColor: '#1e293b', color: 'white' }}>
        <div className="sidebar-header" style={{ borderBottomColor: '#334155' }}>
          <span className="logo-text" style={{ color: '#38bdf8' }}>بیوتی‌هاب | ادمین</span>
        </div>

        <div className="user-profile" style={{ borderBottomColor: '#334155' }}>
          <div className="avatar" style={{ backgroundColor: '#38bdf8', color: '#1e293b' }}>
            {user.firstName?.charAt(0) || 'A'}
          </div>
          <div className="user-info">
            <span className="user-name" style={{ color: 'white' }}>{user.firstName} {user.lastName}</span>
            <span className="user-role" style={{ color: '#94a3b8' }}>مدیر کل سیستم</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <ul style={{ gap: '8px' }}>
            <li>
              <Link href="/admin" className="nav-link active" style={{ color: 'white', backgroundColor: 'rgba(56, 189, 248, 0.1)', borderRightColor: '#38bdf8' }}>
                <LayoutDashboard size={20} />
                <span>درخواست‌های عضویت</span>
              </Link>
            </li>
          </ul>
        </nav>

        <div className="sidebar-footer" style={{ borderTopColor: '#334155' }}>
          <button className="nav-link" onClick={logout} style={{ color: '#f87171' }}>
            <LogOut size={20} />
            <span>خروج از سیستم</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="dashboard-main">
        {children}
      </main>
    </div>
  );
}
