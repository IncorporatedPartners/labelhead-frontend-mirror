#!/usr/bin/env tsx
/**
 * detect-focal-points.ts
 *
 * Deterministic per-artist face-detection focal-point pipeline.
 *
 * For each artist's hero image:
 *   1. Fetches the image (from Supabase spotify_image_url)
 *   2. Runs SSD MobileNet v1 face detection via @vladmandic/face-api
 *   3. Computes focal point = face centroid as CSS object-position (x% y%)
 *   4. Flags no-face artists (image source must be replaced, crop can't fix them)
 *
 * SETUP (one-time):
 *   npm install --save-dev @vladmandic/face-api canvas
 *
 *   Windows: canvas requires native build tools.
 *   If you have VS Build Tools: it usually works automatically.
 *   If not: npm install --global --production windows-build-tools  (run as admin)
 *
 * MODELS (auto-downloaded on first run, ~6MB, saved to scripts/face-models/):
 *   ssd_mobilenetv1 — fast, sufficient for face bounding box detection
 *
 * RUN:
 *   tsx scripts/detect-focal-points.ts              # all artists in DB
 *   tsx scripts/detect-focal-points.ts --limit=20   # first N (smoke test)
 *   tsx scripts/detect-focal-points.ts --artist=drake
 *
 * OUTPUTS:
 *   scripts/output/focal-points-review.csv      ← founder review table
 *   scripts/output/focal-points-proposed.ts     ← copy → src/data/focalPoints.ts after review
 *
 * AFTER FOUNDER REVIEW:
 *   cp scripts/output/focal-points-proposed.ts src/data/focalPoints.ts
 *   git diff src/data/focalPoints.ts  ← inspect the diff before committing
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';

// ── Paths ──────────────────────────────────────────────────────────────────────

// Models ship with the package — no download needed
const MODELS_DIR = path.resolve('node_modules/@vladmandic/face-api/model');
const OUTPUT_DIR = path.resolve('scripts/output');

// ── Types ──────────────────────────────────────────────────────────────────────

type FocalResult = {
  slug: string;
  name: string;
  imageUrl: string;
  detected: boolean;
  focalX: number | null;
  focalY: number | null;
  confidence: number | null;
  faceCount: number;
  cssObjectPosition: string | null;
  flag: 'ok' | 'no_face' | 'error';
  note?: string;
};

// ── Helpers ────────────────────────────────────────────────────────────────────

const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');


function fetchImageBuffer(url: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const get = url.startsWith('https') ? https : http;
    const req = get.get(url, res => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        fetchImageBuffer(res.headers.location!).then(resolve).catch(reject);
        return;
      }
      if (res.statusCode !== 200) { reject(new Error(`HTTP ${res.statusCode}`)); return; }
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.setTimeout(15_000, () => { req.destroy(); reject(new Error('timeout')); });
  });
}

// ── Core detection ─────────────────────────────────────────────────────────────

async function detectFocalPoint(
  faceapi: any,
  loadImage: any,
  name: string,
  imageUrl: string | null,
): Promise<FocalResult> {
  const slug = slugify(name);

  if (!imageUrl) {
    return { slug, name, imageUrl: '', detected: false, focalX: null, focalY: null, confidence: null, faceCount: 0, cssObjectPosition: null, flag: 'no_face', note: 'no image URL in DB' };
  }

  let imgBuf: Buffer;
  try {
    imgBuf = await fetchImageBuffer(imageUrl);
  } catch (err: any) {
    return { slug, name, imageUrl, detected: false, focalX: null, focalY: null, confidence: null, faceCount: 0, cssObjectPosition: null, flag: 'error', note: `fetch: ${err.message}` };
  }

  let img: any;
  try {
    img = await loadImage(imgBuf);
  } catch (err: any) {
    return { slug, name, imageUrl, detected: false, focalX: null, focalY: null, confidence: null, faceCount: 0, cssObjectPosition: null, flag: 'error', note: `decode: ${err.message}` };
  }

  let detections: any[];
  try {
    detections = await faceapi.detectAllFaces(img, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.28 }));
  } catch (err: any) {
    return { slug, name, imageUrl, detected: false, focalX: null, focalY: null, confidence: null, faceCount: 0, cssObjectPosition: null, flag: 'error', note: `detect: ${err.message}` };
  }

  if (!detections.length) {
    return { slug, name, imageUrl, detected: false, focalX: null, focalY: null, confidence: null, faceCount: 0, cssObjectPosition: null, flag: 'no_face' };
  }

  // Primary face = largest bounding box area
  const primary = detections.reduce((best: any, d: any) =>
    (d.box.width * d.box.height) > (best.box.width * best.box.height) ? d : best
  );

  // Focal point = center of the primary face bounding box
  const focalX = Math.round((primary.box.x + primary.box.width / 2) / img.width * 100);
  const focalY = Math.round((primary.box.y + primary.box.height / 2) / img.height * 100);

  // Clamp to reasonable range (10%–90%)
  const cx = Math.max(10, Math.min(90, focalX));
  const cy = Math.max(10, Math.min(90, focalY));

  return {
    slug, name, imageUrl,
    detected: true,
    focalX: cx, focalY: cy,
    confidence: Math.round(primary.score * 100) / 100,
    faceCount: detections.length,
    cssObjectPosition: `${cx}% ${cy}%`,
    flag: 'ok',
  };
}

// ── Main ───────────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const limitArg = args.find(a => a.startsWith('--limit='));
  const artistArg = args.find(a => a.startsWith('--artist='));
  const limit = limitArg ? parseInt(limitArg.split('=')[1], 10) : undefined;
  const filterName = artistArg ? artistArg.split('=')[1].replace(/-/g, ' ') : undefined;

  console.log('Face Detection Focal-Point Pipeline');
  console.log('====================================\n');

  // ── 1. Load face-api ───────────────────────────────────────────────────────
  let faceapi: any;
  let loadImage: any;
  try {
    const fa = await import('@vladmandic/face-api');
    faceapi = fa.default ?? fa;
    const canvasMod = await import('canvas');
    const { Canvas, Image, ImageData } = canvasMod;
    faceapi.env.monkeyPatch({ Canvas, Image, ImageData });
    loadImage = canvasMod.loadImage;
    // Models ship with the npm package — load directly, no download
    await faceapi.nets.ssdMobilenetv1.loadFromDisk(MODELS_DIR);
    console.log('Face detection model loaded (SSD MobileNet v1).\n');
  } catch (err: any) {
    console.error('ERROR: Failed to load @vladmandic/face-api or canvas.');
    console.error(err.message);
    console.error('\nFix: npm install --save-dev @vladmandic/face-api canvas');
    process.exit(1);
  }

  // ── 3. Fetch artists from Supabase ─────────────────────────────────────────
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    console.error('ERROR: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set in .env');
    process.exit(1);
  }
  const supabase = createClient(supabaseUrl, supabaseKey);

  let query = supabase
    .from('artists')
    .select('name, spotify_image_url, image_url')
    .order('name');
  if (filterName) query = (query as any).ilike('name', `%${filterName}%`);
  if (limit) query = (query as any).limit(limit);

  const { data: artists, error: dbErr } = await query;
  if (dbErr || !artists) {
    console.error('DB error:', dbErr?.message ?? 'no data');
    process.exit(1);
  }

  const withImage = artists.filter(a => a.spotify_image_url || a.image_url);
  const noImage = artists.filter(a => !a.spotify_image_url && !a.image_url);
  console.log(`Artists: ${artists.length} total, ${withImage.length} have images, ${noImage.length} have no image URL.\n`);

  // ── 4. Detect faces ────────────────────────────────────────────────────────
  const results: FocalResult[] = [];

  // Artists with no image URL — pre-flag as no_face
  for (const a of noImage) {
    results.push({ slug: slugify(a.name), name: a.name, imageUrl: '', detected: false, focalX: null, focalY: null, confidence: null, faceCount: 0, cssObjectPosition: null, flag: 'no_face', note: 'no image URL in DB' });
  }

  // Process artists with images
  for (let i = 0; i < withImage.length; i++) {
    const a = withImage[i];
    const imageUrl = a.spotify_image_url || a.image_url;
    process.stdout.write(`[${i + 1}/${withImage.length}] ${a.name.padEnd(30)} `);

    const result = await detectFocalPoint(faceapi, loadImage, a.name, imageUrl);
    results.push(result);

    if (result.flag === 'ok') {
      console.log(`OK  ${result.cssObjectPosition!.padEnd(12)} conf:${result.confidence} faces:${result.faceCount}`);
    } else if (result.flag === 'no_face') {
      console.log(`NO_FACE  ${result.note ?? ''}`);
    } else {
      console.log(`ERROR  ${result.note ?? ''}`);
    }
  }

  // ── 5. Write outputs ───────────────────────────────────────────────────────
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // Sort: ok first, then no_face, then errors
  results.sort((a, b) => {
    const order = { ok: 0, no_face: 1, error: 2 };
    return order[a.flag] - order[b.flag] || a.name.localeCompare(b.name);
  });

  const detected = results.filter(r => r.flag === 'ok');
  const noFaceList = results.filter(r => r.flag === 'no_face');
  const errorList = results.filter(r => r.flag === 'error');

  // CSV — founder review table
  const csvHeader = 'slug,name,flag,faceCount,confidence,focalX,focalY,cssObjectPosition,note,imageUrl';
  const csvRows = results.map(r => [
    r.slug,
    `"${r.name.replace(/"/g, '""')}"`,
    r.flag,
    r.faceCount,
    r.confidence ?? '',
    r.focalX ?? '',
    r.focalY ?? '',
    r.cssObjectPosition ?? '',
    `"${(r.note ?? '').replace(/"/g, '""')}"`,
    `"${r.imageUrl.replace(/"/g, '""')}"`,
  ].join(','));
  fs.writeFileSync(path.join(OUTPUT_DIR, 'focal-points-review.csv'), [csvHeader, ...csvRows].join('\n'));

  // Proposed TS file — copy to src/data/focalPoints.ts after founder review
  const tsContent = `// AUTO-GENERATED by scripts/detect-focal-points.ts — DO NOT EDIT MANUALLY
// Generated: ${new Date().toISOString()}
// Stats: ${detected.length} detected | ${noFaceList.length} no-face | ${errorList.length} errors
//
// BEFORE APPLYING: review focal-points-review.csv (spot-check focal points look right).
// APPLY: cp scripts/output/focal-points-proposed.ts src/data/focalPoints.ts
//        git diff src/data/focalPoints.ts  ← inspect before committing

// Per-artist hero focal points. Values are CSS object-position (x% y%).
// FE reads this map and falls back to 'center 30%' for artists not listed.
export const FOCAL_POINTS: Record<string, string> = {
${detected.map(r => `  '${r.slug}': '${r.cssObjectPosition}',  // conf ${r.confidence} · ${r.faceCount} face${r.faceCount !== 1 ? 's' : ''} · ${r.name}`).join('\n')}
};

// Artists with NO detectable face in their current hero image.
// These need an IMAGE SOURCE swap — no crop adjustment can fix them.
// Flag them for the founder / image-sourcing decision.
export const NO_FACE_ARTISTS: string[] = [
${noFaceList.map(r => `  '${r.slug}', // ${r.name}${r.note ? ' — ' + r.note : ''}`).join('\n')}
];
`;
  fs.writeFileSync(path.join(OUTPUT_DIR, 'focal-points-proposed.ts'), tsContent);

  // ── 6. Summary ─────────────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════════');
  console.log(`Detected (focal point computed): ${detected.length}`);
  console.log(`No face (image source needed):   ${noFaceList.length}`);
  console.log(`Errors (fetch/decode failed):    ${errorList.length}`);
  console.log('\nOutputs:');
  console.log('  scripts/output/focal-points-review.csv     ← founder review table');
  console.log('  scripts/output/focal-points-proposed.ts    ← copy to src/data/focalPoints.ts after approval');

  if (noFaceList.length) {
    console.log('\nNo-face artists (image source must be replaced):');
    noFaceList.slice(0, 20).forEach(r => console.log(`  • ${r.name} (${r.slug})${r.note ? ' — ' + r.note : ''}`));
    if (noFaceList.length > 20) console.log(`  … and ${noFaceList.length - 20} more (see CSV)`);
  }

  if (errorList.length) {
    console.log('\nErrors (re-run with --artist= to retry individually):');
    errorList.slice(0, 10).forEach(r => console.log(`  • ${r.name}: ${r.note}`));
  }
}

main().catch(err => { console.error('\nFatal:', err.message ?? err); process.exit(1); });
