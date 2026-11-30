import React, { useEffect, useState } from 'react';
import { Bot, CloudSun, Cpu, Plus, Radio, RefreshCw } from 'lucide-react';
import { TelemetryChart } from '../components/TelemetryChart';
import { useAuth } from '../context/AuthContext';
import { t } from '../data/i18n';
import type { IoTSensor, PageView, WeatherForecast } from '../types';

interface WeatherIoTPageProps {
  mode: 'weather' | 'sensors';
  onNavigate: (view: PageView) => void;
}

export const WeatherIoTPage: React.FC<WeatherIoTPageProps> = ({ mode, onNavigate }) => {
  const { firebaseUser, profile, language, apiFetch } = useAuth();
  const [district, setDistrict] = useState(profile?.district || 'Coimbatore');
  const [districts, setDistricts] = useState<string[]>([
    'Coimbatore',
    'Pollachi',
    'Thanjavur',
    'Erode',
    'Madurai',
    'Salem',
    'Dindigul',
    'Tiruchirappalli',
  ]);
  const [weather, setWeather] = useState<WeatherForecast | null>(null);
  const [sensors, setSensors] = useState<IoTSensor[]>([]);
  const [selectedSensorId, setSelectedSensorId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // AI Precautions
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAdvisories, setAiAdvisories] = useState<
    Array<{ crop: string; precaution: string; reasoning: string }>
  >([]);

  // Register Sensor Form
  const [showAddSensor, setShowAddSensor] = useState(false);
  const [newDeviceId, setNewDeviceId] = useState('ESP32-FIELD-03');
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceType, setNewDeviceType] = useState<'field_weather' | 'freshguard_storage'>('field_weather');
  const [newDeviceLoc, setNewDeviceLoc] = useState('Coimbatore North Block');
  const [sensorMsg, setSensorMsg] = useState<string | null>(null);

  // Simulated Telemetry Packet Form
  const [simTemp, setSimTemp] = useState('31.2');
  const [simHumidity, setSimHumidity] = useState('78');
  const [simSoil, setSimSoil] = useState('46');
  const [simRain, setSimRain] = useState('2.5');
  const [simWind, setSimWind] = useState('14');
  const [simBusy, setSimBusy] = useState(false);

  const loadAll = async (targetDistrict = district) => {
    setLoading(true);
    try {
      const [wRes, sRes] = await Promise.all([
        fetch(`/api/weather?district=${encodeURIComponent(targetDistrict)}`).then((r) => r.json()),
        apiFetch<{ sensors: IoTSensor[] }>('/api/sensors'),
      ]);
      setWeather(wRes.forecast || null);
      if (Array.isArray(wRes.supportedDistricts)) {
        setDistricts(wRes.supportedDistricts);
      }
      const list = sRes.sensors || [];
      setSensors(list);
      if (!selectedSensorId && list.length > 0) {
        setSelectedSensorId(list[0].deviceId);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(district);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [district, firebaseUser]);

  const activeSensor = sensors.find((s) => s.deviceId === selectedSensorId) || sensors[0] || null;

  const handleGenerateAiPrecautions = async () => {
    if (!weather) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const fieldSensors = sensors.filter((s) => s.sensorType === 'field_weather' && s.latestReading);
      const sensorSummary = fieldSensors
        .map(
          (s) =>
            `${s.deviceId} (${s.isSimulated ? 'Simulated Demo' : 'Live'}): ${s.latestReading!.temperatureC}°C, ${s.latestReading!.humidityPct}% RH, Soil ${s.latestReading!.soilMoisturePct ?? 'N/A'}%`
        )
        .join('; ');

      const res = await fetch('/api/ai/weather-precautions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          district: weather.district,
          crops: ['Paddy (Rice)', 'Tomato (Hybrid)', 'Red Onion'],
          weatherSummary: `${weather.current.temperatureC}°C, ${weather.current.humidityPct}% RH, Rain prob ${weather.current.rainProbabilityPct}%, Wind ${weather.current.windSpeedKmh} km/h (${weather.sourceName})`,
          sensorSummary: sensorSummary || 'No local field sensor connected',
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI service error.');
      setAiAdvisories(data.cropSpecificAdvisories || []);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI precautions.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleRegisterSensor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onNavigate('auth');
      return;
    }
    setSensorMsg(null);
    try {
      await apiFetch('/api/sensors', {
        method: 'POST',
        body: JSON.stringify({
          deviceId: newDeviceId,
          name: newDeviceName || `${newDeviceId} Node`,
          sensorType: newDeviceType,
          location: newDeviceLoc,
        }),
      });
      setShowAddSensor(false);
      setSensorMsg(`Registered ${newDeviceId} in PostgreSQL.`);
      await loadAll();
    } catch (err: unknown) {
      setSensorMsg(err instanceof Error ? err.message : 'Failed to register sensor.');
    }
  };

  const handleSendSimulatedPacket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSensor) return;
    if (!firebaseUser) {
      onNavigate('auth');
      return;
    }
    setSimBusy(true);
    setSensorMsg(null);
    try {
      await apiFetch('/api/iot/ingest', {
        method: 'POST',
        body: JSON.stringify({
          deviceId: activeSensor.deviceId,
          temperatureC: Number(simTemp),
          humidityPct: Number(simHumidity),
          soilMoisturePct: activeSensor.sensorType === 'field_weather' ? Number(simSoil) : null,
          rainfallMm: activeSensor.sensorType === 'field_weather' ? Number(simRain) : null,
          windSpeedKmh: activeSensor.sensorType === 'field_weather' ? Number(simWind) : null,
          isSimulated: true,
        }),
      });
      setSensorMsg(`Recorded simulated ESP32 telemetry packet for ${activeSensor.deviceId} and evaluated FreshGuard thresholds.`);
      await loadAll();
    } catch (err: unknown) {
      setSensorMsg(err instanceof Error ? err.message : 'Telemetry packet failed.');
    } finally {
      setSimBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#DCE4DC]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#142018]">
            {mode === 'weather' ? 'Weather Intelligence & Smart Farm Alerts' : 'ESP32 IoT Sensor Monitoring'}
          </h1>
          <p className="mt-1 text-sm text-[#4A5D50]">
            Distinguishing official regional meteorological forecasts, local ESP32 field/storage observations, and AI-generated crop advisories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(mode === 'weather' ? 'sensors' : 'weather')}
            className="px-4 py-2 text-sm font-medium border border-[#DCE4DC] bg-white rounded-lg hover:bg-[#EFF4EE] whitespace-nowrap cursor-pointer"
          >
            {mode === 'weather' ? 'Open ESP32 IoT Console' : 'Open Weather Dashboard'}
          </button>
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="px-3.5 py-2 text-sm font-medium border border-[#DCE4DC] bg-white rounded-lg"
          >
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      {/* WEATHER INTELLIGENCE SECTION */}
      {mode === 'weather' && weather && (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE4DC] rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DCE4DC]">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#4A5D50]">
                  <CloudSun className="w-4 h-4 text-[#1E5631]" />
                  <span className="font-semibold text-[#142018]">
                    {weather.isLive ? t(language, 'liveWeatherNotice') : t(language, 'demoWeatherNotice')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{weather.sourceName}</span>
                </div>
                <p className="mt-1 text-xs text-[#4A5D50] font-mono tabular-nums">
                  Last Updated: {weather.lastUpdated} · District: {weather.district}, {weather.state}
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadAll(district)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#DCE4DC] rounded-lg hover:bg-[#F6F8F5] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Feed</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div className="p-3.5 bg-[#F6F8F5] rounded-lg border border-[#DCE4DC]">
                <p className="text-xs text-[#4A5D50]">Temperature</p>
                <p className="mt-1 text-xl font-bold text-[#142018] font-mono tabular-nums">{weather.current.temperatureC}°C</p>
              </div>
              <div className="p-3.5 bg-[#F6F8F5] rounded-lg border border-[#DCE4DC]">
                <p className="text-xs text-[#4A5D50]">Relative Humidity</p>
                <p className="mt-1 text-xl font-bold text-[#142018] font-mono tabular-nums">{weather.current.humidityPct}%</p>
              </div>
              <div className="p-3.5 bg-[#F6F8F5] rounded-lg border border-[#DCE4DC]">
                <p className="text-xs text-[#4A5D50]">Rain Probability</p>
                <p className="mt-1 text-xl font-bold text-[#142018] font-mono tabular-nums">{weather.current.rainProbabilityPct}%</p>
              </div>
              <div className="p-3.5 bg-[#F6F8F5] rounded-lg border border-[#DCE4DC]">
                <p className="text-xs text-[#4A5D50]">Wind Speed</p>
                <p className="mt-1 text-xl font-bold text-[#142018] font-mono tabular-nums">{weather.current.windSpeedKmh} km/h</p>
              </div>
              <div className="p-3.5 bg-[#F6F8F5] rounded-lg border border-[#DCE4DC] col-span-2 sm:col-span-1">
                <p className="text-xs text-[#4A5D50]">Condition</p>
                <p className="mt-1 text-sm font-semibold text-[#142018]">{weather.current.conditionLabel}</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6">
                <h2 className="text-sm font-semibold text-[#142018] mb-3">Short-Term Hourly Trend</h2>
                <TelemetryChart
                  data={weather.shortTermHourly.map((h) => ({
                    label: h.time,
                    primary: h.temperatureC,
                    secondary: h.rainProbabilityPct,
                  }))}
                  primaryLabel="Temperature"
                  primaryUnit="°C"
                  secondaryLabel="Rain Prob"
                  secondaryUnit="%"
                />
              </div>

              <div className="lg:col-span-6">
                <h2 className="text-sm font-semibold text-[#142018] mb-3">5-Day Multi-Day Forecast</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DCE4DC] text-[#4A5D50]">
                        <th className="py-2">Date</th>
                        <th className="py-2 text-right">Min / Max</th>
                        <th className="py-2 text-right">Rain %</th>
                        <th className="py-2 text-right">Rain mm</th>
                        <th className="py-2 text-right">Max Wind</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE4DC] font-mono tabular-nums">
                      {weather.multiDayDaily.map((d) => (
                        <tr key={d.date}>
                          <td className="py-2.5 text-[#142018]">{d.date}</td>
                          <td className="py-2.5 text-right">{d.tempMinC}° / {d.tempMaxC}°C</td>
                          <td className="py-2.5 text-right">{d.rainProbabilityPct}%</td>
                          <td className="py-2.5 text-right">{d.precipitationMm} mm</td>
                          <td className="py-2.5 text-right">{d.windSpeedMaxKmh} km/h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Official Rule-Based vs AI-Generated Precautions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DCE4DC] rounded-xl p-6">
              <h2 className="text-base font-bold text-[#142018] mb-1">Official Forecast Precautions</h2>
              <p className="text-xs text-[#4A5D50] mb-4">Deterministic agronomic rules triggered directly by forecast thresholds.</p>
              <div className="divide-y divide-[#DCE4DC]">
                {weather.ruleBasedPrecautions.map((p, i) => (
                  <div key={i} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#142018]">{p.title}</span>
                      <span className="font-semibold text-[#B45309]">{p.severity} · {p.sourceTag}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#4A5D50] leading-relaxed">{p.recommendation}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#DCE4DC] rounded-xl p-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <h2 className="text-base font-bold text-[#142018] flex items-center gap-1.5">
                    <Bot className="w-4 h-4 text-[#1E5631]" />
                    <span>AI Crop-Specific Precautions</span>
                  </h2>
                  <p className="text-xs text-[#4A5D50]">Synthesizes official forecast + local ESP32 sensor readings via Gemini.</p>
                </div>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={handleGenerateAiPrecautions}
                  className="px-3.5 py-2 bg-[#1E5631] text-white text-xs font-semibold rounded-lg hover:bg-[#164225] whitespace-nowrap cursor-pointer"
                >
                  {aiLoading ? 'Analyzing...' : 'Generate AI Advisory'}
                </button>
              </div>

              {aiError && <p className="text-xs text-[#991B1B] mb-3">{aiError}</p>}

              {aiAdvisories.length === 0 ? (
                <p className="text-xs text-[#4A5D50] py-6 text-center border border-dashed border-[#DCE4DC] rounded-lg">
                  Click "Generate AI Advisory" to synthesize crop-specific precautions from {weather.district} weather and your ESP32 nodes.
                </p>
              ) : (
                <div className="divide-y divide-[#DCE4DC]">
                  {aiAdvisories.map((item, idx) => (
                    <div key={idx} className="py-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#142018]">{item.crop}</span>
                        <span className="text-[#92400E] font-medium">AI-Generated Suggestion</span>
                      </div>
                      <p className="mt-1 text-xs text-[#142018]">{item.precaution}</p>
                      <p className="mt-1 text-xs text-[#4A5D50]">{item.reasoning}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* IOT SENSOR MONITORING SECTION */}
      {mode === 'sensors' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#4A5D50]">
              Showing {sensors.length} registered ESP32 node(s). Simulated demonstration nodes are explicitly marked.
            </div>
            <button
              type="button"
              onClick={() => (firebaseUser ? setShowAddSensor((s) => !s) : onNavigate('auth'))}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1E5631] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Register ESP32 Node</span>
            </button>
          </div>

          {sensorMsg && (
            <div className="p-3.5 rounded-lg bg-[#EFF4EE] border border-[#DCE4DC] text-xs text-[#142018]">
              {sensorMsg}
            </div>
          )}

          {showAddSensor && (
            <form onSubmit={handleRegisterSensor} className="bg-white border border-[#DCE4DC] rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#142018]">Register New ESP32 Field or Storage Sensor</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input type="text" required value={newDeviceId} onChange={(e) => setNewDeviceId(e.target.value)} placeholder="ESP32-FIELD-03" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg font-mono" />
                <input type="text" required value={newDeviceName} onChange={(e) => setNewDeviceName(e.target.value)} placeholder="Sensor Node Name" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
                <select value={newDeviceType} onChange={(e) => setNewDeviceType(e.target.value as 'field_weather' | 'freshguard_storage')} className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg">
                  <option value="field_weather">Field Weather Sensor</option>
                  <option value="freshguard_storage">FreshGuard Storage Sensor</option>
                </select>
                <input type="text" required value={newDeviceLoc} onChange={(e) => setNewDeviceLoc(e.target.value)} placeholder="Location" className="px-3 py-2 text-sm border border-[#DCE4DC] rounded-lg" />
              </div>
              <button type="submit" className="px-4 py-2 bg-[#1E5631] text-white text-xs font-semibold rounded-lg cursor-pointer">
                Save ESP32 Device
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {loading ? (
                <p className="text-sm text-[#4A5D50]">Loading IoT sensors...</p>
              ) : (
                sensors.map((sensor) => {
                  const active = activeSensor?.deviceId === sensor.deviceId;
                  return (
                    <button
                      key={sensor.deviceId}
                      type="button"
                      onClick={() => setSelectedSensorId(sensor.deviceId)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        active ? 'bg-white border-[#1E5631]' : 'bg-white border-[#DCE4DC] hover:bg-[#F6F8F5]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#142018]">{sensor.deviceId}</span>
                        <span className="text-xs font-medium text-[#4A5D50]">
                          {sensor.isSimulated ? t(language, 'simulatedSensorLabel') : t(language, 'liveSensorLabel')}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[#142018]">{sensor.name}</p>
                      <p className="text-xs text-[#4A5D50]">{sensor.location}</p>
                      {sensor.latestReading && (
                        <div className="mt-2 pt-2 border-t border-[#DCE4DC] flex flex-wrap gap-3 text-xs font-mono tabular-nums text-[#142018]">
                          <span>{sensor.latestReading.temperatureC}°C</span>
                          <span>{sensor.latestReading.humidityPct}% RH</span>
                          {sensor.latestReading.soilMoisturePct !== null && (
                            <span>Soil {sensor.latestReading.soilMoisturePct}%</span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="lg:col-span-7 space-y-6">
              {activeSensor && (
                <>
                  <div className="bg-white border border-[#DCE4DC] rounded-xl p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#DCE4DC]">
                      <div>
                        <div className="flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-[#1E5631]" />
                          <h2 className="text-base font-bold text-[#142018]">{activeSensor.name}</h2>
                        </div>
                        <p className="text-xs text-[#4A5D50] mt-0.5 font-mono tabular-nums">
                          {activeSensor.deviceId} · Last Packet: {new Date(activeSensor.lastSeenAt).toLocaleString()} · {activeSensor.isSimulated ? 'Simulated Demo' : 'Hardware Connected'}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E5631]">
                        <Radio className="w-3.5 h-3.5" />
                        <span>{activeSensor.status}</span>
                      </span>
                    </div>

                    <div className="mt-5">
                      <TelemetryChart
                        data={activeSensor.history.map((r) => ({
                          label: new Date(r.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                          primary: r.temperatureC,
                          secondary: r.humidityPct,
                        }))}
                        primaryLabel="Temperature"
                        primaryUnit="°C"
                        secondaryLabel="Relative Humidity"
                        secondaryUnit="%"
                      />
                    </div>
                  </div>

                  {/* Simulator + ESP32 Integration Payload Guide */}
                  <div className="bg-white border border-[#DCE4DC] rounded-xl p-6 space-y-4">
                    <h3 className="text-sm font-bold text-[#142018]">Send Simulated ESP32 Telemetry Packet (Test Mode)</h3>
                    <p className="text-xs text-[#4A5D50]">
                      Injects a clearly labelled <span className="font-mono">isSimulated: true</span> reading into Cloud SQL and evaluates linked FreshGuard storage alerts.
                    </p>
                    <form onSubmit={handleSendSimulatedPacket} className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
                      <div>
                        <label className="block text-xs text-[#4A5D50] mb-1">Temp (°C)</label>
                        <input type="number" step="0.1" value={simTemp} onChange={(e) => setSimTemp(e.target.value)} className="w-full px-2.5 py-2 text-sm border border-[#DCE4DC] rounded-lg font-mono tabular-nums" />
                      </div>
                      <div>
                        <label className="block text-xs text-[#4A5D50] mb-1">RH (%)</label>
                        <input type="number" step="0.1" value={simHumidity} onChange={(e) => setSimHumidity(e.target.value)} className="w-full px-2.5 py-2 text-sm border border-[#DCE4DC] rounded-lg font-mono tabular-nums" />
                      </div>
                      {activeSensor.sensorType === 'field_weather' && (
                        <>
                          <div>
                            <label className="block text-xs text-[#4A5D50] mb-1">Soil (%)</label>
                            <input type="number" step="0.1" value={simSoil} onChange={(e) => setSimSoil(e.target.value)} className="w-full px-2.5 py-2 text-sm border border-[#DCE4DC] rounded-lg font-mono tabular-nums" />
                          </div>
                          <div>
                            <label className="block text-xs text-[#4A5D50] mb-1">Rain (mm)</label>
                            <input type="number" step="0.1" value={simRain} onChange={(e) => setSimRain(e.target.value)} className="w-full px-2.5 py-2 text-sm border border-[#DCE4DC] rounded-lg font-mono tabular-nums" />
                          </div>
                        </>
                      )}
                      <button type="submit" disabled={simBusy} className="px-4 py-2 bg-[#1E5631] text-white text-xs font-semibold rounded-lg hover:bg-[#164225] cursor-pointer col-span-2 sm:col-span-1">
                        {simBusy ? 'Sending...' : 'Send Packet'}
                      </button>
                    </form>

                    <div className="pt-3 border-t border-[#DCE4DC]">
                      <p className="text-xs font-semibold text-[#142018] mb-1.5">Physical ESP32 HTTP Ingestion Endpoint</p>
                      <pre className="p-3 bg-[#F6F8F5] border border-[#DCE4DC] rounded-lg text-[11px] font-mono text-[#142018] overflow-x-auto">
{`POST /api/iot/ingest
Headers: { "Content-Type": "application/json", "X-Device-Key": "<IOT_INGEST_KEY>" }
Body: { "deviceId": "${activeSensor.deviceId}", "temperatureC": 13.4, "humidityPct": 87.2, "isSimulated": false }`}
                      </pre>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
