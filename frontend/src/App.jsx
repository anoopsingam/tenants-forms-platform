import React, { useState, useEffect } from 'react';
import { LogOut, ShieldCheck, Building2, UserCheck, Layers, KeyRound } from 'lucide-react';
import { apiRequest } from './api';
import Login from './components/Login';
import SuperAdminDashboard from './components/SuperAdminDashboard';
import EmployerDashboard from './components/EmployerDashboard';
import EmployeeDashboard from './components/EmployeeDashboard';
import AccountModal from './components/AccountModal';
import PublicFormView from './components/PublicFormView';

function getShareTokenFromPath() {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/^\/(?:forms|f)\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [shareToken, setShareToken] = useState(() => getShareTokenFromPath());

  useEffect(() => {
    const onPopState = () => setShareToken(getShareTokenFromPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }

    apiRequest('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const handleLogin = (token, userData) => {
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setAccountModalOpen(false);
    setUser(null);
  };

  const handleExitPublicForm = () => {
    window.history.pushState({}, '', '/');
    setShareToken(null);
  };

  if (shareToken) {
    return (
      <PublicFormView
        shareToken={shareToken}
        currentUser={user}
        onBackToWorkspace={handleExitPublicForm}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  const roleBadge = {
    superadmin: { label: 'Superadmin', color: 'bg-purple-100 text-purple-800', icon: ShieldCheck },
    employer: { label: 'Employer Admin', color: 'bg-blue-100 text-blue-800', icon: Building2 },
    employee: { label: 'Employee', color: 'bg-emerald-100 text-emerald-800', icon: UserCheck },
  }[user.role];

  const BadgeIcon = roleBadge.icon;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 text-white p-2 rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-slate-900">FormFlow</span>
              {user.company_name && (
                <span className="ml-2 text-sm text-slate-500 border-l border-slate-300 pl-2">
                  {user.company_name}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${roleBadge.color}`}>
              <BadgeIcon className="w-3.5 h-3.5" />
              {roleBadge.label}
            </span>

            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              title="Click to personalize your password"
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition text-left"
            >
              <div className="text-right">
                <div className="text-sm font-medium text-slate-800 leading-tight">
                  {user.full_name}
                </div>
                <div className="text-xs text-slate-500 hidden sm:block">{user.email}</div>
              </div>
              <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {user.role === 'superadmin' && <SuperAdminDashboard />}
        {user.role === 'employer' && <EmployerDashboard user={user} />}
        {user.role === 'employee' && <EmployeeDashboard user={user} />}
      </main>

      <AccountModal
        user={user}
        isOpen={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
      />
    </div>
  );
}