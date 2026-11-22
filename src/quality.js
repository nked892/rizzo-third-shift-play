// Quality presets (Low / Medium / High) + auto-detect. Saved in localStorage ('rizzo-quality'); ?q=low|medium|high overrides for testing.
export const PRESETS = {
  low:    { name: 'low',    tex: '512', aniso: 2, scale: 0.75, ao: 0,    bloom: 0.25, bloomStrength: 0.32, flashShadow: 512,  lampShadows: 0, lampMap: 0,   moonShadow: false, soft: false, cone: true },
  medium: { name: 'medium', tex: '512', aniso: 4, scale: 0.85, ao: 8,    bloom: 0.5,  bloomStrength: 0.38,  flashShadow: 1024, lampShadows: 1, lampMap: 256, moonShadow: true,  soft: true,  cone: true },
  high:   { name: 'high',   tex: '1k',  aniso: 8, scale: 1.0,  ao: 16,   bloom: 0.5,  bloomStrength: 0.4, flashShadow: 1024, lampShadows: 2, lampMap: 512, moonShadow: true,  soft: true,  cone: true },
};
export function detectGPU(gl) {
  let r = ''; try { const ext = gl.getExtension('WEBGL_debug_renderer_info'); r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) {}
  return r;
}
export function autoQuality(gl) {
  const r = detectGPU(gl).toLowerCase(), mem = navigator.deviceMemory || 8, mobile = /android|iphone|ipad|mobile/i.test(navigator.userAgent);
  if (/swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/.test(r) || mem <= 2) return 'low';
  if (mobile || /mali|adreno|powervr|videocore/.test(r)) return 'low';
  if (/intel|uhd|iris|hd graphics|radeon\(tm\) graphics|vega [0-9] |apple m1(?! (pro|max|ultra))/.test(r) || mem <= 4) return 'medium';
  return 'high';
}
export function pickQuality(gl, params) {
  let want = params.get('q'); if (want === 'med') want = 'medium';
  let saved = 'auto'; try { saved = localStorage.getItem('rizzo-quality') || 'auto'; } catch (e) {}
  const setting = PRESETS[want] ? want : saved;
  const name = PRESETS[setting] ? setting : autoQuality(gl);
  const q = { ...PRESETS[name], setting: PRESETS[setting] ? setting : 'auto', gpu: detectGPU(gl) };
  for (const k of ['ao', 'lampShadows', 'scale']) if (params.has(k)) q[k] = +params.get(k); /* dev overrides for perf / debugging */
  return q;
}
export function saveQuality(v) { try { if (v === 'auto') localStorage.removeItem('rizzo-quality'); else localStorage.setItem('rizzo-quality', v); } catch (e) {} }
