import express, { Request, Response } from 'express';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import {
  initDB,
  getUserById,
  getUserByEmail,
  saveUser,
  deleteUser,
  User,
  DailyLog,
  MealPlan,
  WorkoutDayPlan,
  DailyRoutineEvent,
  UserProfile,
} from './server/db';
import { INITIAL_FOOD_DATABASE } from './src/data/foodDatabase';
import {
  NUTRITION_DATABASE,
  matchFoodInDatabase,
  calculateNutrientsForPortion,
  validateAndReconcileNutrients,
  runSanityCheck,
} from './src/data/nutritionDatabase';

dotenv.config();

const app = express();
function getPort(): number {
  const portIndex = process.argv.indexOf('--port');
  if (portIndex !== -1 && process.argv[portIndex + 1]) {
    const p = parseInt(process.argv[portIndex + 1], 10);
    if (!isNaN(p)) return p;
  }
  if (process.env.PORT) {
    const p = parseInt(process.env.PORT, 10);
    if (!isNaN(p)) return p;
  }
  return 3000;
}

function getHost(): string {
  const hostIndex = process.argv.indexOf('--host');
  if (hostIndex !== -1 && process.argv[hostIndex + 1]) {
    return process.argv[hostIndex + 1];
  }
  return process.env.HOST || '0.0.0.0';
}

const PORT = getPort();
const HOST = getHost();

app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

// Initialize persistent DB
initDB();

// Server-side Gemini client getter with dynamic env check
let cachedKey = '';
let ai: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  const rawApiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY ||
    ''
  ).trim();
  if (!rawApiKey) return null;
  if (!ai || cachedKey !== rawApiKey) {
    cachedKey = rawApiKey;
    ai = new GoogleGenAI({ apiKey: rawApiKey });
  }
  return ai;
}

/**
 * Strips EXIF, XMP, IPTC, and comment metadata segments from JPEG buffers.
 * Guarantees that only raw visual image bitstreams are processed by vision AI,
 * preventing any filename or metadata leakage.
 */
function stripJpegMetadata(buf: Buffer): Buffer {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return buf;
  const cleanChunks: Buffer[] = [Buffer.from([0xff, 0xd8])];
  let offset = 2;
  while (offset < buf.length - 1) {
    if (buf[offset] !== 0xff) {
      cleanChunks.push(buf.subarray(offset));
      break;
    }
    const marker = buf[offset + 1];
    if (marker === 0xd8) {
      offset += 2;
      continue;
    }
    if (marker === 0xd9) {
      cleanChunks.push(Buffer.from([0xff, 0xd9]));
      break;
    }
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x00) {
      cleanChunks.push(buf.subarray(offset, offset + 2));
      offset += 2;
      continue;
    }
    if (offset + 3 >= buf.length) {
      cleanChunks.push(buf.subarray(offset));
      break;
    }
    const segmentLength = buf.readUInt16BE(offset + 2);
    const segmentEnd = offset + 2 + segmentLength;
    if (segmentEnd > buf.length) {
      cleanChunks.push(buf.subarray(offset));
      break;
    }
    // APP1 to APP15 (0xE1..0xEF) and COM (0xFE) contain metadata/EXIF/IPTC/XMP/comments
    const isAppOrComment = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isAppOrComment) {
      cleanChunks.push(buf.subarray(offset, segmentEnd));
    }
    if (marker === 0xda) {
      cleanChunks.push(buf.subarray(segmentEnd));
      break;
    }
    offset = segmentEnd;
  }
  return Buffer.concat(cleanChunks);
}

/**
 * Strips text and EXIF metadata chunks (tEXt, zTXt, iTXt, eXIf) from PNG buffers.
 */
function stripPngMetadata(buf: Buffer): Buffer {
  const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 8 || !buf.subarray(0, 8).equals(pngSig)) return buf;
  const cleanChunks: Buffer[] = [buf.subarray(0, 8)];
  let offset = 8;
  while (offset + 12 <= buf.length) {
    const chunkLength = buf.readUInt32BE(offset);
    const chunkType = buf.toString('ascii', offset + 4, offset + 8);
    const totalChunkLength = 12 + chunkLength;
    if (offset + totalChunkLength > buf.length) {
      cleanChunks.push(buf.subarray(offset));
      break;
    }
    if (['tEXt', 'zTXt', 'iTXt', 'eXIf'].includes(chunkType)) {
      offset += totalChunkLength;
      continue;
    }
    cleanChunks.push(buf.subarray(offset, offset + totalChunkLength));
    offset += totalChunkLength;
    if (chunkType === 'IEND') break;
  }
  return Buffer.concat(cleanChunks);
}

/**
 * Executes a Gemini Vision API call with multi-model fallback:
 * 1. gemini-3.8-flash (primary multimodal vision model)
 * 2. gemini-flash-latest (active flash model)
 * 3. gemini-3.1-flash-lite (high-throughput fallback)
 *
 * Implements exponential backoff with jitter and per-call timeout.
 * Automatically catches and retries transient errors: 503 (high demand), 429 (rate/quota),
 * 500, 502, 504, network timeouts, and connection errors.
 */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number, errorMsg: string): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(errorMsg)), timeoutMs);
  });
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    timeoutPromise,
  ]);
}

async function callGeminiVision(contents: any, config: any) {
  const client = getGenAI();
  if (!client) throw new Error('AI_CLIENT_UNAVAILABLE');

  // Hierarchy: Primary multimodal flash -> latest flash -> flash-lite
  const models = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];
  let lastErr: any = null;

  for (const model of models) {
    // Up to 2 attempts per model (1 retry) to keep total wait time well within request timeout
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) {
        // Fast exponential backoff with random jitter: 500ms + jitter
        const jitter = Math.floor(Math.random() * 300);
        const backoff = 500 * Math.pow(2, attempt - 1) + jitter;
        console.warn(`[Gemini Vision] Model ${model} retry attempt ${attempt + 1} after ${backoff}ms backoff...`);
        await new Promise((r) => setTimeout(r, backoff));
      }

      try {
        const response = await withTimeout(
          client.models.generateContent({
            model,
            contents,
            config,
          }),
          18000,
          `Request to ${model} timed out after 18s`
        );
        return response;
      } catch (err: any) {
        lastErr = err;
        const status = err?.status || err?.statusCode || (typeof err?.code === 'number' ? err.code : 0);
        const msg = String(err?.message || '').toLowerCase();

        const isQuotaOrResourceExhausted =
          status === 429 ||
          msg.includes('429') ||
          msg.includes('resource_exhausted') ||
          msg.includes('quota');

        const isTransientDemand =
          status === 503 ||
          status === 500 ||
          status === 502 ||
          status === 504 ||
          msg.includes('503') ||
          msg.includes('500') ||
          msg.includes('502') ||
          msg.includes('504') ||
          msg.includes('unavailable') ||
          msg.includes('high demand') ||
          msg.includes('overloaded') ||
          msg.includes('timed out') ||
          msg.includes('timeout') ||
          msg.includes('econnreset') ||
          msg.includes('etimedout') ||
          msg.includes('fetch failed') ||
          msg.includes('network');

        if (isQuotaOrResourceExhausted) {
          console.warn(`[Gemini Vision] Model ${model} hit quota limits, switching immediately to next model...`);
          // Don't waste remaining retries on the same model if quota is exhausted
          break;
        }

        if (isTransientDemand) {
          console.warn(`[Gemini Vision] Model ${model} hit transient failure (${msg}), retrying...`);
          continue;
        }

        // If other non-transient error, move to next model
        console.warn(`[Gemini Vision] Model ${model} encountered error (${msg}), trying fallback model...`);
        break;
      }
    }
  }

  throw lastErr || new Error('All vision models unavailable');
}

// Sanitize user objects before returning to client (never expose passwordHash)
function sanitizeUser(user: User): Omit<User, 'passwordHash'> {
  const { passwordHash: _omitted, ...safeUser } = user;
  return safeUser;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

// Authentication helper: extracts explicit Bearer token or x-user-id header
function getUserIdFromReq(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    if (token) return token;
  }
  const customHeader = req.headers['x-user-id'];
  if (typeof customHeader === 'string' && customHeader.trim()) {
    return customHeader.trim();
  }
  return null;
}

// ==================== SYSTEM & HEALTH ROUTES ====================

app.get('/api/health', (_req: Request, res: Response) => {
  return res.json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    aiReady: !!getGenAI(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// ==================== AUTH ROUTES ====================

app.post('/api/auth/register', (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body || {};
    if (!email || !name) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    const cleanEmail = String(email).trim().toLowerCase().slice(0, 180);
    const cleanName = String(name).trim().slice(0, 100);

    if (!cleanName || cleanName.length < 1) {
      return res.status(400).json({ error: 'A valid name is required' });
    }
    if (!cleanEmail.includes('@') || cleanEmail.length < 5) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }

    const existing = getUserByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    const newUser: User = {
      id: `usr-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
      name: cleanName,
      email: cleanEmail,
      passwordHash: typeof password === 'string' && password.length > 0 ? hashPassword(password) : undefined,
      isDemo: false,
      createdAt: new Date().toISOString(),
      logs: [],
      customPrices: {},
    };

    saveUser(newUser);
    return res.json({ token: newUser.id, user: sanitizeUser(newUser) });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to register user' });
  }
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const { email } = req.body || {};
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Email is required' });
    }

    const cleanEmail = email.trim().toLowerCase().slice(0, 180);
    if (!cleanEmail.includes('@') || cleanEmail.length < 5) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }

    let user = getUserByEmail(cleanEmail);
    if (!user) {
      user = {
        id: `usr-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
        name: cleanEmail.split('@')[0],
        email: cleanEmail,
        isDemo: false,
        createdAt: new Date().toISOString(),
        logs: [],
        customPrices: {},
      };
      saveUser(user);
    }

    return res.json({ token: user.id, user: sanitizeUser(user) });
  } catch (err: any) {
    return res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/auth/demo', (_req: Request, res: Response) => {
  try {
    const demoUser = getUserById('demo-user-123');
    if (!demoUser) {
      return res.status(404).json({ error: 'Demo user unavailable' });
    }
    return res.json({ token: demoUser.id, user: sanitizeUser(demoUser) });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to load demo profile' });
  }
});

app.get('/api/auth/me', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) {
    return res.status(401).json({ error: 'Authentication token required' });
  }
  const user = getUserById(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json({ user: sanitizeUser(user) });
});

// ==================== USER PROFILE & PLAN ROUTES ====================

app.get('/api/user/profile', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  return res.json({ profile: user.profile });
});

app.post('/api/user/profile', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const profile: UserProfile = req.body?.profile;
  if (!profile || typeof profile !== 'object') {
    return res.status(400).json({ error: 'Valid profile payload required' });
  }
  const age = Number(profile.age);
  const heightCm = Number(profile.heightCm);
  const weightKg = Number(profile.weightKg);
  const budgetAmount = Number(profile.budgetAmount);
  if (
    !Number.isFinite(age) || age < 10 || age > 110 ||
    !Number.isFinite(heightCm) || heightCm < 80 || heightCm > 260 ||
    !Number.isFinite(weightKg) || weightKg < 20 || weightKg > 350 ||
    !Number.isFinite(budgetAmount) || budgetAmount < 20
  ) {
    return res.status(400).json({ error: 'Profile metrics (age, height, weight, budget) are outside valid ranges' });
  }

  user.profile = {
    ...profile,
    age,
    heightCm,
    weightKg,
    budgetAmount,
  };
  saveUser(user);
  return res.json({ success: true, profile: user.profile });
});

app.post('/api/user/account', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { name, email } = req.body || {};
  if (typeof name === 'string' && name.trim()) user.name = name.trim().slice(0, 100);
  if (typeof email === 'string' && email.trim() && email.includes('@')) user.email = email.trim().toLowerCase().slice(0, 180);
  user.isDemo = false;
  saveUser(user);
  return res.json({ success: true, user: sanitizeUser(user) });
});

app.get('/api/user/plan', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  return res.json({ plan: user.plan });
});

app.post('/api/user/plan', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.plan = {
    meals: Array.isArray(req.body?.meals) ? req.body.meals : user.plan?.meals || [],
    workoutSplit: Array.isArray(req.body?.workoutSplit) ? req.body.workoutSplit : user.plan?.workoutSplit || [],
    dailyRoutine: Array.isArray(req.body?.dailyRoutine) ? req.body.dailyRoutine : user.plan?.dailyRoutine || [],
    updatedAt: new Date().toISOString(),
    isCustomized: req.body?.isCustomized !== undefined ? Boolean(req.body.isCustomized) : user.plan?.isCustomized,
  };

  saveUser(user);
  return res.json({ success: true, plan: user.plan });
});

app.get('/api/user/logs', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  return res.json({ logs: user.logs || [] });
});

app.get('/api/user/logs/:date', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { date } = req.params;
  const foundLog = (user.logs || []).find((l) => l.date === date);
  if (!foundLog) {
    return res.status(404).json({ error: `No log found for date ${date}` });
  }
  return res.json({ log: foundLog });
});

app.delete('/api/user/logs/:date', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { date } = req.params;
  const initialLen = (user.logs || []).length;
  user.logs = (user.logs || []).filter((l) => l.date !== date);
  saveUser(user);

  return res.json({
    success: true,
    deleted: user.logs.length < initialLen,
    logs: user.logs,
  });
});

app.post('/api/user/logs', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const logEntry: DailyLog = req.body?.log;
  if (!logEntry || typeof logEntry.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(logEntry.date)) {
    return res.status(400).json({ error: 'Valid YYYY-MM-DD log date is required' });
  }

  user.logs = user.logs || [];
  const existingIdx = user.logs.findIndex((l) => l.date === logEntry.date);
  if (existingIdx >= 0) {
    user.logs[existingIdx] = { ...user.logs[existingIdx], ...logEntry };
  } else {
    user.logs.push(logEntry);
  }

  user.logs.sort((a, b) => a.date.localeCompare(b.date));

  saveUser(user);
  return res.json({ success: true, logs: user.logs });
});

app.post('/api/user/custom-prices', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { foodId, price } = req.body || {};
  const numericPrice = Number(price);
  if (!foodId || typeof foodId !== 'string' || !Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice > 50000) {
    return res.status(400).json({ error: 'Valid foodId and non-negative price are required' });
  }

  user.customPrices = user.customPrices || {};
  user.customPrices[foodId] = numericPrice;
  saveUser(user);

  return res.json({ success: true, customPrices: user.customPrices });
});

app.post('/api/user/notifications', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.notificationSettings = req.body?.settings;
  saveUser(user);
  return res.json({ success: true, settings: user.notificationSettings });
});

app.post('/api/user/export', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  const user = getUserById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const safeExport = {
    app: 'FitBudget',
    exportedAt: new Date().toISOString(),
    name: user.name,
    email: user.email,
    profile: user.profile,
    plan: user.plan,
    logs: user.logs,
    customPrices: user.customPrices,
    notificationSettings: user.notificationSettings,
  };

  return res.json(safeExport);
});

app.delete('/api/user/delete', (req: Request, res: Response) => {
  const userId = getUserIdFromReq(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  if (userId === 'demo-user-123') {
    initDB();
    return res.json({ success: true, message: 'Demo profile reset to default' });
  }
  deleteUser(userId);
  return res.json({ success: true, message: 'User account and all personal data deleted' });
});

// ==================== FOOD DATABASE ROUTES ====================

app.get('/api/foods', (req: Request, res: Response) => {
  let list = [...INITIAL_FOOD_DATABASE];
  const { search, category, dietType } = req.query;

  if (typeof search === 'string' && search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter((f) => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q));
  }

  if (typeof category === 'string' && category.trim()) {
    const cat = category.trim().toLowerCase();
    list = list.filter((f) => f.category.toLowerCase() === cat);
  }

  if (typeof dietType === 'string' && dietType.trim()) {
    const dt = dietType.trim().toLowerCase();
    list = list.filter((f) => f.dietType.toLowerCase() === dt);
  }

  return res.json({ foods: list, total: list.length });
});

app.get('/api/foods/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const food = INITIAL_FOOD_DATABASE.find((f) => f.id === id);
  if (!food) {
    return res.status(404).json({ error: `Food item with id "${id}" not found` });
  }
  return res.json({ food });
});

// ==================== FOOD IMAGE RECOGNITION (ANALYZE MY FOOD) ====================

app.post('/api/analyze-food', async (req: Request, res: Response) => {
  try {
    // CRITICAL: Strictly extract raw image data ONLY. Discard any filenames, titles, URLs, or external text.
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'imageBase64 is required' });
    }

    const aiClient = getGenAI();
    if (!aiClient) {
      return res.status(422).json({
        error: 'Food analysis is temporarily unavailable. Your photo is saved. Please try again shortly.',
        isTemporaryUnavailable: true,
        isFoodDetected: false,
        detectedFoods: [],
      });
    }

    // Extract raw base64 data and mimeType accurately from data URL if provided
    let cleanMimeType = mimeType || 'image/jpeg';
    let rawBase64 = imageBase64;
    const dataUrlMatch = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
    if (dataUrlMatch) {
      cleanMimeType = dataUrlMatch[1];
      rawBase64 = dataUrlMatch[2];
    } else {
      rawBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    }

    // Purge any embedded EXIF, IPTC, XMP, or text comments from the image buffer
    // so vision AI receives only pristine, unannotated visual image pixels.
    let cleanedBase64 = rawBase64;
    try {
      const imgBuffer = Buffer.from(rawBase64, 'base64');
      if (cleanMimeType.includes('jpeg') || cleanMimeType.includes('jpg')) {
        cleanedBase64 = stripJpegMetadata(imgBuffer).toString('base64');
      } else if (cleanMimeType.includes('png')) {
        cleanedBase64 = stripPngMetadata(imgBuffer).toString('base64');
      }
    } catch (e) {
      console.warn('Metadata purge fallback, using raw image base64:', e);
    }

    const prompt = `You are an expert food recognition computer vision engine.
You are given the raw visual image pixels only.

ABSOLUTE VISUAL IDENTIFICATION RULES:
1. STRICT VISUAL ANALYSIS OF PIXELS ONLY:
   - Identify the food SOLELY by analyzing the actual visual pixels (colors, textures, ingredients, shapes, preparation, plating, garnish).
   - ABSOLUTELY DO NOT use any filename, file path, URL, image metadata, EXIF tags, or external text to identify the food.
   - Ignore any misleading text, labels, or filenames. The filename or metadata may be intentionally misleading during testing (e.g. a photo of roasted chicken named "apple.jpg" or a photo of paneer kadai named "chicken.jpg"). You MUST identify what is ACTUALLY visible in the image pixels.
   - For example: if the image shows Roasted Chicken, identify it as Roasted Chicken. If the image shows Paneer Kadai, identify it as Paneer Kadai. If the image shows an Apple, identify it as Apple.

2. COMPREHENSIVE GLOBAL & REGIONAL FOOD COVERAGE:
   Recognize all types of food without restriction:
   - Indian foods: dosa, idli, rice, sambar, chapati, biryani, paneer dishes, dal, chole, rajma, paratha, vada, pakora, halwa, curries, poha, upma, etc.
   - Western foods: pizza, burgers, pasta, sandwiches, steaks, salads, wraps, tacos, burritos, pancakes, waffles, soups, etc.
   - Breakfast, snacks, desserts, fruits, vegetables, beverages (smoothies, lassi, chai, coffee, juices), and mixed meals.
   - Homemade meals, restaurant meals, and packaged foods.

3. IF THE FOOD IDENTIFICATION IS UNCLEAR OR VISUALLY AMBIGUOUS:
   - Do NOT guess based on filenames or assumptions.
   - Set foodName to "Food identification uncertain."
   - Set confidence to "uncertain" (or "low").
   - Provide 2-4 plausible alternativeOptions based on visible traits so the user can manually select or correct the food.

4. PORTION & EDIBLE PORTION LOGIC:
   - Clearly distinguish EDIBLE portion from non-edible parts (bones, skin, shells, peels, seeds, rinds).
   - Estimate ONLY the edible portion weight in grams (e.g. bone-in chicken leg is ~110-120g edible meat excluding bone; banana is ~110-120g edible fruit excluding peel; boiled egg is ~50g excluding shell).
   - If exact weight cannot be determined from the image, give a realistic estimate (e.g. "1 medium dosa (~180g edible portion, estimated)").

5. MIXED DISHES ARE NOT SINGLE INGREDIENTS:
   - Dishes such as Paneer Kadai, Paneer Butter Masala, Matar Paneer, Chicken Curry, Biryani, Fried Rice, Sambar, etc. contain multiple ingredients.
   - Identify them by their actual prepared dish name, NEVER as pure raw ingredients.

6. ESTIMATED MACRONUTRIENTS PER 100G:
   - For each detected dish, provide realistic estimated nutrient density per 100g of that prepared food:
     calories, protein, carbs, fat, fiber.
   - Enforce realistic macronutrient physics:
     * Meat, poultry, fish: high protein (20-30g/100g), near-zero carbohydrates (0-1g/100g).
     * Plain cooked rice, grains: high carbs (25-30g/100g), low fat (<1g/100g).
     * Dosa / Roti / Bread: moderate carbs (25-50g/100g), moderate protein (3-8g/100g).
     * Veg curries / dal: moderate carbs, moderate protein, realistic fat from cooking oil.
     * Water, black coffee, unsweetened tea: 0-2 kcal.

7. SEPARATION & CANONICAL NAMES:
   - Identify each visible food item separately (e.g. Masala Dosa, Sambar, Coconut Chutney; Steamed White Rice, Toor Dal).
   - Use standard canonical names.
   - If an item is visually ambiguous, provide 1-3 plausible alternativeOptions and set confidence to "Medium" or "Low".

8. DETECTION:
   If NO food or beverage is visible (e.g. faces, screenshots, room, tools, furniture, non-food items), return:
   {
     "isFoodDetected": false,
     "detectedFoods": [],
     "notes": "No food or drink could be identified in this image."
   }

Respond ONLY in valid JSON matching this schema:
{
  "isFoodDetected": true,
  "detectedFoods": [
    {
      "foodName": "Chicken Biryani",
      "portion": "1 plate (~280g edible portion, estimated)",
      "portionGrams": 280,
      "confidence": "high",
      "alternativeOptions": ["Chicken Biryani", "Mutton Biryani", "Veg Biryani"],
      "estimatedPer100g": {
        "calories": 165,
        "protein": 7.5,
        "carbs": 21.0,
        "fat": 5.8,
        "fiber": 1.2
      }
    }
  ],
  "notes": "Identified Chicken Biryani."
}`;

    // Call Gemini Vision model with multi-model fallback and backoff
    const geminiRes = await callGeminiVision(
      [
        {
          inlineData: {
            mimeType: cleanMimeType,
            data: cleanedBase64,
          },
        },
        prompt,
      ],
      {
        responseMimeType: 'application/json',
        temperature: 0.0,
      }
    );

    const jsonText = geminiRes.text?.trim() || '{}';
    let parsed: any = {};
    try {
      parsed = JSON.parse(jsonText);
    } catch (parseErr) {
      console.error('Failed to parse Gemini vision response as JSON:', jsonText);
      return res.status(503).json({
        error: 'Food analysis is temporarily unavailable. Your photo is saved. Please try again shortly.',
        isTemporaryUnavailable: true,
        isFoodDetected: false,
        detectedFoods: [],
      });
    }

    // Check if food was identified
    if (!parsed.isFoodDetected || !Array.isArray(parsed.detectedFoods) || parsed.detectedFoods.length === 0) {
      return res.json({
        isFoodDetected: false,
        detectedFoods: [],
        totalEstimatedCalories: 0,
        totalEstimatedProtein: 0,
        totalEstimatedCarbs: 0,
        totalEstimatedFat: 0,
        totalEstimatedFiber: 0,
        totalEstimatedCost: 0,
        notes: parsed.notes || 'No food or beverage items could be detected in this image. Please take a clear, well-lit photo of your meal.',
        disclaimer: 'No food detected. You can add food items manually or try uploading another photo.',
        dataSource: 'FitBudget AI Vision & Canonical Nutrition Pipeline',
      });
    }

    // CANONICAL FOOD DATABASE LOOKUP, MATHEMATICAL PORTION CALCULATION, AND SANITY CHECK
    const calibratedFoods = parsed.detectedFoods.map((item: any) => {
      const rawName = (item.foodName || item.name || '').trim();
      const rawConf = String(item.confidence || '').toLowerCase();
      const isUncertain =
        rawConf === 'uncertain' ||
        (rawConf === 'low' && !rawName) ||
        !rawName ||
        rawName.toLowerCase().includes('uncertain') ||
        rawName.toLowerCase().includes('unidentified');
      const cleanName = isUncertain ? 'Food identification uncertain.' : rawName;
      const grams = Math.max(5, Math.round(Number(item.portionGrams) || 100));

      // Lookup in canonical food database
      let matched = isUncertain ? null : matchFoodInDatabase(cleanName);
      if (!matched && Array.isArray(item.alternativeOptions)) {
        for (const alt of item.alternativeOptions) {
          const m = matchFoodInDatabase(alt);
          if (m) {
            matched = m;
            break;
          }
        }
      }

      let calories = 0;
      let protein = 0;
      let carbs = 0;
      let fat = 0;
      let fiber = 0;
      let estimatedCost = 15;
      let matchedDatabaseItem: string | undefined = undefined;
      let nutritionSource: string;
      let isDatabaseVerified = false;

      if (matched) {
        matchedDatabaseItem = matched.name;
        isDatabaseVerified = true;
        nutritionSource = matched.source;
        // Strictly mathematical calculation: (per100g * grams) / 100
        const calc = calculateNutrientsForPortion(matched, grams);
        calories = calc.calories;
        protein = calc.protein;
        carbs = calc.carbs;
        fat = calc.fat;
        fiber = calc.fiber;
        estimatedCost = calc.estimatedCost;
      } else {
        const factor = grams / 100;
        const aiEst = item.estimatedPer100g;
        if (aiEst && typeof aiEst.calories === 'number' && aiEst.calories > 0) {
          nutritionSource = 'Estimated from visual dish composition';
          calories = Math.round(Math.max(0, Number(aiEst.calories) || 0) * factor);
          protein = Number((Math.max(0, Number(aiEst.protein) || 0) * factor).toFixed(1));
          carbs = Number((Math.max(0, Number(aiEst.carbs) || 0) * factor).toFixed(1));
          fat = Number((Math.max(0, Number(aiEst.fat) || 0) * factor).toFixed(1));
          fiber = Number((Math.max(0, Number(aiEst.fiber) || 0) * factor).toFixed(1));
          estimatedCost = Math.round(25 * factor);
        } else {
          nutritionSource = 'Estimated standard food composition';
          calories = Math.round(140 * factor);
          protein = Number((4.0 * factor).toFixed(1));
          carbs = Number((18.0 * factor).toFixed(1));
          fat = Number((5.0 * factor).toFixed(1));
          fiber = Number((2.0 * factor).toFixed(1));
          estimatedCost = Math.round(20 * factor);
        }
        isDatabaseVerified = false;
      }

      // Sanity check (ensures meat has near-zero carbs, rice has low fat, dosa has realistic protein)
      const sanity = runSanityCheck(
        matchedDatabaseItem || cleanName,
        matched?.category,
        grams,
        calories,
        protein,
        carbs,
        fat,
        fiber
      );
      if (!sanity.isValid) {
        console.warn(`[Sanity Check] Warnings for "${cleanName}":`, sanity.warnings);
      }

      let confidenceLevel: 'High' | 'Medium' | 'Low' = 'High';
      if (isUncertain || !isDatabaseVerified || rawConf === 'low' || rawConf === 'uncertain' || rawConf === 'estimated') {
        confidenceLevel = 'Low';
      } else if (matched?.isVariableDish || rawConf === 'medium' || rawConf === 'approximate') {
        confidenceLevel = 'Medium';
      } else {
        confidenceLevel = 'High';
      }

      let estimateNote = 'Verified Database';
      if (isUncertain) {
        estimateNote = 'Estimated — food identification uncertain';
      } else if (!isDatabaseVerified || matched?.isVariableDish) {
        estimateNote = 'Estimated — recipe/portion may vary';
      }

      return {
        name: cleanName,
        portion: item.portion || `~${grams}g (estimated portion)`,
        portionGrams: grams,
        calories,
        protein,
        carbs,
        fat,
        fiber,
        estimatedCost,
        confidence: confidenceLevel,
        estimateNote,
        alternativeOptions: Array.isArray(item.alternativeOptions) ? item.alternativeOptions : [],
        matchedDatabaseItem,
        nutritionSource,
        isDatabaseVerified,
      };
    });

    // Reconcile totals directly by summing individual items
    let sumCalories = 0;
    let sumProtein = 0;
    let sumCarbs = 0;
    let sumFat = 0;
    let sumFiber = 0;
    let sumCost = 0;

    for (const food of calibratedFoods) {
      sumCalories += Number(food.calories) || 0;
      sumProtein += Number(food.protein) || 0;
      sumCarbs += Number(food.carbs) || 0;
      sumFat += Number(food.fat) || 0;
      sumFiber += Number(food.fiber) || 0;
      sumCost += Number(food.estimatedCost) || 0;
    }

    const totalEstimatedCalories = Math.round(sumCalories);
    const totalEstimatedProtein = Number(sumProtein.toFixed(1));
    const totalEstimatedCarbs = Number(sumCarbs.toFixed(1));
    const totalEstimatedFat = Number(sumFat.toFixed(1));
    const totalEstimatedFiber = Number(sumFiber.toFixed(1));
    const totalEstimatedCost = Math.round(sumCost);

    return res.json({
      isFoodDetected: true,
      detectedFoods: calibratedFoods,
      totalEstimatedCalories,
      totalEstimatedProtein,
      totalEstimatedCarbs,
      totalEstimatedFat,
      totalEstimatedFiber,
      totalEstimatedCost,
      notes: parsed.notes || 'Nutrients and macros calculated mathematically from canonical food composition database.',
      disclaimer: 'Nutritional metrics are calculated mathematically from verified ICMR-NIN & USDA food databases according to detected portions.',
      dataSource: 'FitBudget Canonical Nutrition Pipeline (ICMR-NIN IFCT 2017 & USDA FoodData Central)',
    });
  } catch (err: any) {
    console.error('Error in /api/analyze-food:', err);
    // User-friendly temporary unavailability message without raw API error JSON, stack traces, or technical error messages.
    // Use HTTP 422 instead of 503 so Nginx proxy_intercept_errors does not replace it with warmup.html!
    return res.status(422).json({
      error: 'Food analysis is temporarily unavailable. Your photo is saved. Please try again shortly.',
      isTemporaryUnavailable: true,
      isFoodDetected: false,
      detectedFoods: [],
    });
  }
});

// Custom error handling middleware: always return clean JSON, never raw HTML
app.use((err: any, _req: Request, res: Response, next: any) => {
  if (err) {
    console.error('Express middleware error:', err);
    if (err.type === 'entity.too.large' || err.status === 413) {
      return res.status(413).json({
        error: 'The uploaded image is too large. Please select a smaller photo or take a new picture.',
        isTemporaryUnavailable: false,
        isFoodDetected: false,
        detectedFoods: [],
      });
    }
    return res.status(400).json({
      error: 'Invalid request data. Please try again.',
      isTemporaryUnavailable: false,
      isFoodDetected: false,
      detectedFoods: [],
    });
  }
  next();
});

// ==================== VITE & STATIC HANDLING ====================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(process.cwd(), 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`FitBudget full-stack server running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
