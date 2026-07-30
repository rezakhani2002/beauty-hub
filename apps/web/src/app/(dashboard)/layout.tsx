'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { 
  Calendar, 
  Users, 
  Scissors, 
  CreditCard, 
  Settings, 
  LogOut, 
  Menu,
  X,
  ShieldCheck,
  Clock,
  UserCircle2
} from 'lucide-react';
import { UserRole } from '@beautyhub/shared';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/staff/login?redirect=' + pathname);
      } else if (user.role === UserRole.OWNER && user.tenantId && user.tenant?.isVerified === false && pathname !== '/dashboard/pending-approval') {
        router.push('/dashboard/pending-approval');
      } else if (user.role === UserRole.OWNER && user.tenant?.isVerified && pathname === '/dashboard/pending-approval') {
        router.push('/dashboard');
      }
    }
  }, [user, isLoading, router, pathname]);

  if (isLoading || !user) {
    return <div className="loading-screen">در حال بارگذاری...</div>;
  }



  // Define navigation based on role
  const navItems = [];
  
  if (user.role === UserRole.OWNER || user.role === UserRole.RECEPTIONIST || user.role === UserRole.SPECIALIST) {
    navItems.push({ name: 'تقویم و نوبت‌ها', href: '/dashboard', icon: Calendar });
  }
  
  if (user.role === UserRole.OWNER || user.role === UserRole.RECEPTIONIST) {
    navItems.push({ name: 'مشتریان', href: '/dashboard/clients', icon: Users });
  }

  if (user.role === UserRole.SPECIALIST) {
    navItems.push({ name: 'ساعت کاری من', href: '/dashboard/my-schedule', icon: Clock });
  }

  if (user.role === UserRole.OWNER) {
    navItems.push({ name: 'خدمات', href: '/dashboard/services', icon: Scissors });
    navItems.push({ name: 'پرسنل', href: '/dashboard/staff', icon: Users });
    navItems.push({ name: 'مالی', href: '/dashboard/finances', icon: CreditCard });
    navItems.push({ name: 'تنظیمات', href: '/dashboard/settings', icon: Settings });
  }

  if (user.role === UserRole.SUPER_ADMIN) {
    navItems.push({ name: 'مدیریت کل', href: '/admin', icon: ShieldCheck });
  }

  // Profile link for all staff roles
  if (user.role !== UserRole.CLIENT) {
    navItems.push({ name: 'پروفایل من', href: '/dashboard/profile', icon: UserCircle2 });
  }

  return (
    <div className="dashboard-layout">
      {/* Mobile Header */}
      <header className="mobile-header d-md-none">
        <button className="btn-icon" onClick={() => setIsSidebarOpen(true)}>
          <Menu size={24} />
        </button>
        <Image src="/logo.png" alt="BeautyHub Logo" width={32} height={32} />
      </header>

      {/* Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)}></div>
      )}

      {/* Sidebar */}
      <aside className={`dashboard-sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header" style={{ justifyContent: 'center' }}>
          <Image src="/logo.png" alt="BeautyHub Logo" width={80} height={80} />
          <button className="btn-icon d-md-none" onClick={() => setIsSidebarOpen(false)} style={{ position: 'absolute', left: '1rem' }}>
            <X size={24} />
          </button>
        </div>

        <div className="user-profile">
          <div className="avatar" style={{ padding: 0, overflow: 'hidden' }}>
            <img 
              src={`/avatars/${
                user.role === UserRole.OWNER ? 'owner' : 
                user.role === UserRole.RECEPTIONIST ? 'receptionist' : 
                user.role === UserRole.SPECIALIST ? 'specialist' : 'doctor'
              }-${(user as any)?.gender === 'MALE' ? 'MALE' : 'FEMALE'}.png`} 
              alt="Avatar" 
              style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
            />
          </div>
          <div className="user-info">
            <span className="user-name">{user.firstName} {user.lastName}</span>
            <span className="user-role">
              {user.role === UserRole.OWNER ? 'مدیر کسب‌وکار' : 
               user.role === UserRole.RECEPTIONIST ? 'پذیرش / منشی' : 
               user.role === UserRole.SPECIALIST ? 'متخصص' : 
               user.role === UserRole.SUPER_ADMIN ? 'مدیر کل سیستم' : `کاربر (نقش: ${user.role})`}
            </span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <ul>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link 
                    href={item.href} 
                    className={`nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setIsSidebarOpen(false)}
                  >
                    <Icon size={20} />
                    <span>{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button className="nav-link text-danger" onClick={logout}>
            <LogOut size={20} />
            <span>خروج از حساب</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="dashboard-main">
        {/* Desktop Topbar */}
        <header className="dashboard-topbar">
          <div className="topbar-title">
            {navItems.find(item => item.href === pathname)?.name || 'داشبورد'}
          </div>
          <div className="topbar-actions" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div id="topbar-portal-target" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}></div>
            <button className="btn-secondary" style={{ padding: '8px 16px', borderRadius: 'var(--radius-xl)' }}>
              اطلاعیه‌ها
            </button>
            <div className="avatar" style={{ width: '40px', height: '40px', padding: 0, overflow: 'hidden' }}>
              <img 
                src={`/avatars/${
                  user.role === UserRole.OWNER ? 'owner' : 
                  user.role === UserRole.RECEPTIONIST ? 'receptionist' : 
                  user.role === UserRole.SPECIALIST ? 'specialist' : 'doctor'
                }-${(user as any)?.gender === 'MALE' ? 'MALE' : 'FEMALE'}.png`} 
                alt="Avatar" 
                style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
              />
            </div>
          </div>
        </header>

        <div className="dashboard-content-wrapper">
          {children}
        </div>
      </main>
    </div>
  );
}
