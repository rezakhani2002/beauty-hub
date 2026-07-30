'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, Users, Calendar, DollarSign } from 'lucide-react';
import { format as formatJalali } from 'date-fns-jalali';

export default function FinancesClient() {
  // We'll mock the data for MVP visualization
  const data = [
    { name: '۱ خرداد', revenue: 4000000 },
    { name: '۵ خرداد', revenue: 3000000 },
    { name: '۱۰ خرداد', revenue: 5500000 },
    { name: '۱۵ خرداد', revenue: 4800000 },
    { name: '۲۰ خرداد', revenue: 8000000 },
    { name: '25 خرداد', revenue: 6500000 },
    { name: '30 خرداد', revenue: 9000000 },
  ];

  return (
    <div>
      <div className="dashboard-header">
        <h1 className="dashboard-title">گزارش مالی و آماری</h1>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        
        <div className="saas-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.5rem' }}>
          <div style={{ background: 'var(--color-primary-100)', color: 'var(--color-primary-600)', padding: '1rem', borderRadius: 'var(--radius-xl)' }}>
            <DollarSign size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--color-neutral-500)', fontSize: '0.9rem', margin: '0 0 0.25rem 0' }}>درآمد ماه جاری</p>
            <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>۴۰,۸۰۰,۰۰۰ <span style={{ fontSize: '0.9rem', color: 'var(--color-neutral-500)', fontWeight: 'normal' }}>تومان</span></h3>
          </div>
        </div>

        <div className="saas-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.5rem' }}>
          <div style={{ background: 'var(--color-success-100)', color: 'var(--color-success-600)', padding: '1rem', borderRadius: 'var(--radius-xl)' }}>
            <TrendingUp size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--color-neutral-500)', fontSize: '0.9rem', margin: '0 0 0.25rem 0' }}>رشد نسبت به ماه قبل</p>
            <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>+۱۵٪</h3>
          </div>
        </div>

        <div className="saas-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.5rem' }}>
          <div style={{ background: '#e0e7ff', color: '#4f46e5', padding: '1rem', borderRadius: 'var(--radius-xl)' }}>
            <Calendar size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--color-neutral-500)', fontSize: '0.9rem', margin: '0 0 0.25rem 0' }}>نوبت‌های ماه جاری</p>
            <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>۱۴۵ <span style={{ fontSize: '0.9rem', color: 'var(--color-neutral-500)', fontWeight: 'normal' }}>نوبت</span></h3>
          </div>
        </div>

        <div className="saas-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.5rem' }}>
          <div style={{ background: '#fef3c7', color: '#d97706', padding: '1rem', borderRadius: 'var(--radius-xl)' }}>
            <Users size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--color-neutral-500)', fontSize: '0.9rem', margin: '0 0 0.25rem 0' }}>مشتریان جدید</p>
            <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>۳۲ <span style={{ fontSize: '0.9rem', color: 'var(--color-neutral-500)', fontWeight: 'normal' }}>نفر</span></h3>
          </div>
        </div>

      </div>

      {/* Chart Section */}
      <div className="saas-card" style={{ padding: '2rem' }}>
        <h3 style={{ marginBottom: '2rem', fontSize: '1.25rem', color: 'var(--color-neutral-900)' }}>نمودار درآمد (۳۰ روز گذشته)</h3>
        <div style={{ width: '100%', height: 400 }}>
          <ResponsiveContainer>
            <AreaChart
              data={data}
              margin={{
                top: 10,
                right: 30,
                left: 0,
                bottom: 0,
              }}
            >
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-primary-500)" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="var(--color-primary-500)" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-light)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-neutral-500)' }} dy={10} />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: 'var(--color-neutral-500)' }}
                tickFormatter={(value) => `${value / 1000000}M`}
                dx={-10}
              />
              <Tooltip 
                contentStyle={{ borderRadius: 'var(--radius-xl)', border: 'none', boxShadow: 'var(--shadow-md)' }}
                formatter={(value: any) => [`${Number(value).toLocaleString('fa-IR')} تومان`, 'مبلغ']}
              />
              <Area type="monotone" dataKey="revenue" stroke="var(--color-primary-500)" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
