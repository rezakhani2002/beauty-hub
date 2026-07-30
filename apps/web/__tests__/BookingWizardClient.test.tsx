import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import BookingWizardClient from '@/app/(public)/[tenantSlug]/book/BookingWizardClient';
import { apiClient } from '@/lib/api-client';

// Mock the Auth Context
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'user-1', firstName: 'Test', lastName: 'User' },
    isLoading: false,
  }),
}));

// Mock the apiClient
jest.mock('@/lib/api-client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

// Mock Next.js Link
jest.mock('next/link', () => {
  return ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href} data-testid="next-link">
      {children}
    </a>
  );
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const renderWithClient = (ui: React.ReactElement) => {
  return render(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  );
};

describe('BookingWizardClient UI Tests', () => {
  const mockTenant = { id: 'tenant-1', name: 'کلینیک رز', slug: 'rose' };
  const mockCategories = [
    {
      id: 'cat-1',
      name: 'لیزر موهای زائد',
      services: [
        { id: 'srv-1', name: 'لیزر کل بدن', price: 1000000, durationMinutes: 60 }
      ]
    }
  ];
  const mockSpecialists = [
    { id: 'spec-1', user: { firstName: 'دکتر', lastName: 'محمدی' }, title: 'متخصص پوست' }
  ];
  
  // Create a time slot for tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toISOString().split('T')[0];
  const startTime = `${dateStr}T10:00:00Z`;

  const mockAvailability = [
    { startTime, isAvailable: true }
  ];

  beforeEach(() => {
    jest.clearAllMocks();

    (apiClient.get as jest.Mock).mockImplementation((url: string) => {
      if (url.includes('/tenants/')) return Promise.resolve({ data: { data: mockTenant } });
      if (url.includes('/catalog/public/')) return Promise.resolve({ data: { data: mockCategories } });
      if (url.includes('/specialists/spec-1/availability')) return Promise.resolve({ data: { data: mockAvailability } });
      if (url.includes('/specialists')) return Promise.resolve({ data: { data: mockSpecialists } });
      return Promise.resolve({ data: { data: [] } });
    });

    (apiClient.post as jest.Mock).mockImplementation(() => {
      return Promise.resolve({ data: { success: true } });
    });
  });

  it('completes the full booking wizard flow', async () => {
    renderWithClient(<BookingWizardClient tenantSlug="rose" />);

    // Step 1: Select Service
    await waitFor(() => {
      expect(screen.getByText('۱. انتخاب خدمات')).toBeInTheDocument();
    });
    
    const serviceButton = await screen.findByText('لیزر کل بدن');
    fireEvent.click(serviceButton);
    
    const nextBtn = screen.getByText(/مرحله بعد/i);
    fireEvent.click(nextBtn);

    // Step 2: Select Specialist
    await waitFor(() => {
      expect(screen.getByText('۲. انتخاب متخصص')).toBeInTheDocument();
    });

    const specialistButton = await screen.findByText(/دکتر محمدی/i);
    fireEvent.click(specialistButton);
    
    fireEvent.click(nextBtn);

    // Step 3: Select Time
    await waitFor(() => {
      expect(screen.getByText('۳. انتخاب زمان')).toBeInTheDocument();
    });

    // We click on tomorrow's date chip (which should be the second one usually, but let's find by the slot instead if it auto loads)
    // Actually the dates array generated always starts from today.
    // The test sets `selectedDate` to today initially in the component.
    // Let's click the time chip if it exists for today, or click tomorrow's chip first.
    
    // We generated `mockAvailability` using `tomorrow` so we must click tomorrow's chip.
    // Getting all date chips:
    const dateChips = screen.getAllByRole('button', { name: /.*/ });
    // Assuming the second chip is tomorrow
    fireEvent.click(dateChips[2]); // index 0 is back button, 1 is today, 2 is tomorrow

    // Wait for time slot
    const timeSlot = await screen.findByText('10:00');
    fireEvent.click(timeSlot);

    fireEvent.click(nextBtn);

    // Step 4: Confirmation
    await waitFor(() => {
      expect(screen.getByText('۴. تایید نهایی')).toBeInTheDocument();
    });

    expect(screen.getByText('1 خدمت', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('دکتر', { exact: false })).toBeInTheDocument();

    const bookBtn = screen.getByText('ثبت نهایی نوبت');
    fireEvent.click(bookBtn);

    // Step 5: Success
    await waitFor(() => {
      expect(screen.getByText('نوبت شما با موفقیت ثبت شد!')).toBeInTheDocument();
    });
    
    // Verify API call
    expect(apiClient.post).toHaveBeenCalledWith('/appointments', {
      specialistId: 'spec-1',
      serviceIds: ['srv-1'],
      startTime: expect.any(String),
    }, { params: { tenantId: 'tenant-1' } });
  });
});
