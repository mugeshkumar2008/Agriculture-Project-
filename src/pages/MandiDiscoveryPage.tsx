import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, MapPin, Phone, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { RegionalMap } from '../components/RegionalMap';
import { useAuth } from '../context/AuthContext';
import type { FacilityEnquiry, MandiFacility, PageView } from '../types';

interface MandiDiscoveryPageProps {
  onNavigate: (view: PageView) => void;
}

export const MandiDiscoveryPage: React.FC<MandiDiscoveryPageProps> = ({ onNavigate }) => {
  const { firebaseUser, profile, apiFetch } = useAuth();
  const [facilities, setFacilities] = useState<MandiFacility[]>([]);
  const [enquiries, setEnquiries] = useState<FacilityEnquiry[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedFacility, setSelectedFacility] = useState<MandiFacility | null>(null);

  // Enquiry modal
  const [enquiryFacility, setEnquiryFacility] = useState<MandiFacility | null>(null);
  const [cropName, setCropName] = useState('Tomato (Hybrid)');
  const [quantityMt, setQuantityMt] = useState('2.5');
  const [requestedDate, setRequestedDate] = useState('2026-12-03');
  const [message, setMessage] = useState('');
  const [enquiryBusy, setEnquiryBusy] = useState(false);
  const [enquiryStatusMsg, setEnquiryStatusMsg] = useState<string | null>(null);

  // Publish Facility Form (for Storage Owners)
  const [showAddFacility, setShowAddFacility] = useState(false);
  const [facName, setFacName] = useState('');
  const [facType, setFacType] = useState('Cold Storage');
  const [facAddress, setFacAddress] = useState('');
  const [facDistrict, setFacDistrict] = useState(profile?.district || 'Coimbatore');
  const [facServices, setFacServices] = useState('Pre-cooling, Cold Chambers, Grading');
  const [facCapacity, setFacCapacity] = useState('800');
  const [facCharges, setFacCharges] = useState('₹1,350 / MT / month');
  const [facPhone, setFacPhone] = useState(profile?.phone || '');
  const [facError, setFacError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ facilities: MandiFacility[] }>('/api/mandis');
      setFacilities(res.facilities || []);
      if (firebaseUser) {
        const eqRes = await apiFetch<{ enquiries: FacilityEnquiry[] }>('/api/enquiries');
        setEnquiries(eqRes.enquiries || []);
      } else {
        setEnquiries([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser]);

  const filtered = useMemo(() => {
    return facilities.filter((f) => {
      if (typeFilter !== 'All' && f.facilityType !== typeFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !f.name.toLowerCase().includes(q) &&
          !f.district.toLowerCase().includes(q) &&
          !f.services.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [facilities, typeFilter, search]);

  const handleSendEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryFacility) return;
    if (!firebaseUser) {
      onNavigate('auth');
      return;
    }
    setEnquiryBusy(true);
    setEnquiryStatusMsg(null);
    try {
      await apiFetch('/api/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          facilityId: enquiryFacility.id,
          cropName,
          quantityMt: Number(quantityMt) || 1,
          requestedDate,
          message,
        }),
      });
      setEnquiryStatusMsg('Enquiry sent to the facility operator.');
      await loadData();
    } catch (err: unknown) {
      setEnquiryStatusMsg(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setEnquiryBusy(false);
    }
  };

  const handleEnquiryResponse = async (id: number, status: FacilityEnquiry['status']) => {
    try {
      await apiFetch(`/api/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handlePublishFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setFacError(null);
    try {
      await apiFetch('/api/mandis', {
        method: 'POST',
        body: JSON.stringify({
          name: facName,
          facilityType: facType,
          address: facAddress,
          district: facDistrict,
          services: facServices,
          capacityMetricTons: Number(facCapacity) || 500,
          serviceCharges: facCharges,
          contactPhone: facPhone,
        }),
      });
      setShowAddFacility(false);
      setFacName('');
      setFacAddress('');
      await loadData();
    } catch (err: unknown) {
      setFacError(err instanceof Error ? err.message : 'Unable to publish facility.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCE4DC]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142018]">
            Mandi, Warehouse & Cold Storage Discovery
          </h1>
          <p className="mt-1 text-sm text-[#4A5D50]">
            Find agricultural markets, packhouses, warehouses, and cold chains near your harvest plots.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (firebaseUser ? setShowAddFacility((s) => !s) : onNavigate('auth'))}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1E5631] rounded-lg hover:bg-[#164225] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{firebaseUser ? 'Publish Mandi / Storage Facility' : 'Sign In as Facility Owner'}</span>
        </button>
      </div>

      {/* Transparency Notice */}
      <div className="bg-[#EFF4EE] border border-[#DCE4DC] rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#1E5631] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#142018]">
          Directory Transparency: Entries tagged <span className="font-semibold">Demo Reference</span> showcase sample capacities and service charges. Live mandi spot prices and vacancy counts are never fabricated—contact the listed facility directly via enquiry to confirm slot availability.
        </p>
      </div>

      {/* Add Facility Drawer */}
      {showAddFacility && (
        <form onSubmit={handlePublishFacility} className="bg-white border border-[#DCE4DC] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#142018]">Publish Mandi or Storage Facility</h2>
          {facError && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
              {facError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input type="text" required value={facName} onChange={(e) => setFacName(e.target.value)} placeholder="Facility Name" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
            <select value={facType} onChange={(e) => setFacType(e.target.value)} className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
              <option>Cold Storage</option>
              <option>Mandi</option>
              <option>Warehouse</option>
              <option>Packhouse</option>
            </select>
            <input type="text" required value={facDistrict} onChange={(e) => setFacDistrict(e.target.value)} placeholder="District" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
            <input type="text" required value={facAddress} onChange={(e) => setFacAddress(e.target.value)} placeholder="Full Street Address" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg sm:col-span-2" />
            <input type="number" value={facCapacity} onChange={(e) => setFacCapacity(e.target.value)} placeholder="Capacity (MT)" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
            <input type="text" required value={facServices} onChange={(e) => setFacServices(e.target.value)} placeholder="Available Services" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg sm:col-span-2" />
            <input type="text" value={facCharges} onChange={(e) => setFacCharges(e.target.value)} placeholder="Service Charges (optional)" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
            <input type="text" value={facPhone} onChange={(e) => setFacPhone(e.target.value)} placeholder="Contact Phone" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
          </div>
          <button type="submit" className="px-5 py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg cursor-pointer">
            Publish Facility
          </button>
        </form>
      )}

      {/* Search & Filter */}
      <div className="bg-white border border-[#DCE4DC] rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#4A5D50] absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by district, facility name, grading, cold chambers..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#DCE4DC] rounded-lg focus:outline-none focus:border-[#1E5631]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Mandi', 'Cold Storage', 'Warehouse', 'Packhouse'].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                typeFilter === type ? 'bg-[#1E5631] text-white' : 'bg-[#F6F8F5] text-[#4A5D50]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Directory + Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <p className="text-sm text-[#4A5D50]">Loading facilities...</p>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#DCE4DC] rounded-xl p-8 text-center text-sm text-[#4A5D50]">
              No facilities match your search filter.
            </div>
          ) : (
            filtered.map((f) => (
              <div key={f.id} className="bg-white border border-[#DCE4DC] rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#4A5D50] flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[#1E5631]">{f.facilityType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{f.district}</span>
                      {f.verified && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#1E5631]">
                            <ShieldCheck className="w-3.5 h-3.5" /> Verified
                          </span>
                        </>
                      )}
                      {f.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Demo Reference</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 text-base font-bold text-[#142018]">{f.name}</h2>
                  </div>
                  {f.capacityMetricTons && (
                    <span className="text-xs font-mono font-semibold text-[#142018] tabular-nums">
                      Capacity: {f.capacityMetricTons.toLocaleString()} MT
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#4A5D50] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{f.address}</span>
                </p>

                <p className="text-xs text-[#142018]">
                  <span className="font-semibold">Services:</span> {f.services}
                </p>

                <div className="pt-3 border-t border-[#DCE4DC] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="text-[#4A5D50] space-y-0.5">
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{f.contactName} · {f.contactPhone}</span>
                    </p>
                    {f.serviceCharges && <p className="font-mono">{f.serviceCharges}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedFacility(f)}
                      className="px-3 py-1.5 border border-[#DCE4DC] rounded-lg text-[#142018] font-medium hover:bg-[#F6F8F5] cursor-pointer"
                    >
                      Pin on Map
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEnquiryFacility(f);
                        setEnquiryStatusMsg(null);
                      }}
                      className="px-3.5 py-1.5 bg-[#1E5631] text-white rounded-lg font-semibold hover:bg-[#164225] cursor-pointer"
                    >
                      Send Enquiry
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <RegionalMap
            title="Mandis, Cold Storages & Warehouses"
            markers={filtered.map((f) => ({
              id: f.id,
              label: f.name,
              subtitle: `${f.facilityType} · ${f.district}`,
              latitude: f.latitude,
              longitude: f.longitude,
              kind: 'mandi',
            }))}
            selectedId={selectedFacility?.id || null}
            onSelect={(id) => {
              const found = filtered.find((f) => f.id === id);
              if (found) setSelectedFacility(found);
            }}
          />

          <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
            <h2 className="text-base font-semibold text-[#142018] mb-3">Storage & Mandi Enquiries</h2>
            {!firebaseUser ? (
              <p className="text-xs text-[#4A5D50]">Sign in to send or manage storage booking enquiries.</p>
            ) : enquiries.length === 0 ? (
              <p className="text-xs text-[#4A5D50]">No enquiries recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#DCE4DC]">
                {enquiries.map((eq) => {
                  const isOwner = profile?.uid === eq.facilityOwnerUid || profile?.role === 'admin';
                  return (
                    <div key={eq.id} className="py-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#142018]">{eq.facilityName}</span>
                        <span className="font-semibold text-[#1E5631]">{eq.status}</span>
                      </div>
                      <p className="text-xs text-[#4A5D50] tabular-nums">
                        {eq.cropName} · {eq.quantityMt} MT · Requested {eq.requestedDate}
                      </p>
                      {eq.message && <p className="text-xs text-[#4A5D50]">"{eq.message}"</p>}
                      {isOwner && eq.status === 'Pending' && (
                        <div className="flex gap-2 pt-1">
                          <button type="button" onClick={() => handleEnquiryResponse(eq.id, 'Confirmed')} className="px-2.5 py-1 text-xs bg-[#1E5631] text-white rounded cursor-pointer">
                            Confirm Slot
                          </button>
                          <button type="button" onClick={() => handleEnquiryResponse(eq.id, 'Declined')} className="px-2.5 py-1 text-xs border border-[#DCE4DC] text-[#991B1B] rounded cursor-pointer">
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Enquiry Modal */}
      {enquiryFacility && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE4DC] rounded-xl max-w-lg w-full p-6">
            <div className="flex items-start justify-between pb-3 border-b border-[#DCE4DC]">
              <div>
                <p className="text-xs text-[#4A5D50]">{enquiryFacility.facilityType} · {enquiryFacility.district}</p>
                <h3 className="text-lg font-bold text-[#142018]">{enquiryFacility.name}</h3>
              </div>
              <button type="button" onClick={() => setEnquiryFacility(null)} className="p-1 text-[#4A5D50] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendEnquiry} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Produce / Crop</label>
                  <input type="text" required value={cropName} onChange={(e) => setCropName(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Estimated Quantity (MT)</label>
                  <input type="number" step="0.5" required value={quantityMt} onChange={(e) => setQuantityMt(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Arrival / Storage Date</label>
                <input type="date" required value={requestedDate} onChange={(e) => setRequestedDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Message to Facility Manager</label>
                <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask about chamber temperature, crate availability, or auction timing..." className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
              </div>

              {enquiryStatusMsg && (
                <div className="p-3 bg-[#EFF4EE] border border-[#DCE4DC] rounded-lg text-xs text-[#142018] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1E5631]" />
                  <span>{enquiryStatusMsg}</span>
                </div>
              )}

              <button type="submit" disabled={enquiryBusy} className="w-full py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg hover:bg-[#164225] cursor-pointer">
                {enquiryBusy ? 'Sending...' : firebaseUser ? 'Submit Enquiry Request' : 'Sign In to Send Enquiry'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
