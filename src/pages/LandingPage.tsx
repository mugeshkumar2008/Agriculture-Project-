import React from 'react';
import { ArrowRight, CheckCircle2, CloudSun, ShieldCheck, Sprout, Tractor, Warehouse } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { t } from '../data/i18n';
import type { PageView } from '../types';

interface LandingPageProps {
  onNavigate: (view: PageView) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { profile, language, setLanguage } = useAuth();

  return (
    <div className="min-h-screen bg-[#F6F8F5] text-[#142018] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F6F8F5]/95 backdrop-blur border-b border-[#DCE4DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-lg font-bold tracking-tight text-[#142018] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Farmer Friend – FreshGuard
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4A5D50]">
            <button type="button" onClick={() => onNavigate('crop-advisory')} className="hover:text-[#142018] transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              {t(language, 'navCropAdvisory')}
            </button>
            <button type="button" onClick={() => onNavigate('marketplace')} className="hover:text-[#142018] transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              {t(language, 'navMarketplace')}
            </button>
            <button type="button" onClick={() => onNavigate('weather')} className="hover:text-[#142018] transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              {t(language, 'navWeather')}
            </button>
            <button type="button" onClick={() => onNavigate('freshguard')} className="hover:text-[#142018] transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              {t(language, 'navFreshGuard')}
            </button>
            <button type="button" onClick={() => onNavigate('mandis')} className="hover:text-[#142018] transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              {t(language, 'navMandis')}
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(profile ? 'farmer-dashboard' : 'auth')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1E5631] rounded-lg hover:bg-[#164225] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {profile ? t(language, 'openWorkspace') : t(language, 'signIn')}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#4A5D50] mb-4">
                  <span>UN SDG 12.3 Post-Harvest Initiative</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')}
                    className="underline underline-offset-4 hover:text-[#142018] cursor-pointer"
                  >
                    {language === 'en' ? 'தமிழில் பார்க்க (Tamil)' : 'Switch to English'}
                  </button>
                </div>

                <h1 className="text-[clamp(2.1rem,3.6vw,3.35rem)] font-bold tracking-tight leading-[1.08] text-[#142018] [text-wrap:balance]">
                  {t(language, 'heroTitle')}
                </h1>

                <p className="mt-5 text-base sm:text-lg text-[#4A5D50] leading-relaxed max-w-xl">
                  {t(language, 'heroSubtitle')}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('farmer-dashboard')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#1E5631] rounded-lg hover:bg-[#164225] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t(language, 'openWorkspace')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('marketplace')}
                    className="px-5 py-3 text-sm font-semibold text-[#142018] bg-white border border-[#DCE4DC] rounded-lg hover:bg-[#EFF4EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Explore Equipment Rentals
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#DCE4DC] text-xs text-[#4A5D50] flex flex-wrap items-center gap-x-6 gap-y-2">
                <span>English & Tamil Bilingual Support</span>
                <span aria-hidden="true">·</span>
                <span>Open-Meteo + ESP32 IoT Ready</span>
                <span aria-hidden="true">·</span>
                <span>Verified Owner & Mandi Workflows</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-[#DCE4DC] bg-[#E3ECE1]">
                <img
                  src="/src/assets/images/hero_farmland_sunrise_1796037118161.jpg"
                  alt="Agricultural paddy fields at sunrise with solar weather telemetry station"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover lg:h-full"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 text-white">
                  <p className="text-xs font-medium text-white/85">Field-to-Storage Telemetry Architecture</p>
                  <p className="text-sm font-semibold mt-1">
                    Connecting cultivation guidance, shared machinery, meteorological precautions, and ESP32 cold-chain monitoring.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Full-Width Module Strip */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <button
              type="button"
              onClick={() => onNavigate('crop-advisory')}
              className="text-left p-5 bg-white border border-[#DCE4DC] rounded-xl hover:border-[#1E5631]/50 transition-colors cursor-pointer"
            >
              <Sprout className="w-5 h-5 text-[#1E5631] mb-3" />
              <h2 className="text-base font-semibold text-[#142018]">01. Farmer Friend Advisory</h2>
              <p className="mt-1.5 text-sm text-[#4A5D50] leading-relaxed">
                Cultivation guides, NPK schedules, seasonal calendars, and bilingual Gemini Q&A separating verified agronomy from AI tips.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="text-left p-5 bg-white border border-[#DCE4DC] rounded-xl hover:border-[#1E5631]/50 transition-colors cursor-pointer"
            >
              <Tractor className="w-5 h-5 text-[#1E5631] mb-3" />
              <h2 className="text-base font-semibold text-[#142018]">02. AgriRent Marketplace</h2>
              <p className="mt-1.5 text-sm text-[#4A5D50] leading-relaxed">
                Rent verified tractors, harvesters, rotavators, and sprayer drones by hour, day, or acre with explicit owner approval.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('weather')}
              className="text-left p-5 bg-white border border-[#DCE4DC] rounded-xl hover:border-[#1E5631]/50 transition-colors cursor-pointer"
            >
              <CloudSun className="w-5 h-5 text-[#1E5631] mb-3" />
              <h2 className="text-base font-semibold text-[#142018]">03. Weather & ESP32 Sensors</h2>
              <p className="mt-1.5 text-sm text-[#4A5D50] leading-relaxed">
                Regional forecasts paired with ESP32 field moisture & micro-climate telemetry to generate crop-specific precautions.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('freshguard')}
              className="text-left p-5 bg-white border border-[#DCE4DC] rounded-xl hover:border-[#1E5631]/50 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5 text-[#1E5631] mb-3" />
              <h2 className="text-base font-semibold text-[#142018]">04. FreshGuard Post-Harvest</h2>
              <p className="mt-1.5 text-sm text-[#4A5D50] leading-relaxed">
                Track harvested batches against crop-specific temperature & humidity thresholds to mitigate post-harvest food losses.
              </p>
            </button>
          </div>
        </section>

        {/* Proof & Ecosystem Roles Section */}
        <section className="border-t border-[#DCE4DC] bg-white py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold text-[#1E5631]">SDG 12.3 Ecosystem Architecture</p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#142018] [text-wrap:balance]">
                  Built for Farmers, Machinery Providers, and Storage Operators.
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#4A5D50] leading-relaxed">
                  Every module shares real relational context—registered crops inform weather precautions, harvested batches link directly to ESP32 storage sensors, and surplus produce connects to verified local mandis and cold chambers.
                </p>
                <div className="mt-6 space-y-3 text-sm text-[#142018]">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#1E5631] mt-0.5 shrink-0" />
                    <span>Clear separation between official weather feeds, simulated demo telemetry, and live ESP32 hardware packets.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#1E5631] mt-0.5 shrink-0" />
                    <span>Zero auto-confirmed bookings: equipment owners review and approve every request explicitly.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#1E5631] mt-0.5 shrink-0" />
                    <span>Transparent storage risk alerts assisting human crop inspection.</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="border border-[#DCE4DC] rounded-xl overflow-hidden bg-[#F6F8F5]">
                  <img
                    src="/src/assets/images/equip_tractor_field_1796037119142.jpg"
                    alt="Tractor and rotavator machinery in tilled farmland"
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover"
                  />
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-[#142018]">Equipment Providers</h3>
                    <p className="mt-1 text-xs text-[#4A5D50]">
                      List tractors, harvesters, and drones with hourly/daily/acre rates and manage incoming booking requests.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('owner-dashboard')}
                      className="mt-3 text-xs font-semibold text-[#1E5631] hover:underline cursor-pointer"
                    >
                      Open Equipment Owner Hub →
                    </button>
                  </div>
                </div>

                <div className="border border-[#DCE4DC] rounded-xl overflow-hidden bg-[#F6F8F5]">
                  <img
                    src="/src/assets/images/freshguard_cold_storage_1796037119681.jpg"
                    alt="FreshGuard cold storage warehouse with tomato and onion crates"
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-cover"
                  />
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-[#142018]">Mandi & Storage Discovery</h3>
                    <p className="mt-1 text-xs text-[#4A5D50]">
                      Discover regional mandis, packhouses, and cold storages with capacity, charges, and direct farmer enquiries.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('mandis')}
                      className="mt-3 text-xs font-semibold text-[#1E5631] hover:underline cursor-pointer"
                    >
                      Browse Mandi & Storage Directory →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DCE4DC] bg-[#F6F8F5] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4A5D50]">
          <div>
            <span className="font-semibold text-[#142018]">Farmer Friend – FreshGuard</span>
            <span className="mx-2">·</span>
            <span>Smart Agriculture, Equipment Rental & Post-Harvest Management (SDG 12.3)</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => onNavigate('sensors')} className="hover:text-[#142018] cursor-pointer">
              ESP32 IoT Architecture
            </button>
            <button type="button" onClick={() => onNavigate('admin')} className="hover:text-[#142018] cursor-pointer">
              Admin Console
            </button>
            <button type="button" onClick={() => onNavigate('auth')} className="hover:text-[#142018] cursor-pointer">
              Sign In / Register
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
