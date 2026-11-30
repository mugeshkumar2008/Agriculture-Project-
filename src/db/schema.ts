import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  phone: text('phone').notNull().default(''),
  role: text('role').notNull().default('farmer'), // farmer | equipment_owner | storage_owner | admin
  verified: boolean('verified').notNull().default(false),
  district: text('district').notNull().default('Coimbatore'),
  state: text('state').notNull().default('Tamil Nadu'),
  farmSizeAcres: doublePrecision('farm_size_acres').notNull().default(4.5),
  preferredLanguage: text('preferred_language').notNull().default('en'), // en | ta
  createdAt: timestamp('created_at').defaultNow(),
});

export const farmerCrops = pgTable('farmer_crops', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  cropName: text('crop_name').notNull(),
  variety: text('variety').notNull().default(''),
  acreage: doublePrecision('acreage').notNull().default(1.0),
  sowingDate: text('sowing_date').notNull(),
  growthStage: text('growth_stage').notNull().default('Vegetative'),
  soilType: text('soil_type').notNull().default('Red Loam'),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const equipment = pgTable('equipment', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  ownerName: text('owner_name').notNull(),
  ownerPhone: text('owner_phone').notNull().default(''),
  name: text('name').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  imageUrl: text('image_url').notNull(),
  ratePerHour: doublePrecision('rate_per_hour').notNull(),
  ratePerDay: doublePrecision('rate_per_day').notNull(),
  ratePerAcre: doublePrecision('rate_per_acre').notNull(),
  location: text('location').notNull(),
  latitude: doublePrecision('latitude').notNull().default(11.0168),
  longitude: doublePrecision('longitude').notNull().default(76.9558),
  serviceRadiusKm: integer('service_radius_km').notNull().default(25),
  operatorIncluded: boolean('operator_included').notNull().default(true),
  availableFrom: text('available_from').notNull(),
  availableTo: text('available_to').notNull(),
  isAvailable: boolean('is_available').notNull().default(true),
  verified: boolean('verified').notNull().default(false),
  moderationStatus: text('moderation_status').notNull().default('approved'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const equipmentBookings = pgTable('equipment_bookings', {
  id: serial('id').primaryKey(),
  equipmentId: integer('equipment_id').notNull(),
  farmerUid: text('farmer_uid').notNull(),
  farmerName: text('farmer_name').notNull(),
  farmerPhone: text('farmer_phone').notNull().default(''),
  ownerUid: text('owner_uid').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  rateType: text('rate_type').notNull().default('day'), // hour | day | acre
  quantity: doublePrecision('quantity').notNull().default(1),
  totalAmount: doublePrecision('total_amount').notNull(),
  status: text('status').notNull().default('Pending'), // Pending | Accepted | Rejected | Completed | Cancelled
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const iotSensors = pgTable('iot_sensors', {
  id: serial('id').primaryKey(),
  deviceId: text('device_id').notNull().unique(),
  ownerUid: text('owner_uid').notNull(),
  name: text('name').notNull(),
  sensorType: text('sensor_type').notNull(), // field_weather | freshguard_storage
  location: text('location').notNull(),
  status: text('status').notNull().default('connected'), // connected | offline | simulated
  isSimulated: boolean('is_simulated').notNull().default(true),
  lastSeenAt: timestamp('last_seen_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const sensorReadings = pgTable('sensor_readings', {
  id: serial('id').primaryKey(),
  deviceId: text('device_id').notNull(),
  temperatureC: doublePrecision('temperature_c').notNull(),
  humidityPct: doublePrecision('humidity_pct').notNull(),
  soilMoisturePct: doublePrecision('soil_moisture_pct'),
  rainfallMm: doublePrecision('rainfall_mm'),
  windSpeedKmh: doublePrecision('wind_speed_kmh'),
  isSimulated: boolean('is_simulated').notNull().default(true),
  recordedAt: timestamp('recorded_at').defaultNow(),
});

export const produceBatches = pgTable('produce_batches', {
  id: serial('id').primaryKey(),
  farmerUid: text('farmer_uid').notNull(),
  batchCode: text('batch_code').notNull(),
  cropName: text('crop_name').notNull(),
  quantityKg: doublePrecision('quantity_kg').notNull(),
  harvestDate: text('harvest_date').notNull(),
  storageFacilityName: text('storage_facility_name').notNull(),
  sensorDeviceId: text('sensor_device_id').notNull(),
  minTempC: doublePrecision('min_temp_c').notNull(),
  maxTempC: doublePrecision('max_temp_c').notNull(),
  minHumidityPct: doublePrecision('min_humidity_pct').notNull(),
  maxHumidityPct: doublePrecision('max_humidity_pct').notNull(),
  status: text('status').notNull().default('Stored'), // Stored | Dispatched | Alert
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const mandiFacilities = pgTable('mandi_facilities', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  name: text('name').notNull(),
  facilityType: text('facility_type').notNull(), // Mandi | Cold Storage | Warehouse | Packhouse
  address: text('address').notNull(),
  district: text('district').notNull(),
  latitude: doublePrecision('latitude').notNull().default(11.0168),
  longitude: doublePrecision('longitude').notNull().default(76.9558),
  services: text('services').notNull(),
  capacityMetricTons: doublePrecision('capacity_metric_tons'),
  serviceCharges: text('service_charges').notNull().default(''),
  contactName: text('contact_name').notNull(),
  contactPhone: text('contact_phone').notNull(),
  verified: boolean('verified').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const facilityEnquiries = pgTable('facility_enquiries', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id').notNull(),
  farmerUid: text('farmer_uid').notNull(),
  farmerName: text('farmer_name').notNull(),
  farmerPhone: text('farmer_phone').notNull().default(''),
  cropName: text('crop_name').notNull(),
  quantityMt: doublePrecision('quantity_mt').notNull(),
  requestedDate: text('requested_date').notNull(),
  message: text('message').notNull().default(''),
  status: text('status').notNull().default('Pending'), // Pending | Responded | Confirmed | Declined
  createdAt: timestamp('created_at').defaultNow(),
});

export const moderationReports = pgTable('moderation_reports', {
  id: serial('id').primaryKey(),
  reporterUid: text('reporter_uid').notNull(),
  targetType: text('target_type').notNull(), // equipment | facility | sensor | platform
  targetId: integer('target_id'),
  subject: text('subject').notNull(),
  description: text('description').notNull(),
  status: text('status').notNull().default('Open'), // Open | In Review | Resolved
  createdAt: timestamp('created_at').defaultNow(),
});
