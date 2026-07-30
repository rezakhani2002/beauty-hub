import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SearchClient from '@/app/(public)/search/SearchClient';
import { TenantType } from '@beautyhub/shared';

// Mock the apiClient
jest.mock('@/lib/api-client', () => ({
  apiClient: {
    get: jest.fn(),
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

import { apiClient } from '@/lib/api-client';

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

describe('SearchClient UI Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the search controls and empty state initially', () => {
    // Mock the locations API responses to return empty arrays
    (apiClient.get as jest.Mock).mockImplementation((url: string) => {
      if (url.includes('/locations/provinces')) return Promise.resolve({ data: { data: [] } });
      if (url.includes('/tenants/search')) return Promise.resolve({ data: { data: { items: [] } } });
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithClient(<SearchClient />);

    // Verify search input exists
    const searchInput = screen.getByPlaceholderText(/جستجوی نام سالن/i);
    expect(searchInput).toBeInTheDocument();

    // Verify filter buttons exist
    expect(screen.getByText('همه')).toBeInTheDocument();
    expect(screen.getByText('سالن زیبایی')).toBeInTheDocument();
    expect(screen.getByText('کلینیک')).toBeInTheDocument();
  });

  it('fetches and displays search results correctly in SaaS grid layout', async () => {
    const mockTenants = [
      {
        id: '1',
        name: 'کلینیک زیبایی رز',
        slug: 'rose-clinic',
        type: TenantType.CLINIC,
        city: { name: 'تهران' },
        neighborhood: { name: 'سعادت آباد' },
      },
      {
        id: '2',
        name: 'سالن زیبایی ماهور',
        slug: 'mahoor-salon',
        type: TenantType.SALON,
        city: { name: 'تهران' },
        neighborhood: { name: 'الهیه' },
      }
    ];

    (apiClient.get as jest.Mock).mockImplementation((url: string) => {
      if (url.includes('/locations/provinces')) return Promise.resolve({ data: { data: [] } });
      if (url.includes('/tenants/search')) return Promise.resolve({ data: { data: { items: mockTenants } } });
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithClient(<SearchClient />);

    // Wait for the results to be displayed
    await waitFor(() => {
      expect(screen.getByText('کلینیک زیبایی رز')).toBeInTheDocument();
    });

    // Check if both tenants are displayed
    expect(screen.getByText('سالن زیبایی ماهور')).toBeInTheDocument();

    // Verify the links have been generated correctly
    const links = screen.getAllByTestId('next-link');
    // Ensure the links point directly to the slugs as per the SaaS layout update
    expect(links[0]).toHaveAttribute('href', '/rose-clinic');
    expect(links[1]).toHaveAttribute('href', '/mahoor-salon');
  });

  it('updates the search query when typing', async () => {
    (apiClient.get as jest.Mock).mockImplementation((url: string) => {
      if (url.includes('/locations/provinces')) return Promise.resolve({ data: { data: [] } });
      if (url.includes('/tenants/search')) return Promise.resolve({ data: { data: { items: [] } } });
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithClient(<SearchClient />);
    const searchInput = screen.getByPlaceholderText(/جستجوی نام سالن/i);

    fireEvent.change(searchInput, { target: { value: 'لیزر' } });

    expect(searchInput).toHaveValue('لیزر');
  });
});
