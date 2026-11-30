import React, { useState } from 'react';
import {
  CloudSun,
  Cpu,
  Home,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  Sprout,
  Tractor,
  User,
  Warehouse,
  Wrench,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { t } from './data/i18n';
import { AuthPage } from './pages/AuthPage';
import { FarmerDashboard } from './pages/FarmerDashboard';
import { FreshGuardPage } from './pages/FreshGuardPage';
import { LandingPage } from './pages/LandingPage';
import { MandiDiscoveryPage } from './pages/MandiDiscoveryPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { ProfileAdminPage } from './pages/ProfileAdminPage';
import { WeatherIoTPage } from './pages/WeatherIoTPage';
import type { PageView } from './types';

function WorkspaceShell() {
  const { profile, firebaseUser, language, setLanguage } = useAuth();
  const [view, setView] = useState<PageView>('landing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (next: PageView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (view === 'landing') {
    return <LandingPage onNavigate={navigate} />;
  }

  const navItems: Array<{ id: PageView; label: string; icon: React.ReactNode }> = [
    { id: 'farmer-dashboard', label: t(language, 'navFarmerHub'), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'crop-advisory', label: t(language, 'navCropAdvisory'), icon: <Sprout className="w-4 h-4" /> },
    { id: 'marketplace', label: t(language, 'navMarketplace'), icon: <Tractor className="w-4 h-4" /> },
    { id: 'owner-dashboard', label: t(language, 'navOwnerHub'), icon: <Wrench className="w-4 h-4" /> },
    { id: 'weather', label: t(language, 'navWeather'), icon: <CloudSun className="w-4 h-4" /> },
    { id: 'sensors', label: t(language, 'navSensors'), icon: <Cpu className="w-4 h-4" /> },
    { id: 'freshguard', label: t(language, 'navFreshGuard'), icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'mandis', label: t(language, 'navMandis'), icon: <Warehouse className="w-4 h-4" /> },
    { id: 'profile', label: t(language, 'navProfile'), icon: <User className="w-4 h-4" /> },
  ];

  if (profile?.role === 'admin') {
    navItems.push({ id: 'admin', label: t(language, 'navAdmin'), icon: <ShieldCheck className="w-4 h-4" /> });
  }

  return (
    <div className="min-h-screen bg-[#F6F8F5] text-[#142018] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#DCE4DC]">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#DCE4DC]">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="text-base font-bold tracking-tight text-[#142018] text-left cursor-pointer"
          >
            Farmer Friend – FreshGuard
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF4EE] text-[#1E5631] font-semibold'
                    : 'text-[#4A5D50] hover:text-[#142018] hover:bg-[#F6F8F5]'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DCE4DC] space-y-3">
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
            className="w-full py-2 px-3 text-xs font-semibold border border-[#DCE4DC] rounded-lg hover:bg-[#F6F8F5] cursor-pointer"
          >
            {language === 'en' ? 'Language: English → தமிழ்' : 'மொழி: தமிழ் → English'}
          </button>
          <button
            type="button"
            onClick={() => navigate(firebaseUser ? 'profile' : 'auth')}
            className="w-full py-2 px-3 text-xs font-semibold bg-[#1E5631] text-white rounded-lg hover:bg-[#164225] cursor-pointer truncate"
          >
            {profile ? `${profile.name} (${profile.role})` : 'Sign In / Register'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 backdrop-blur border-b border-[#DCE4DC] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle Menu"
              className="lg:hidden p-2 -ml-2 text-[#142018] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="inline-flex items-center gap-1.5 text-xs text-[#4A5D50] hover:text-[#142018] cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <span className="text-xs text-[#DCE4DC]">/</span>
            <span className="text-xs font-semibold text-[#142018] truncate">
              {navItems.find((n) => n.id === view)?.label || 'Account'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
              className="px-2.5 py-1.5 text-xs font-medium border border-[#DCE4DC] rounded-md bg-white hover:bg-[#F6F8F5] cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'தமிழ்' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => navigate(firebaseUser ? 'profile' : 'auth')}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#1E5631] text-white rounded-md hover:bg-[#164225] cursor-pointer whitespace-nowrap"
            >
              {firebaseUser ? profile?.name || 'Account' : t(language, 'signIn')}
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#DCE4DC] px-4 py-3 grid grid-cols-2 gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg ${
                  view === item.id ? 'bg-[#EFF4EE] text-[#1E5631] font-semibold' : 'text-[#4A5D50]'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {view === 'auth' && <AuthPage onNavigate={navigate} />}
          {view === 'farmer-dashboard' && <FarmerDashboard mode="hub" onNavigate={navigate} />}
          {view === 'crop-advisory' && <FarmerDashboard mode="advisory" onNavigate={navigate} />}
          {view === 'marketplace' && <MarketplacePage mode="marketplace" onNavigate={navigate} />}
          {view === 'owner-dashboard' && <MarketplacePage mode="owner" onNavigate={navigate} />}
          {view === 'weather' && <WeatherIoTPage mode="weather" onNavigate={navigate} />}
          {view === 'sensors' && <WeatherIoTPage mode="sensors" onNavigate={navigate} />}
          {view === 'freshguard' && <FreshGuardPage onNavigate={navigate} />}
          {view === 'mandis' && <MandiDiscoveryPage onNavigate={navigate} />}
          {view === 'profile' && <ProfileAdminPage mode="profile" onNavigate={navigate} />}
          {view === 'admin' && <ProfileAdminPage mode="admin" onNavigate={navigate} />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceShell />
    </AuthProvider>
  );
}
