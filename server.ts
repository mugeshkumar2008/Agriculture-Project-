import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { desc, eq, or } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  equipment,
  equipmentBookings,
  facilityEnquiries,
  farmerCrops,
  iotSensors,
  mandiFacilities,
  moderationReports,
  produceBatches,
  sensorReadings,
  users,
} from './src/db/schema.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  getOrCreateUser,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import { askAgriAssistant, generateWeatherPrecautions } from './src/server/ai.ts';
import { getWeatherForDistrict, SUPPORTED_DISTRICTS } from './src/server/weather.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '2mb' }));

async function tryResolveUser(req: AuthRequest) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  try {
    const token = authHeader.split('Bearer ')[1];
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.userRecord = await getOrCreateUser(decoded);
    return req.userRecord;
  } catch {
    return null;
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'farmer-friend-freshguard' });
});

// ==================== AUTH & PROFILE ====================
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  res.json({ user: req.userRecord });
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { name, phone, role, district, state, farmSizeAcres, preferredLanguage } = req.body || {};

    const allowedRoles = ['farmer', 'equipment_owner', 'storage_owner'];
    const currentRole = req.userRecord!.role;
    let nextRole = currentRole;

    if (typeof role === 'string') {
      if (allowedRoles.includes(role)) {
        nextRole = role;
      } else if (role === 'admin' && currentRole === 'admin') {
        nextRole = 'admin';
      }
    }

    const updated = await db
      .update(users)
      .set({
        name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 80) : req.userRecord!.name,
        phone: typeof phone === 'string' ? phone.trim().slice(0, 24) : req.userRecord!.phone,
        role: nextRole,
        district: typeof district === 'string' && district.trim() ? district.trim().slice(0, 60) : req.userRecord!.district,
        state: typeof state === 'string' && state.trim() ? state.trim().slice(0, 60) : req.userRecord!.state,
        farmSizeAcres:
          typeof farmSizeAcres === 'number' && farmSizeAcres > 0 && farmSizeAcres <= 10000
            ? farmSizeAcres
            : req.userRecord!.farmSizeAcres,
        preferredLanguage: preferredLanguage === 'ta' ? 'ta' : preferredLanguage === 'en' ? 'en' : req.userRecord!.preferredLanguage,
      })
      .where(eq(users.uid, uid))
      .returning();

    res.json({ user: updated[0] });
  } catch (error) {
    console.error('Failed to update profile:', error);
    res.status(500).json({ error: 'Unable to update profile settings.' });
  }
});

// ==================== MODULE 1: FARMER CROPS & AI ====================
app.get('/api/crops', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(farmerCrops)
      .where(eq(farmerCrops.userUid, req.user!.uid))
      .orderBy(desc(farmerCrops.createdAt));
    res.json({ crops: rows });
  } catch (error) {
    console.error('Failed to fetch farmer crops:', error);
    res.status(500).json({ error: 'Unable to load registered crops.' });
  }
});

app.post('/api/crops', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { cropName, variety, acreage, sowingDate, growthStage, soilType, notes } = req.body || {};
    if (!cropName || typeof cropName !== 'string' || !sowingDate || typeof sowingDate !== 'string') {
      return res.status(400).json({ error: 'Crop name and sowing date are required.' });
    }
    const inserted = await db
      .insert(farmerCrops)
      .values({
        userUid: req.user!.uid,
        cropName: cropName.trim().slice(0, 80),
        variety: typeof variety === 'string' ? variety.trim().slice(0, 80) : '',
        acreage: typeof acreage === 'number' && acreage > 0 ? acreage : 1.0,
        sowingDate: sowingDate.trim().slice(0, 20),
        growthStage: typeof growthStage === 'string' && growthStage.trim() ? growthStage.trim().slice(0, 40) : 'Vegetative',
        soilType: typeof soilType === 'string' && soilType.trim() ? soilType.trim().slice(0, 40) : 'Red Loam',
        notes: typeof notes === 'string' ? notes.trim().slice(0, 300) : '',
      })
      .returning();

    res.status(201).json({ crop: inserted[0] });
  } catch (error) {
    console.error('Failed to add crop:', error);
    res.status(500).json({ error: 'Unable to save crop record.' });
  }
});

app.patch('/api/crops/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid crop ID.' });
  }
  try {
    const existing = await db.select().from(farmerCrops).where(eq(farmerCrops.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Crop record not found.' });
    }
    if (existing[0].userUid !== req.user!.uid) {
      return res.status(403).json({ error: 'Not authorized to update this crop.' });
    }
    const { growthStage, notes } = req.body || {};
    const updated = await db
      .update(farmerCrops)
      .set({
        growthStage: typeof growthStage === 'string' && growthStage.trim() ? growthStage.trim().slice(0, 40) : existing[0].growthStage,
        notes: typeof notes === 'string' ? notes.trim().slice(0, 300) : existing[0].notes,
      })
      .where(eq(farmerCrops.id, id))
      .returning();

    res.json({ crop: updated[0] });
  } catch (error) {
    console.error('Failed to update crop:', error);
    res.status(500).json({ error: 'Unable to update crop.' });
  }
});

app.delete('/api/crops/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid crop ID.' });
  }
  try {
    const existing = await db.select().from(farmerCrops).where(eq(farmerCrops.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Crop record not found.' });
    }
    if (existing[0].userUid !== req.user!.uid) {
      return res.status(403).json({ error: 'Not authorized to remove this crop.' });
    }
    await db.delete(farmerCrops).where(eq(farmerCrops.id, id));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Failed to delete crop:', error);
    res.status(500).json({ error: 'Unable to delete crop.' });
  }
});

app.post('/api/ai/ask', async (req: AuthRequest, res) => {
  try {
    const { question, cropContext, district, language } = req.body || {};
    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ error: 'Please enter an agricultural question.' });
    }
    const result = await askAgriAssistant({
      question: question.trim().slice(0, 600),
      cropContext: typeof cropContext === 'string' ? cropContext.slice(0, 120) : undefined,
      district: typeof district === 'string' ? district.slice(0, 80) : undefined,
      language: language === 'ta' ? 'ta' : 'en',
    });
    res.json(result);
  } catch (error: unknown) {
    console.error('Gemini agricultural assistant error:', error);
    const msg = error instanceof Error ? error.message : 'AI agricultural service unavailable.';
    res.status(502).json({ error: msg });
  }
});

// ==================== MODULE 2: AGRIRENT MARKETPLACE ====================
app.get('/api/equipment', async (req: AuthRequest, res) => {
  try {
    const user = await tryResolveUser(req);
    const rows = await db.select().from(equipment).orderBy(desc(equipment.createdAt));
    const visible = rows
      .filter((r) => r.moderationStatus === 'approved' || (user && (r.ownerUid === user.uid || user.role === 'admin')))
      .map((r) => ({
        ...r,
        ownerPhone: user || r.isDemo ? r.ownerPhone : 'Sign in to view contact',
      }));
    res.json({ equipment: visible });
  } catch (error) {
    console.error('Failed to fetch equipment:', error);
    res.status(500).json({ error: 'Unable to load equipment listings.' });
  }
});

app.post('/api/equipment', requireAuth, async (req: AuthRequest, res) => {
  try {
    const u = req.userRecord!;
    if (u.role !== 'equipment_owner' && u.role !== 'admin') {
      return res.status(403).json({ error: 'Switch your account role to Equipment Owner in Profile to publish machinery.' });
    }
    const {
      name,
      category,
      description,
      imageUrl,
      ratePerHour,
      ratePerDay,
      ratePerAcre,
      location,
      serviceRadiusKm,
      operatorIncluded,
      availableFrom,
      availableTo,
      ownerPhone,
    } = req.body || {};

    if (!name || !category || !description || !location) {
      return res.status(400).json({ error: 'Name, category, description, and location are required.' });
    }

    const safeImage =
      typeof imageUrl === 'string' && (imageUrl.startsWith('/src/assets/') || imageUrl.startsWith('https://'))
        ? imageUrl
        : '/src/assets/images/equip_tractor_field_1796037119142.jpg';

    const inserted = await db
      .insert(equipment)
      .values({
        ownerUid: u.uid,
        ownerName: u.name,
        ownerPhone: typeof ownerPhone === 'string' && ownerPhone.trim() ? ownerPhone.trim().slice(0, 24) : u.phone || 'Contact via booking',
        name: String(name).trim().slice(0, 100),
        category: String(category).trim().slice(0, 40),
        description: String(description).trim().slice(0, 500),
        imageUrl: safeImage,
        ratePerHour: Math.max(0, Number(ratePerHour) || 500),
        ratePerDay: Math.max(0, Number(ratePerDay) || 3500),
        ratePerAcre: Math.max(0, Number(ratePerAcre) || 900),
        location: String(location).trim().slice(0, 100),
        serviceRadiusKm: Math.max(1, Math.min(300, Number(serviceRadiusKm) || 25)),
        operatorIncluded: Boolean(operatorIncluded),
        availableFrom: typeof availableFrom === 'string' && availableFrom ? availableFrom : '2026-11-30',
        availableTo: typeof availableTo === 'string' && availableTo ? availableTo : '2027-06-30',
        isAvailable: true,
        verified: u.verified,
        moderationStatus: 'approved',
        isDemo: false,
      })
      .returning();

    res.status(201).json({ equipment: inserted[0] });
  } catch (error) {
    console.error('Failed to add equipment:', error);
    res.status(500).json({ error: 'Unable to publish equipment listing.' });
  }
});

app.patch('/api/equipment/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid equipment ID.' });
  }
  try {
    const existing = await db.select().from(equipment).where(eq(equipment.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Equipment listing not found.' });
    }
    if (existing[0].ownerUid !== req.user!.uid && req.userRecord!.role !== 'admin') {
      return res.status(403).json({ error: 'Only the equipment owner can modify this listing.' });
    }
    const { isAvailable, ratePerHour, ratePerDay, ratePerAcre } = req.body || {};
    const updated = await db
      .update(equipment)
      .set({
        isAvailable: typeof isAvailable === 'boolean' ? isAvailable : existing[0].isAvailable,
        ratePerHour: typeof ratePerHour === 'number' && ratePerHour >= 0 ? ratePerHour : existing[0].ratePerHour,
        ratePerDay: typeof ratePerDay === 'number' && ratePerDay >= 0 ? ratePerDay : existing[0].ratePerDay,
        ratePerAcre: typeof ratePerAcre === 'number' && ratePerAcre >= 0 ? ratePerAcre : existing[0].ratePerAcre,
      })
      .where(eq(equipment.id, id))
      .returning();

    res.json({ equipment: updated[0] });
  } catch (error) {
    console.error('Failed to update equipment:', error);
    res.status(500).json({ error: 'Unable to update equipment.' });
  }
});

app.get('/api/bookings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const rows = await db
      .select()
      .from(equipmentBookings)
      .where(or(eq(equipmentBookings.farmerUid, uid), eq(equipmentBookings.ownerUid, uid)))
      .orderBy(desc(equipmentBookings.createdAt));

    const allEquip = await db.select().from(equipment);
    const equipMap = new Map(allEquip.map((e) => [e.id, e]));

    const enriched = rows.map((b) => ({
      ...b,
      equipmentName: equipMap.get(b.equipmentId)?.name || 'Machinery',
      equipmentCategory: equipMap.get(b.equipmentId)?.category || '',
      equipmentLocation: equipMap.get(b.equipmentId)?.location || '',
      ownerName: equipMap.get(b.equipmentId)?.ownerName || '',
    }));

    res.json({ bookings: enriched });
  } catch (error) {
    console.error('Failed to fetch bookings:', error);
    res.status(500).json({ error: 'Unable to load equipment bookings.' });
  }
});

app.post('/api/bookings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { equipmentId, startDate, endDate, rateType, quantity, notes, farmerPhone } = req.body || {};
    const eqId = Number(equipmentId);
    if (!Number.isInteger(eqId) || eqId <= 0 || !startDate || !endDate) {
      return res.status(400).json({ error: 'Equipment ID, start date, and end date are required.' });
    }
    const found = await db.select().from(equipment).where(eq(equipment.id, eqId)).limit(1);
    if (found.length === 0) {
      return res.status(404).json({ error: 'Selected equipment not found.' });
    }
    const item = found[0];
    if (!item.isAvailable) {
      return res.status(409).json({ error: 'This machinery is currently marked unavailable.' });
    }

    const rType = rateType === 'hour' || rateType === 'acre' ? rateType : 'day';
    const qty = Math.max(1, Number(quantity) || 1);
    const unitRate =
      rType === 'hour' ? item.ratePerHour : rType === 'acre' ? item.ratePerAcre : item.ratePerDay;
    const totalAmount = Number((unitRate * qty).toFixed(2));

    const inserted = await db
      .insert(equipmentBookings)
      .values({
        equipmentId: item.id,
        farmerUid: req.user!.uid,
        farmerName: req.userRecord!.name,
        farmerPhone: typeof farmerPhone === 'string' && farmerPhone.trim() ? farmerPhone.trim().slice(0, 24) : req.userRecord!.phone,
        ownerUid: item.ownerUid,
        startDate: String(startDate).slice(0, 20),
        endDate: String(endDate).slice(0, 20),
        rateType: rType,
        quantity: qty,
        totalAmount,
        status: 'Pending',
        notes: typeof notes === 'string' ? notes.trim().slice(0, 300) : '',
      })
      .returning();

    res.status(201).json({ booking: inserted[0] });
  } catch (error) {
    console.error('Failed to create booking:', error);
    res.status(500).json({ error: 'Unable to submit booking request.' });
  }
});

app.patch('/api/bookings/:id/status', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid booking ID.' });
  }
  try {
    const existing = await db.select().from(equipmentBookings).where(eq(equipmentBookings.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    const booking = existing[0];
    const uid = req.user!.uid;
    const { status } = req.body || {};

    const validStatuses = ['Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid booking status.' });
    }

    const isOwner = booking.ownerUid === uid || req.userRecord!.role === 'admin';
    const isFarmer = booking.farmerUid === uid;

    if (status === 'Cancelled') {
      if (!isFarmer && !isOwner) {
        return res.status(403).json({ error: 'Not authorized to cancel this booking.' });
      }
    } else if (status === 'Accepted' || status === 'Rejected' || status === 'Completed') {
      if (!isOwner) {
        return res.status(403).json({ error: 'Only the equipment owner can accept, reject, or complete bookings.' });
      }
    }

    const updated = await db
      .update(equipmentBookings)
      .set({ status })
      .where(eq(equipmentBookings.id, id))
      .returning();

    res.json({ booking: updated[0] });
  } catch (error) {
    console.error('Failed to update booking status:', error);
    res.status(500).json({ error: 'Unable to update booking status.' });
  }
});

// ==================== MODULE 3: WEATHER & IOT SENSORS ====================
app.get('/api/weather', async (req, res) => {
  try {
    const district = typeof req.query.district === 'string' ? req.query.district : 'Coimbatore';
    const forecast = await getWeatherForDistrict(district);
    res.json({
      forecast,
      supportedDistricts: Object.keys(SUPPORTED_DISTRICTS),
    });
  } catch (error) {
    console.error('Weather route failed:', error);
    res.status(500).json({ error: 'Unable to retrieve weather forecast.' });
  }
});

app.post('/api/ai/weather-precautions', async (req, res) => {
  try {
    const { district, crops, weatherSummary, sensorSummary, language } = req.body || {};
    const result = await generateWeatherPrecautions({
      district: typeof district === 'string' ? district : 'Coimbatore',
      crops: Array.isArray(crops) ? crops.map(String).slice(0, 8) : [],
      weatherSummary: typeof weatherSummary === 'string' ? weatherSummary.slice(0, 400) : '',
      sensorSummary: typeof sensorSummary === 'string' ? sensorSummary.slice(0, 400) : '',
      language: language === 'ta' ? 'ta' : 'en',
    });
    res.json(result);
  } catch (error: unknown) {
    console.error('AI weather precaution error:', error);
    const msg = error instanceof Error ? error.message : 'Unable to generate AI weather precautions.';
    res.status(502).json({ error: msg });
  }
});

app.get('/api/sensors', async (req: AuthRequest, res) => {
  try {
    const user = await tryResolveUser(req);
    const allSensors = await db.select().from(iotSensors).orderBy(desc(iotSensors.lastSeenAt));
    const visibleSensors = allSensors.filter(
      (s) => s.ownerUid === 'demo-farmer-01' || (user && (s.ownerUid === user.uid || user.role === 'admin'))
    );

    const allReadings = await db.select().from(sensorReadings).orderBy(desc(sensorReadings.recordedAt)).limit(200);

    const enriched = visibleSensors.map((sensor) => {
      const history = allReadings.filter((r) => r.deviceId === sensor.deviceId).slice(0, 12);
      return {
        ...sensor,
        latestReading: history[0] || null,
        history: history.reverse(),
      };
    });

    res.json({ sensors: enriched });
  } catch (error) {
    console.error('Failed to load IoT sensors:', error);
    res.status(500).json({ error: 'Unable to load IoT sensor devices.' });
  }
});

app.post('/api/sensors', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { deviceId, name, sensorType, location } = req.body || {};
    if (!deviceId || !name || !location) {
      return res.status(400).json({ error: 'Device ID, name, and location are required.' });
    }
    const cleanId = String(deviceId).trim().toUpperCase().slice(0, 40);
    const sType = sensorType === 'freshguard_storage' ? 'freshguard_storage' : 'field_weather';

    const inserted = await db
      .insert(iotSensors)
      .values({
        deviceId: cleanId,
        ownerUid: req.user!.uid,
        name: String(name).trim().slice(0, 80),
        sensorType: sType,
        location: String(location).trim().slice(0, 100),
        status: 'connected',
        isSimulated: false,
      })
      .returning();

    res.status(201).json({ sensor: inserted[0] });
  } catch (error) {
    console.error('Failed to register sensor:', error);
    res.status(500).json({ error: 'Unable to register ESP32 sensor device (Device ID may already exist).' });
  }
});

app.post('/api/iot/ingest', async (req: AuthRequest, res) => {
  try {
    const deviceKey = req.headers['x-device-key'];
    const configuredKey = process.env.IOT_INGEST_KEY;
    const authedUser = await tryResolveUser(req);

    const hasValidDeviceKey = Boolean(configuredKey && typeof deviceKey === 'string' && deviceKey === configuredKey);
    if (!authedUser && !hasValidDeviceKey) {
      return res.status(401).json({ error: 'Sign in or supply a valid X-Device-Key header to ingest sensor packets.' });
    }

    const { deviceId, temperatureC, humidityPct, soilMoisturePct, rainfallMm, windSpeedKmh, isSimulated } = req.body || {};
    if (!deviceId || typeof temperatureC !== 'number' || typeof humidityPct !== 'number') {
      return res.status(400).json({ error: 'deviceId, numeric temperatureC, and numeric humidityPct are required.' });
    }

    const cleanId = String(deviceId).trim().toUpperCase();
    const sensorRows = await db.select().from(iotSensors).where(eq(iotSensors.deviceId, cleanId)).limit(1);
    if (sensorRows.length === 0) {
      return res.status(404).json({ error: `Sensor device ${cleanId} is not registered.` });
    }

    const sensor = sensorRows[0];
    const simFlag = typeof isSimulated === 'boolean' ? isSimulated : sensor.isSimulated;

    const reading = await db
      .insert(sensorReadings)
      .values({
        deviceId: cleanId,
        temperatureC,
        humidityPct,
        soilMoisturePct: typeof soilMoisturePct === 'number' ? soilMoisturePct : null,
        rainfallMm: typeof rainfallMm === 'number' ? rainfallMm : null,
        windSpeedKmh: typeof windSpeedKmh === 'number' ? windSpeedKmh : null,
        isSimulated: simFlag,
      })
      .returning();

    await db
      .update(iotSensors)
      .set({
        lastSeenAt: new Date(),
        status: simFlag ? 'simulated' : 'connected',
        isSimulated: simFlag,
      })
      .where(eq(iotSensors.deviceId, cleanId));

    // Evaluate linked produce batches for FreshGuard threshold alerts
    const linkedBatches = await db
      .select()
      .from(produceBatches)
      .where(eq(produceBatches.sensorDeviceId, cleanId));

    for (const batch of linkedBatches) {
      if (batch.status === 'Dispatched') continue;
      const outOfRange =
        temperatureC < batch.minTempC ||
        temperatureC > batch.maxTempC ||
        humidityPct < batch.minHumidityPct ||
        humidityPct > batch.maxHumidityPct;

      const nextStatus = outOfRange ? 'Alert' : 'Stored';
      if (nextStatus !== batch.status) {
        await db.update(produceBatches).set({ status: nextStatus }).where(eq(produceBatches.id, batch.id));
      }
    }

    res.status(201).json({ reading: reading[0] });
  } catch (error) {
    console.error('IoT ingest failed:', error);
    res.status(500).json({ error: 'Unable to record telemetry packet.' });
  }
});

// ==================== MODULE 4: FRESHGUARD STORAGE & BATCHES ====================
app.get('/api/batches', async (req: AuthRequest, res) => {
  try {
    const user = await tryResolveUser(req);
    const allBatches = await db.select().from(produceBatches).orderBy(desc(produceBatches.createdAt));
    const visible = allBatches.filter(
      (b) => b.farmerUid === 'demo-farmer-01' || (user && (b.farmerUid === user.uid || user.role === 'admin'))
    );

    const latestReadings = await db.select().from(sensorReadings).orderBy(desc(sensorReadings.recordedAt)).limit(100);
    const readingByDevice = new Map<string, (typeof latestReadings)[number]>();
    for (const r of latestReadings) {
      if (!readingByDevice.has(r.deviceId)) {
        readingByDevice.set(r.deviceId, r);
      }
    }

    const enriched = visible.map((batch) => {
      const latest = readingByDevice.get(batch.sensorDeviceId) || null;
      let alertReasons: string[] = [];
      if (latest) {
        if (latest.temperatureC > batch.maxTempC) alertReasons.push(`Temp ${latest.temperatureC}°C exceeds max ${batch.maxTempC}°C`);
        if (latest.temperatureC < batch.minTempC) alertReasons.push(`Temp ${latest.temperatureC}°C below min ${batch.minTempC}°C`);
        if (latest.humidityPct > batch.maxHumidityPct) alertReasons.push(`RH ${latest.humidityPct}% exceeds max ${batch.maxHumidityPct}%`);
        if (latest.humidityPct < batch.minHumidityPct) alertReasons.push(`RH ${latest.humidityPct}% below min ${batch.minHumidityPct}%`);
      }
      return {
        ...batch,
        latestReading: latest,
        alertReasons,
        isDemo: batch.farmerUid === 'demo-farmer-01',
      };
    });

    res.json({ batches: enriched });
  } catch (error) {
    console.error('Failed to load produce batches:', error);
    res.status(500).json({ error: 'Unable to load FreshGuard produce batches.' });
  }
});

app.post('/api/batches', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      cropName,
      quantityKg,
      harvestDate,
      storageFacilityName,
      sensorDeviceId,
      minTempC,
      maxTempC,
      minHumidityPct,
      maxHumidityPct,
      notes,
    } = req.body || {};

    if (!cropName || !quantityKg || !harvestDate || !storageFacilityName || !sensorDeviceId) {
      return res.status(400).json({ error: 'Crop, quantity, harvest date, storage facility, and sensor device are required.' });
    }

    const batchCode = `FG-${new Date().getFullYear()}-${String(cropName).slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const inserted = await db
      .insert(produceBatches)
      .values({
        farmerUid: req.user!.uid,
        batchCode,
        cropName: String(cropName).trim().slice(0, 60),
        quantityKg: Math.max(1, Number(quantityKg) || 100),
        harvestDate: String(harvestDate).slice(0, 20),
        storageFacilityName: String(storageFacilityName).trim().slice(0, 120),
        sensorDeviceId: String(sensorDeviceId).trim().toUpperCase(),
        minTempC: Number(minTempC ?? 10),
        maxTempC: Number(maxTempC ?? 15),
        minHumidityPct: Number(minHumidityPct ?? 80),
        maxHumidityPct: Number(maxHumidityPct ?? 90),
        status: 'Stored',
        notes: typeof notes === 'string' ? notes.trim().slice(0, 300) : '',
      })
      .returning();

    res.status(201).json({ batch: inserted[0] });
  } catch (error) {
    console.error('Failed to register produce batch:', error);
    res.status(500).json({ error: 'Unable to create produce batch.' });
  }
});

app.patch('/api/batches/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid batch ID.' });
  }
  try {
    const existing = await db.select().from(produceBatches).where(eq(produceBatches.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Produce batch not found.' });
    }
    if (existing[0].farmerUid !== req.user!.uid && req.userRecord!.role !== 'admin') {
      return res.status(403).json({ error: 'Only the batch owner can update this batch.' });
    }
    const { status, minTempC, maxTempC, minHumidityPct, maxHumidityPct } = req.body || {};
    const updated = await db
      .update(produceBatches)
      .set({
        status: status === 'Dispatched' || status === 'Stored' || status === 'Alert' ? status : existing[0].status,
        minTempC: typeof minTempC === 'number' ? minTempC : existing[0].minTempC,
        maxTempC: typeof maxTempC === 'number' ? maxTempC : existing[0].maxTempC,
        minHumidityPct: typeof minHumidityPct === 'number' ? minHumidityPct : existing[0].minHumidityPct,
        maxHumidityPct: typeof maxHumidityPct === 'number' ? maxHumidityPct : existing[0].maxHumidityPct,
      })
      .where(eq(produceBatches.id, id))
      .returning();

    res.json({ batch: updated[0] });
  } catch (error) {
    console.error('Failed to update batch:', error);
    res.status(500).json({ error: 'Unable to update batch thresholds.' });
  }
});

// ==================== MODULE 5: MANDI & STORAGE DISCOVERY ====================
app.get('/api/mandis', async (req: AuthRequest, res) => {
  try {
    const user = await tryResolveUser(req);
    const rows = await db.select().from(mandiFacilities).orderBy(desc(mandiFacilities.createdAt));
    const safeRows = rows.map((m) => ({
      ...m,
      contactPhone: user || m.isDemo ? m.contactPhone : 'Sign in to view phone',
    }));
    res.json({ facilities: safeRows });
  } catch (error) {
    console.error('Failed to load mandi facilities:', error);
    res.status(500).json({ error: 'Unable to load mandis and storage directory.' });
  }
});

app.post('/api/mandis', requireAuth, async (req: AuthRequest, res) => {
  try {
    const u = req.userRecord!;
    if (u.role !== 'storage_owner' && u.role !== 'admin') {
      return res.status(403).json({ error: 'Switch your account role to Mandi & Storage Owner in Profile to publish facilities.' });
    }
    const { name, facilityType, address, district, services, capacityMetricTons, serviceCharges, contactName, contactPhone } =
      req.body || {};
    if (!name || !facilityType || !address || !district || !services) {
      return res.status(400).json({ error: 'Name, facility type, address, district, and services are required.' });
    }
    const inserted = await db
      .insert(mandiFacilities)
      .values({
        ownerUid: u.uid,
        name: String(name).trim().slice(0, 120),
        facilityType: String(facilityType).trim().slice(0, 40),
        address: String(address).trim().slice(0, 200),
        district: String(district).trim().slice(0, 60),
        services: String(services).trim().slice(0, 300),
        capacityMetricTons: capacityMetricTons ? Number(capacityMetricTons) : null,
        serviceCharges: typeof serviceCharges === 'string' ? serviceCharges.trim().slice(0, 120) : '',
        contactName: typeof contactName === 'string' && contactName.trim() ? contactName.trim().slice(0, 80) : u.name,
        contactPhone: typeof contactPhone === 'string' && contactPhone.trim() ? contactPhone.trim().slice(0, 24) : u.phone || 'Contact via enquiry',
        verified: u.verified,
        isDemo: false,
      })
      .returning();

    res.status(201).json({ facility: inserted[0] });
  } catch (error) {
    console.error('Failed to add facility:', error);
    res.status(500).json({ error: 'Unable to publish facility listing.' });
  }
});

app.get('/api/enquiries', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const rows = await db.select().from(facilityEnquiries).orderBy(desc(facilityEnquiries.createdAt));
    const facilities = await db.select().from(mandiFacilities);
    const facMap = new Map(facilities.map((f) => [f.id, f]));

    const relevant = rows
      .filter((e) => e.farmerUid === uid || facMap.get(e.facilityId)?.ownerUid === uid || req.userRecord!.role === 'admin')
      .map((e) => ({
        ...e,
        facilityName: facMap.get(e.facilityId)?.name || 'Storage Facility',
        facilityType: facMap.get(e.facilityId)?.facilityType || '',
        facilityOwnerUid: facMap.get(e.facilityId)?.ownerUid || '',
      }));

    res.json({ enquiries: relevant });
  } catch (error) {
    console.error('Failed to load enquiries:', error);
    res.status(500).json({ error: 'Unable to load facility enquiries.' });
  }
});

app.post('/api/enquiries', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { facilityId, cropName, quantityMt, requestedDate, message, farmerPhone } = req.body || {};
    const fId = Number(facilityId);
    if (!Number.isInteger(fId) || fId <= 0 || !cropName || !requestedDate) {
      return res.status(400).json({ error: 'Facility ID, crop name, and requested date are required.' });
    }
    const fac = await db.select().from(mandiFacilities).where(eq(mandiFacilities.id, fId)).limit(1);
    if (fac.length === 0) {
      return res.status(404).json({ error: 'Facility not found.' });
    }

    const inserted = await db
      .insert(facilityEnquiries)
      .values({
        facilityId: fId,
        farmerUid: req.user!.uid,
        farmerName: req.userRecord!.name,
        farmerPhone: typeof farmerPhone === 'string' && farmerPhone.trim() ? farmerPhone.trim().slice(0, 24) : req.userRecord!.phone,
        cropName: String(cropName).trim().slice(0, 60),
        quantityMt: Math.max(0.1, Number(quantityMt) || 1),
        requestedDate: String(requestedDate).slice(0, 20),
        message: typeof message === 'string' ? message.trim().slice(0, 400) : '',
        status: 'Pending',
      })
      .returning();

    res.status(201).json({ enquiry: inserted[0] });
  } catch (error) {
    console.error('Failed to send enquiry:', error);
    res.status(500).json({ error: 'Unable to send facility enquiry.' });
  }
});

app.patch('/api/enquiries/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid enquiry ID.' });
  }
  try {
    const existing = await db.select().from(facilityEnquiries).where(eq(facilityEnquiries.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }
    const fac = await db.select().from(mandiFacilities).where(eq(mandiFacilities.id, existing[0].facilityId)).limit(1);
    if (fac.length === 0 || (fac[0].ownerUid !== req.user!.uid && req.userRecord!.role !== 'admin')) {
      return res.status(403).json({ error: 'Only the facility owner can respond to this enquiry.' });
    }
    const { status } = req.body || {};
    if (!['Pending', 'Responded', 'Confirmed', 'Declined'].includes(status)) {
      return res.status(400).json({ error: 'Invalid enquiry status.' });
    }
    const updated = await db
      .update(facilityEnquiries)
      .set({ status })
      .where(eq(facilityEnquiries.id, id))
      .returning();
    res.json({ enquiry: updated[0] });
  } catch (error) {
    console.error('Failed to update enquiry:', error);
    res.status(500).json({ error: 'Unable to update enquiry status.' });
  }
});

// ==================== ADMIN & MODERATION ====================
app.post('/api/reports', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { targetType, targetId, subject, description } = req.body || {};
    if (!subject || !description) {
      return res.status(400).json({ error: 'Subject and description are required.' });
    }
    const inserted = await db
      .insert(moderationReports)
      .values({
        reporterUid: req.user!.uid,
        targetType: typeof targetType === 'string' ? targetType.slice(0, 30) : 'platform',
        targetId: targetId ? Number(targetId) : null,
        subject: String(subject).trim().slice(0, 120),
        description: String(description).trim().slice(0, 500),
        status: 'Open',
      })
      .returning();
    res.status(201).json({ report: inserted[0] });
  } catch (error) {
    console.error('Failed to submit report:', error);
    res.status(500).json({ error: 'Unable to submit moderation report.' });
  }
});

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const [allUsers, allEquipment, allMandis, allReports, allBookings] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(equipment).orderBy(desc(equipment.createdAt)),
      db.select().from(mandiFacilities).orderBy(desc(mandiFacilities.createdAt)),
      db.select().from(moderationReports).orderBy(desc(moderationReports.createdAt)),
      db.select().from(equipmentBookings).orderBy(desc(equipmentBookings.createdAt)),
    ]);
    res.json({
      users: allUsers,
      equipment: allEquipment,
      mandis: allMandis,
      reports: allReports,
      bookingsCount: allBookings.length,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
});

app.patch('/api/admin/users/:uid', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { uid } = req.params;
    const { verified, role } = req.body || {};
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const updated = await db
      .update(users)
      .set({
        verified: typeof verified === 'boolean' ? verified : existing[0].verified,
        role: ['farmer', 'equipment_owner', 'storage_owner', 'admin'].includes(role) ? role : existing[0].role,
      })
      .where(eq(users.uid, uid))
      .returning();
    res.json({ user: updated[0] });
  } catch (error) {
    console.error('Admin user update failed:', error);
    res.status(500).json({ error: 'Unable to update user verification.' });
  }
});

app.patch('/api/admin/equipment/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid equipment ID.' });
  }
  try {
    const { verified, moderationStatus } = req.body || {};
    const existing = await db.select().from(equipment).where(eq(equipment.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Equipment not found.' });
    }
    const updated = await db
      .update(equipment)
      .set({
        verified: typeof verified === 'boolean' ? verified : existing[0].verified,
        moderationStatus: ['approved', 'pending', 'flagged'].includes(moderationStatus)
          ? moderationStatus
          : existing[0].moderationStatus,
      })
      .where(eq(equipment.id, id))
      .returning();
    res.json({ equipment: updated[0] });
  } catch (error) {
    console.error('Admin equipment moderation failed:', error);
    res.status(500).json({ error: 'Unable to moderate equipment listing.' });
  }
});

app.patch('/api/admin/mandis/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid facility ID.' });
  }
  try {
    const { verified } = req.body || {};
    const existing = await db.select().from(mandiFacilities).where(eq(mandiFacilities.id, id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Facility not found.' });
    }
    const updated = await db
      .update(mandiFacilities)
      .set({ verified: typeof verified === 'boolean' ? verified : existing[0].verified })
      .where(eq(mandiFacilities.id, id))
      .returning();
    res.json({ facility: updated[0] });
  } catch (error) {
    console.error('Admin mandi verify failed:', error);
    res.status(500).json({ error: 'Unable to update facility verification.' });
  }
});

app.patch('/api/reports/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid report ID.' });
  }
  try {
    const { status } = req.body || {};
    if (!['Open', 'In Review', 'Resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid report status.' });
    }
    const updated = await db
      .update(moderationReports)
      .set({ status })
      .where(eq(moderationReports.id, id))
      .returning();
    res.json({ report: updated[0] });
  } catch (error) {
    console.error('Failed to update report:', error);
    res.status(500).json({ error: 'Unable to update report.' });
  }
});

// ==================== VITE / STATIC SERVING ====================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Farmer Friend – FreshGuard server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
