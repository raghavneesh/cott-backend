/**
 * Dashboard Page
 * Protected page showing user profile
 */

'use client';

import { useAuth } from '@/components/AuthProvider';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function DashboardPage() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/');
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="loading">
        Loading...
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect in useEffect
  }

  return (
    <div>
      <header className="header">
        <div className="header-content">
          <h1>Dashboard</h1>
          <div className="user-info">
            {user.picture && (
              <img
                src={user.picture}
                alt={user.name}
                className="user-avatar"
              />
            )}
            <span className="user-name">{user.name}</span>
            <button onClick={logout} className="btn btn-secondary">
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="container">
        <div className="card">
          <h2 style={{ fontSize: '28px', marginBottom: '24px' }}>
            User Profile
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '24px', marginBottom: '24px' }}>
            {user.picture && (
              <img
                src={user.picture}
                alt={user.name}
                style={{
                  width: '100px',
                  height: '100px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                }}
              />
            )}
            <div>
              <h3 style={{ fontSize: '24px', marginBottom: '8px' }}>
                {user.name}
              </h3>
              <p style={{ fontSize: '16px', color: '#666' }}>
                {user.email}
              </p>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #e0e0e0', paddingTop: '20px' }}>
            <h4 style={{ fontSize: '18px', marginBottom: '12px' }}>
              Account Details
            </h4>
            <table style={{ width: '100%', fontSize: '14px' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '8px 0', color: '#666' }}>User ID:</td>
                  <td style={{ padding: '8px 0' }}>
                    <code style={{ background: '#f0f0f0', padding: '4px 8px', borderRadius: '4px' }}>
                      {user._id}
                    </code>
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '8px 0', color: '#666' }}>Email:</td>
                  <td style={{ padding: '8px 0' }}>{user.email}</td>
                </tr>
                <tr>
                  <td style={{ padding: '8px 0', color: '#666' }}>Name:</td>
                  <td style={{ padding: '8px 0' }}>{user.name}</td>
                </tr>
                <tr>
                  <td style={{ padding: '8px 0', color: '#666' }}>Created At:</td>
                  <td style={{ padding: '8px 0' }}>
                    {new Date(user.createdAt).toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '8px 0', color: '#666' }}>Updated At:</td>
                  <td style={{ padding: '8px 0' }}>
                    {new Date(user.updatedAt).toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '20px', marginBottom: '12px' }}>
            Protected Content
          </h3>
          <p style={{ fontSize: '16px', color: '#666' }}>
            This page is only accessible to authenticated users.
            Your JWT token is stored securely in localStorage and sent
            with API requests.
          </p>
        </div>
      </div>
    </div>
  );
}

