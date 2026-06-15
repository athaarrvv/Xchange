const express = require('express');
const multer = require('multer');
const fetch = require('node-fetch');
const fs = require('fs');

require('dotenv').config();
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('./server/models/User');
const Phone = require('./server/models/Phone');
const Appeal = require('./server/models/Appeal');
const { sendAppealUpdate, sendAdminAlert } = require('./server/services/email');
const { uploadToCloudinary, deleteFromCloudinary } = require('./server/services/storage');
const adminMiddleware = require('./server/middleware/adminMiddleware');

const path = require('path');
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dist')));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

const PORT = process.env.PORT || 3000;

// Request Logger
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// Network Health Check
app.get('/health', (req, res) => res.send('OK'));

// ==========================
// MONGODB CONNECTION
// ==========================
mongoose
  .connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 6000, // Fail fast after 6s instead of hanging for 30s
    socketTimeoutMS: 45000,
  })
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    console.warn('⚠️ Warning: Database connection failed. Express server remains alive for local network previews, but DB calls will fail until connection succeeds.');
    // Removed process.exit(1) to prevent the entire local backend from dying on connection timeouts
  });

// ==========================
// AUTH MIDDLEWARE
// ==========================
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid token' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.userId;
    req.userEmail = payload.email;  // needed for admin check
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ==========================
// AUTH ROUTES
// ==========================

// REGISTER
app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required' });
  
  // Instant Offline Mock Mode if MongoDB timed out
  if (mongoose.connection.readyState !== 1) {
    console.warn('⚠️ MongoDB disconnected: Using Instant Offline Mock Mode for Register');
    const token = jwt.sign({ userId: 'mock_user_id_12345', email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({ token, email });
  }

  try {
    const existing = await User.findOne({ email });
    if (existing)
      return res.status(409).json({ error: 'An account with this email already exists' });

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = await User.create({ email, passwordHash });

    const token = jwt.sign(
      { userId: newUser._id, email: newUser.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.status(201).json({ token, email: newUser.email });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: err.message });
  }
});

// LOGIN
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required' });
  
  // Instant Offline Mock Mode if MongoDB timed out
  if (mongoose.connection.readyState !== 1) {
    console.warn('⚠️ MongoDB disconnected: Using Instant Offline Mock Mode for Login');
    const token = jwt.sign({ userId: 'mock_user_id_12345', email }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, email });
  }

  try {
    const user = await User.findOne({ email });
    if (!user)
      return res.status(401).json({ error: 'Invalid email or password' });

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match)
      return res.status(401).json({ error: 'Invalid email or password' });

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token, email: user.email });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET current user info (protected)
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.json({ email: req.userEmail || 'user@xchange.com', createdAt: new Date() });
  }
  try {
    const user = await User.findById(req.userId).select('email displayName phone city createdAt');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ email: user.email, displayName: user.displayName, phone: user.phone, city: user.city, createdAt: user.createdAt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE user profile (protected)
app.put('/api/auth/profile', authMiddleware, async (req, res) => {
  try {
    const { displayName, phone, city } = req.body;
    const user = await User.findByIdAndUpdate(
      req.userId,
      { displayName: displayName || '', phone: phone || '', city: city || '' },
      { new: true }
    ).select('email displayName phone city createdAt');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CHANGE PASSWORD (protected)
app.put('/api/auth/password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords required' });
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) return res.status(401).json({ error: 'Current password is incorrect' });
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// No phone data list needed — AI guesses freely

// ==========================
// HELPERS
// ==========================

function toNumberOrNull(v) {

  const n =
    typeof v === 'string'
      ? Number(v)
      : v;

  return Number.isFinite(n)
    ? n
    : null;
}

function normalizeBool(v) {

  if (
    v === true ||
    v === 'true' ||
    v === 'TRUE' ||
    v === 1 ||
    v === '1'
  ) return true;

  if (
    v === false ||
    v === 'false' ||
    v === 'FALSE' ||
    v === 0 ||
    v === '0'
  ) return false;

  return null;
}

function normalizeCondition(v, kind) {

  if (typeof v !== 'string')
    return null;

  const x =
    v.trim().toLowerCase();

  if (kind === 'screen') {

    const map = {
      'original': 'Original',
      'replaced-authorized': 'Replaced-Authorized',
      'replaced local': 'Replaced-Local',
      'replaced-local': 'Replaced-Local',
      'broken': 'Broken'
    };

    return map[x] || null;
  }

  const map = {
    'no damage': 'No Damage',
    'minor scratches': 'Minor Scratches',
    'dents': 'Dents',
    'panel broken/missing': 'Panel Broken/Missing'
  };

  return map[x] || null;
}

// Models known to be US/Europe-only — never sold in India
// Server-side safety net: even if AI ignores prompt, these get filtered out
const BANNED_INDIA_MODELS = [
  /oneplus\s+n\d/i,          // OnePlus N10, N20, N30, N100, N200, N300 etc.
  /oneplus\s+nord\s+n/i,     // OnePlus Nord N series
  /moto\s+g\s+stylus/i,      // US only
];

function isModelBannedForIndia(name) {
  return BANNED_INDIA_MODELS.some(pattern => pattern.test(name));
}

function normalizePossibleModels(input) {

  if (!Array.isArray(input))
    return [];

  return input
    .map(item => {

      if (typeof item === 'string') {
        return {
          name: item,
          confidence: null
        };
      }

      return {
        name: item.name || '',
        confidence:
          Number.isFinite(item.confidence)
            ? item.confidence
            : null
      };
    })
    .filter(x => x.name && !isModelBannedForIndia(x.name))
    .slice(0, 10);
}

// ==========================
// GEMINI API CONFIG
// ==========================

// Single reliable model — gemini-1.5-flash
// (gemini-2.0-flash quota exceeded on free tier)
const GEMINI_MODELS = [
  'gemini-2.5-flash'
];

// Newer gemini-2.x models live on v1beta
// Older gemini-1.x models live on the stable v1 endpoint
function geminiUrl(model) {
  const version = 'v1beta';
  return `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent`;
}

// ==========================
// CALL GEMINI
// ==========================

async function callGemini(prompt, imageBuffers, modelName) {

  const parts = [
    { text: prompt }
  ];

  // Add each image as inline_data
  for (const img of imageBuffers) {
    parts.push({
      inline_data: {
        mime_type: img.mimetype,
        data: img.buffer.toString('base64')
      }
    });
  }

  const response =
    await fetch(
      `${geminiUrl(modelName)}?key=${process.env.GOOGLE_API_KEY}`,
      {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json'
        },

        body: JSON.stringify({
          contents: [
            {
              parts: parts
            }
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 8192,
            responseMimeType: 'application/json'
          }
        })
      }
    );

  const data =
    await response.json();

  console.log(
    `🧠 ${modelName} RAW:`,
    JSON.stringify(data, null, 2).slice(0, 500)
  );

  if (data.error) {
    throw new Error(
      `${modelName}: ` +
      (data.error.message || 'Gemini API failed')
    );
  }

  // gemini-2.5-flash is a thinking model: it emits a 'thought' part BEFORE the
  // actual text part. Scan ALL parts to find the one that contains real text.
  const allParts = data.candidates?.[0]?.content?.parts || [];
  let text = '';
  for (const p of allParts) {
    if (p.text && !p.thought) {
      text = p.text;
      break;
    }
  }
  // Fallback: grab any text part if the above didn't match
  if (!text) {
    text = allParts.find(p => p.text)?.text || '{}';
  }

  // Strip markdown fences (safety net even with responseMimeType set)
  text = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

  console.log(`📄 ${modelName} TEXT:`, text.slice(0, 300));

  // Extract JSON object
  const jsonMatch = text.match(/\{[\s\S]*/);
  if (!jsonMatch) throw new Error(`No JSON found in ${modelName} response`);

  const raw = jsonMatch[0];

  // Try direct parse first
  try { return JSON.parse(raw); } catch {}

  // Recovery: response was truncated (mid-string or mid-array).
  // Walk backwards from every '}' and try parsing — handles all truncation cases.
  console.warn(`⚠️ ${modelName} truncated, attempting recovery...`);

  for (let i = raw.length - 1; i >= 0; i--) {
    if (raw[i] !== '}') continue;
    try {
      const result = JSON.parse(raw.slice(0, i + 1));
      console.warn(`⚠️ ${modelName} recovered at position ${i}/${raw.length}`);
      return result;
    } catch { /* keep walking */ }
  }

  throw new Error(`${modelName} returned unparseable JSON`);
}

// ==========================
// VOTING / MERGE LOGIC
// ==========================

// Merge possible_models from multiple AI responses
// using confidence-weighted voting.
// Models with same name (case-insensitive) get their
// confidences averaged and vote count tallied.
// Final ranking: higher votes first, then higher avg confidence.
function mergeModelResults(results) {

  // results = array of { possible_models: [...], modelName }
  const map = new Map(); // key: normalized name

  for (const { possible_models, modelName } of results) {

    for (const m of (possible_models || [])) {

      const key = (m.name || '').toLowerCase().trim();
      if (!key) continue;

      if (!map.has(key)) {
        map.set(key, {
          name: m.name,
          totalConfidence: 0,
          votes: 0,
          sources: []
        });
      }

      const entry = map.get(key);
      entry.votes += 1;
      entry.totalConfidence += (m.confidence || 0);
      entry.sources.push(modelName);
    }
  }

  const merged = [...map.values()].map(e => ({
    name: e.name,
    confidence: Math.round(e.totalConfidence / e.votes),
    votes: e.votes,
    sources: e.sources
  }));

  // Sort: most votes first, then highest confidence
  merged.sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes;
    return b.confidence - a.confidence;
  });

  return merged.slice(0, 10);
}

// ==========================
// API
// ==========================

app.post(
  '/api/analyze-phone',

  upload.array('images', 6),

  async (req, res) => {

    console.log(
      `📸 Processing ${req.files?.length || 0} images...`
    );

    try {

      const files = req.files;

      if (!files || files.length === 0) {

        return res.status(400).json({
          error: 'No images uploaded'
        });
      }

      if (!process.env.GOOGLE_API_KEY) {

        return res.status(500).json({
          error: 'GOOGLE_API_KEY not set'
        });
      }

      // ==========================
      // PROMPT      
      const prompt = `
You are an elite smartphone forensics expert and identification system.
Your task is to analyze multiple images of the SAME phone and determine the EXACT model with maximum accuracy. Do NOT make random guesses. You must use deductive reasoning.

== FORENSIC IDENTIFICATION PROCESS (STEP-BY-STEP) ==
1. Brand Identification: Look for logos, text, or brand-specific design language (e.g., Samsung's floating lenses, OnePlus's circular/off-center islands, Vivo's Aura Light, POCO's large black camera visors).
2. Era & Generation: Is the design modern (flat edges, large sensors) or older (curved edges, small waterdrop notch)?
3. Camera Module Analysis:
   - Count the EXACT number of camera lenses. Do not confuse sensors/flash with lenses.
   - Look at the shape of the module (circle, rectangle, traffic light, pill, square).
   - Check the flash placement (inside the island, outside, dual-tone).
   - Read any micro-text on the camera bump (e.g., "Matrix AI Camera", "OIS", "50MP", "Hasselblad", "Zeiss").
4. Display & Frame: Look at the selfie camera (punch-hole center/left, notch). Look at the frame (curved vs flat). Is there a side-mounted fingerprint scanner or an in-display one?
5. Deduction & Elimination: If it looks like a Redmi Note 12 Pro but has a different flash position, it might be a POCO X5 Pro. Compare similar models and eliminate the wrong ones.

== INDIA MARKET — STRICT RULES ==
- Suggest between 5 and 10 models. ALL models MUST be officially launched and sold in India.
- MINIMUM 5 models always. You may suggest up to 10 if the design is ambiguous and multiple models genuinely match.
- Do NOT pad with irrelevant models just to reach 10. Only add extras where real confusion exists.
- CRITICAL: You MUST consider models launched up to mid-2026. The phone in the image is very likely a recent 2024-2026 model.
- Prioritize the LATEST generation first:
  OnePlus: Nord CE 5 (2025), Nord CE 4 (2024), Nord 4 (2024), Nord CE 4 Lite (2024), 13R (2025), 13 (2025)
  Samsung: Galaxy A36 (2025), A56 (2025), A16 (2024), A35 (2024), A55 (2024), M35 (2024), F55 (2024)
  Xiaomi: Redmi Note 14 Pro+ (2025), Note 14 Pro (2024), Note 14 (2024), POCO X7 Pro (2025), X7 (2025), M7 Pro (2024)
  Realme: GT 7 Pro (2025), GT 6 (2024), 13 Pro+ (2024), 13 Pro (2024), Narzo 70 Pro (2024), P1 Pro (2024)
  Vivo: V50 (2025), V40 (2024), V40 Pro (2024), T3 Pro (2024), T3x (2024), iQOO Z9s Pro (2025), Z9 (2024), Neo9 Pro (2024)
  OPPO: Reno 13 Pro (2025), Reno 13 (2024), Reno 12 Pro (2024), F27 Pro (2024)
  Google: Pixel 9 (2024), Pixel 9 Pro (2024), Pixel 8a (2024)
- Only fall back to older (2022-2023) models if design clearly eliminates all newer ones.
- NEVER guess a flagship if bezels look mid-range. NEVER guess mid-range if bezels look thin/premium.

== ❌ BANNED MODELS — NEVER SUGGEST THESE ==
The following models are strictly US/Europe exclusive or never launched in India. If you think it's one of these, you are wrong. Find the Indian equivalent.
- OnePlus N-Series: N10, N100, N200, N20, N20 SE, N300, N30. (Replace with Nord CE series).
- Motorola Edge US variants, Moto G Stylus.
- Samsung Galaxy S FE US variants.

== CONDITION ==
- Screen: Original / Replaced-Authorized / Replaced-Local / Broken
- Body: No Damage / Minor Scratches / Dents / Panel Broken/Missing
- Check functionality of: Back camera, front camera, charging port, speaker, touch, volume buttons, power button.

== OUTPUT SCHEMA ==
Return ONLY perfectly valid JSON matching this exact schema.
{
  "brand_guess": "string",
  "possible_models": [
    {
      "name": "string", 
      "confidence": 100
    },
    ... minimum 5 items, up to 10 if genuinely ambiguous
  ],
  "storage_gb": number|null,
  "ram_gb": number|null,
  "screen_condition": "Original"|"Replaced-Authorized"|"Replaced-Local"|"Broken",
  "body_condition": "No Damage"|"Minor Scratches"|"Dents"|"Panel Broken/Missing",
  "back_camera_working": boolean,
  "front_camera_working": boolean,
  "charging_port_working": boolean,
  "speaker_working": boolean,
  "touch_working": boolean,
  "volume_buttons_working": boolean,
  "power_button_working": boolean
}
`;

      // ==========================
      // CALL BOTH MODELS IN PARALLEL
      // ==========================

      console.log(
        `🚀 Calling ${GEMINI_MODELS.join(' + ')} in parallel...`
      );

      const settledResults =
        await Promise.allSettled(
          GEMINI_MODELS.map(m => callGemini(prompt, files, m))
        );

      // Collect successful results
      const successfulResults = [];

      for (let i = 0; i < GEMINI_MODELS.length; i++) {
        const settled = settledResults[i];
        if (settled.status === 'fulfilled') {
          successfulResults.push({
            ...settled.value,
            modelName: GEMINI_MODELS[i]
          });
          console.log(`✅ ${GEMINI_MODELS[i]} responded OK`);
        } else {
          console.warn(`⚠️ ${GEMINI_MODELS[i]} failed:`, settled.reason?.message);
        }
      }

      if (successfulResults.length === 0) {
        throw new Error('AI analysis failed. Please try again.');
      }

      // Use first successful result as base for non-model fields
      const result = successfulResults[0];

      // Merge model suggestions from all successful results
      const mergedModels = mergeModelResults(
        successfulResults.map(r => ({
          possible_models: normalizePossibleModels(r.possible_models),
          modelName: r.modelName
        }))
      );

      // ==========================
      // NORMALIZE RESULT
      // ==========================

      const safeResult = {

        brand_guess:
          typeof result.brand_guess === 'string'
            ? result.brand_guess
            : null,

        possible_models: mergedModels,

        storage_gb:
          toNumberOrNull(
            result.storage_gb
          ),

        ram_gb:
          toNumberOrNull(
            result.ram_gb
          ),

        screen_condition:
          normalizeCondition(
            result.screen_condition,
            'screen'
          ),

        body_condition:
          normalizeCondition(
            result.body_condition,
            'body'
          ),

        back_camera_working:
          normalizeBool(
            result.back_camera_working
          ),

        front_camera_working:
          normalizeBool(
            result.front_camera_working
          ),

        charging_port_working:
          normalizeBool(
            result.charging_port_working
          ),

        speaker_working:
          normalizeBool(
            result.speaker_working
          ),

        touch_working:
          normalizeBool(
            result.touch_working
          ),

        volume_buttons_working:
          normalizeBool(
            result.volume_buttons_working
          ),

        power_button_working:
          normalizeBool(
            result.power_button_working
          )
      };

      console.log(
        '✅ FINAL RESULT:',
        JSON.stringify(safeResult, null, 2)
      );

      res.json(safeResult);

    } catch (err) {

      console.error(
        '❌ Error:',
        err
      );

      res.status(500).json({
        error: err.message
      });
    }
  }
);

// ==========================
// PHOTO UPLOAD
// ==========================
app.post('/api/upload/photos', authMiddleware, (req, res, next) => {
  // Use any() so multer accepts both 'photos' and 'images' field names
  upload.any()(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err.message);
      return res.status(400).json({ error: 'File upload error: ' + err.message });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.files || req.files.length === 0)
      return res.status(400).json({ error: 'No photos uploaded' });
    // Upload one-by-one — parallel uploads cause Cloudinary 499 timeouts
    const urls = [];
    for (const f of req.files) {
      const url = await uploadToCloudinary(f.buffer, 'xchange');
      urls.push(url);
    }
    res.json({ urls });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// LISTINGS
// ==========================

// Create listing
app.post('/api/listings', authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    console.warn('⚠️ MongoDB disconnected: Mocking Listing Creation');
    return res.status(201).json({ 
      phone: { ...req.body, _id: 'mock_' + Date.now(), createdAt: new Date() }, 
      needsApproval: false 
    });
  }
  try {
    const user = await User.findById(req.userId).select('email');
    const body = req.body;
    const requestedPrice = Number(body.requestedPrice);
    const aiMax = Number(body.aiRangeMax);
    const needsApproval = requestedPrice > aiMax;

    const phone = await Phone.create({
      userId: req.userId,
      sellerEmail: user.email,
      brand: body.brand,
      model: body.model,
      storage: body.storage,
      ram: body.ram,
      condition: body.condition,
      screenCondition: body.screenCondition,
      bodyCondition: body.bodyCondition,
      batteryHealth: body.batteryHealth,
      age: body.age,
      originalBox: body.originalBox,
      charger: body.charger,
      earphones: body.earphones,
      backCamera: body.backCamera,
      frontCamera: body.frontCamera,
      chargingPort: body.chargingPort,
      speaker: body.speaker,
      calls: body.calls,
      touch: body.touch,
      volBtn: body.volBtn,
      pwrBtn: body.pwrBtn,
      warranty: body.warranty,
      gstBill: body.gstBill,
      photos: body.photos || [],
      verifiedByPhoto: (body.photos && body.photos.length > 0),
      aiPredictedPrice: body.aiPredictedPrice,
      aiRangeMin: body.aiRangeMin,
      aiRangeMax: body.aiRangeMax,
      requestedPrice,
      listedPrice: needsApproval ? body.aiPredictedPrice : requestedPrice,
      status: needsApproval ? 'pending_approval' : 'active',
      description: body.description,
    });

    if (needsApproval) {
      await Appeal.create({
        phoneId: phone._id,
        userId: req.userId,
        userEmail: user.email,
        role: 'seller',
        currentPrice: body.aiPredictedPrice,
        requestedPrice,
        reason: body.appealReason || '',
      });
      sendAdminAlert('seller', {
        phoneName: `${body.brand} ${body.model}`,
        userEmail: user.email,
        requestedPrice,
        currentPrice: body.aiPredictedPrice,
      }).catch(console.error);
    }

    res.status(201).json({ phone, needsApproval });
  } catch (err) {
    console.error('Create listing error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get all active listings
app.get('/api/listings', async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.json([]);
  }
  try {
    const listings = await Phone.find({ status: 'active' })
      .sort({ createdAt: -1 })
      .select('-__v');
    
    // Check if user is logged in (optional auth)
    const token = req.headers.authorization?.split(' ')[1];
    let userId = null;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.userId;
      } catch (e) {}
    }

    if (userId) {
      // Find all approved or countered buyer appeals for this user (only relevant fields)
      const userAppeals = await Appeal.find({ 
        userId, 
        role: 'buyer', 
        status: { $in: ['approved', 'counter'] } 
      })
        .select('phoneId finalPrice requestedPrice')
        .lean();
      
      const appealMap = new Map();
      userAppeals.forEach(a => { 
        appealMap.set(a.phoneId.toString(), a.finalPrice || a.requestedPrice); 
      });

      if (appealMap.size > 0) {
        const modifiedListings = listings.map(l => {
          const raw = l.toObject();
          const pId = raw._id.toString();
          if (appealMap.has(pId)) {
            raw.isApprovedOffer = true;
            raw.listedPrice = appealMap.get(pId);
          }
          return raw;
        });
        return res.json(modifiedListings);
      }
    }

    res.json(listings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get current user's own listings (all statuses)
app.get('/api/listings/mine', authMiddleware, async (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json([]);
  try {
    const listings = await Phone.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete own listing (user deletes from profile)
app.delete('/api/listings/:id', authMiddleware, async (req, res) => {
  try {
    const phone = await Phone.findById(req.params.id);
    if (!phone) return res.status(404).json({ error: 'Listing not found' });
    if (phone.userId.toString() !== req.userId) return res.status(403).json({ error: 'Not authorized' });

    // Delete photos from Cloudinary
    if (phone.photos && phone.photos.length > 0) {
      await Promise.allSettled(phone.photos.map(url => deleteFromCloudinary(url)));
    }
    // Delete associated appeals
    await Appeal.deleteMany({ phoneId: phone._id });
    await Phone.findByIdAndDelete(req.params.id);

    console.log(`[USER] Deleted own listing ${req.params.id} (${phone.brand} ${phone.model})`);
    res.json({ message: 'Listing deleted successfully' });
  } catch (err) {
    console.error('User delete listing error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get seller's pending appeal notifications (admin decisions waiting for seller response)
app.get('/api/appeals/notifications', authMiddleware, async (req, res) => {
  try {
    const appeals = await Appeal.find({
      userId: req.userId,
      role: 'seller',
      status: { $in: ['approved', 'rejected', 'counter'] },
      sellerResponse: 'pending',
    }).populate('phoneId').sort({ updatedAt: -1 });
    res.json(appeals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Seller responds to admin decision (accept listing or reject)
app.post('/api/appeals/:id/respond', authMiddleware, async (req, res) => {
  try {
    const { response } = req.body; // 'accepted' | 'rejected'
    const appeal = await Appeal.findById(req.params.id).populate('phoneId');
    if (!appeal) return res.status(404).json({ error: 'Appeal not found' });
    if (appeal.userId.toString() !== req.userId) return res.status(403).json({ error: 'Not authorized' });

    const phone = appeal.phoneId;

    if (response === 'accepted') {
      // Seller accepts the admin's price — list the product
      appeal.sellerResponse = 'accepted';
      const priceToUse = appeal.finalPrice || appeal.currentPrice;
      phone.listedPrice = priceToUse;
      phone.status = 'active';
      await phone.save();
      await appeal.save();
      console.log(`[SELLER] Accepted admin price for ${phone.brand} ${phone.model}: ₹${priceToUse}`);
      return res.json({ message: 'Product listed successfully', phone });
    } else if (response === 'rejected') {
      appeal.sellerResponse = 'rejected';
      await appeal.save();

      if (appeal.appealRound < 2) {
        // Can re-appeal once
        phone.status = 'pending_approval';
        await phone.save();
        return res.json({ message: 'You can submit a re-appeal', canReAppeal: true });
      } else {
        // Max appeals used — must contact team directly
        phone.status = 'inquiry_pending';
        await phone.save();
        return res.json({ message: 'Maximum appeals used. Please contact team directly.', canReAppeal: false, mustInquiry: true });
      }
    }

    res.status(400).json({ error: 'Invalid response' });
  } catch (err) {
    console.error('Seller response error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Seller re-appeal (round 2)
app.post('/api/appeals/:id/reappeal', authMiddleware, async (req, res) => {
  try {
    const { requestedPrice, reason } = req.body;
    const oldAppeal = await Appeal.findById(req.params.id).populate('phoneId');
    if (!oldAppeal) return res.status(404).json({ error: 'Appeal not found' });
    if (oldAppeal.userId.toString() !== req.userId) return res.status(403).json({ error: 'Not authorized' });
    if (oldAppeal.appealRound >= 2) return res.status(400).json({ error: 'Maximum re-appeals reached' });

    const phone = oldAppeal.phoneId;

    // Create new appeal as round 2
    const newAppeal = await Appeal.create({
      phoneId: phone._id,
      userId: req.userId,
      userEmail: oldAppeal.userEmail,
      role: 'seller',
      currentPrice: oldAppeal.finalPrice || phone.aiPredictedPrice,
      requestedPrice: Number(requestedPrice),
      reason: reason || '',
      appealRound: 2,
    });

    phone.status = 'pending_approval';
    await phone.save();

    sendAdminAlert('seller', {
      phoneName: `${phone.brand} ${phone.model}`,
      userEmail: oldAppeal.userEmail,
      requestedPrice: Number(requestedPrice),
      currentPrice: oldAppeal.finalPrice || phone.aiPredictedPrice,
    }).catch(console.error);

    console.log(`[SELLER] Re-appeal (round 2) for ${phone.brand} ${phone.model}`);
    res.status(201).json({ appeal: newAppeal });
  } catch (err) {
    console.error('Re-appeal error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Seller inquiry form (when max appeals used)
app.post('/api/appeals/:id/inquiry', authMiddleware, async (req, res) => {
  try {
    const { message } = req.body;
    const appeal = await Appeal.findById(req.params.id).populate('phoneId');
    if (!appeal) return res.status(404).json({ error: 'Appeal not found' });
    if (appeal.userId.toString() !== req.userId) return res.status(403).json({ error: 'Not authorized' });

    appeal.inquiryMessage = message;
    appeal.inquiryStatus = 'submitted';
    await appeal.save();

    const phone = appeal.phoneId;
    phone.status = 'inquiry_pending';
    await phone.save();

    // Alert admin about inquiry
    sendAdminAlert('seller', {
      phoneName: `${phone.brand} ${phone.model}`,
      userEmail: appeal.userEmail,
      requestedPrice: appeal.requestedPrice,
      currentPrice: appeal.finalPrice || phone.aiPredictedPrice,
    }).catch(console.error);

    console.log(`[SELLER] Inquiry submitted for ${phone.brand} ${phone.model}`);
    res.json({ message: 'Inquiry submitted. Team will contact you.' });
  } catch (err) {
    console.error('Inquiry error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// APPEALS
// ==========================

// Submit buyer appeal
app.post('/api/appeals', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('email');
    const { phoneId, requestedPrice, reason } = req.body;

    const phone = await Phone.findById(phoneId);
    if (!phone) return res.status(404).json({ error: 'Listing not found' });

    const appeal = await Appeal.create({
      phoneId,
      userId: req.userId,
      userEmail: user.email,
      role: 'buyer',
      currentPrice: phone.listedPrice,
      requestedPrice: Number(requestedPrice),
      reason: reason || '',
    });

    sendAdminAlert('buyer', {
      phoneName: `${phone.brand} ${phone.model}`,
      userEmail: user.email,
      requestedPrice,
      currentPrice: phone.listedPrice,
    }).catch(console.error);

    res.status(201).json({ appeal });
  } catch (err) {
    console.error('Buyer appeal error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================
// ADMIN ROUTES
// ==========================

// Get all pending appeals
app.get('/api/admin/appeals', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const appeals = await Appeal.find({ status: 'pending' })
      .populate('phoneId')
      .sort({ createdAt: -1 });
    res.json(appeals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Approve, reject, or counter an appeal
app.patch('/api/admin/appeals/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { decision, adminNote, finalPrice } = req.body; // decision: 'approved' | 'rejected' | 'counter'
    const appeal = await Appeal.findById(req.params.id).populate('phoneId');
    if (!appeal) return res.status(404).json({ error: 'Appeal not found' });

    appeal.status = decision;
    appeal.adminNote = adminNote || '';
    appeal.finalPrice = Number(finalPrice) || appeal.requestedPrice;
    appeal.sellerResponse = (appeal.role === 'seller') ? 'pending' : undefined;
    await appeal.save();

    const phone = appeal.phoneId;
    const phoneName = `${phone.brand} ${phone.model}`;

    if (appeal.role === 'seller') {
      // For seller appeals: DON'T auto-list. Wait for seller confirmation.
      phone.status = 'pending_seller_confirmation';
      await phone.save();
      console.log(`[ADMIN] Seller appeal ${decision} for ${phoneName}. Awaiting seller confirmation.`);
    } else {
      // Buyer appeal logic: if approved or countered, the finalPrice becomes the user's special price
      if (decision === 'approved' || decision === 'counter') {
        appeal.finalPrice = Number(finalPrice) || appeal.requestedPrice;
        await appeal.save();
        console.log(`[ADMIN] USER-SPECIFIC price set for ${appeal.userEmail} (${decision}): ${appeal.finalPrice}`);
      }
    }

    // Send email to user
    sendAppealUpdate(appeal.userEmail, decision, appeal.role, {
      phoneName,
      requestedPrice: appeal.requestedPrice,
      listedPrice: phone.listedPrice,
      adminNote,
    }).catch(console.error);

    res.json({ message: `Appeal ${decision}`, phone });
  } catch (err) {
    console.error('Admin decision error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Admin — get all listings overview
app.get('/api/admin/listings', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const listings = await Phone.find().sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin — delete a listing and its Cloudinary photos
app.delete('/api/admin/listings/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const phone = await Phone.findById(req.params.id);
    if (!phone) return res.status(404).json({ error: 'Listing not found' });

    // Delete all photos from Cloudinary in parallel (ignore individual failures)
    if (phone.photos && phone.photos.length > 0) {
      const results = await Promise.allSettled(
        phone.photos.map(url => deleteFromCloudinary(url))
      );
      results.forEach((r, i) => {
        if (r.status === 'rejected') {
          console.warn(`⚠️ Failed to delete Cloudinary photo ${i + 1}:`, r.reason?.message);
        } else {
          console.log(`🗑️ Deleted Cloudinary photo ${i + 1}:`, r.value?.result);
        }
      });
    }

    // Delete associated appeals
    await Appeal.deleteMany({ phoneId: phone._id });

    // Delete the listing from DB
    await Phone.findByIdAndDelete(req.params.id);

    console.log(`[ADMIN] Deleted listing ${req.params.id} (${phone.brand} ${phone.model}) by ${req.userEmail}`);
    res.json({ message: 'Listing and photos deleted successfully' });
  } catch (err) {
    console.error('Admin delete listing error:', err);
    res.status(500).json({ error: err.message });
  }
});

// SPA CATCH-ALL
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  if (err.name === 'MulterError') return res.status(400).json({ error: 'Upload error: ' + err.message });
  res.status(500).json({ error: err.message || 'Server error' });
});

if (require.main === module) {
  const server = app.listen(
    PORT,
    '0.0.0.0',
    () => {
      console.log(`🚀 SERVER RUNNING ON PORT: ${PORT}`);
      console.log(`✨ If MongoDB fails, Offline Mock Mode will activate automatically.`);
    }
  );
  server.timeout = 0;
}

module.exports = app;