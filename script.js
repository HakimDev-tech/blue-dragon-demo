(() => {
  "use strict";

  // Accessible mobile navigation drawer
  const menu = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");

  if (menu && nav) {
    const closeMenu = () => {
      menu.setAttribute("aria-expanded", "false");
      menu.setAttribute("aria-label", "Open menu");
      nav.classList.remove("is-open");
    };

    menu.addEventListener("click", () => {
      const open = menu.getAttribute("aria-expanded") !== "true";
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
    });

    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        closeMenu();
        menu.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 720) closeMenu();
    });
  }

  // Interactive accessible service tabs
  const tabs = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".service-panel");
  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-tab");
      tabs.forEach((t) => {
        const active = t === btn;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      panels.forEach((p) => {
        const match = p.id === `panel-${key}`;
        p.classList.toggle("is-active", match);
        p.hidden = !match;
      });
    });
  });

  // Dynamic copyright year
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // Native WebGL fluid-water GLSL shader (zero dependencies)
  const canvas = document.getElementById("hero-shader");
  if (!canvas) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let gl = null;
  try {
    gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  } catch {
    return;
  }
  if (!gl) return;

  const vsSource = `
    attribute vec2 aPos;
    void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
  `;
  const fsSource = `
    precision mediump float;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec2 uMouse;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.05;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / uRes.xy;
      vec2 p = uv * vec2(uRes.x / max(uRes.y, 1.0), 1.0);
      float t = uTime * 0.09;
      float n1 = fbm(p * 2.2 + vec2(t, -t * 0.4) + uMouse * 0.14);
      float n2 = fbm(p * 3.5 - vec2(t * 0.35, t * 0.25) + n1 * 0.8);
      float ripple = smoothstep(0.28, 0.86, n2);
      vec3 base = vec3(0.031, 0.043, 0.063);
      vec3 cobalt = vec3(0.184, 0.420, 1.0);
      vec3 cyan = vec3(0.490, 0.827, 0.988);
      vec3 col = mix(base, cobalt, ripple * 0.42);
      col += cyan * pow(ripple, 3.0) * 0.22;
      float vig = smoothstep(1.05, 0.18, length((uv - vec2(0.7, 0.45)) * vec2(1.2, 1.4)));
      gl_FragColor = vec4(col, vig * 0.56);
    }
  `;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  };

  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) return;

  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  const buf = gl.createBuffer();
  if (!buf) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, "uRes");
  const uTime = gl.getUniformLocation(program, "uTime");
  const uMouse = gl.getUniformLocation(program, "uMouse");

  let targetX = 0;
  let targetY = 0;
  let mx = 0;
  let my = 0;
  let visible = true;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(Math.floor(canvas.clientWidth * dpr), 1);
    canvas.height = Math.max(Math.floor(canvas.clientHeight * dpr), 1);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();

  window.addEventListener("resize", resize);
  window.addEventListener(
    "pointermove",
    (e) => {
      targetX = (e.clientX / window.innerWidth) * 2 - 1;
      targetY = -((e.clientY / window.innerHeight) * 2 - 1);
    },
    { passive: true }
  );

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);
  }

  const start = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    mx += (targetX - mx) * 0.04;
    my += (targetY - my) * 0.04;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, (now - start) * 0.001);
    gl.uniform2f(uMouse, mx, my);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  requestAnimationFrame(frame);
})();
