import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Calendar,
  CheckCircle2,
  CloudSun,
  Plus,
  Send,
  ShieldCheck,
  Sprout,
  Tractor,
  Trash2,
  Warehouse,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CROP_GUIDES, SEASONAL_CALENDAR } from '../data/crops';
import { t } from '../data/i18n';
import type {
  EquipmentBooking,
  EquipmentItem,
  FarmerCrop,
  MandiFacility,
  PageView,
  ProduceBatch,
  WeatherForecast,
} from '../types';

interface FarmerDashboardProps {
  mode: 'hub' | 'advisory';
  onNavigate: (view: PageView) => void;
}

export const FarmerDashboard: React.FC<FarmerDashboardProps> = ({ mode, onNavigate }) => {
  const { firebaseUser, profile, language, apiFetch } = useAuth();
  const [crops, setCrops] = useState<FarmerCrop[]>([]);
  const [weather, setWeather] = useState<WeatherForecast | null>(null);
  const [equipmentList, setEquipmentList] = useState<EquipmentItem[]>([]);
  const [bookings, setBookings] = useState<EquipmentBooking[]>([]);
  const [batches, setBatches] = useState<ProduceBatch[]>([]);
  const [mandis, setMandis] = useState<MandiFacility[]>([]);
  const [loading, setLoading] = useState(true);

  // Add crop form
  const [showAddCrop, setShowAddCrop] = useState(false);
  const [cropName, setCropName] = useState('Paddy (Rice)');
  const [variety, setVariety] = useState('ADT-43');
  const [acreage, setAcreage] = useState('2.5');
  const [sowingDate, setSowingDate] = useState('2026-10-15');
  const [growthStage, setGrowthStage] = useState('Active Tillering');
  const [soilType, setSoilType] = useState('Clay Loam');
  const [cropSaving, setCropSaving] = useState(false);
  const [cropError, setCropError] = useState<string | null>(null);

  // Advisory state
  const [selectedGuideId, setSelectedGuideId] = useState(CROP_GUIDES[0].id);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnswer, setAiAnswer] = useState<{
    summary: string;
    verifiedGuidance: string[];
    aiSuggestions: string[];
    disclaimer: string;
  } | null>(null);

  const selectedGuide = CROP_GUIDES.find((g) => g.id === selectedGuideId) || CROP_GUIDES[0];

  const loadData = async () => {
    setLoading(true);
    try {
      const district = profile?.district || 'Coimbatore';
      const [weatherRes, equipRes, batchRes, mandiRes] = await Promise.all([
        fetch(`/api/weather?district=${encodeURIComponent(district)}`).then((r) => r.json()),
        fetch('/api/equipment').then((r) => r.json()),
        fetch('/api/batches').then((r) => r.json()),
        fetch('/api/mandis').then((r) => r.json()),
      ]);
      setWeather(weatherRes.forecast || null);
      setEquipmentList((equipRes.equipment || []).slice(0, 3));
      setBatches(batchRes.batches || []);
      setMandis((mandiRes.facilities || []).slice(0, 3));

      if (firebaseUser) {
        const [cropsRes, bookingsRes] = await Promise.all([
          apiFetch<{ crops: FarmerCrop[] }>('/api/crops'),
          apiFetch<{ bookings: EquipmentBooking[] }>('/api/bookings'),
        ]);
        setCrops(cropsRes.crops || []);
        setBookings(bookingsRes.bookings || []);
      } else {
        setCrops([]);
        setBookings([]);
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUser, profile?.district]);

  const handleAddCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onNavigate('auth');
      return;
    }
    setCropSaving(true);
    setCropError(null);
    try {
      await apiFetch('/api/crops', {
        method: 'POST',
        body: JSON.stringify({
          cropName,
          variety,
          acreage: Number(acreage) || 1,
          sowingDate,
          growthStage,
          soilType,
        }),
      });
      setShowAddCrop(false);
      await loadData();
    } catch (err: unknown) {
      setCropError(err instanceof Error ? err.message : 'Unable to add crop.');
    } finally {
      setCropSaving(false);
    }
  };

  const handleDeleteCrop = async (id: number) => {
    try {
      await apiFetch(`/api/crops/${id}`, { method: 'DELETE' });
      setCrops((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: aiQuestion,
          cropContext: crops.length > 0 ? crops.map((c) => `${c.cropName} (${c.growthStage})`).join(', ') : selectedGuide.name,
          district: profile?.district || 'Coimbatore',
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI service error.');
      }
      setAiAnswer(data);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to contact AI assistant.');
    } finally {
      setAiLoading(false);
    }
  };

  const alertBatches = batches.filter((b) => b.status === 'Alert' || b.alertReasons.length > 0);

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCE4DC]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142018]">
            {mode === 'hub' ? t(language, 'farmerDashboardTitle') : t(language, 'cropGuidanceTitle')}
          </h1>
          <p className="mt-1 text-sm text-[#4A5D50]">
            {profile
              ? `${profile.name} · ${profile.district}, ${profile.state} · ${profile.farmSizeAcres} acres`
              : 'Viewing integrated demonstration workspace · Sign in to save personal crops, bookings, and harvest batches.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(mode === 'hub' ? 'crop-advisory' : 'farmer-dashboard')}
            className="px-4 py-2 text-sm font-medium border border-[#DCE4DC] bg-white rounded-lg hover:bg-[#EFF4EE] whitespace-nowrap cursor-pointer"
          >
            {mode === 'hub' ? 'Open Crop & AI Advisory' : 'Back to Integrated Hub'}
          </button>
          <button
            type="button"
            onClick={() => (firebaseUser ? setShowAddCrop((s) => !s) : onNavigate('auth'))}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1E5631] rounded-lg hover:bg-[#164225] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{firebaseUser ? 'Register Crop' : 'Sign In to Register Crop'}</span>
          </button>
        </div>
      </div>

      {/* Add Crop Drawer */}
      {showAddCrop && (
        <form onSubmit={handleAddCrop} className="bg-white border border-[#DCE4DC] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#142018]">Register Active Field Crop</h2>
            <button type="button" onClick={() => setShowAddCrop(false)} className="text-xs text-[#4A5D50] hover:text-[#142018] cursor-pointer">
              Cancel
            </button>
          </div>
          {cropError && <p className="text-sm text-[#991B1B]">{cropError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Crop</label>
              <select value={cropName} onChange={(e) => setCropName(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                {CROP_GUIDES.map((g) => (
                  <option key={g.id} value={g.name}>{g.name}</option>
                ))}
                <option value="Sugarcane">Sugarcane</option>
                <option value="Turmeric">Turmeric</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Variety</label>
              <input type="text" value={variety} onChange={(e) => setVariety(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Acreage</label>
              <input type="number" step="0.5" min="0.5" value={acreage} onChange={(e) => setAcreage(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Sowing / Transplanting Date</label>
              <input type="date" value={sowingDate} onChange={(e) => setSowingDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Growth Stage</label>
              <select value={growthStage} onChange={(e) => setGrowthStage(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                <option>Nursery / Seedling</option>
                <option>Active Tillering / Vegetative</option>
                <option>Flowering / Panicle Initiation</option>
                <option>Maturity & Harvest</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Soil Type</label>
              <input type="text" value={soilType} onChange={(e) => setSoilType(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
            </div>
          </div>
          <button type="submit" disabled={cropSaving} className="px-5 py-2 bg-[#1E5631] text-white text-sm font-semibold rounded-lg hover:bg-[#164225] cursor-pointer">
            {cropSaving ? 'Saving...' : 'Save Crop to Farm Profile'}
          </button>
        </form>
      )}

      {mode === 'hub' && (
        <>
          {/* Important Alerts Strip */}
          {(alertBatches.length > 0 || (weather && weather.ruleBasedPrecautions.some((p) => p.severity === 'High'))) && (
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#92400E]">Active Farm & Storage Alerts</p>
                  <p className="text-xs text-[#92400E]/90 mt-0.5">
                    {alertBatches.length > 0
                      ? `${alertBatches.length} FreshGuard storage batch(es) crossed configured temperature or humidity limits.`
                      : 'Weather precaution alert detected for your district.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {alertBatches.length > 0 && (
                  <button type="button" onClick={() => onNavigate('freshguard')} className="px-3.5 py-1.5 text-xs font-semibold bg-[#B45309] text-white rounded-lg cursor-pointer">
                    Inspect FreshGuard
                  </button>
                )}
                <button type="button" onClick={() => onNavigate('weather')} className="px-3.5 py-1.5 text-xs font-semibold bg-white border border-[#FDE68A] text-[#92400E] rounded-lg cursor-pointer">
                  View Weather Precautions
                </button>
              </div>
            </div>
          )}

          {/* Top KPI Overview Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#4A5D50]">
                <span>Registered Crops</span>
                <Sprout className="w-4 h-4 text-[#1E5631]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#142018] tabular-nums">{crops.length}</p>
              <p className="mt-1 text-xs text-[#4A5D50]">
                {crops.length > 0 ? crops.map((c) => c.cropName).slice(0, 2).join(', ') : 'Sign in to add your field crops'}
              </p>
            </div>

            <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#4A5D50]">
                <span>Local Weather ({weather?.district || 'Coimbatore'})</span>
                <CloudSun className="w-4 h-4 text-[#1E5631]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#142018] tabular-nums">
                {weather ? `${weather.current.temperatureC}°C` : '—'}
              </p>
              <p className="mt-1 text-xs text-[#4A5D50] tabular-nums">
                {weather ? `${weather.current.humidityPct}% RH · ${weather.current.rainProbabilityPct}% rain chance` : 'Loading forecast...'}
              </p>
            </div>

            <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#4A5D50]">
                <span>Equipment Bookings</span>
                <Tractor className="w-4 h-4 text-[#1E5631]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#142018] tabular-nums">{bookings.length}</p>
              <p className="mt-1 text-xs text-[#4A5D50]">
                {bookings.filter((b) => b.status === 'Pending').length} pending owner approval
              </p>
            </div>

            <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
              <div className="flex items-center justify-between text-xs text-[#4A5D50]">
                <span>FreshGuard Batches</span>
                <ShieldCheck className="w-4 h-4 text-[#1E5631]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#142018] tabular-nums">{batches.length}</p>
              <p className="mt-1 text-xs text-[#4A5D50]">
                {alertBatches.length > 0 ? `${alertBatches.length} threshold alert active` : 'All monitored batches nominal'}
              </p>
            </div>
          </div>

          {/* 2-Column Integrated Modules Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 cols: Active Crops + Weather Precautions + FreshGuard Summary */}
            <div className="lg:col-span-7 space-y-6">
              {/* Registered Crops Table */}
              <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold text-[#142018]">Your Registered Crops</h2>
                  <button type="button" onClick={() => onNavigate('crop-advisory')} className="text-xs font-semibold text-[#1E5631] hover:underline cursor-pointer">
                    View Cultivation Guides →
                  </button>
                </div>
                {loading ? (
                  <p className="text-sm text-[#4A5D50]">Loading farm crops...</p>
                ) : crops.length === 0 ? (
                  <div className="py-6 text-center border border-dashed border-[#DCE4DC] rounded-lg">
                    <p className="text-sm text-[#4A5D50]">
                      {firebaseUser
                        ? 'No crops registered yet. Add your active paddy, tomato, or onion plots to tailor weather alerts.'
                        : 'Sign in with Google to persist your personal crops and receive tailored alerts.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => (firebaseUser ? setShowAddCrop(true) : onNavigate('auth'))}
                      className="mt-3 px-4 py-2 text-xs font-semibold bg-[#1E5631] text-white rounded-lg cursor-pointer"
                    >
                      {firebaseUser ? 'Add First Crop' : 'Sign In'}
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#DCE4DC]">
                    {crops.map((c) => (
                      <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#142018]">
                            {c.cropName} {c.variety ? `(${c.variety})` : ''}
                          </p>
                          <p className="text-xs text-[#4A5D50] tabular-nums">
                            {c.acreage} acres · Sown {c.sowingDate} · {c.growthStage} · {c.soilType}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCrop(c.id)}
                          aria-label={`Remove ${c.cropName}`}
                          className="p-2 text-[#4A5D50] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Weather Precautions Summary */}
              {weather && (
                <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-base font-semibold text-[#142018]">Weather Precautions ({weather.district})</h2>
                      <p className="text-xs text-[#4A5D50]">
                        {weather.isLive ? t(language, 'liveWeatherNotice') : t(language, 'demoWeatherNotice')} · Updated {weather.lastUpdated.slice(0, 16).replace('T', ' ')}
                      </p>
                    </div>
                    <button type="button" onClick={() => onNavigate('weather')} className="text-xs font-semibold text-[#1E5631] hover:underline cursor-pointer">
                      Full Forecast →
                    </button>
                  </div>
                  <div className="divide-y divide-[#DCE4DC]">
                    {weather.ruleBasedPrecautions.map((p, i) => (
                      <div key={i} className="py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#142018]">{p.title}</span>
                          <span className="text-xs font-medium text-[#4A5D50]">
                            {p.severity} · {p.sourceTag}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#4A5D50] leading-relaxed">{p.recommendation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* FreshGuard Storage Conditions */}
              <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold text-[#142018]">FreshGuard Storage Conditions</h2>
                  <button type="button" onClick={() => onNavigate('freshguard')} className="text-xs font-semibold text-[#1E5631] hover:underline cursor-pointer">
                    Manage Batches →
                  </button>
                </div>
                <div className="divide-y divide-[#DCE4DC]">
                  {batches.slice(0, 3).map((b) => (
                    <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#142018]">
                          {b.cropName} · <span className="font-mono text-xs text-[#4A5D50]">{b.batchCode}</span>
                        </p>
                        <p className="text-xs text-[#4A5D50] tabular-nums">
                          {b.quantityKg} kg · {b.storageFacilityName} · Device {b.sensorDeviceId}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-mono tabular-nums text-[#142018]">
                          {b.latestReading ? `${b.latestReading.temperatureC}°C · ${b.latestReading.humidityPct}% RH` : 'No reading'}
                        </p>
                        <p className={`text-xs font-semibold ${b.alertReasons.length > 0 ? 'text-[#B45309]' : 'text-[#1E5631]'}`}>
                          {b.alertReasons.length > 0 ? `Alert: ${b.alertReasons[0]}` : 'Within Configured Range'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 cols: Nearby Equipment + Bookings + Nearby Mandis */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold text-[#142018]">Available Machinery Nearby</h2>
                  <button type="button" onClick={() => onNavigate('marketplace')} className="text-xs font-semibold text-[#1E5631] hover:underline cursor-pointer">
                    Browse Marketplace →
                  </button>
                </div>
                <div className="divide-y divide-[#DCE4DC]">
                  {equipmentList.map((eq) => (
                    <div key={eq.id} className="py-3 flex items-center gap-3">
                      <img src={eq.imageUrl} alt={eq.name} referrerPolicy="no-referrer" className="w-16 h-12 rounded-lg object-cover border border-[#DCE4DC] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#142018] truncate">{eq.name}</p>
                        <p className="text-xs text-[#4A5D50] truncate tabular-nums">
                          {eq.location} · ₹{eq.ratePerDay}/day · ₹{eq.ratePerAcre}/acre
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold text-[#142018]">Your Rental Requests</h2>
                  <button type="button" onClick={() => onNavigate('marketplace')} className="text-xs font-semibold text-[#1E5631] hover:underline cursor-pointer">
                    Request Machine →
                  </button>
                </div>
                {bookings.length === 0 ? (
                  <p className="text-xs text-[#4A5D50]">No equipment booking requests yet.</p>
                ) : (
                  <div className="divide-y divide-[#DCE4DC]">
                    {bookings.slice(0, 4).map((b) => (
                      <div key={b.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#142018] truncate">{b.equipmentName}</p>
                          <p className="text-xs text-[#4A5D50] tabular-nums">{b.startDate} · ₹{b.totalAmount}</p>
                        </div>
                        <span className="text-xs font-semibold text-[#142018] shrink-0">{b.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold text-[#142018]">Mandis & Cold Storages</h2>
                  <button type="button" onClick={() => onNavigate('mandis')} className="text-xs font-semibold text-[#1E5631] hover:underline cursor-pointer">
                    Discover All →
                  </button>
                </div>
                <div className="divide-y divide-[#DCE4DC]">
                  {mandis.map((m) => (
                    <div key={m.id} className="py-2.5 flex items-start gap-2.5">
                      <Warehouse className="w-4 h-4 text-[#1E5631] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#142018] truncate">{m.name}</p>
                        <p className="text-xs text-[#4A5D50] truncate">
                          {m.facilityType} · {m.district} · {m.capacityMetricTons ? `${m.capacityMetricTons} MT` : 'Mandi Yard'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Smart Agricultural Assistance + AI Q&A + Seasonal Calendar */}
      <section className="space-y-6">
        <div className="bg-white border border-[#DCE4DC] rounded-xl p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#DCE4DC]">
            <div>
              <h2 className="text-lg font-bold text-[#142018]">Crop Cultivation & Agronomic Reference</h2>
              <p className="text-xs text-[#4A5D50]">
                Select a crop to review verified soil prep, irrigation, NPK fertilization, pest management, and post-harvest thresholds.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 bg-[#F6F8F5] p-1 rounded-lg border border-[#DCE4DC]">
              {CROP_GUIDES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGuideId(g.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    selectedGuideId === g.id ? 'bg-[#1E5631] text-white' : 'text-[#4A5D50] hover:text-[#142018]'
                  }`}
                >
                  {language === 'ta' ? g.tamilName : g.name}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#4A5D50]">
                <span className="font-semibold text-[#142018]">{selectedGuide.name}</span>
                <span aria-hidden="true">·</span>
                <span>Season: {selectedGuide.season}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Duration: {selectedGuide.durationDays}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-[#F6F8F5] rounded-lg border border-[#DCE4DC]">
                  <h3 className="text-xs font-bold text-[#142018]">Soil Preparation</h3>
                  <p className="mt-1.5 text-xs text-[#4A5D50] leading-relaxed">{selectedGuide.soilPrep}</p>
                </div>
                <div className="p-4 bg-[#F6F8F5] rounded-lg border border-[#DCE4DC]">
                  <h3 className="text-xs font-bold text-[#142018]">Irrigation Recommendation</h3>
                  <p className="mt-1.5 text-xs text-[#4A5D50] leading-relaxed">{selectedGuide.irrigation}</p>
                </div>
                <div className="p-4 bg-[#F6F8F5] rounded-lg border border-[#DCE4DC]">
                  <h3 className="text-xs font-bold text-[#142018]">Fertilizer & Nutrient Plan</h3>
                  <p className="mt-1.5 text-xs text-[#4A5D50] leading-relaxed">{selectedGuide.nutrients}</p>
                </div>
                <div className="p-4 bg-[#F6F8F5] rounded-lg border border-[#DCE4DC]">
                  <h3 className="text-xs font-bold text-[#142018]">Pest & Disease Scouting</h3>
                  <p className="mt-1.5 text-xs text-[#4A5D50] leading-relaxed">{selectedGuide.pestDisease}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 border border-[#DCE4DC] rounded-lg">
                <h3 className="text-sm font-semibold text-[#142018] mb-3">Crop Growth Stages</h3>
                <div className="divide-y divide-[#DCE4DC]">
                  {selectedGuide.growthStages.map((st, idx) => (
                    <div key={idx} className="py-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#142018]">{st.stage}</span>
                        <span className="font-mono text-[#4A5D50] tabular-nums">{st.days}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#4A5D50]">{st.action}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-[#EFF4EE] border border-[#DCE4DC] rounded-lg">
                <h3 className="text-xs font-bold text-[#1E5631]">FreshGuard Post-Harvest Target</h3>
                <p className="mt-1 text-xs font-mono tabular-nums text-[#142018]">
                  {selectedGuide.storageThresholds.minTempC}°C – {selectedGuide.storageThresholds.maxTempC}°C · {selectedGuide.storageThresholds.minHumidityPct}% – {selectedGuide.storageThresholds.maxHumidityPct}% RH
                </p>
                <p className="mt-1 text-xs text-[#4A5D50]">{selectedGuide.storageThresholds.targetMoistureNote}</p>
              </div>
            </div>
          </div>
        </div>

        {/* AI Agricultural Assistant + Seasonal Calendar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#DCE4DC] rounded-xl p-6">
            <div className="flex items-center gap-2 mb-1">
              <Bot className="w-5 h-5 text-[#1E5631]" />
              <h2 className="text-lg font-bold text-[#142018]">{t(language, 'askAiLabel')}</h2>
            </div>
            <p className="text-xs text-[#4A5D50] mb-4">
              Answers in {language === 'ta' ? 'Tamil (தமிழ்)' : 'English'} and separates verified agronomic practices from adaptive AI suggestions.
            </p>

            <form onSubmit={handleAskAi} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder={t(language, 'askAiPlaceholder')}
                className="flex-1 px-3.5 py-2.5 text-sm border border-[#DCE4DC] rounded-lg focus:outline-none focus:border-[#1E5631]"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiQuestion.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg hover:bg-[#164225] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{aiLoading ? 'Consulting...' : 'Ask Assistant'}</span>
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-2">
              {[
                'When should I stop irrigation before onion harvest?',
                'How to prevent rice blast during humid weather?',
                'Best crate practices for tomato post-harvest transport?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setAiQuestion(q)}
                  className="text-xs text-[#1E5631] bg-[#EFF4EE] px-2.5 py-1 rounded-md hover:bg-[#E3ECE1] cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            {aiError && (
              <div className="mt-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                {aiError}
              </div>
            )}

            {aiAnswer && (
              <div className="mt-5 pt-5 border-t border-[#DCE4DC] space-y-4">
                <p className="text-sm font-medium text-[#142018] leading-relaxed">{aiAnswer.summary}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-[#EFF4EE] border border-[#DCE4DC] rounded-lg">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E5631] mb-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t(language, 'verifiedGuidanceTitle')}</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#142018] list-disc pl-4">
                      {aiAnswer.verifiedGuidance.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#92400E] mb-2">
                      <Bot className="w-4 h-4" />
                      <span>{t(language, 'aiSuggestionsTitle')}</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#78350F] list-disc pl-4">
                      {aiAnswer.aiSuggestions.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <p className="text-xs text-[#4A5D50]">{aiAnswer.disclaimer}</p>
              </div>
            )}
          </div>

          {/* Seasonal Farming Calendar */}
          <div className="lg:col-span-5 bg-white border border-[#DCE4DC] rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Calendar className="w-5 h-5 text-[#1E5631]" />
              <h2 className="text-lg font-bold text-[#142018]">Seasonal Farming Calendar</h2>
            </div>
            <div className="divide-y divide-[#DCE4DC]">
              {SEASONAL_CALENDAR.map((s) => (
                <div key={s.season} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#142018]">{s.season}</span>
                    <span className="text-xs font-mono text-[#4A5D50]">{s.months}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#4A5D50] leading-relaxed">{s.activities}</p>
                  <p className="mt-1 text-xs font-medium text-[#1E5631]">Key Crops: {s.keyCrops}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
