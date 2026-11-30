import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  Tractor,
  X,
} from 'lucide-react';
import { RegionalMap } from '../components/RegionalMap';
import { useAuth } from '../context/AuthContext';
import type { EquipmentBooking, EquipmentItem, PageView } from '../types';

interface MarketplacePageProps {
  mode: 'marketplace' | 'owner';
  onNavigate: (view: PageView) => void;
}

const CATEGORIES = [
  'All',
  'Tractors',
  'Harvesters',
  'Rotavators',
  'Cultivators',
  'Seed drills',
  'Sprayers',
  'Ploughing equipment',
  'Threshers',
  'Other',
];

const PRESET_IMAGES = [
  { label: 'Tractor + Rotavator', url: '/src/assets/images/equip_tractor_field_1796037119142.jpg' },
  { label: 'Combine Harvester', url: '/src/assets/images/equip_harvester_paddy_1796037119471.jpg' },
  { label: 'Sprayer Drone', url: '/src/assets/images/equip_drone_sprayer_1796037119750.jpg' },
];

export const MarketplacePage: React.FC<MarketplacePageProps> = ({ mode, onNavigate }) => {
  const { firebaseUser, profile, apiFetch } = useAuth();
  const [items, setItems] = useState<EquipmentItem[]>([]);
  const [bookings, setBookings] = useState<EquipmentBooking[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [locationFilter, setLocationFilter] = useState('');
  const [maxDayRate, setMaxDayRate] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);

  // Selection, Comparison & Booking Modal
  const [selectedItem, setSelectedItem] = useState<EquipmentItem | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  const [rateType, setRateType] = useState<'hour' | 'day' | 'acre'>('day');
  const [quantity, setQuantity] = useState('1');
  const [startDate, setStartDate] = useState('2026-12-02');
  const [endDate, setEndDate] = useState('2026-12-03');
  const [notes, setNotes] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);

  // Owner Add Equipment Form
  const [showAddEquip, setShowAddEquip] = useState(false);
  const [eqName, setEqName] = useState('');
  const [eqCategory, setEqCategory] = useState('Tractors');
  const [eqDesc, setEqDesc] = useState('');
  const [eqImage, setEqImage] = useState(PRESET_IMAGES[0].url);
  const [eqLocation, setEqLocation] = useState(profile?.district || 'Coimbatore');
  const [eqHour, setEqHour] = useState('700');
  const [eqDay, setEqDay] = useState('4500');
  const [eqAcre, setEqAcre] = useState('1100');
  const [eqRadius, setEqRadius] = useState('30');
  const [eqOperator, setEqOperator] = useState(true);
  const [ownerBusy, setOwnerBusy] = useState(false);
  const [ownerError, setOwnerError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const eqData = await apiFetch<{ equipment: EquipmentItem[] }>('/api/equipment');
      setItems(eqData.equipment || []);
      if (firebaseUser) {
        const bkData = await apiFetch<{ bookings: EquipmentBooking[] }>('/api/bookings');
        setBookings(bkData.bookings || []);
      } else {
        setBookings([]);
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

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (availableOnly && !item.isAvailable) return false;
      if (locationFilter && !item.location.toLowerCase().includes(locationFilter.toLowerCase())) return false;
      if (maxDayRate && item.ratePerDay > Number(maxDayRate)) return false;
      if (search) {
        const q = search.toLowerCase();
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.description.toLowerCase().includes(q) &&
          !item.location.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [items, category, availableOnly, locationFilter, maxDayRate, search]);

  const myOwnedEquipment = useMemo(
    () => (profile ? items.filter((i) => i.ownerUid === profile.uid) : []),
    [items, profile]
  );

  const incomingRequests = useMemo(
    () => (profile ? bookings.filter((b) => b.ownerUid === profile.uid) : []),
    [bookings, profile]
  );

  const myFarmerBookings = useMemo(
    () => (profile ? bookings.filter((b) => b.farmerUid === profile.uid) : []),
    [bookings, profile]
  );

  const toggleCompare = (id: number) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    if (!firebaseUser) {
      onNavigate('auth');
      return;
    }
    setBookingBusy(true);
    setBookingMsg(null);
    try {
      await apiFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          equipmentId: selectedItem.id,
          startDate,
          endDate,
          rateType,
          quantity: Number(quantity) || 1,
          notes,
        }),
      });
      setBookingMsg('Booking request submitted with status Pending. Waiting for equipment owner confirmation.');
      await loadData();
    } catch (err: unknown) {
      setBookingMsg(err instanceof Error ? err.message : 'Unable to send booking request.');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleBookingStatus = async (bookingId: number, status: EquipmentBooking['status']) => {
    try {
      await apiFetch(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerBusy(true);
    setOwnerError(null);
    try {
      await apiFetch('/api/equipment', {
        method: 'POST',
        body: JSON.stringify({
          name: eqName,
          category: eqCategory,
          description: eqDesc,
          imageUrl: eqImage,
          location: eqLocation,
          ratePerHour: Number(eqHour),
          ratePerDay: Number(eqDay),
          ratePerAcre: Number(eqAcre),
          serviceRadiusKm: Number(eqRadius),
          operatorIncluded: eqOperator,
        }),
      });
      setEqName('');
      setEqDesc('');
      setShowAddEquip(false);
      await loadData();
    } catch (err: unknown) {
      setOwnerError(err instanceof Error ? err.message : 'Failed to list machinery.');
    } finally {
      setOwnerBusy(false);
    }
  };

  const handleToggleAvailability = async (item: EquipmentItem) => {
    try {
      await apiFetch(`/api/equipment/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const compareItems = items.filter((i) => compareIds.includes(i.id));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCE4DC]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142018]">
            {mode === 'owner' ? 'Equipment Owner Console' : 'AgriRent Machinery Marketplace'}
          </h1>
          <p className="mt-1 text-sm text-[#4A5D50]">
            {mode === 'owner'
              ? 'Publish agricultural machinery, configure hourly/daily/acre pricing, and approve farmer booking requests.'
              : 'Compare verified tractors, harvesters, rotavators, and sprayer drones. All bookings remain Pending until owner confirmation.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(mode === 'owner' ? 'marketplace' : 'owner-dashboard')}
            className="px-4 py-2 text-sm font-medium border border-[#DCE4DC] bg-white rounded-lg hover:bg-[#EFF4EE] whitespace-nowrap cursor-pointer"
          >
            {mode === 'owner' ? 'Browse Marketplace' : 'Equipment Owner Hub'}
          </button>
          {mode === 'marketplace' && compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCompare((s) => !s)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#1E5631] text-white rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Scale className="w-4 h-4" />
              <span>Compare ({compareIds.length}/3)</span>
            </button>
          )}
          {mode === 'owner' && (
            <button
              type="button"
              onClick={() => (firebaseUser ? setShowAddEquip((s) => !s) : onNavigate('auth'))}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#1E5631] text-white rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Machinery</span>
            </button>
          )}
        </div>
      </div>

      {/* EQUIPMENT OWNER VIEW */}
      {mode === 'owner' && (
        <div className="space-y-6">
          {!firebaseUser ? (
            <div className="bg-white border border-[#DCE4DC] rounded-xl p-8 text-center">
              <Tractor className="w-8 h-8 text-[#1E5631] mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-[#142018]">Sign In as an Equipment Owner</h2>
              <p className="mt-1 text-sm text-[#4A5D50] max-w-md mx-auto">
                Sign in with Google and select Equipment Owner in your profile to publish listings and accept farmer rentals.
              </p>
              <button type="button" onClick={() => onNavigate('auth')} className="mt-4 px-5 py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg cursor-pointer">
                Sign In / Register
              </button>
            </div>
          ) : (
            <>
              {profile?.role !== 'equipment_owner' && profile?.role !== 'admin' && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-[#92400E]">
                    Your current active role is <span className="font-semibold">{profile?.role}</span>. Switch to Equipment Owner in Profile to publish new listings.
                  </p>
                  <button type="button" onClick={() => onNavigate('profile')} className="px-4 py-1.5 bg-[#B45309] text-white text-xs font-semibold rounded-lg cursor-pointer">
                    Switch Role in Profile
                  </button>
                </div>
              )}

              {showAddEquip && (
                <form onSubmit={handleCreateEquipment} className="bg-white border border-[#DCE4DC] rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-semibold text-[#142018]">Publish New Agricultural Machinery</h2>
                  {ownerError && <p className="text-sm text-[#991B1B]">{ownerError}</p>}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Machinery Name</label>
                      <input type="text" required value={eqName} onChange={(e) => setEqName(e.target.value)} placeholder="e.g. John Deere 5310 + Seed Drill" className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Category</label>
                      <select value={eqCategory} onChange={(e) => setEqCategory(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                        {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Operating Location</label>
                      <input type="text" required value={eqLocation} onChange={(e) => setEqLocation(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Rate / Hour (₹)</label>
                      <input type="number" required value={eqHour} onChange={(e) => setEqHour(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Rate / Day (₹)</label>
                      <input type="number" required value={eqDay} onChange={(e) => setEqDay(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Rate / Acre (₹)</label>
                      <input type="number" required value={eqAcre} onChange={(e) => setEqAcre(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Service Radius (km)</label>
                      <input type="number" value={eqRadius} onChange={(e) => setEqRadius(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Equipment Photograph</label>
                      <select value={eqImage} onChange={(e) => setEqImage(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                        {PRESET_IMAGES.map((img) => (
                          <option key={img.url} value={img.url}>{img.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-sm text-[#142018] cursor-pointer">
                        <input type="checkbox" checked={eqOperator} onChange={(e) => setEqOperator(e.target.checked)} className="rounded" />
                        <span>Operator Included</span>
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Specifications & Condition</label>
                    <textarea rows={2} required value={eqDesc} onChange={(e) => setEqDesc(e.target.value)} placeholder="HP rating, implement compatibility, fuel terms..." className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
                  </div>
                  <button type="submit" disabled={ownerBusy} className="px-5 py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg cursor-pointer">
                    {ownerBusy ? 'Publishing...' : 'Publish Listing'}
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                  <h2 className="text-base font-semibold text-[#142018] mb-3">Your Listed Machinery ({myOwnedEquipment.length})</h2>
                  {myOwnedEquipment.length === 0 ? (
                    <p className="text-sm text-[#4A5D50]">No machinery listed under your account yet.</p>
                  ) : (
                    <div className="divide-y divide-[#DCE4DC]">
                      {myOwnedEquipment.map((item) => (
                        <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm font-semibold text-[#142018]">{item.name}</p>
                            <p className="text-xs text-[#4A5D50] tabular-nums">
                              {item.category} · ₹{item.ratePerDay}/day · {item.location}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleAvailability(item)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                              item.isAvailable
                                ? 'bg-[#EFF4EE] border-[#DCE4DC] text-[#1E5631]'
                                : 'bg-[#F6F8F5] border-[#DCE4DC] text-[#4A5D50]'
                            }`}
                          >
                            {item.isAvailable ? 'Available' : 'Paused'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                  <h2 className="text-base font-semibold text-[#142018] mb-3">Incoming Rental Requests ({incomingRequests.length})</h2>
                  {incomingRequests.length === 0 ? (
                    <p className="text-sm text-[#4A5D50]">No incoming rental requests yet.</p>
                  ) : (
                    <div className="divide-y divide-[#DCE4DC]">
                      {incomingRequests.map((bk) => (
                        <div key={bk.id} className="py-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#142018]">
                              {bk.equipmentName} · {bk.farmerName}
                            </p>
                            <span className="text-xs font-semibold text-[#142018]">{bk.status}</span>
                          </div>
                          <p className="text-xs text-[#4A5D50] tabular-nums">
                            {bk.startDate} to {bk.endDate} · {bk.quantity} {bk.rateType}(s) · ₹{bk.totalAmount}
                          </p>
                          {bk.status === 'Pending' && (
                            <div className="flex items-center gap-2 pt-1">
                              <button type="button" onClick={() => handleBookingStatus(bk.id, 'Accepted')} className="px-3 py-1 text-xs font-semibold bg-[#1E5631] text-white rounded-md cursor-pointer">
                                Accept
                              </button>
                              <button type="button" onClick={() => handleBookingStatus(bk.id, 'Rejected')} className="px-3 py-1 text-xs font-semibold border border-[#DCE4DC] text-[#991B1B] rounded-md cursor-pointer">
                                Reject
                              </button>
                            </div>
                          )}
                          {bk.status === 'Accepted' && (
                            <button type="button" onClick={() => handleBookingStatus(bk.id, 'Completed')} className="px-3 py-1 text-xs font-semibold bg-[#EFF4EE] text-[#1E5631] rounded-md cursor-pointer">
                              Mark Completed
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

      {/* MARKETPLACE VIEW */}
      {mode === 'marketplace' && (
        <>
          {/* Filter Bar */}
          <div className="bg-white border border-[#DCE4DC] rounded-xl p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#4A5D50] absolute left-3 top-3" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tractor, harvester, drone..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#DCE4DC] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>
              <input
                type="text"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder="Filter by district or town..."
                className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg focus:outline-none focus:border-[#1E5631]"
              />
              <input
                type="number"
                value={maxDayRate}
                onChange={(e) => setMaxDayRate(e.target.value)}
                placeholder="Max rate / day (₹)"
                className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums focus:outline-none focus:border-[#1E5631]"
              />
              <label className="flex items-center gap-2 px-3 py-2 text-sm text-[#142018] border border-[#DCE4DC] rounded-lg cursor-pointer">
                <input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} />
                <span>Available Now Only</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    category === c
                      ? 'bg-[#1E5631] text-white'
                      : 'bg-[#F6F8F5] text-[#4A5D50] hover:text-[#142018]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Comparison Panel */}
          {showCompare && compareItems.length > 0 && (
            <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#142018]">Side-by-Side Machinery Comparison</h2>
                <button type="button" onClick={() => setShowCompare(false)} className="text-xs text-[#4A5D50] hover:text-[#142018] cursor-pointer">
                  Close Comparison
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#DCE4DC] text-xs text-[#4A5D50]">
                      <th className="py-2 pr-4">Specification</th>
                      {compareItems.map((c) => (
                        <th key={c.id} className="py-2 px-3 font-semibold text-[#142018]">{c.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4DC] text-xs">
                    <tr>
                      <td className="py-2.5 pr-4 text-[#4A5D50]">Category</td>
                      {compareItems.map((c) => <td key={c.id} className="py-2.5 px-3">{c.category}</td>)}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-[#4A5D50]">Location & Radius</td>
                      {compareItems.map((c) => <td key={c.id} className="py-2.5 px-3">{c.location} ({c.serviceRadiusKm} km)</td>)}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-[#4A5D50]">Rates (Hr / Day / Acre)</td>
                      {compareItems.map((c) => (
                        <td key={c.id} className="py-2.5 px-3 font-mono tabular-nums">
                          ₹{c.ratePerHour} / ₹{c.ratePerDay} / ₹{c.ratePerAcre}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 text-[#4A5D50]">Operator Included</td>
                      {compareItems.map((c) => <td key={c.id} className="py-2.5 px-3">{c.operatorIncluded ? 'Yes' : 'No (Self-drive)'}</td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Main Grid + Regional Map */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              {loading ? (
                <p className="text-sm text-[#4A5D50]">Loading equipment catalog...</p>
              ) : filteredItems.length === 0 ? (
                <div className="bg-white border border-[#DCE4DC] rounded-xl p-8 text-center">
                  <p className="text-sm text-[#4A5D50]">No machinery matches your current filters.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {filteredItems.map((item) => {
                    const isCompared = compareIds.includes(item.id);
                    return (
                      <div key={item.id} className="bg-white border border-[#DCE4DC] rounded-xl overflow-hidden flex flex-col">
                        <div className="relative h-44 bg-[#E3ECE1]">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="text-xs text-[#4A5D50] flex flex-wrap items-center gap-1.5">
                              <span>{item.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.location}</span>
                              {item.isDemo && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Demo Listing</span>
                                </>
                              )}
                            </div>
                            <h3 className="mt-1 text-base font-bold text-[#142018]">{item.name}</h3>
                            <p className="mt-1.5 text-xs text-[#4A5D50] line-clamp-2">{item.description}</p>
                            <div className="mt-3 pt-3 border-t border-[#DCE4DC] flex items-center justify-between text-xs">
                              <span className="font-mono font-semibold text-[#142018] tabular-nums">
                                ₹{item.ratePerDay}/day · ₹{item.ratePerAcre}/acre
                              </span>
                              <span className="text-[#4A5D50]">
                                {item.operatorIncluded ? 'Operator incl.' : 'No operator'}
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedItem(item);
                                setBookingMsg(null);
                              }}
                              className="flex-1 py-2 px-3 bg-[#1E5631] text-white text-xs font-semibold rounded-lg hover:bg-[#164225] cursor-pointer"
                            >
                              Details & Request Booking
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCompare(item.id)}
                              className={`py-2 px-3 text-xs font-medium rounded-lg border cursor-pointer ${
                                isCompared
                                  ? 'bg-[#EFF4EE] border-[#1E5631] text-[#1E5631]'
                                  : 'bg-white border-[#DCE4DC] text-[#4A5D50]'
                              }`}
                            >
                              {isCompared ? 'Compared' : 'Compare'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="lg:col-span-4 space-y-6">
              <RegionalMap
                title="Equipment Service Locations"
                markers={filteredItems.map((i) => ({
                  id: i.id,
                  label: i.name,
                  subtitle: `${i.location} · ₹${i.ratePerDay}/day`,
                  latitude: i.latitude,
                  longitude: i.longitude,
                  kind: 'equipment',
                }))}
                selectedId={selectedItem?.id || null}
                onSelect={(id) => {
                  const found = filteredItems.find((i) => i.id === id);
                  if (found) setSelectedItem(found);
                }}
              />

              {/* Farmer Booking History */}
              <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                <h2 className="text-base font-semibold text-[#142018] mb-3">Your Booking Requests</h2>
                {!firebaseUser ? (
                  <p className="text-xs text-[#4A5D50]">Sign in to track your equipment rental requests and statuses.</p>
                ) : myFarmerBookings.length === 0 ? (
                  <p className="text-xs text-[#4A5D50]">No rental requests sent yet.</p>
                ) : (
                  <div className="divide-y divide-[#DCE4DC]">
                    {myFarmerBookings.map((b) => (
                      <div key={b.id} className="py-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-[#142018]">{b.equipmentName}</p>
                          <span className="text-xs font-semibold text-[#1E5631]">{b.status}</span>
                        </div>
                        <p className="text-xs text-[#4A5D50] tabular-nums">
                          {b.startDate} → {b.endDate} · ₹{b.totalAmount} ({b.quantity} {b.rateType})
                        </p>
                        {(b.status === 'Pending' || b.status === 'Accepted') && (
                          <button
                            type="button"
                            onClick={() => handleBookingStatus(b.id, 'Cancelled')}
                            className="text-xs text-[#991B1B] hover:underline cursor-pointer"
                          >
                            Cancel Request
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Equipment Detail & Booking Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#DCE4DC] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DCE4DC]">
              <div>
                <p className="text-xs text-[#4A5D50]">
                  {selectedItem.category} · {selectedItem.location} · Service radius {selectedItem.serviceRadiusKm} km
                </p>
                <h2 className="text-xl font-bold text-[#142018] mt-0.5">{selectedItem.name}</h2>
              </div>
              <button type="button" onClick={() => setSelectedItem(null)} aria-label="Close" className="p-1.5 text-[#4A5D50] hover:text-[#142018] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <img src={selectedItem.imageUrl} alt={selectedItem.name} referrerPolicy="no-referrer" className="w-full h-48 object-cover rounded-lg border border-[#DCE4DC]" />
              <div className="space-y-2.5 text-sm">
                <p className="text-[#4A5D50] text-xs leading-relaxed">{selectedItem.description}</p>
                <div className="pt-2 border-t border-[#DCE4DC] space-y-1 text-xs">
                  <p className="flex items-center gap-1.5 text-[#142018] font-medium">
                    <ShieldCheck className="w-4 h-4 text-[#1E5631]" />
                    <span>Provider: {selectedItem.ownerName} {selectedItem.verified ? '(Verified)' : ''}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-[#4A5D50]">
                    <MapPin className="w-4 h-4 text-[#1E5631]" />
                    <span>Contact: {selectedItem.ownerPhone}</span>
                  </p>
                  <p className="font-mono tabular-nums text-[#142018] pt-1">
                    Rates: ₹{selectedItem.ratePerHour}/hr · ₹{selectedItem.ratePerDay}/day · ₹{selectedItem.ratePerAcre}/acre
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleBookingSubmit} className="mt-6 pt-5 border-t border-[#DCE4DC] space-y-4">
              <h3 className="text-sm font-bold text-[#142018]">Request Equipment Booking</h3>
              <p className="text-xs text-[#4A5D50]">
                Booking status starts as <span className="font-semibold text-[#142018]">Pending</span> and is confirmed only after the equipment owner accepts.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Billing Unit</label>
                  <select value={rateType} onChange={(e) => setRateType(e.target.value as 'hour' | 'day' | 'acre')} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                    <option value="day">Per Day (₹{selectedItem.ratePerDay})</option>
                    <option value="hour">Per Hour (₹{selectedItem.ratePerHour})</option>
                    <option value="acre">Per Acre (₹{selectedItem.ratePerAcre})</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Quantity</label>
                  <input type="number" min="1" step="0.5" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Start Date</label>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A5D50] mb-1">End Date</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
                </div>
              </div>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Field location details or crop operation notes..."
                className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg"
              />

              {bookingMsg && (
                <div className="p-3 rounded-lg bg-[#EFF4EE] border border-[#DCE4DC] text-xs text-[#142018] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1E5631] shrink-0" />
                  <span>{bookingMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-4">
                <div className="text-sm font-semibold text-[#142018] font-mono tabular-nums">
                  Estimated Total: ₹
                  {(
                    (rateType === 'hour'
                      ? selectedItem.ratePerHour
                      : rateType === 'acre'
                      ? selectedItem.ratePerAcre
                      : selectedItem.ratePerDay) * (Number(quantity) || 1)
                  ).toLocaleString()}
                </div>
                <button
                  type="submit"
                  disabled={bookingBusy}
                  className="px-5 py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg hover:bg-[#164225] cursor-pointer"
                >
                  {bookingBusy ? 'Sending...' : firebaseUser ? 'Send Booking Request' : 'Sign In to Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
