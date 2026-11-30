export type UserRole = 'farmer' | 'equipment_owner' | 'storage_owner' | 'admin';
export type AppLanguage = 'en' | 'ta';

export type PageView =
  | 'landing'
  | 'auth'
  | 'farmer-dashboard'
  | 'crop-advisory'
  | 'marketplace'
  | 'owner-dashboard'
  | 'weather'
  | 'sensors'
  | 'freshguard'
  | 'mandis'
  | 'profile'
  | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  verified: boolean;
  district: string;
  state: string;
  farmSizeAcres: number;
  preferredLanguage: AppLanguage;
}

export interface FarmerCrop {
  id: number;
  userUid: string;
  cropName: string;
  variety: string;
  acreage: number;
  sowingDate: string;
  growthStage: string;
  soilType: string;
  notes: string;
}

export interface EquipmentItem {
  id: number;
  ownerUid: string;
  ownerName: string;
  ownerPhone: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  ratePerHour: number;
  ratePerDay: number;
  ratePerAcre: number;
  location: string;
  latitude: number;
  longitude: number;
  serviceRadiusKm: number;
  operatorIncluded: boolean;
  availableFrom: string;
  availableTo: string;
  isAvailable: boolean;
  verified: boolean;
  moderationStatus: string;
  isDemo: boolean;
}

export interface EquipmentBooking {
  id: number;
  equipmentId: number;
  equipmentName?: string;
  equipmentCategory?: string;
  equipmentLocation?: string;
  ownerName?: string;
  farmerUid: string;
  farmerName: string;
  farmerPhone: string;
  ownerUid: string;
  startDate: string;
  endDate: string;
  rateType: 'hour' | 'day' | 'acre';
  quantity: number;
  totalAmount: number;
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Completed' | 'Cancelled';
  notes: string;
  createdAt: string;
}

export interface SensorReading {
  id: number;
  deviceId: string;
  temperatureC: number;
  humidityPct: number;
  soilMoisturePct: number | null;
  rainfallMm: number | null;
  windSpeedKmh: number | null;
  isSimulated: boolean;
  recordedAt: string;
}

export interface IoTSensor {
  id: number;
  deviceId: string;
  ownerUid: string;
  name: string;
  sensorType: 'field_weather' | 'freshguard_storage';
  location: string;
  status: string;
  isSimulated: boolean;
  lastSeenAt: string;
  latestReading: SensorReading | null;
  history: SensorReading[];
}

export interface ProduceBatch {
  id: number;
  farmerUid: string;
  batchCode: string;
  cropName: string;
  quantityKg: number;
  harvestDate: string;
  storageFacilityName: string;
  sensorDeviceId: string;
  minTempC: number;
  maxTempC: number;
  minHumidityPct: number;
  maxHumidityPct: number;
  status: 'Stored' | 'Dispatched' | 'Alert';
  notes: string;
  latestReading: SensorReading | null;
  alertReasons: string[];
  isDemo: boolean;
}

export interface MandiFacility {
  id: number;
  ownerUid: string;
  name: string;
  facilityType: string;
  address: string;
  district: string;
  latitude: number;
  longitude: number;
  services: string;
  capacityMetricTons: number | null;
  serviceCharges: string;
  contactName: string;
  contactPhone: string;
  verified: boolean;
  isDemo: boolean;
}

export interface FacilityEnquiry {
  id: number;
  facilityId: number;
  facilityName?: string;
  facilityType?: string;
  facilityOwnerUid?: string;
  farmerUid: string;
  farmerName: string;
  farmerPhone: string;
  cropName: string;
  quantityMt: number;
  requestedDate: string;
  message: string;
  status: 'Pending' | 'Responded' | 'Confirmed' | 'Declined';
  createdAt: string;
}

export interface ModerationReport {
  id: number;
  reporterUid: string;
  targetType: string;
  targetId: number | null;
  subject: string;
  description: string;
  status: 'Open' | 'In Review' | 'Resolved';
  createdAt: string;
}

export interface WeatherForecast {
  district: string;
  state: string;
  sourceName: string;
  sourceType: 'official_live' | 'demonstration_fallback';
  isLive: boolean;
  lastUpdated: string;
  current: {
    temperatureC: number;
    humidityPct: number;
    windSpeedKmh: number;
    precipitationMm: number;
    rainProbabilityPct: number;
    conditionLabel: string;
  };
  shortTermHourly: Array<{
    time: string;
    temperatureC: number;
    humidityPct: number;
    rainProbabilityPct: number;
  }>;
  multiDayDaily: Array<{
    date: string;
    tempMaxC: number;
    tempMinC: number;
    rainProbabilityPct: number;
    precipitationMm: number;
    windSpeedMaxKmh: number;
  }>;
  ruleBasedPrecautions: Array<{
    severity: 'High' | 'Moderate' | 'Advisory';
    category: string;
    title: string;
    recommendation: string;
    sourceTag: 'Official Forecast Rule';
  }>;
}
