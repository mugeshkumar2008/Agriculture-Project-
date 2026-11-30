import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Plus, ShieldCheck, Thermometer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CROP_GUIDES } from '../data/crops';
import { t } from '../data/i18n';
import type { IoTSensor, PageView, ProduceBatch } from '../types';

interface FreshGuardPageProps {
  onNavigate: (view: PageView) => void;
}

export const FreshGuardPage: React.FC<FreshGuardPageProps> = ({ onNavigate }) => {
  const { firebaseUser, language, apiFetch } = useAuth();
  const [batches, setBatches] = useState<ProduceBatch[]>([]);
  const [sensors, setSensors] = useState<IoTSensor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [cropName, setCropName] = useState('Tomato (Hybrid)');
  const [quantityKg, setQuantityKg] = useState('1200');
  const [harvestDate, setHarvestDate] = useState('2026-11-29');
  const [facilityName, setFacilityName] = useState('Pollachi Agro Cold Chain Hub (Demo)');
  const [sensorDeviceId, setSensorDeviceId] = useState('ESP32-STORE-01');
  const [minTemp, setMinTemp] = useState('10');
  const [maxTemp, setMaxTemp] = useState('14');
  const [minRh, setMinRh] = useState('85');
  const [maxRh, setMaxRh] = useState('90');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bRes, sRes] = await Promise.all([
        apiFetch<{ batches: ProduceBatch[] }>('/api/batches'),
        apiFetch<{ sensors: IoTSensor[] }>('/api/sensors'),
      ]);
      setBatches(bRes.batches || []);
      const storageSensors = (sRes.sensors || []).filter((s) => s.sensorType === 'freshguard_storage');
      setSensors(storageSensors);
      if (storageSensors.length > 0 && !storageSensors.some((s) => s.deviceId === sensorDeviceId)) {
        setSensorDeviceId(storageSensors[0].deviceId);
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

  const applyCropPreset = (crop: string) => {
    setCropName(crop);
    const guide = CROP_GUIDES.find((g) => g.name.toLowerCase().includes(crop.toLowerCase().split(' ')[0]));
    if (guide) {
      setMinTemp(String(guide.storageThresholds.minTempC));
      setMaxTemp(String(guide.storageThresholds.maxTempC));
      setMinRh(String(guide.storageThresholds.minHumidityPct));
      setMaxRh(String(guide.storageThresholds.maxHumidityPct));
    }
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onNavigate('auth');
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch('/api/batches', {
        method: 'POST',
        body: JSON.stringify({
          cropName,
          quantityKg: Number(quantityKg),
          harvestDate,
          storageFacilityName: facilityName,
          sensorDeviceId,
          minTempC: Number(minTemp),
          maxTempC: Number(maxTemp),
          minHumidityPct: Number(minRh),
          maxHumidityPct: Number(maxRh),
          notes,
        }),
      });
      setShowForm(false);
      setMsg('Produce batch registered and linked to ESP32 storage monitoring.');
      await loadData();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : 'Unable to register produce batch.');
    } finally {
      setSaving(false);
    }
  };

  const handleDispatch = async (id: number) => {
    try {
      await apiFetch(`/api/batches/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Dispatched' }),
      });
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const totalStoredKg = batches.filter((b) => b.status !== 'Dispatched').reduce((sum, b) => sum + b.quantityKg, 0);
  const alertCount = batches.filter((b) => b.status !== 'Dispatched' && (b.status === 'Alert' || b.alertReasons.length > 0)).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCE4DC]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142018]">
            FreshGuard Post-Harvest Storage Monitoring
          </h1>
          <p className="mt-1 text-sm text-[#4A5D50]">
            SDG 12.3 food-loss prevention: monitor harvested produce batches against crop-specific temperature & relative humidity thresholds.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('sensors')}
            className="px-4 py-2 text-sm font-medium border border-[#DCE4DC] bg-white rounded-lg hover:bg-[#EFF4EE] whitespace-nowrap cursor-pointer"
          >
            Simulate / View ESP32 Nodes
          </button>
          <button
            type="button"
            onClick={() => (firebaseUser ? setShowForm((s) => !s) : onNavigate('auth'))}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1E5631] rounded-lg hover:bg-[#164225] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{firebaseUser ? 'Register Harvest Batch' : 'Sign In to Add Batch'}</span>
          </button>
        </div>
      </div>

      {/* Explicit Monitoring Disclaimer */}
      <div className="bg-[#EFF4EE] border border-[#DCE4DC] rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#1E5631] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#142018] leading-relaxed">
          {t(language, 'freshguardDisclaimer')}
        </p>
      </div>

      {msg && (
        <div className="p-3.5 rounded-lg bg-white border border-[#DCE4DC] text-xs text-[#142018]">
          {msg}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
          <p className="text-xs text-[#4A5D50]">Monitored Harvest Volume</p>
          <p className="mt-1.5 text-2xl font-bold text-[#142018] font-mono tabular-nums">{totalStoredKg.toLocaleString()} kg</p>
          <p className="mt-1 text-xs text-[#4A5D50]">{batches.length} tracked batches</p>
        </div>
        <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
          <p className="text-xs text-[#4A5D50]">Threshold Excursion Alerts</p>
          <p className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${alertCount > 0 ? 'text-[#B45309]' : 'text-[#1E5631]'}`}>
            {alertCount}
          </p>
          <p className="mt-1 text-xs text-[#4A5D50]">Batches requiring chamber ventilation / check</p>
        </div>
        <div className="bg-white border border-[#DCE4DC] rounded-xl p-5">
          <p className="text-xs text-[#4A5D50]">Linked Storage ESP32 Nodes</p>
          <p className="mt-1.5 text-2xl font-bold text-[#142018] font-mono tabular-nums">{sensors.length}</p>
          <p className="mt-1 text-xs text-[#4A5D50]">Includes simulated & hardware nodes</p>
        </div>
      </div>

      {/* Add Harvest Batch Form */}
      {showForm && (
        <form onSubmit={handleCreateBatch} className="bg-white border border-[#DCE4DC] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#142018]">Register Harvested Produce Batch</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Crop (auto-sets safe thresholds)</label>
              <select value={cropName} onChange={(e) => applyCropPreset(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                <option value="Tomato (Hybrid)">Tomato (Hybrid)</option>
                <option value="Red Onion (Bellary)">Red Onion (Bellary)</option>
                <option value="Paddy (Rice)">Paddy (Rice)</option>
                <option value="Groundnut">Groundnut</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Quantity (kg)</label>
              <input type="number" required value={quantityKg} onChange={(e) => setQuantityKg(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Harvest Date</label>
              <input type="date" required value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Storage Facility</label>
              <input type="text" required value={facilityName} onChange={(e) => setFacilityName(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Linked ESP32 Sensor</label>
              <select value={sensorDeviceId} onChange={(e) => setSensorDeviceId(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg font-mono">
                {sensors.map((s) => (
                  <option key={s.deviceId} value={s.deviceId}>{s.deviceId} — {s.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Min/Max °C</label>
                <div className="flex gap-1">
                  <input type="number" step="0.5" value={minTemp} onChange={(e) => setMinTemp(e.target.value)} className="w-full px-2 py-2 text-xs border border-[#DCE4DC] rounded-lg font-mono" />
                  <input type="number" step="0.5" value={maxTemp} onChange={(e) => setMaxTemp(e.target.value)} className="w-full px-2 py-2 text-xs border border-[#DCE4DC] rounded-lg font-mono" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A5D50] mb-1">Min/Max % RH</label>
                <div className="flex gap-1">
                  <input type="number" step="1" value={minRh} onChange={(e) => setMinRh(e.target.value)} className="w-full px-2 py-2 text-xs border border-[#DCE4DC] rounded-lg font-mono" />
                  <input type="number" step="1" value={maxRh} onChange={(e) => setMaxRh(e.target.value)} className="w-full px-2 py-2 text-xs border border-[#DCE4DC] rounded-lg font-mono" />
                </div>
              </div>
            </div>
          </div>
          <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Pre-cooling, crate type, or curing notes..." className="w-full px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
          <button type="submit" disabled={saving} className="px-5 py-2.5 bg-[#1E5631] text-white text-sm font-semibold rounded-lg cursor-pointer">
            {saving ? 'Registering...' : 'Save Batch & Start Monitoring'}
          </button>
        </form>
      )}

      {/* Produce Batches List */}
      <div className="bg-white border border-[#DCE4DC] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DCE4DC] flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#142018]">Storage Condition Reports & Batches</h2>
          <span className="text-xs text-[#4A5D50]">Linked to real-time / latest ESP32 readings</span>
        </div>
        {loading ? (
          <p className="p-6 text-sm text-[#4A5D50]">Loading FreshGuard batches...</p>
        ) : (
          <div className="divide-y divide-[#DCE4DC]">
            {batches.map((b) => {
              const hasAlert = b.status !== 'Dispatched' && (b.status === 'Alert' || b.alertReasons.length > 0);
              return (
                <div key={b.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5D50]">
                      <span className="font-mono font-semibold text-[#142018]">{b.batchCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>Harvested {b.harvestDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.storageFacilityName}</span>
                      {b.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Demo Batch</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#142018]">
                      {b.cropName} — <span className="font-mono tabular-nums">{b.quantityKg.toLocaleString()} kg</span>
                    </h3>
                    <p className="text-xs text-[#4A5D50] font-mono tabular-nums">
                      Configured Safe Target: {b.minTempC}°C–{b.maxTempC}°C · {b.minHumidityPct}%–{b.maxHumidityPct}% RH · Node {b.sensorDeviceId}
                    </p>
                    {b.notes && <p className="text-xs text-[#4A5D50]">{b.notes}</p>}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
                    <div className="p-3 bg-[#F6F8F5] border border-[#DCE4DC] rounded-lg min-w-[190px]">
                      <div className="flex items-center justify-between text-xs text-[#4A5D50]">
                        <span className="inline-flex items-center gap-1">
                          <Thermometer className="w-3.5 h-3.5" />
                          <span>{b.latestReading?.isSimulated ? 'Simulated Reading' : 'Latest Reading'}</span>
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-mono font-bold tabular-nums text-[#142018]">
                        {b.latestReading
                          ? `${b.latestReading.temperatureC}°C · ${b.latestReading.humidityPct}% RH`
                          : 'Awaiting packet'}
                      </p>
                    </div>

                    <div className="flex flex-col items-start sm:items-end gap-2">
                      {b.status === 'Dispatched' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A5D50]">
                          <ShieldCheck className="w-4 h-4" />
                          <span>Dispatched</span>
                        </span>
                      ) : hasAlert ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                          <AlertTriangle className="w-4 h-4" />
                          <span>Threshold Alert: {b.alertReasons[0] || 'Check chamber'}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E5631]">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Nominal Monitoring</span>
                        </span>
                      )}

                      {firebaseUser && !b.isDemo && b.status !== 'Dispatched' && (
                        <button
                          type="button"
                          onClick={() => handleDispatch(b.id)}
                          className="text-xs font-medium text-[#1E5631] hover:underline cursor-pointer"
                        >
                          Mark Batch Dispatched
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
