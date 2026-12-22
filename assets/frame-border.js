(function () {
  const CONFIG = {
    colors: ['#ffb600', '#ff2b00'],
    radius: 0,
    lineWidth: 0,
    inset: 0,
    glow: 0.55,
    glowWidth: 260,
    noise: 0.5,
    noiseScale: 8,
    flowSpeed: 0.7000000000000001,
    pulseSpeed: 3,
    idlePulses: 6,
    intensity: 2.5,
    backgroundColor: '#ffeb00',
    idleSpeed: 3,
    idleStrength: 2,
    opacity: 1,
    grain: 1,
    interactive: true,
    intro: true,
    paused: false
  };

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  function initFrameBorder() {
    if (document.getElementById('frame-border-bg')) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'frame-border-bg';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:0;display:block;';
    document.body.prepend(canvas);

    // Ensure main wrapper sits above canvas and lets background show through
    const wrapper = document.querySelector('.theme-page-bg');
    if (wrapper) {
      wrapper.style.position = 'relative';
      wrapper.style.zIndex = '1';
      wrapper.style.backgroundColor = 'transparent';
    }
    document.body.style.backgroundColor = CONFIG.backgroundColor;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;

    const vsSource = `
      attribute vec2 a_pos;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_mouseActive;
      uniform vec3 u_bg;
      uniform vec3 u_c1;
      uniform vec3 u_c2;
      uniform float u_glow;
      uniform float u_glowWidth;
      uniform float u_noise;
      uniform float u_noiseScale;
      uniform float u_flowSpeed;
      uniform float u_pulseSpeed;
      uniform float u_idlePulses;
      uniform float u_intensity;
      uniform float u_idleSpeed;
      uniform float u_idleStrength;
      uniform float u_grain;
      uniform float u_intro;
      uniform float u_isLight;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise2d(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise2d(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / u_res;
        vec2 px = gl_FragCoord.xy;

        float dLeft = px.x;
        float dRight = u_res.x - px.x;
        float dBottom = px.y;
        float dTop = u_res.y - px.y;
        float edgeDist = min(min(dLeft, dRight), min(dTop, dBottom));

        // Perimeter angle for traveling idle pulses
        vec2 centered = uv - 0.5;
        float angle = atan(centered.y, centered.x);

        float flow = fbm(uv * u_noiseScale + vec2(u_time * u_flowSpeed * 0.45, -u_time * u_flowSpeed * 0.35));
        float pulse = 0.5 + 0.5 * sin(angle * u_idlePulses + u_time * u_idleSpeed + flow * 3.0);
        float breathe = 0.85 + 0.15 * sin(u_time * u_pulseSpeed);

        float noisyDist = edgeDist - (flow - 0.5) * u_glowWidth * u_noise * 0.75;
        float normDist = clamp(noisyDist / u_glowWidth, 0.0, 1.0);
        float glowFalloff = pow(1.0 - normDist, 2.2) * u_glow * u_intensity * breathe;
        glowFalloff *= (0.75 + 0.25 * u_idleStrength * pulse);

        // Interactive pointer proximity boost
        if (u_mouseActive > 0.5) {
          float mDist = length(px - u_mouse);
          float mBoost = exp(-mDist / 240.0) * 0.55;
          glowFalloff += mBoost * (1.0 - normDist * 0.5);
        }

        float colorMix = clamp(flow * 0.7 + pulse * 0.45, 0.0, 1.0);
        vec3 borderColor = mix(u_c1, u_c2, colorMix);

        vec3 baseBg = u_isLight > 0.5 ? vec3(1.0, 0.984, 0.922) : u_bg;
        float lightScale = u_isLight > 0.5 ? 0.45 : 1.0;
        vec3 col = mix(baseBg, borderColor, clamp(glowFalloff * u_intro * lightScale, 0.0, 1.0));

        // Subtle film grain
        float g = (hash(px + fract(u_time) * 100.0) - 0.5) * 0.045 * u_grain;
        col += g;

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSource));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = name => gl.getUniformLocation(prog, name);
    const bg = hexToRgb(CONFIG.backgroundColor);
    const c1 = hexToRgb(CONFIG.colors[0]);
    const c2 = hexToRgb(CONFIG.colors[1]);

    let mouseX = 0;
    let mouseY = 0;
    let mouseActive = 0;

    if (CONFIG.interactive) {
      window.addEventListener('pointermove', (e) => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        mouseX = e.clientX * dpr;
        mouseY = (window.innerHeight - e.clientY) * dpr;
        mouseActive = 1;
      }, { passive: true });
      window.addEventListener('pointerleave', () => { mouseActive = 0; });
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    window.addEventListener('resize', resize);
    resize();

    const start = performance.now();
    function frame(now) {
      if (!CONFIG.paused) {
        const elapsed = (now - start) / 1000;
        const intro = CONFIG.intro ? Math.min(elapsed / 1.1, 1) : 1;
        const isLight = document.body.classList.contains('theme-light') ? 1.0 : 0.0;

        gl.uniform2f(u('u_res'), canvas.width, canvas.height);
        gl.uniform1f(u('u_time'), elapsed);
        gl.uniform2f(u('u_mouse'), mouseX, mouseY);
        gl.uniform1f(u('u_mouseActive'), mouseActive);
        gl.uniform3f(u('u_bg'), bg[0], bg[1], bg[2]);
        gl.uniform3f(u('u_c1'), c1[0], c1[1], c1[2]);
        gl.uniform3f(u('u_c2'), c2[0], c2[1], c2[2]);
        gl.uniform1f(u('u_glow'), CONFIG.glow);
        gl.uniform1f(u('u_glowWidth'), CONFIG.glowWidth * Math.min(window.devicePixelRatio || 1, 2));
        gl.uniform1f(u('u_noise'), CONFIG.noise);
        gl.uniform1f(u('u_noiseScale'), CONFIG.noiseScale);
        gl.uniform1f(u('u_flowSpeed'), CONFIG.flowSpeed);
        gl.uniform1f(u('u_pulseSpeed'), CONFIG.pulseSpeed);
        gl.uniform1f(u('u_idlePulses'), CONFIG.idlePulses);
        gl.uniform1f(u('u_intensity'), CONFIG.intensity);
        gl.uniform1f(u('u_idleSpeed'), CONFIG.idleSpeed);
        gl.uniform1f(u('u_idleStrength'), CONFIG.idleStrength);
        gl.uniform1f(u('u_grain'), CONFIG.grain);
        gl.uniform1f(u('u_intro'), intro);
        gl.uniform1f(u('u_isLight'), isLight);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  document.addEventListener('DOMContentLoaded', initFrameBorder);
})();
