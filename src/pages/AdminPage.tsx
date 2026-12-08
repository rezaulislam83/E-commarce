import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  FolderTree,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Settings,
  Store,
  Ticket,
} from 'lucide-react';
import { pickLocalized } from '../../shared/commerce';
import {
  AdminBannersTab,
  AdminCategoriesTab,
  AdminCouponsTab,
  AdminReviewsTab,
} from '../components/admin/AdminCatalogMetaTab';
import { AdminDashboardTab } from '../components/admin/AdminDashboardTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import {
  AdminActivityLogsTab,
  AdminReportsTab,
  AdminSettingsTab,
} from '../components/admin/AdminReportsSettingsTab';
import { useApp } from '../context/AppContext';
import { apiRequest, setAdminAuthToken } from '../lib/api';

type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'categories'
  | 'coupons'
  | 'banners'
  | 'reviews'
  | 'reports'
  | 'settings'
  | 'logs';

interface AuthStatus {
  needsSetup: boolean;
  authenticated: boolean;
  username: string | null;
}

export function AdminPage() {
  const { lang, setLang, dict, settings, navigate } = useApp();
  const [auth, setAuth] = useState<AuthStatus | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // Auth form fields
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const checkStatus = useCallback(async () => {
    try {
      const status = await apiRequest<AuthStatus>('/api/admin/auth/status', { admin: true });
      setAuth(status);
    } catch {
      setAuth({ needsSetup: false, authenticated: false, username: null });
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (auth?.needsSetup && password !== confirmPassword) {
      setAuthError(dict.errors.requiredField);
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = auth?.needsSetup ? '/api/admin/auth/setup' : '/api/admin/auth/login';
      const res = await apiRequest<{ token: string; username: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setAdminAuthToken(res.token);
      setPassword('');
      setConfirmPassword('');
      setAuth({ needsSetup: false, authenticated: true, username: res.username });
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/admin/auth/logout', { method: 'POST', admin: true });
    } catch {
      // ignore
    }
    setAdminAuthToken(null);
    await checkStatus();
  };

  if (!auth) {
    return <main className="min-h-screen flex items-center justify-center text-sm text-[#525866]">...</main>;
  }

  // Unauthenticated: First-Run Setup or Login Screen
  if (!auth.authenticated) {
    return (
      <main className="min-h-screen bg-[#F7F7F5] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-[#E4E6EB] rounded-lg p-8 space-y-6">
          <div className="flex items-center justify-between">
            <span className="font-editorial text-xl font-semibold text-[#141619]">
              {settings ? pickLocalized(settings.shopName, lang) : dict.brand.name}
            </span>
            <div className="inline-flex border border-[#E4E6EB] rounded p-0.5 bg-[#F7F7F5]">
              <button
                type="button"
                onClick={() => void setLang('bn')}
                className={`px-2 py-0.5 text-xs font-semibold rounded cursor-pointer ${
                  lang === 'bn' ? 'bg-[#141619] text-white' : 'text-[#525866]'
                }`}
              >
                বাং
              </button>
              <button
                type="button"
                onClick={() => void setLang('en')}
                className={`px-2 py-0.5 text-xs font-semibold rounded cursor-pointer ${
                  lang === 'en' ? 'bg-[#141619] text-white' : 'text-[#525866]'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div>
            <h1 className="text-xl font-semibold text-[#141619]">
              {auth.needsSetup ? dict.admin.setupTitle : dict.admin.loginTitle}
            </h1>
            <p className="mt-1 text-xs text-[#525866] leading-relaxed">
              {auth.needsSetup ? dict.admin.setupSubtitle : dict.admin.loginSubtitle}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label htmlFor="adm-user" className="block text-xs font-medium text-[#141619] mb-1">
                {dict.admin.username}
              </label>
              <input
                id="adm-user"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E4E6EB] rounded-md"
              />
            </div>

            <div>
              <label htmlFor="adm-pass" className="block text-xs font-medium text-[#141619] mb-1">
                {dict.admin.password}
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={auth.needsSetup ? 'new-password' : 'current-password'}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E4E6EB] rounded-md"
              />
            </div>

            {auth.needsSetup && (
              <div>
                <label htmlFor="adm-confirm" className="block text-xs font-medium text-[#141619] mb-1">
                  {dict.admin.confirmPassword}
                </label>
                <input
                  id="adm-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E6EB] rounded-md"
                />
              </div>
            )}

            {authError && (
              <p role="alert" className="text-xs text-[#B91C1C] font-medium">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-semibold rounded-md cursor-pointer"
            >
              {auth.needsSetup ? dict.admin.createAdminBtn : dict.admin.loginBtn}
            </button>
          </form>

          <div className="pt-3 border-t border-[#E4E6EB] text-center">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs font-medium text-[#525866] hover:text-[#141619] cursor-pointer"
            >
              ← {dict.admin.backToStore}
            </button>
          </div>
        </div>
      </main>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: dict.admin.navDashboard, icon: LayoutDashboard },
    { id: 'orders', label: dict.admin.navOrders, icon: ClipboardList },
    { id: 'products', label: dict.admin.navProducts, icon: Package },
    { id: 'categories', label: dict.admin.navCategories, icon: FolderTree },
    { id: 'coupons', label: dict.admin.navCoupons, icon: Ticket },
    { id: 'banners', label: dict.admin.navBanners, icon: ImageIcon },
    { id: 'reviews', label: dict.admin.navReviews, icon: MessageSquare },
    { id: 'reports', label: dict.admin.navReports, icon: BarChart3 },
    { id: 'settings', label: dict.admin.navSettings, icon: Settings },
    { id: 'logs', label: dict.admin.navLogs, icon: History },
  ];

  const currentNav = navItems.find((n) => n.id === activeTab);

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#141619] text-neutral-300 shrink-0 flex flex-col no-print">
        <div className="h-16 px-5 flex items-center justify-between border-b border-neutral-800">
          <span className="font-editorial text-lg font-semibold text-white">
            {settings ? pickLocalized(settings.shopName, lang) : dict.brand.name}
          </span>
          <span className="text-xs text-neutral-400">{auth.username}</span>
        </div>

        <nav aria-label="Admin navigation" className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F4C3A] text-white'
                    : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-3 border-t border-neutral-800 hidden lg:flex flex-col gap-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs text-neutral-300 hover:text-white rounded-md hover:bg-neutral-800 cursor-pointer"
          >
            <Store className="w-4 h-4" />
            <span>{dict.admin.backToStore}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs text-neutral-300 hover:text-white rounded-md hover:bg-neutral-800 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{dict.admin.logout}</span>
          </button>
        </div>
      </aside>

      {/* Workspace Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#E4E6EB] px-6 flex items-center justify-between gap-4 no-print">
          <div className="text-sm font-semibold text-[#141619]">
            {dict.admin.panelTitle} / <span className="text-[#0F4C3A]">{currentNav?.label}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex border border-[#E4E6EB] rounded p-0.5 bg-[#F7F7F5]">
              <button
                type="button"
                onClick={() => void setLang('bn')}
                className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  lang === 'bn' ? 'bg-[#141619] text-white' : 'text-[#525866]'
                }`}
              >
                বাং
              </button>
              <button
                type="button"
                onClick={() => void setLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  lang === 'en' ? 'bg-[#141619] text-white' : 'text-[#525866]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="lg:hidden px-3 py-1.5 text-xs font-medium border border-[#E4E6EB] rounded-md cursor-pointer"
            >
              {dict.admin.backToStore}
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="lg:hidden px-3 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#E4E6EB] rounded-md cursor-pointer"
            >
              {dict.admin.logout}
            </button>
          </div>
        </header>

        <main className="p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && <AdminDashboardTab />}
          {activeTab === 'orders' && <AdminOrdersTab />}
          {activeTab === 'products' && <AdminProductsTab />}
          {activeTab === 'categories' && <AdminCategoriesTab />}
          {activeTab === 'coupons' && <AdminCouponsTab />}
          {activeTab === 'banners' && <AdminBannersTab />}
          {activeTab === 'reviews' && <AdminReviewsTab />}
          {activeTab === 'reports' && <AdminReportsTab />}
          {activeTab === 'settings' && <AdminSettingsTab />}
          {activeTab === 'logs' && <AdminActivityLogsTab />}
        </main>
      </div>
    </div>
  );
}
