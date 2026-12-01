import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedAdminRoute, ProtectedCustomerRoute } from '@/routes/ProtectedRoute';
import { useAuthStore } from '@/stores/authStore';

describe('Protected routes & RBAC guards', () => {
  beforeEach(() => {
    useAuthStore.setState({
      session: null,
      user: null,
      profile: null,
      loading: false,
      initialized: true,
    });
  });

  it('redirects unauthenticated users from customer routes to /login', () => {
    render(
      <MemoryRouter initialEntries={['/cart']}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route element={<ProtectedCustomerRoute />}>
            <Route path="/cart" element={<div>Cart Screen</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('blocks disabled customer accounts even with a valid session', () => {
    useAuthStore.setState({
      user: { id: 'u1', email: 'test@example.com' } as never,
      profile: {
        id: 'u1',
        email: 'test@example.com',
        full_name: 'Disabled User',
        username: 'disabled_u',
        phone: null,
        avatar_url: null,
        role: 'CUSTOMER',
        account_status: 'DISABLED',
        created_at: '',
        updated_at: '',
      },
      loading: false,
      initialized: true,
    });

    render(
      <MemoryRouter initialEntries={['/cart']}>
        <Routes>
          <Route element={<ProtectedCustomerRoute />}>
            <Route path="/cart" element={<div>Cart Screen</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Account Disabled')).toBeInTheDocument();
  });

  it('rejects CUSTOMER role from accessing AdminRoute', () => {
    useAuthStore.setState({
      user: { id: 'u1', email: 'cust@example.com' } as never,
      profile: {
        id: 'u1',
        email: 'cust@example.com',
        full_name: 'Customer User',
        username: 'cust',
        phone: null,
        avatar_url: null,
        role: 'CUSTOMER',
        account_status: 'ACTIVE',
        created_at: '',
        updated_at: '',
      },
      loading: false,
      initialized: true,
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<ProtectedAdminRoute />}>
            <Route path="/admin" element={<div>Admin Console</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText(/Administrator Access Required/i)).toBeInTheDocument();
  });

  it('allows active ADMIN role to access AdminRoute', () => {
    useAuthStore.setState({
      user: { id: 'a1', email: 'admin@example.com' } as never,
      profile: {
        id: 'a1',
        email: 'admin@example.com',
        full_name: 'Admin User',
        username: 'admin',
        phone: null,
        avatar_url: null,
        role: 'ADMIN',
        account_status: 'ACTIVE',
        created_at: '',
        updated_at: '',
      },
      loading: false,
      initialized: true,
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<ProtectedAdminRoute />}>
            <Route path="/admin" element={<div>Admin Console</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Admin Console')).toBeInTheDocument();
  });
});
