#!/usr/bin/env node
/**
 * Rendered tells audit.
 *
 * Source scanning guesses at what a framework may emit. This pass reads the
 * computed style and geometry the browser actually produced, so it catches
 * library defaults, inherited theme output, and applied gradients that no JSX
 * regex can see. The collector is separate from the analyzer so the thresholds
 * are testable without a browser.
 */

import { tryLaunch } from './browser.mjs';
import fs from 'node:fs';
import path from 'node:path';

const PURPLE_HUES = [[250, 300]];
const EMERALD_HUES = [[140, 175]];

function inHue(hue, ranges) {
  return ranges.some(([start, end]) => hue >= start && hue <= end);
}

function normalizeColor(value) {
  const rgb = parseRgbString(value);
  if (rgb) return rgb.slice(0, 3).map(Math.round).join(',');
  const hex = String(value || '').trim().replace(/^#/, '');
  if (/^[\da-f]{3}$/i.test(hex)) return [...hex].map((part) => parseInt(part + part, 16)).join(',');
  if (/^[\da-f]{6}$/i.test(hex)) return [0, 2, 4].map((offset) => parseInt(hex.slice(offset, offset + 2), 16)).join(',');
  return String(value || '').trim().toLowerCase();
}

export function rgbToHsl([r, g, b, a = 1]) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) return { hue: 0, saturation: 0, lightness, alpha: a };
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue;
  if (max === red) hue = ((green - blue) / delta) % 6;
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return { hue, saturation, lightness, alpha: a };
}

export function parseRgbString(value) {
  const match = String(value || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3]), match[4] === undefined ? 1 : Number(match[4])];
}

function luminance([r, g, b]) {
  const channel = (v) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return channel(r) * 0.2126 + channel(g) * 0.7152 + channel(b) * 0.0722;
}

/**
 * @param {object} snapshot collected from the rendered page
 * @param {object} [options]
 * @param {string[]} [options.allowAccents] hex or rgb strings that are declared brand accents
 * @param {{width:number,height:number}} [options.viewport]
 */
export function auditTellSnapshot(snapshot, options = {}) {
  const findings = [];
  const viewport = options.viewport || snapshot.viewport;
  const allowed = new Set((options.allowAccents || []).map(normalizeColor));
  const push = (rule, message, extra = {}) => {
    findings.push({
      rule,
      message,
      severity: extra.severity || 'medium',
      confidence: extra.confidence || 'high',
      objective: extra.objective === true,
      evidence: {
        kind: extra.kind || 'computed-style',
        description: extra.description || message,
        selector: extra.selector,
        viewport
      }
    });
  };

  for (const item of snapshot.textGradients || []) {
    push('tells.gradientText', 'Heading text is filled by a background gradient instead of a solid colour.', {
      severity: 'high',
      selector: item.selector,
      description: `background-clip: text with a transparent text fill at ${item.selector}`
    });
  }

  const purpleGradients = (snapshot.gradients || []).filter((item) => item.purple);
  if (purpleGradients.length) {
    push('tells.purpleGradient', 'A rendered purple, indigo, or violet gradient background was found.', {
      severity: 'high',
      selector: purpleGradients[0].selector,
      description: `${purpleGradients.length} rendered gradient(s) land in the purple hue band`
    });
  }

  const groundLuminance = snapshot.ground?.luminance;
  const darkGround = Number.isFinite(groundLuminance) && groundLuminance < 0.12;
  const emeraldAccents = (snapshot.accents || []).filter((item) => {
    if (inHue(item.hue, EMERALD_HUES) && item.saturation >= 0.45 && item.lightness >= 0.25 && item.lightness <= 0.8) return true;
    return false;
  }).filter((item) => !allowed.has(normalizeColor(item.color)));
  if (darkGround && emeraldAccents.length >= 2) {
    push('tells.emeraldAccent', 'A dark ground carries multiple saturated emerald accents, the current anti-purple default.', {
      severity: 'medium',
      confidence: 'medium',
      selector: emeraldAccents[0].selector,
      description: `${emeraldAccents.length} emerald accent surface(s) on a ground with relative luminance ${groundLuminance.toFixed(3)}`
    });
  }

  const radii = (snapshot.radii || []).filter((item) => item.radius >= 12);
  const dominant = radii.sort((a, b) => b.count - a.count)[0];
  if (dominant && dominant.count >= 6) {
    push('tells.radiusUniformity', `Every surface shares a ${dominant.radius}px radius, which removes radius hierarchy.`, {
      severity: 'low',
      confidence: 'medium',
      selector: dominant.selector,
      description: `${dominant.count} surfaces render a ${dominant.radius}px radius`
    });
  }

  if ((snapshot.backdropBlur || 0) > 2) {
    push('tells.blurOveruse', `Backdrop blur is applied to ${snapshot.backdropBlur} elements, so glass reads as the default surface.`, {
      severity: 'medium',
      selector: snapshot.blurSelector,
      description: `${snapshot.backdropBlur} elements have a non-none backdrop-filter`
    });
  }

  const glows = snapshot.glows || [];
  if (glows.length >= 2) {
    push('tells.glowShadow', 'Multiple coloured ambient glows are painted behind surfaces.', {
      severity: 'low',
      confidence: 'medium',
      selector: glows[0].selector,
      description: `${glows.length} box shadows carry saturation above 0.25 with a blur of 24px or more`
    });
  }

  for (const row of snapshot.cardRows || []) {
    push('tells.uniformCardRow', `A row of ${row.count} identical ${Math.round(row.width)}x${Math.round(row.height)} card shells was found.`, {
      severity: 'medium',
      confidence: 'medium',
      selector: row.selector,
      description: `${row.count} sibling surfaces with equal width and height within 1px`
    });
  }

  return {
    ok: true,
    clean: findings.length === 0,
    advisory: true,
    findings,
    checked: ['gradient text fill', 'purple gradient hue', 'emerald accent cluster', 'radius uniformity', 'backdrop blur count', 'glow shadows', 'uniform card rows']
  };
}

function collectSnapshot() {
  const label = (el) => {
    if (!el) return 'element';
    if (el.id) return `#${el.id}`;
    const cls = [...el.classList].filter((value) => /^[A-Za-z0-9_-]+$/.test(value)).slice(0, 2);
    return `${el.tagName.toLowerCase()}${cls.map((value) => `.${value}`).join('')}`;
  };
  const parse = (value) => {
    const match = String(value || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i);
    if (!match) return null;
    return [Number(match[1]), Number(match[2]), Number(match[3]), match[4] === undefined ? 1 : Number(match[4])];
  };
  const hsl = ([r, g, b, a = 1]) => {
    const red = r / 255, green = g / 255, blue = b / 255;
    const max = Math.max(red, green, blue), min = Math.min(red, green, blue);
    const lightness = (max + min) / 2;
    const delta = max - min;
    if (!delta) return { hue: 0, saturation: 0, lightness, alpha: a };
    const saturation = delta / (1 - Math.abs(2 * lightness - 1));
    let hue;
    if (max === red) hue = ((green - blue) / delta) % 6;
    else if (max === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
    return { hue, saturation, lightness, alpha: a };
  };
  const luminance = ([r, g, b]) => {
    const channel = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    return channel(r) * 0.2126 + channel(g) * 0.7152 + channel(b) * 0.0722;
  };
  const visible = (el) => {
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return null;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return null;
    return { rect, style };
  };

  const textGradients = [];
  const gradients = [];
  const radii = new Map();
  const glows = [];
  const accents = [];
  let backdropBlur = 0;
  let blurSelector;

  const all = [...document.querySelectorAll('body *')].slice(0, 4000);
  for (const el of all) {
    const box = visible(el);
    if (!box) continue;
    const { style } = box;
    const backgroundImage = style.backgroundImage || '';
    if (/gradient/i.test(backgroundImage)) {
      const clip = `${style.backgroundClip || ''} ${style.webkitBackgroundClip || ''}`;
      const color = parse(style.color);
      if (/text/i.test(clip) && color && color[3] < 0.25) {
        textGradients.push({ selector: label(el) });
      }
      const stops = [...backgroundImage.matchAll(/rgba?\([^)]*\)/gi)].map(([value]) => parse(value)).filter(Boolean);
      const purple = stops.some((stop) => {
        const { hue, saturation, lightness } = hsl(stop);
        return hue >= 250 && hue <= 310 && saturation >= 0.35 && lightness > 0.18;
      });
      gradients.push({ selector: label(el), purple });
    }

    if (style.backdropFilter && style.backdropFilter !== 'none') {
      backdropBlur += 1;
      blurSelector = blurSelector || label(el);
    }

    const shadow = style.boxShadow;
    if (shadow && shadow !== 'none') {
      for (const layer of shadow.split(/,(?![^(]*\))/)) {
        const color = parse(layer);
        const length = /(-?[\d.]+)px/g;
        const lengths = [...layer.matchAll(length)].map(([, value]) => Math.abs(Number(value)));
        const blur = lengths[2] || 0;
        if (!color || blur < 24) continue;
        const { saturation, alpha } = hsl(color);
        if (saturation >= 0.25 && alpha > 0.05) {
          glows.push({ selector: label(el), blur });
          break;
        }
      }
    }

    const tag = el.tagName.toLowerCase();
    const role = (el.getAttribute('role') || '').toLowerCase();
    if (tag === 'button' || tag === 'a' || role === 'button' || /\bbtn|button\b/.test(el.className || '')) {
      const background = parse(style.backgroundColor);
      if (background && background[3] > 0.5) {
        const { hue, saturation, lightness } = hsl(background);
        if (saturation >= 0.35 && lightness > 0.15 && lightness < 0.85) {
          accents.push({ selector: label(el), color: `rgb(${background.slice(0, 3).join(', ')})`, hue, saturation, lightness });
        }
      }
    }

    const hasSurface = (parse(style.backgroundColor)?.[3] || 0) > 0.05 || Number.parseFloat(style.borderWidth) > 0 || Number.parseFloat(style.borderTopWidth) > 0;
    if (hasSurface) {
      const corners = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius]
        .map((value) => Number.parseFloat(value) || 0);
      const radius = Math.round(Math.max(...corners));
      if (radius > 0) {
        const current = radii.get(radius) || { radius, count: 0, selector: label(el) };
        current.count += 1;
        radii.set(radius, current);
      }
    }
  }

  const cardRows = [];
  for (const parent of [...document.querySelectorAll('body *')].slice(0, 1500)) {
    const kids = [...parent.children].filter((child) => {
      const box = visible(child);
      return box && box.rect.width >= 80 && box.rect.height >= 60;
    });
    if (kids.length < 3) continue;
    const first = kids[0].getBoundingClientRect();
    const uniform = kids.every((child) => {
      const rect = child.getBoundingClientRect();
      return Math.abs(rect.width - first.width) <= 1 && Math.abs(rect.height - first.height) <= 1 && Math.abs(rect.top - first.top) <= 2;
    });
    if (uniform) cardRows.push({ selector: label(parent), count: kids.length, width: first.width, height: first.height });
    if (cardRows.length >= 3) break;
  }

  let ground = null;
  let node = document.body;
  while (node) {
    const color = parse(getComputedStyle(node).backgroundColor);
    if (color && color[3] > 0.05) { ground = { luminance: luminance(color.slice(0, 3)), alpha: color[3] }; break; }
    node = node.parentElement;
  }

  return {
    viewport: { width: innerWidth, height: innerHeight },
    textGradients,
    gradients,
    radii: [...radii.values()],
    backdropBlur,
    blurSelector,
    glows,
    accents,
    cardRows,
    ground
  };
}

export async function runTellAudit(target, options = {}) {
  if (!/^https?:\/\//i.test(target)) {
    return {
      target,
      ok: false,
      mode: 'browser',
      findings: [],
      summary: 'Rendered tells need a rendered page; provide an http(s) URL.',
      unavailable: 'rendered tells require a URL, not a source file'
    };
  }

  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : 15000;
  const launchResult = options.browser ? { browser: options.browser } : await tryLaunch();
  if (!launchResult.browser) {
    return {
      target,
      ok: false,
      mode: 'browser',
      findings: [],
      summary: 'Rendered tells unavailable: no browser.',
      unavailable: launchResult.reason || 'no Chromium executable'
    };
  }

  const ownsBrowser = !options.browser;
  const browser = launchResult.browser;
  let page;
  try {
    const defaults = [{ width: 1440, height: 900 }, { width: 768, height: 900 }, { width: 390, height: 844 }];
    const viewports = Array.isArray(options.viewports) && options.viewports.length ? options.viewports : defaults;
    page = await browser.newPage({ viewport: viewports[0] });
    await page.goto(target, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    const findings = [];
    const screenshots = [];
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(150);
      const snapshot = await page.evaluate(collectSnapshot);
      const result = auditTellSnapshot(snapshot, { allowAccents: options.allowAccents, viewport });
      findings.push(...result.findings);
      if (options.screenshotDir) {
        fs.mkdirSync(options.screenshotDir, { recursive: true });
        const screenshot = path.resolve(options.screenshotDir, `render-${viewport.width}.png`);
        await page.screenshot({ path: screenshot, fullPage: true });
        screenshots.push(screenshot);
      }
    }
    const result = { ok: true, clean: findings.length === 0, findings, checked: auditTellSnapshot({}).checked };
    return {
      target,
      mode: 'browser',
      ...result,
      advisory: true,
      viewports,
      screenshots,
      summary: result.findings.length
        ? `Found ${result.findings.length} advisory rendered tell(s) across ${viewports.length} viewports.`
        : `No rendered tells found across ${viewports.length} viewports.`
    };
  } catch (error) {
    const reason = String(error?.message || error).split('\n')[0];
    return { target, ok: false, mode: 'browser', findings: [], summary: `Tell audit failed: ${reason}`, unavailable: reason };
  } finally {
    await page?.close().catch(() => {});
    if (ownsBrowser) await browser.close().catch(() => {});
  }
}

export default runTellAudit;
