(() => {
  const visual = document.querySelector(".akte-feature-visual[data-parallax-depth-map]");
  if (!visual) return;

  const slug = visual.dataset.parallaxSlug;
  const posterHash = visual.dataset.parallaxPosterHash;
  const depthMapUrl = visual.dataset.parallaxDepthMap;
  const allowedSlugs = new Set(["anthropic-api", "nextcloud", "obsidian", "tynker"]);
  if (!allowedSlugs.has(slug) || !/^[a-f0-9]{64}$/.test(posterHash || "")) return;
  if (depthMapUrl !== `/runtime-assets/depth-maps/tool-editorial/${slug}.png`) return;

  const figure = visual.querySelector(".tool-editorial-figure");
  const image = figure?.querySelector(":scope > img");
  if (!figure || !image) return;

  const imageUrl = new URL(image.getAttribute("src") || "", location.href);
  if (imageUrl.pathname !== `/tool-assets/${posterHash}/${slug}-editorial.webp`) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  const desktopViewport = window.matchMedia("(min-width: 768px)");
  const canEnhance = () => !reducedMotion.matches
    && finePointer.matches
    && !coarsePointer.matches
    && desktopViewport.matches
    && typeof window.WebGLRenderingContext !== "undefined";

  if (!canEnhance()) return;

  const vertexSource = `
    attribute vec2 aPosition;
    varying vec2 vUv;
    void main() {
      vUv = aPosition * 0.5 + 0.5;
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;

  const fragmentSource = `
    precision mediump float;
    uniform sampler2D uImage;
    uniform sampler2D uDepth;
    uniform vec2 uResolution;
    uniform vec2 uImageSize;
    uniform vec2 uPointer;
    uniform float uStrength;
    varying vec2 vUv;
    vec2 coverUv(vec2 uv) {
      float imageAspect = uImageSize.x / uImageSize.y;
      float boxAspect = uResolution.x / uResolution.y;
      if (boxAspect > imageAspect) {
        uv.y = (uv.y - 0.5) * (imageAspect / boxAspect) + 0.5;
      } else {
        uv.x = (uv.x - 0.5) * (boxAspect / imageAspect) + 0.5;
      }
      return uv;
    }
    void main() {
      vec2 uv = coverUv(vUv);
      float depth = texture2D(uDepth, uv).r;
      vec2 offset = -uPointer * (depth - 0.5) * uStrength;
      vec2 minUv = coverUv(vec2(0.0, 0.0)) + vec2(0.0008);
      vec2 maxUv = coverUv(vec2(1.0, 1.0)) - vec2(0.0008);
      vec2 shiftedUv = clamp(uv + offset, minUv, maxUv);
      gl_FragColor = texture2D(uImage, shiftedUv);
    }
  `;

  let renderer = null;
  let initialization = null;
  let frameId = 0;
  let pointerInside = false;
  let target = { x: 0, y: 0 };
  let current = { x: 0, y: 0 };

  const waitForImage = (element, src) => new Promise((resolve, reject) => {
    const done = () => {
      element.removeEventListener("load", loaded);
      element.removeEventListener("error", failed);
    };
    const loaded = () => {
      done();
      resolve(element);
    };
    const failed = () => {
      done();
      reject(new Error("Image texture could not be loaded"));
    };
    if (src) element.src = src;
    if (element.complete && element.naturalWidth > 0) {
      resolve(element);
      return;
    }
    element.addEventListener("load", loaded, { once: true });
    element.addEventListener("error", failed, { once: true });
  });

  const compileShader = (gl, type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const createTexture = (gl, unit, source) => {
    const texture = gl.createTexture();
    if (!texture) throw new Error("WebGL texture unavailable");
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return texture;
  };

  const createRenderer = async () => {
    await waitForImage(image);
    const depthImage = await waitForImage(new Image(), depthMapUrl);
    if (!canEnhance()) return null;

    const canvas = document.createElement("canvas");
    canvas.dataset.toolParallaxCanvas = "";
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) return null;

    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertexShader || !fragmentShader) return null;

    const program = gl.createProgram();
    if (!program) return null;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

    const position = gl.getAttribLocation(program, "aPosition");
    const uniforms = {
      image: gl.getUniformLocation(program, "uImage"),
      depth: gl.getUniformLocation(program, "uDepth"),
      resolution: gl.getUniformLocation(program, "uResolution"),
      imageSize: gl.getUniformLocation(program, "uImageSize"),
      pointer: gl.getUniformLocation(program, "uPointer"),
      strength: gl.getUniformLocation(program, "uStrength"),
    };
    const buffer = gl.createBuffer();
    if (position < 0 || !buffer || Object.values(uniforms).some((uniform) => uniform === null)) return null;

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const imageTexture = createTexture(gl, 0, image);
    const depthTexture = createTexture(gl, 1, depthImage);
    gl.uniform1i(uniforms.image, 0);
    gl.uniform1i(uniforms.depth, 1);
    gl.uniform1f(uniforms.strength, 0.016);

    renderer = { canvas, gl, program, position, uniforms, buffer, imageTexture, depthTexture };
    figure.append(canvas);
    figure.dataset.parallaxReady = "true";
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      figure.removeAttribute("data-parallax-active");
      figure.removeAttribute("data-parallax-ready");
      canvas.remove();
      renderer = null;
      initialization = null;
    }, { once: true });
    resize();
    return renderer;
  };

  const ensureRenderer = () => {
    if (renderer) return Promise.resolve(renderer);
    if (!initialization) {
      initialization = createRenderer().catch(() => {
        initialization = null;
        return null;
      });
    }
    return initialization;
  };

  const draw = () => {
    if (!renderer) return;
    const { gl, canvas, program, position, uniforms, buffer, imageTexture, depthTexture } = renderer;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, imageTexture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, depthTexture);
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform2f(uniforms.imageSize, image.naturalWidth, image.naturalHeight);
    gl.uniform2f(uniforms.pointer, current.x, current.y);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  function resize() {
    if (!renderer) return;
    const rect = figure.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.round(rect.width * scale));
    const height = Math.max(1, Math.round(rect.height * scale));
    if (renderer.canvas.width !== width || renderer.canvas.height !== height) {
      renderer.canvas.width = width;
      renderer.canvas.height = height;
    }
    draw();
  }

  const animate = () => {
    frameId = 0;
    if (!canEnhance()) {
      figure.removeAttribute("data-parallax-active");
      return;
    }

    current.x += (target.x - current.x) * 0.18;
    current.y += (target.y - current.y) * 0.18;
    const remaining = Math.max(Math.abs(target.x - current.x), Math.abs(target.y - current.y));
    if (remaining < 0.001) current = { ...target };
    draw();

    if (pointerInside && Math.abs(current.x) + Math.abs(current.y) > 0.02) {
      figure.setAttribute("data-parallax-active", "true");
    } else {
      figure.removeAttribute("data-parallax-active");
    }
    if (remaining >= 0.001) frameId = requestAnimationFrame(animate);
  };

  const schedule = () => {
    if (!frameId) frameId = requestAnimationFrame(animate);
  };

  const reset = () => {
    pointerInside = false;
    target = { x: 0, y: 0 };
    if (!renderer) {
      figure.removeAttribute("data-parallax-active");
      return;
    }
    schedule();
  };

  figure.addEventListener("pointermove", async (event) => {
    if (!canEnhance() || (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen")) return;
    const rect = figure.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerInside = true;
    target = {
      x: Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1)),
      y: Math.max(-1, Math.min(1, 1 - ((event.clientY - rect.top) / rect.height) * 2)),
    };
    if (await ensureRenderer()) {
      resize();
      schedule();
    }
  }, { passive: true });
  figure.addEventListener("pointerleave", reset, { passive: true });
  figure.addEventListener("pointercancel", reset, { passive: true });
  window.addEventListener("resize", () => {
    if (canEnhance()) resize();
    else reset();
  }, { passive: true });
  reducedMotion.addEventListener?.("change", reset);
  finePointer.addEventListener?.("change", reset);
  coarsePointer.addEventListener?.("change", reset);
  desktopViewport.addEventListener?.("change", reset);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(figure);
})();
