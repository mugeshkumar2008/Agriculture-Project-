import React, { useEffect, useState } from 'react';
import { CheckCircle2, Flag, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type {
  AppLanguage,
  EquipmentItem,
  MandiFacility,
  ModerationReport,
  PageView,
  UserProfile,
  UserRole,
} from '../types';

interface ProfileAdminPageProps {
  mode: 'profile' | 'admin';
  onNavigate: (view: PageView) => void;
}

export const ProfileAdminPage: React.FC<ProfileAdminPageProps> = ({ mode, onNavigate }) => {
  const { firebaseUser, profile, language, setLanguage, apiFetch, refreshProfile, logout } = useAuth();

  // Profile State
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [district, setDistrict] = useState(profile?.district || 'Coimbatore');
  const [stateName, setStateName] = useState(profile?.state || 'Tamil Nadu');
  const [farmSize, setFarmSize] = useState(String(profile?.farmSizeAcres || 4.5));
  const [role, setRole] = useState<UserRole>(profile?.role || 'farmer');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Issue Report Form
  const [reportSubject, setReportSubject] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  // Admin State
  const [adminData, setAdminData] = useState<{
    users: UserProfile[];
    equipment: EquipmentItem[];
    mandis: MandiFacility[];
    reports: ModerationReport[];
    bookingsCount: number;
  } | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setPhone(profile.phone);
      setDistrict(profile.district);
      setStateName(profile.state);
      setFarmSize(String(profile.farmSizeAcres));
      setRole(profile.role);
    }
  }, [profile]);

  const loadAdmin = async () => {
    if (!firebaseUser || profile?.role !== 'admin') return;
    setAdminError(null);
    try {
      const data = await apiFetch<typeof adminData>('/api/admin/overview');
      setAdminData(data);
    } catch (err: unknown) {
      setAdminError(err instanceof Error ? err.message : 'Unable to load admin console.');
    }
  };

  useEffect(() => {
    if (mode === 'admin') {
      loadAdmin();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, profile?.role, firebaseUser]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    try {
      await apiFetch('/api/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          phone,
          district,
          state: stateName,
          farmSizeAcres: Number(farmSize) || 1,
          role: profile?.role === 'admin' ? 'admin' : role,
          preferredLanguage: language,
        }),
      });
      await refreshProfile();
      setProfileMsg('Profile and preferences saved.');
    } catch (err: unknown) {
      setProfileMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportMsg(null);
    try {
      await apiFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetType: 'platform',
          subject: reportSubject,
          description: reportDesc,
        }),
      });
      setReportSubject('');
      setReportDesc('');
      setReportMsg('Issue report submitted for administrator review.');
    } catch (err: unknown) {
      setReportMsg(err instanceof Error ? err.message : 'Unable to submit report.');
    }
  };

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-[#DCE4DC] rounded-xl p-8 text-center">
        <h1 className="text-xl font-bold text-[#142018]">Authentication Required</h1>
        <p className="mt-2 text-sm text-[#4A5D50]">
          Sign in with Google to manage your account settings or access the administrator console.
        </p>
        <button type="button" onClick={() => onNavigate('auth')} className="mt-4 px-5 py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg cursor-pointer">
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCE4DC]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142018]">
            {mode === 'admin' ? 'Administrator Moderation Console' : 'User Profile & Preferences'}
          </h1>
          <p className="mt-1 text-sm text-[#4A5D50]">
            {mode === 'admin'
              ? 'Verify equipment owners and storage providers, moderate listings, and resolve reported issues.'
              : `Signed in as ${profile?.email || firebaseUser.email} · Role: ${profile?.role || 'farmer'}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {profile?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate(mode === 'admin' ? 'profile' : 'admin')}
              className="px-4 py-2 text-sm font-medium border border-[#DCE4DC] bg-white rounded-lg cursor-pointer"
            >
              {mode === 'admin' ? 'My Profile' : 'Admin Console'}
            </button>
          )}
          <button
            type="button"
            onClick={() => logout()}
            className="px-4 py-2 text-sm font-medium border border-[#DCE4DC] bg-white text-[#991B1B] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {mode === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveProfile} className="lg:col-span-7 bg-white border border-[#DCE4DC] rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#142018]">Account & Farm Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Full Name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Phone Number</label>
                <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">District</label>
                <select value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                  {['Coimbatore', 'Pollachi', 'Thanjavur', 'Erode', 'Madurai', 'Salem', 'Dindigul', 'Tiruchirappalli'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">State</label>
                <input type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Farm Size (Acres)</label>
                <input type="number" step="0.5" value={farmSize} onChange={(e) => setFarmSize(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Language Preference</label>
                <select value={language} onChange={(e) => setLanguage(e.target.value as AppLanguage)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                  <option value="en">English</option>
                  <option value="ta">தமிழ் (Tamil)</option>
                </select>
              </div>
            </div>

            {profile?.role !== 'admin' && (
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Workspace Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                  <option value="farmer">Farmer</option>
                  <option value="equipment_owner">Agricultural Equipment Owner</option>
                  <option value="storage_owner">Mandi & Storage Facility Owner</option>
                </select>
              </div>
            )}

            {profileMsg && (
              <div className="p-3 rounded-lg bg-[#EFF4EE] border border-[#DCE4DC] text-xs text-[#142018] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#1E5631]" />
                <span>{profileMsg}</span>
              </div>
            )}

            <button type="submit" className="px-5 py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg hover:bg-[#164225] cursor-pointer">
              Save Changes
            </button>
          </form>

          <form onSubmit={handleSubmitReport} className="lg:col-span-5 bg-white border border-[#DCE4DC] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Flag className="w-4 h-4 text-[#B45309]" />
              <h2 className="text-base font-bold text-[#142018]">Report Listing or Platform Issue</h2>
            </div>
            <p className="text-xs text-[#4A5D50]">
              Submit disputes, inaccurate equipment details, or sensor issues directly to the Administrator queue.
            </p>
            <input
              type="text"
              required
              value={reportSubject}
              onChange={(e) => setReportSubject(e.target.value)}
              placeholder="Issue Subject"
              className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg"
            />
            <textarea
              rows={4}
              required
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
              placeholder="Describe the listing, booking, or facility issue..."
              className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg"
            />
            {reportMsg && <p className="text-xs text-[#1E5631] font-medium">{reportMsg}</p>}
            <button type="submit" className="px-4 py-2 bg-[#142018] text-white text-xs font-semibold rounded-lg cursor-pointer">
              Submit Report
            </button>
          </form>
        </div>
      )}

      {mode === 'admin' && (
        <div className="space-y-6">
          {profile?.role !== 'admin' ? (
            <div className="bg-white border border-[#DCE4DC] rounded-xl p-8 text-center">
              <ShieldAlert className="w-8 h-8 text-[#B45309] mx-auto mb-2" />
              <h2 className="text-lg font-bold text-[#142018]">Administrator Privileges Required</h2>
              <p className="mt-1 text-sm text-[#4A5D50]">
                Your account ({profile?.email}) is currently assigned role "{profile?.role}". Only verified platform administrators can access moderation tools.
              </p>
            </div>
          ) : adminError ? (
            <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#991B1B]">{adminError}</div>
          ) : !adminData ? (
            <p className="text-sm text-[#4A5D50]">Loading platform moderation records...</p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-[#DCE4DC] rounded-xl p-4">
                  <p className="text-xs text-[#4A5D50]">Registered Users</p>
                  <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{adminData.users.length}</p>
                </div>
                <div className="bg-white border border-[#DCE4DC] rounded-xl p-4">
                  <p className="text-xs text-[#4A5D50]">Equipment Listings</p>
                  <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{adminData.equipment.length}</p>
                </div>
                <div className="bg-white border border-[#DCE4DC] rounded-xl p-4">
                  <p className="text-xs text-[#4A5D50]">Mandis & Storages</p>
                  <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{adminData.mandis.length}</p>
                </div>
                <div className="bg-white border border-[#DCE4DC] rounded-xl p-4">
                  <p className="text-xs text-[#4A5D50]">Open Issue Reports</p>
                  <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#B45309]">
                    {adminData.reports.filter((r) => r.status !== 'Resolved').length}
                  </p>
                </div>
              </div>

              {/* User Verification */}
              <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                <h2 className="text-base font-bold text-[#142018] mb-3 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#1E5631]" />
                  <span>User Accounts & Provider Verification</span>
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DCE4DC] text-[#4A5D50]">
                        <th className="py-2 pr-3">Name</th>
                        <th className="py-2 px-3">Email</th>
                        <th className="py-2 px-3">Role</th>
                        <th className="py-2 px-3">District</th>
                        <th className="py-2 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE4DC]">
                      {adminData.users.map((u) => (
                        <tr key={u.uid}>
                          <td className="py-2.5 pr-3 font-medium text-[#142018]">{u.name}</td>
                          <td className="py-2.5 px-3 text-[#4A5D50]">{u.email}</td>
                          <td className="py-2.5 px-3 font-mono">{u.role}</td>
                          <td className="py-2.5 px-3">{u.district}</td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/admin/users/${u.uid}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ verified: !u.verified }),
                                });
                                await loadAdmin();
                              }}
                              className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                                u.verified ? 'bg-[#EFF4EE] text-[#1E5631]' : 'bg-[#1E5631] text-white'
                              }`}
                            >
                              {u.verified ? 'Verified' : 'Verify Provider'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Equipment & Mandi Moderation */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                  <h2 className="text-base font-bold text-[#142018] mb-3 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#1E5631]" />
                    <span>Equipment Listing Moderation</span>
                  </h2>
                  <div className="divide-y divide-[#DCE4DC]">
                    {adminData.equipment.map((eq) => (
                      <div key={eq.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-[#142018]">{eq.name}</p>
                          <p className="text-xs text-[#4A5D50]">
                            {eq.ownerName} · Status: {eq.moderationStatus} · {eq.verified ? 'Verified' : 'Unverified'}
                          </p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/equipment/${eq.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ verified: !eq.verified, moderationStatus: 'approved' }),
                              });
                              await loadAdmin();
                            }}
                            className="px-2.5 py-1 text-xs border border-[#DCE4DC] rounded cursor-pointer"
                          >
                            {eq.verified ? 'Unverify' : 'Verify'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admin/equipment/${eq.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  moderationStatus: eq.moderationStatus === 'flagged' ? 'approved' : 'flagged',
                                }),
                              });
                              await loadAdmin();
                            }}
                            className="px-2.5 py-1 text-xs border border-[#DCE4DC] text-[#991B1B] rounded cursor-pointer"
                          >
                            {eq.moderationStatus === 'flagged' ? 'Restore' : 'Flag'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                  <h2 className="text-base font-bold text-[#142018] mb-3">Reported Issues Queue</h2>
                  {adminData.reports.length === 0 ? (
                    <p className="text-xs text-[#4A5D50]">No issue reports submitted.</p>
                  ) : (
                    <div className="divide-y divide-[#DCE4DC]">
                      {adminData.reports.map((rep) => (
                        <div key={rep.id} className="py-3 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#142018]">{rep.subject}</span>
                            <span className="font-mono text-[#B45309]">{rep.status}</span>
                          </div>
                          <p className="text-xs text-[#4A5D50]">{rep.description}</p>
                          {rep.status !== 'Resolved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiFetch(`/api/reports/${rep.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: 'Resolved' }),
                                });
                                await loadAdmin();
                              }}
                              className="px-2.5 py-1 text-xs bg-[#1E5631] text-white rounded cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
