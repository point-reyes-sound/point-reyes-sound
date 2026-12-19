#!/usr/bin/env node
/**
 * Point Reyes Sound — Automated IP Licensing & Metadata Regression Guard
 *
 * Enforces that no proprietary website asset, JSON-LD ImageObject, sitemap, or
 * binary graphic carries unintended Creative Commons, acquireLicensePage, or
 * IPTC/XMP licensable declarations that would trigger Google's "Licensable"
 * badge or imply unauthorized public reuse rights.
 *
 * Usage:
 *   node scripts/check_ip_licensing.mjs           # check source tree + public/
 *   node scripts/check_ip_licensing.mjs --dist    # also check built dist/
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CHECK_DIST = process.argv.includes('--dist');

const CANONICAL_COPYRIGHT = '© 2026 Point Reyes Sound, Inc. All rights reserved.';
const FORBIDDEN_BINARY_RE =
  /creativecommons\.org|acquireLicensePage|xmpRights:WebStatement|xmpRights:UsageTerms|cc:license|\bCC[\s-]?BY\b/i;

const errors = [];

function fail(msg) {
  errors.push(msg);
}

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'scratch') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (!exts || exts.has(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

function isIntentionalOpenDataset(node) {
  if (!node || typeof node !== 'object') return false;
  const t = node['@type'];
  const types = Array.isArray(t) ? t : [t];
  if (!types.includes('Dataset')) return false;
  const serialized = JSON.stringify({
    url: node.url,
    identifier: node.identifier,
    sameAs: node.sameAs,
  });
  return /zenodo\.org|10\.5281\/zenodo|github\.com\/point-reyes-sound\//i.test(serialized);
}

function auditJsonLdNode(node, relPath, blockIdx, trail = []) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((item, i) => auditJsonLdNode(item, relPath, blockIdx, [...trail, `[${i}]`]));
    return;
  }

  const rawType = node['@type'];
  const types = Array.isArray(rawType) ? rawType : rawType ? [rawType] : [];
  const loc = `${relPath} (JSON-LD #${blockIdx} ${trail.join('.') || 'root'})`;

  // 1. Strict ban on license & acquireLicensePage on ImageObject / ImageGallery
  if (types.includes('ImageObject') || types.includes('ImageGallery')) {
    if ('license' in node) {
      fail(`${loc}: forbidden "license" property on ${types.join('/')} (${node.contentUrl || node.url || node.name || 'unnamed'})`);
    }
    if ('acquireLicensePage' in node) {
      fail(`${loc}: forbidden "acquireLicensePage" property on ${types.join('/')} (${node.contentUrl || node.url || node.name || 'unnamed'})`);
    }
    const contentUrl = String(node.contentUrl || '');
    if (contentUrl.includes('/figures/')) {
      const notice = String(node.copyrightNotice || '');
      if (!notice.includes('Point Reyes Sound, Inc. All rights reserved.')) {
        fail(`${loc}: ImageObject for ${contentUrl} must declare copyrightNotice "${CANONICAL_COPYRIGHT}"`);
      }
      if (!node.creator) {
        fail(`${loc}: ImageObject for ${contentUrl} missing creator attribution`);
      }
      if (!node.creditText) {
        fail(`${loc}: ImageObject for ${contentUrl} missing creditText`);
      }
    }
  } else {
    // 2. Non-ImageObject nodes: forbid acquireLicensePage everywhere; restrict CC license strictly to intentional external open Datasets
    if ('acquireLicensePage' in node) {
      fail(`${loc}: forbidden "acquireLicensePage" property`);
    }
    if ('license' in node) {
      const licVal = String(node.license || '');
      if (/creativecommons\.org/i.test(licVal) && !isIntentionalOpenDataset(node)) {
        fail(`${loc}: unintended Creative Commons license "${licVal}" on non-Dataset type "${types.join('/')}"`);
      }
    }
  }

  for (const [k, v] of Object.entries(node)) {
    if (v && typeof v === 'object') {
      auditJsonLdNode(v, relPath, blockIdx, [...trail, k]);
    }
  }
}

function auditHtmlFiles(baseDir, label) {
  const htmlFiles = walkFiles(baseDir, new Set(['.html']));
  for (const file of htmlFiles) {
    const rel = `${label}:${path.relative(baseDir, file)}`;
    const content = fs.readFileSync(file, 'utf8');
    const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    let idx = 0;
    while ((m = re.exec(content)) !== null) {
      idx += 1;
      try {
        const parsed = JSON.parse(m[1]);
        auditJsonLdNode(parsed, rel, idx);
      } catch (err) {
        fail(`${rel} (JSON-LD #${idx}): invalid JSON-LD (${err.message})`);
      }
    }

    // Raw safeguard against accidental acquireLicensePage anywhere in HTML
    if (/acquireLicensePage/i.test(content)) {
      fail(`${rel}: contains forbidden "acquireLicensePage" string`);
    }
  }
}

function auditSitemap(sitemapPath, label) {
  if (!fs.existsSync(sitemapPath)) {
    fail(`${label}: missing sitemap.xml`);
    return;
  }
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  if (/image:license|creativecommons\.org|acquireLicensePage/i.test(xml)) {
    fail(`${label}: sitemap contains forbidden image licensing declaration`);
  }
}

function auditImages(dir, label, enforceFigureCopyright = false) {
  const imgFiles = walkFiles(dir, new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif']));
  for (const file of imgFiles) {
    const rel = `${label}:${path.relative(dir, file)}`;
    const buf = fs.readFileSync(file);
    const latin1 = buf.toString('latin1');
    const hit = FORBIDDEN_BINARY_RE.exec(latin1);
    if (hit) {
      fail(`${rel}: embedded forbidden licensing metadata matched "${hit[0]}"`);
    }
    if (enforceFigureCopyright && rel.includes('figures/') && path.extname(file).toLowerCase() === '.png') {
      const utf8 = buf.toString('utf8');
      if (!utf8.includes(CANONICAL_COPYRIGHT)) {
        fail(`${rel}: proprietary figure PNG missing canonical embedded copyright "${CANONICAL_COPYRIGHT}"`);
      }
    }
  }
}

function auditKeyPages() {
  // Ensure canonical copyright + reuse notice remain present and public pages are NOT noindexed
  const mustRemainIndexable = [
    'index.html',
    'public/research/qkeda.html',
    'public/research/kqbeck.html',
    'public/research/qbeck.html',
    'public/research/qbe-scf.html',
    'public/notes/sio2-oxygen-vacancy-sentaurus-lut.html',
    'public/notes/nio-antiferromagnetic-gap-zero-hubbard-u.html',
    'public/notes/diamond-neutral-vacancy-spin-defect.html',
  ];
  for (const rel of mustRemainIndexable) {
    const p = path.join(ROOT, rel);
    if (!fs.existsSync(p)) {
      fail(`source:${rel}: expected public page missing`);
      continue;
    }
    const html = fs.readFileSync(p, 'utf8');
    if (/meta[^>]+name=["']robots["'][^>]+noindex/i.test(html)) {
      fail(`source:${rel}: accidental noindex directive detected on public page`);
    }
    if (!/2026 Point Reyes Sound, Inc\. All rights reserved\./.test(html)) {
      fail(`source:${rel}: missing canonical copyright notice`);
    }
    if (!/prior written permission/i.test(html)) {
      fail(`source:${rel}: missing prior written permission notice`);
    }
  }

  const appJsx = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
  if (!/2026 Point Reyes Sound, Inc\. All rights reserved\./.test(appJsx) || !/prior written permission/i.test(appJsx)) {
    fail('source:src/App.jsx: footer missing canonical copyright or prior written permission notice');
  }

  // Allow ONLY the exact 3 whitepapers cited on the submitted Anthropic CV under public/papers/; block all other PDFs
  const ALLOWED_CV_WHITEPAPERS = new Set([
    'rendering-the-quantum-fluid-tbdr.pdf',
    'quantum-boltzmann-entrainment-tensor-qbet.pdf',
    'hardware-resource-compilation-ftqc.pdf',
  ]);
  for (const pdf of walkFiles(path.join(ROOT, 'public/papers'), new Set(['.pdf']))) {
    if (!ALLOWED_CV_WHITEPAPERS.has(path.basename(pdf))) {
      fail(`source:${path.relative(ROOT, pdf)}: unintended public PDF exposed under public/papers/`);
    }
  }
  for (const pdf of walkFiles(path.join(ROOT, 'papers'), new Set(['.pdf']))) {
    fail(`source:${path.relative(ROOT, pdf)}: unintended duplicate PDF exposed under papers/`);
  }

  // Ensure robots.txt preserves Search/Citation bots while disallowing bulk AI training scrapers
  const robotsPath = path.join(ROOT, 'public/robots.txt');
  if (!fs.existsSync(robotsPath)) {
    fail('public/robots.txt: missing');
  } else {
    const robots = fs.readFileSync(robotsPath, 'utf8');
    for (const requiredBot of ['Googlebot', 'Googlebot-Image', 'OAI-SearchBot', 'Claude-SearchBot']) {
      if (!robots.includes(`User-agent: ${requiredBot}`)) {
        fail(`public/robots.txt: missing explicit Search/Citation rule for ${requiredBot}`);
      }
    }
    for (const blockedBot of ['GPTBot', 'ClaudeBot', 'Google-Extended']) {
      if (!new RegExp(`User-agent:\\s*${blockedBot}\\s*\\nDisallow:\\s*/`, 'i').test(robots)) {
        fail(`public/robots.txt: missing training-scraper disallow rule for ${blockedBot}`);
      }
    }
  }
}

// Run source checks
const rootHtmls = fs
  .readdirSync(ROOT)
  .filter((f) => f.endsWith('.html'))
  .map((f) => path.join(ROOT, f));
for (const f of rootHtmls) {
  const rel = `source:${path.basename(f)}`;
  const content = fs.readFileSync(f, 'utf8');
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  let idx = 0;
  while ((m = re.exec(content)) !== null) {
    idx += 1;
    try {
      auditJsonLdNode(JSON.parse(m[1]), rel, idx);
    } catch (err) {
      fail(`${rel} (JSON-LD #${idx}): invalid JSON-LD (${err.message})`);
    }
  }
  if (/acquireLicensePage/i.test(content)) {
    fail(`${rel}: contains forbidden "acquireLicensePage" string`);
  }
}

auditHtmlFiles(path.join(ROOT, 'public'), 'public');
auditHtmlFiles(path.join(ROOT, 'film'), 'film');
auditHtmlFiles(path.join(ROOT, 'news'), 'news');
auditSitemap(path.join(ROOT, 'public/sitemap.xml'), 'public/sitemap.xml');
auditImages(path.join(ROOT, 'public'), 'public', true);
auditKeyPages();

if (CHECK_DIST) {
  const distDir = path.join(ROOT, 'dist');
  if (!fs.existsSync(distDir)) {
    fail('dist: build output directory does not exist');
  } else {
    auditHtmlFiles(distDir, 'dist');
    auditSitemap(path.join(distDir, 'sitemap.xml'), 'dist/sitemap.xml');
    auditImages(distDir, 'dist', true);
    const allowedDistPapers = new Set([
      'rendering-the-quantum-fluid-tbdr.pdf',
      'quantum-boltzmann-entrainment-tensor-qbet.pdf',
      'hardware-resource-compilation-ftqc.pdf',
    ]);
    for (const pdf of walkFiles(path.join(distDir, 'papers'), new Set(['.pdf']))) {
      if (!allowedDistPapers.has(path.basename(pdf))) {
        fail(`dist:${path.relative(distDir, pdf)}: unintended public PDF in dist/papers/`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`\n[IP-LICENSING-GUARD] FAILED with ${errors.length} violation(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `[IP-LICENSING-GUARD] PASS (${CHECK_DIST ? 'source + public + dist' : 'source + public'} verified: 0 unintended ImageObject/CC declarations, canonical copyright verified).`
);
