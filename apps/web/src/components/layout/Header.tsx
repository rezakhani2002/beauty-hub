'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Scissors, User } from 'lucide-react';
import { usePathname } from 'next/navigation';
import '@/styles/components/header.css';

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = (e: Event) => {
      const target = e.target as HTMLElement | Document;
      let scrollTop = 0;
      if (target === document) {
        scrollTop = window.scrollY;
      } else {
        scrollTop = (target as HTMLElement).scrollTop;
      }
      setIsScrolled(scrollTop > 50); // Scrolled if past 50px
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    const snapContainer = document.querySelector('.snap-container');
    if (snapContainer) {
      snapContainer.addEventListener('scroll', handleScroll, { passive: true });
      setIsScrolled(snapContainer.scrollTop > 50);
    } else {
      setIsScrolled(window.scrollY > 50);
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (snapContainer) {
        snapContainer.removeEventListener('scroll', handleScroll);
      }
    };
  }, [pathname]);

  return (
    <header className={`app-header ${isScrolled ? 'scrolled' : ''}`}>
      <div className="app-header-content">
        {/* Right side: Logo */}
        <Link href="/" className="app-header-logo">
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Scissors size={24} style={{ transform: 'rotate(-45deg)', marginRight: '-4px' }} />
            <User size={24} />
          </div>
          بیوتی‌هاب
        </Link>

        {/* Center: Navigation Menu */}
        <nav className="app-header-nav">
          <Link href="/" className="app-header-nav-link">
            صفحه اصلی
          </Link>
          <Link href="/search" className="app-header-nav-link">
            جستجوی سالن‌ها
          </Link>
          <Link href="/services" className="app-header-nav-link">
            خدمات زیبایی
          </Link>
          <Link href="/contact" className="app-header-nav-link">
            تماس با ما
          </Link>
        </nav>

        {/* Left side: CTAs */}
        <div className="app-header-actions">
          <Link href="/login" className="btn btn-secondary" style={{ color: 'var(--color-primary-900)' }}>
            ورود / ثبت‌نام
          </Link>
          <Link href="/login" className="btn btn-primary">
            ثبت سالن شما
          </Link>
        </div>
      </div>
    </header>
  );
}
