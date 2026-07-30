'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { X, CreditCard, Banknote } from 'lucide-react';
import { AppointmentStatus, PaymentMethod } from '@beautyhub/shared';
import { useToast } from '@/contexts/ToastContext';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment: any; // The full appointment object
}

export default function CheckoutModal({ isOpen, onClose, appointment }: CheckoutModalProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CARD);
  
  const totalPrice = appointment?.services?.reduce((sum: number, s: any) => sum + s.priceAtBooking, 0) || 0;

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      // 1. Record Payment
      await apiClient.post('/payments', {
        appointmentId: appointment.id,
        amount: totalPrice,
        paymentMethod: paymentMethod,
      });

      // 2. Change Status to COMPLETED
      await apiClient.patch(`/appointments/${appointment.id}/status`, {
        status: AppointmentStatus.COMPLETED
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      onClose();
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در ثبت پرداخت', 'error');
    }
  });

  if (!isOpen || !appointment) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000
    }}>
      <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3>پایان کار و پرداخت</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>

        <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--color-background)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>مبلغ قابل پرداخت:</p>
          <h2 style={{ color: 'var(--color-primary)' }}>{totalPrice.toLocaleString()} تومان</h2>
        </div>

        <div className="form-group" style={{ marginBottom: '1.5rem' }}>
          <label>روش پرداخت</label>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
            <div 
              style={{ flex: 1, border: `2px solid ${paymentMethod === PaymentMethod.CARD ? 'var(--color-primary)' : 'var(--color-border)'}`, borderRadius: 'var(--radius-md)', padding: '1rem', textAlign: 'center', cursor: 'pointer', background: paymentMethod === PaymentMethod.CARD ? 'rgba(79, 70, 229, 0.05)' : 'transparent' }}
              onClick={() => setPaymentMethod(PaymentMethod.CARD)}
            >
              <CreditCard size={32} style={{ margin: '0 auto 0.5rem auto', color: paymentMethod === PaymentMethod.CARD ? 'var(--color-primary)' : 'var(--color-text-secondary)' }} />
              <div>کارت خوان</div>
            </div>
            <div 
              style={{ flex: 1, border: `2px solid ${paymentMethod === PaymentMethod.CASH ? 'var(--color-primary)' : 'var(--color-border)'}`, borderRadius: 'var(--radius-md)', padding: '1rem', textAlign: 'center', cursor: 'pointer', background: paymentMethod === PaymentMethod.CASH ? 'rgba(79, 70, 229, 0.05)' : 'transparent' }}
              onClick={() => setPaymentMethod(PaymentMethod.CASH)}
            >
              <Banknote size={32} style={{ margin: '0 auto 0.5rem auto', color: paymentMethod === PaymentMethod.CASH ? 'var(--color-primary)' : 'var(--color-text-secondary)' }} />
              <div>نقد</div>
            </div>
          </div>
        </div>

        <button 
          className="btn btn-primary" 
          style={{ width: '100%' }}
          disabled={checkoutMutation.isPending}
          onClick={() => checkoutMutation.mutate()}
        >
          {checkoutMutation.isPending ? 'در حال ثبت...' : 'ثبت پرداخت و پایان'}
        </button>
      </div>
    </div>
  );
}
