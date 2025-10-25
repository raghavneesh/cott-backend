/**
 * Home Page
 * Landing page showing auth status
 */

'use client';

import { useAuth } from '@/components/AuthProvider';
import Link from 'next/link';

export default function HomePage() {
  const { user, isLoading, logout } = useAuth();

  if (isLoading) {
    return (
      <div className="loading">
        Loading...
      </div>
    );
  }

  return (
    <div>
      <header className="header">
        <div className="header-content">
          <h1>Cott Backend</h1>
          {user && (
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
          )}
        </div>
      </header>

      <div className="container">
        <div className="card">
          <h2 style={{ fontSize: '32px', marginBottom: '16px' }}>
            Welcome to Cott Backend
          </h2>
          <p style={{ fontSize: '18px', color: '#666', marginBottom: '24px' }}>
            Next.js application with Google OAuth authentication
          </p>

          {user ? (
            <div>
              <p style={{ fontSize: '16px', marginBottom: '16px' }}>
                You are logged in as <strong>{user.email}</strong>
              </p>
              <Link href="/dashboard">
                <button className="btn btn-primary">
                  Go to Dashboard
                </button>
              </Link>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: '16px', marginBottom: '16px' }}>
                You are not logged in.
              </p>
              <p style={{ fontSize: '14px', color: '#666' }}>
                To login, use the mobile app to obtain a Google authorization code,
                then send it to the <code>/api/auth/google</code> endpoint.
              </p>
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: '20px', marginBottom: '12px' }}>
            API Endpoints
          </h3>
          <ul style={{ listStyle: 'none' }}>
            <li style={{ marginBottom: '8px' }}>
              <code style={{ background: '#f0f0f0', padding: '4px 8px', borderRadius: '4px' }}>
                POST /api/auth/google
              </code>
              {' '}- Exchange Google authorization code for JWT token
            </li>
            <li style={{ marginBottom: '8px' }}>
              <code style={{ background: '#f0f0f0', padding: '4px 8px', borderRadius: '4px' }}>
                GET /api/auth/verify
              </code>
              {' '}- Verify JWT token and get user info
            </li>
            <li style={{ marginBottom: '8px' }}>
              <code style={{ background: '#f0f0f0', padding: '4px 8px', borderRadius: '4px' }}>
                GET /api/auth/me
              </code>
              {' '}- Get current authenticated user
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

