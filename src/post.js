// Realistic pass post chain: RenderPass -> GTAO (per quality) -> bloom -> OutputPass (ACES + sRGB) -> found-footage camcorder grade.
// The camcorder pass keeps the old uniform names (time, blink, noiseAmt, glitch, res, dead, bright) so story / night 2 effects keep working.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const CamShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, blink: { value: 0 }, noiseAmt: { value: 0.09 }, glitch: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, dead: { value: 0 }, bright: { value: 1.0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, blink, noiseAmt, glitch, dead, bright; uniform vec2 res; varying vec2 vUv;
  float rand(vec2 c){ return fract(sin(dot(c, vec2(12.9898,78.233)))*43758.5453); }
  void main(){
    vec2 cc = vUv-0.5; float r2 = dot(cc,cc);
    vec2 uv = 0.5 + cc*(1.0+0.035*r2);
    float band = step(1.0-glitch*0.35, rand(vec2(floor(uv.y*48.0), floor(time*24.0))));
    uv.x += band*(rand(vec2(time, floor(uv.y*48.0)))-0.5)*0.12*glitch;
    float ca = 0.0008 + 0.0045*r2 + glitch*0.012;
    vec3 col = vec3(texture2D(tDiffuse, uv+cc*ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv-cc*ca).b);
    if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) col=vec3(0.);
    col *= bright;
    float l = dot(col, vec3(0.2126,0.7152,0.0722)); col = mix(vec3(l), col, 0.9);
    /* gentle teal-shadow / warm-highlight split, like a modern game grade */
    col = mix(col*vec3(0.94,1.0,1.03), col*vec3(1.03,1.0,0.95), smoothstep(0.1,0.7,l)) + vec3(0.006,0.009,0.010);
    float g = rand(floor(vUv*res)+fract(time*7.31)*91.0)-0.5;
    col += g*noiseAmt*0.55*(1.0+glitch)*(1.0-0.6*l);
    col *= smoothstep(1.05,0.3,length(cc*vec2(1.0,1.15))*1.18);
    float d = abs(vUv.y-0.5); float o = 0.5*(1.0-blink);
    col *= 1.0 - smoothstep(o-0.06, o, d);
    col = mix(col, vec3(rand(vUv*res+time)*0.35), dead);
    gl_FragColor = vec4(col,1.0);
  }`,
};

export function makePost(renderer, scene, camera, Q) {
  const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: true });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  let gtao = null;
  if (Q.ao) {
    gtao = new GTAOPass(scene, camera, 16, 16);
    gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.6, thickness: 1.2, scale: 1.0, samples: Q.ao, distanceFallOff: 1.0, screenSpaceRadius: false });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: Q.ao >= 16 ? 16 : 8 });
    gtao.blendIntensity = 0.85;
    if (Q.name !== 'high') { const ss = gtao.setSize.bind(gtao); gtao.setSize = (w, h) => ss(Math.max(1, w >> 1), Math.max(1, h >> 1)); }
    composer.addPass(gtao);
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), Q.bloomStrength, 0.45, 1.5);
  const bres = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => bres(Math.max(1, Math.floor(w * Q.bloom)), Math.max(1, Math.floor(h * Q.bloom)));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const cam = new ShaderPass(CamShader); composer.addPass(cam);
  function resize(w, h) { composer.setPixelRatio(Q.scale); composer.setSize(w, h); cam.uniforms.res.value.set(w * Q.scale, h * Q.scale); }
  return { composer, gtao, bloom, cam, uniforms: cam.uniforms, resize, render: () => composer.render() };
}

// volumetric-looking flashlight haze: an additive open cone from the lens, brightest near the camera, soft at the rim, depth-tested so walls cut it
export function makeFlashCone(angle = 0.42, len = 7) {
  const r = Math.tan(angle) * len; const geo = new THREE.ConeGeometry(r, len, 28, 6, true);
  geo.translate(0, -len / 2, 0); geo.rotateX(-Math.PI / 2); // apex at origin, opening toward -z
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false,
    uniforms: { color: { value: new THREE.Color(0xfff0d8) }, amt: { value: 0 }, len: { value: len } },
    vertexShader: `varying float vT; varying vec3 vN; varying vec3 vV; uniform float len;
      void main(){ vT = clamp(-position.z/len, 0.0, 1.0); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vT; varying vec3 vN; varying vec3 vV; uniform vec3 color; uniform float amt;
      void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); float fall = pow(1.0-vT, 1.8)*smoothstep(0.0,0.08,vT);
        gl_FragColor = vec4(color*amt*edge*fall, 1.0); }` });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5; m.userData.noShadow = true; m.userData.haze = true; return m;
}
