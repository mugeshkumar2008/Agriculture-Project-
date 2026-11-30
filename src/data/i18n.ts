import type { AppLanguage } from '../types';

export const UI_STRINGS: Record<AppLanguage, Record<string, string>> = {
  en: {
    brand: 'Farmer Friend – FreshGuard',
    navFarmerHub: 'Farmer Hub',
    navCropAdvisory: 'Crop Advisory',
    navMarketplace: 'AgriRent',
    navOwnerHub: 'Equipment Owner',
    navWeather: 'Weather Alerts',
    navSensors: 'IoT Sensors',
    navFreshGuard: 'FreshGuard',
    navMandis: 'Mandi & Storage',
    navProfile: 'Profile',
    navAdmin: 'Admin',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    openWorkspace: 'Open Workspace',
    heroTitle: 'Precision Farming, Shared Machinery, and Zero-Waste Harvest Storage.',
    heroSubtitle:
      'An integrated agricultural platform connecting farmers with verified crop guidance, equipment rentals, weather intelligence, IoT storage monitoring, and local mandis to reduce post-harvest food losses.',
    sdgMission: 'Aligned with UN SDG 12.3 — Halving post-harvest food losses along production and supply chains.',
    farmerDashboardTitle: 'Integrated Farmer Workspace',
    cropGuidanceTitle: 'Smart Agricultural Assistance',
    askAiLabel: 'Ask Agricultural Assistant',
    askAiPlaceholder: 'Ask about fertilizer timing, pest symptoms, drip irrigation, or harvest readiness...',
    verifiedGuidanceTitle: 'Verified Agronomic Guidance',
    aiSuggestionsTitle: 'AI-Generated Contextual Suggestions',
    freshguardDisclaimer:
      'Monitoring Assistance Notice: Temperature and relative humidity telemetry assist post-harvest management but cannot alone guarantee produce freshness or detect internal spoilage. Perform periodic visual and crop-specific quality inspections.',
    demoWeatherNotice: 'Demonstration Reference Data — Live meteorological feed unavailable',
    liveWeatherNotice: 'Official Meteorological Feed',
    simulatedSensorLabel: 'Simulated ESP32 Demo Telemetry',
    liveSensorLabel: 'Live Hardware Sensor',
  },
  ta: {
    brand: 'Farmer Friend – FreshGuard',
    navFarmerHub: 'உழவர் முகப்பு',
    navCropAdvisory: 'பயிர் ஆலோசனை',
    navMarketplace: 'இயந்திர வாடகை',
    navOwnerHub: 'இயந்திர உரிமையாளர்',
    navWeather: 'வானிலை எச்சரிக்கை',
    navSensors: 'IoT சென்சார்கள்',
    navFreshGuard: 'FreshGuard சேமிப்பு',
    navMandis: 'சந்தை & கிடங்கு',
    navProfile: 'சுயவிவரம்',
    navAdmin: 'நிர்வாகம்',
    signIn: 'உள்நுழைய',
    signOut: 'வெளியேறு',
    openWorkspace: 'தளத்தைத் திறக்க',
    heroTitle: 'நவீன வேளாண்மை, பகிர்வு இயந்திரங்கள் மற்றும் இழப்பற்ற அறுவடைப் பாதுகாப்பு.',
    heroSubtitle:
      'பயிர் வழிகாட்டல், வேளாண் இயந்திர வாடகை, வானிலை எச்சரிக்கை, IoT சேமிப்பு கண்காணிப்பு மற்றும் அருகிலுள்ள மண்டிகளை இணைக்கும் ஒருங்கிணைந்த உழவர் தளம்.',
    sdgMission: 'ஐ.நா. SDG 12.3 இலக்குடன் இணைந்து — அறுவடைக்குப் பிந்தைய உணவு இழப்பைக் குறைக்கும் முயற்சி.',
    farmerDashboardTitle: 'ஒருங்கிணைந்த உழவர் பணிமனை',
    cropGuidanceTitle: 'ஸ்மார்ட் வேளாண் வழிகாட்டுதல்',
    askAiLabel: 'வேளாண் உதவியாளரிடம் கேளுங்கள்',
    askAiPlaceholder: 'உரம் இடும் நேரம், பூச்சித் தாக்குதல், சொட்டு நீர் பாசனம் அல்லது அறுவடை குறித்து கேட்கவும்...',
    verifiedGuidanceTitle: 'சரிபார்க்கப்பட்ட வேளாண் வழிகாட்டுதல்',
    aiSuggestionsTitle: 'AI பரிந்துரைகள் (உறுதிப்படுத்தலுக்கு)',
    freshguardDisclaimer:
      'கண்காணிப்பு அறிவிப்பு: வெப்பநிலை மற்றும் ஈரப்பதம் தரவுகள் அறுவடைக்குப் பிந்தைய சேமிப்புக்கு உதவும்; ஆனால் இவை மட்டுமே விளைபொருளின் தரத்தை உறுதிசெய்யாது. நேரடிப் பரிசோதனையும் அவசியம்.',
    demoWeatherNotice: 'மாதிரி வானிலை தரவு — நேரடி வானிலை இணைப்பு இல்லை',
    liveWeatherNotice: 'அதிகாரப்பூர்வ வானிலை தரவு',
    simulatedSensorLabel: 'மாதிரி ESP32 சென்சார் தரவு',
    liveSensorLabel: 'நேரடி வன்பொருள் சென்சார்',
  },
};

export function t(lang: AppLanguage, key: string): string {
  return UI_STRINGS[lang]?.[key] ?? UI_STRINGS.en[key] ?? key;
}
