import React, { useState } from 'react';
import { ShieldCheck, Sprout, Tractor, Warehouse } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { PageView, UserRole } from '../types';

interface AuthPageProps {
  onNavigate: (view: PageView) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onNavigate }) => {
  const { firebaseUser, profile, loginWithGoogle, apiFetch, refreshProfile, authError } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [district, setDistrict] = useState(profile?.district || 'Coimbatore');
  const [farmSize, setFarmSize] = useState(String(profile?.farmSizeAcres || 4.5));
  const [selectedRole, setSelectedRole] = useState<UserRole>(profile?.role || 'farmer');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError(null);
    try {
      await loginWithGoogle();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to complete Google sign-in.');
    } finally {
      setBusy(false);
    }
  };

  const handleOnboardingSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSavedNotice(false);
    try {
      await apiFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim() || profile?.name,
          phone: phone.trim(),
          district,
          farmSizeAcres: Number(farmSize) || 4.5,
          role: selectedRole === 'admin' ? profile?.role : selectedRole,
        }),
      });
      await refreshProfile();
      setSavedNotice(true);
      if (selectedRole === 'equipment_owner') {
        onNavigate('owner-dashboard');
      } else if (selectedRole === 'storage_owner') {
        onNavigate('mandis');
      } else {
        onNavigate('farmer-dashboard');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setBusy(false);
    }
  };

  const roleCards: Array<{ role: UserRole; title: string; desc: string; icon: React.ReactNode }> = [
    {
      role: 'farmer',
      title: 'Farmer',
      desc: 'Manage crops, get weather precautions, rent machinery, monitor FreshGuard storage, and contact mandis.',
      icon: <Sprout className="w-5 h-5 text-[#1E5631]" />,
    },
    {
      role: 'equipment_owner',
      title: 'Equipment Owner',
      desc: 'Publish tractors, harvesters, and drones with rental pricing and approve farmer booking requests.',
      icon: <Tractor className="w-5 h-5 text-[#1E5631]" />,
    },
    {
      role: 'storage_owner',
      title: 'Mandi & Storage Owner',
      desc: 'Publish warehouse, cold storage, or mandi capacity and respond to farmer storage enquiries.',
      icon: <Warehouse className="w-5 h-5 text-[#1E5631]" />,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <div className="bg-white border border-[#DCE4DC] rounded-xl p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#DCE4DC]">
          <div>
            <h1 className="text-2xl font-bold text-[#142018]">
              {firebaseUser ? 'Complete Your Ecosystem Profile' : 'Sign In & Join Farmer Friend – FreshGuard'}
            </h1>
            <p className="mt-1 text-sm text-[#4A5D50]">
              {firebaseUser
                ? `Signed in as ${firebaseUser.email}. Choose your primary role and regional district.`
                : 'Authenticate securely with Google Sign-In to manage crops, equipment bookings, FreshGuard batches, and mandi enquiries.'}
            </p>
          </div>
          <ShieldCheck className="w-7 h-7 text-[#1E5631] shrink-0" />
        </div>

        {(error || authError) && (
          <div className="mt-5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            {error || authError}
          </div>
        )}

        {!firebaseUser ? (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {roleCards.map((c) => (
                <div key={c.role} className="p-4 border border-[#DCE4DC] rounded-lg bg-[#F6F8F5]">
                  {c.icon}
                  <h2 className="mt-2.5 text-sm font-semibold text-[#142018]">{c.title}</h2>
                  <p className="mt-1 text-xs text-[#4A5D50] leading-relaxed">{c.desc}</p>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleLogin}
                className="px-6 py-3 bg-[#1E5631] text-white text-sm font-semibold rounded-lg hover:bg-[#164225] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {busy ? 'Opening Google Sign-In...' : 'Continue with Google Sign-In'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('farmer-dashboard')}
                className="px-5 py-3 text-sm font-medium text-[#4A5D50] hover:text-[#142018] cursor-pointer"
              >
                Browse Demo Workspace First
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleOnboardingSave} className="mt-6 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-[#142018] mb-2">Select Active Role</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {roleCards.map((c) => {
                  const active = selectedRole === c.role;
                  return (
                    <button
                      key={c.role}
                      type="button"
                      onClick={() => setSelectedRole(c.role)}
                      className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#1E5631] bg-[#EFF4EE]'
                          : 'border-[#DCE4DC] bg-white hover:bg-[#F6F8F5]'
                      }`}
                    >
                      {c.icon}
                      <p className="mt-2 text-sm font-semibold text-[#142018]">{c.title}</p>
                      <p className="mt-1 text-xs text-[#4A5D50]">{c.desc}</p>
                    </button>
                  );
                })}
              </div>
              {profile?.role === 'admin' && (
                <p className="mt-2 text-xs text-[#1E5631] font-medium">
                  Administrator access is enabled for your account ({profile.email}).
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Full Name</label>
                <input
                  type="text"
                  value={name || profile?.name || ''}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE4DC] rounded-lg bg-white focus:outline-none focus:border-[#1E5631]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Phone Number</label>
                <input
                  type="text"
                  value={phone || profile?.phone || ''}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE4DC] rounded-lg bg-white focus:outline-none focus:border-[#1E5631]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">District</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE4DC] rounded-lg bg-white focus:outline-none focus:border-[#1E5631]"
                >
                  {['Coimbatore', 'Pollachi', 'Thanjavur', 'Erode', 'Madurai', 'Salem', 'Dindigul', 'Tiruchirappalli'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Farm / Operation Size (Acres)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={farmSize}
                  onChange={(e) => setFarmSize(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCE4DC] rounded-lg bg-white focus:outline-none focus:border-[#1E5631] tabular-nums"
                />
              </div>
            </div>

            {savedNotice && (
              <p className="text-sm text-[#1E5631] font-medium">Profile saved to Cloud SQL PostgreSQL.</p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg hover:bg-[#164225] disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Saving...' : 'Save & Continue to Workspace'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
