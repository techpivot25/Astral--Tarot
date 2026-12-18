import { useEffect, useRef } from "react";

interface GalaxyParticle {
  arm: number;
  radiusNorm: number;
  baseAngle: number;
  angularSpeed: number;
  size: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  hueType: "gold" | "violet" | "starlight" | "cyan";
  radialJitter: number;
}

interface BackgroundStar {
  xNorm: number;
  yNorm: number;
  depth: number;
  size: number;
  baseAlpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  sparkle: boolean;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

interface PlanetDef {
  name: string;
  orbitNorm: number;
  radius: number;
  speed: number;
  startAngle: number;
  colorLight: string;
  colorMid: string;
  colorDark: string;
  glow: string;
  hasRings?: boolean;
  ringColor?: string;
  ringTilt?: number;
  hasBands?: boolean;
  hasMoon?: boolean;
}

const MAJOR_PLANETS: PlanetDef[] = [
  {
    name: "Mercury",
    orbitNorm: 0.24,
    radius: 3.6,
    speed: 0.0048,
    startAngle: 0.5,
    colorLight: "#e2e8f0",
    colorMid: "#94a3b8",
    colorDark: "#475569",
    glow: "rgba(203, 213, 225, 0.35)",
  },
  {
    name: "Venus",
    orbitNorm: 0.31,
    radius: 5.6,
    speed: 0.0036,
    startAngle: 2.35,
    colorLight: "#fef3c7",
    colorMid: "#eab308",
    colorDark: "#92400e",
    glow: "rgba(250, 204, 21, 0.42)",
  },
  {
    name: "Earth",
    orbitNorm: 0.39,
    radius: 6.4,
    speed: 0.0028,
    startAngle: 4.05,
    colorLight: "#93c5fd",
    colorMid: "#2563eb",
    colorDark: "#1e3a8a",
    glow: "rgba(56, 189, 248, 0.45)",
    hasMoon: true,
  },
  {
    name: "Mars",
    orbitNorm: 0.47,
    radius: 4.9,
    speed: 0.0022,
    startAngle: 5.55,
    colorLight: "#fdba74",
    colorMid: "#ea580c",
    colorDark: "#7c2d12",
    glow: "rgba(249, 115, 22, 0.42)",
  },
  {
    name: "Jupiter",
    orbitNorm: 0.58,
    radius: 13.5,
    speed: 0.0014,
    startAngle: 1.15,
    colorLight: "#fef3c7",
    colorMid: "#d97706",
    colorDark: "#78350f",
    glow: "rgba(245, 158, 11, 0.42)",
    hasBands: true,
  },
  {
    name: "Saturn",
    orbitNorm: 0.69,
    radius: 10.8,
    speed: 0.00105,
    startAngle: 3.35,
    colorLight: "#fef9c3",
    colorMid: "#ca8a04",
    colorDark: "#713f12",
    glow: "rgba(250, 204, 21, 0.4)",
    hasRings: true,
    ringColor: "rgba(253, 224, 132, 0.72)",
    ringTilt: -0.32,
  },
  {
    name: "Uranus",
    orbitNorm: 0.79,
    radius: 7.8,
    speed: 0.00078,
    startAngle: 5.05,
    colorLight: "#cffafe",
    colorMid: "#22d3ee",
    colorDark: "#155e75",
    glow: "rgba(34, 211, 238, 0.38)",
    hasRings: true,
    ringColor: "rgba(165, 243, 252, 0.5)",
    ringTilt: 1.15,
  },
  {
    name: "Neptune",
    orbitNorm: 0.89,
    radius: 7.6,
    speed: 0.0006,
    startAngle: 0.15,
    colorLight: "#93c5fd",
    colorMid: "#3b82f6",
    colorDark: "#1e1b4b",
    glow: "rgba(96, 165, 250, 0.45)",
  },
];

export function HeroGalaxy() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;

    let isLight = document.documentElement.classList.contains("light");

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    visibilityObserver.observe(canvas);

    // Build logarithmic spiral galaxy particles across 3 arms
    const arms = 3;
    const particles: GalaxyParticle[] = [];
    const totalParticles = 760;

    for (let i = 0; i < totalParticles; i++) {
      const arm = i % arms;
      const t = Math.pow(Math.random(), 0.72);
      const spread = (Math.random() - 0.5) * (0.28 + t * 0.65);
      const swirl = t * 4.4;
      const baseAngle = arm * ((Math.PI * 2) / arms) + swirl + spread;
      const rRand = Math.random();
      const hueType: GalaxyParticle["hueType"] =
        rRand < 0.44
          ? "gold"
          : rRand < 0.74
            ? "violet"
            : rRand < 0.9
              ? "starlight"
              : "cyan";

      particles.push({
        arm,
        radiusNorm: 0.04 + t * 0.96,
        baseAngle,
        angularSpeed: 0.00014 + (1 - t) * 0.00028,
        size: 0.7 + Math.random() * (t < 0.3 ? 2.1 : 1.7),
        alpha: (0.28 + Math.random() * 0.68) * (1 - t * 0.25),
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.015 + Math.random() * 0.03,
        hueType,
        radialJitter: (Math.random() - 0.5) * 14,
      });
    }

    // Build asteroid belt micro-particles between Mars and Jupiter
    const asteroidBelt = Array.from({ length: 130 }, () => ({
      angle: Math.random() * Math.PI * 2,
      orbitNorm: 0.51 + (Math.random() - 0.5) * 0.035,
      size: 0.6 + Math.random() * 1.1,
      alpha: 0.25 + Math.random() * 0.45,
      speed: 0.0017 + Math.random() * 0.0004,
    }));

    // Build multi-depth background starfield
    const stars: BackgroundStar[] = [];
    const starCount = 240;
    for (let i = 0; i < starCount; i++) {
      const depth = 0.25 + Math.random() * 0.75;
      stars.push({
        xNorm: Math.random(),
        yNorm: Math.random(),
        depth,
        size: 0.55 + depth * 1.5,
        baseAlpha: 0.26 + depth * 0.7,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.02 + Math.random() * 0.045,
        sparkle: Math.random() < 0.24,
      });
    }

    const shootingStars: ShootingStar[] = [];
    let nextMeteorTimer = 90;

    const spawnShootingStar = () => {
      const startX = width * (0.15 + Math.random() * 0.7);
      const startY = height * (0.05 + Math.random() * 0.35);
      const angle = Math.PI * (0.15 + Math.random() * 0.2);
      const speed = 7 + Math.random() * 5;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 65 + Math.random() * 75,
        life: 0,
        maxLife: 42 + Math.random() * 24,
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      pointerX = Math.max(-1, Math.min(1, nx));
      pointerY = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });

    let frame = 0;

    const drawRingHalf = (
      px: number,
      py: number,
      r: number,
      tilt: number,
      color: string,
      frontHalf: boolean,
    ) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(tilt);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.4, r * 0.22);
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        r * 2.15,
        r * 0.62,
        0,
        frontHalf ? 0 : Math.PI,
        frontHalf ? Math.PI : Math.PI * 2,
      );
      ctx.stroke();

      ctx.strokeStyle = isLight
        ? "rgba(180, 130, 10, 0.32)"
        : "rgba(255, 255, 255, 0.28)";
      ctx.lineWidth = Math.max(0.8, r * 0.08);
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        r * 1.72,
        r * 0.48,
        0,
        frontHalf ? 0 : Math.PI,
        frontHalf ? Math.PI : Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();
    };

    const drawPlanet = (
      planet: PlanetDef,
      px: number,
      py: number,
      depthScale: number,
      cx: number,
      cy: number,
    ) => {
      const r = planet.radius * depthScale;

      // Ambient planet glow
      const halo = ctx.createRadialGradient(px, py, r * 0.3, px, py, r * 2.6);
      halo.addColorStop(0, planet.glow);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, py, r * 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Back half of planetary rings (Saturn / Uranus)
      if (planet.hasRings && planet.ringColor) {
        drawRingHalf(
          px,
          py,
          r,
          planet.ringTilt ?? -0.3,
          planet.ringColor,
          false,
        );
      }

      // Direction toward galactic/solar core for realistic 3D sunlit shading
      const dx = cx - px;
      const dy = cy - py;
      const dist = Math.hypot(dx, dy) || 1;
      const lx = px + (dx / dist) * r * 0.38;
      const ly = py + (dy / dist) * r * 0.38;

      const sphereGrad = ctx.createRadialGradient(
        lx,
        ly,
        r * 0.1,
        px,
        py,
        r * 1.05,
      );
      sphereGrad.addColorStop(0, planet.colorLight);
      sphereGrad.addColorStop(0.55, planet.colorMid);
      sphereGrad.addColorStop(1, planet.colorDark);

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = sphereGrad;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);

      // Jupiter cloud bands
      if (planet.hasBands) {
        ctx.fillStyle = "rgba(120, 53, 15, 0.34)";
        ctx.fillRect(px - r, py - r * 0.48, r * 2, r * 0.22);
        ctx.fillRect(px - r, py + r * 0.08, r * 2, r * 0.24);
        ctx.fillStyle = "rgba(254, 243, 199, 0.28)";
        ctx.fillRect(px - r, py - r * 0.18, r * 2, r * 0.18);
        // Great Red Spot
        ctx.fillStyle = "rgba(194, 65, 12, 0.65)";
        ctx.beginPath();
        ctx.ellipse(
          px + r * 0.28,
          py + r * 0.24,
          r * 0.24,
          r * 0.14,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      // Earth subtle landmass/cloud swirl
      if (planet.name === "Earth") {
        ctx.fillStyle = "rgba(74, 222, 128, 0.45)";
        ctx.beginPath();
        ctx.arc(px - r * 0.2, py - r * 0.15, r * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
        ctx.beginPath();
        ctx.ellipse(
          px + r * 0.15,
          py + r * 0.25,
          r * 0.45,
          r * 0.14,
          0.3,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.restore();

      // Front half of planetary rings (Saturn / Uranus)
      if (planet.hasRings && planet.ringColor) {
        drawRingHalf(
          px,
          py,
          r,
          planet.ringTilt ?? -0.3,
          planet.ringColor,
          true,
        );
      }

      // Earth's orbiting Moon
      if (planet.hasMoon) {
        const moonAngle = prefersReducedMotion ? 0.8 : frame * 0.035;
        const mx = px + Math.cos(moonAngle) * (r * 2.1);
        const my = py + Math.sin(moonAngle) * (r * 1.15);
        ctx.fillStyle = isLight ? "#64748b" : "#e2e8f0";
        ctx.beginPath();
        ctx.arc(mx, my, Math.max(1.5, r * 0.28), 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle astronomical name label
      const labelAlpha = Math.max(
        0.28,
        Math.min(0.78, (depthScale - 0.65) * 1.5),
      );
      ctx.font = '500 9px "Poppins", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = isLight
        ? `rgba(21, 4, 56, ${labelAlpha * 0.72})`
        : `rgba(255, 244, 214, ${labelAlpha * 0.75})`;
      ctx.fillText(planet.name.toUpperCase(), px, py + r + 13);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      if (!prefersReducedMotion) {
        smoothX += (pointerX - smoothX) * 0.04;
        smoothY += (pointerY - smoothY) * 0.04;
      }

      const cx = width * 0.5 + smoothX * 18;
      const cy = height * 0.5 + smoothY * 14;
      const galaxyRadius = Math.min(width, height) * 0.62;
      const solarRadiusX = Math.max(
        width * 0.44,
        Math.min(width, height) * 0.56,
      );
      const solarRadiusY = solarRadiusX * 0.52;
      const tiltY = 0.58;
      const discTiltAngle = -0.22;

      // 1. Deep nebula & galactic core glow
      const coreGlow = ctx.createRadialGradient(
        cx,
        cy,
        0,
        cx,
        cy,
        galaxyRadius * 0.95,
      );
      if (isLight) {
        coreGlow.addColorStop(0, "rgba(250, 205, 10, 0.22)");
        coreGlow.addColorStop(0.28, "rgba(124, 58, 237, 0.12)");
        coreGlow.addColorStop(0.65, "rgba(99, 102, 241, 0.05)");
        coreGlow.addColorStop(1, "rgba(255, 255, 255, 0)");
      } else {
        coreGlow.addColorStop(0, "rgba(255, 214, 120, 0.26)");
        coreGlow.addColorStop(0.24, "rgba(148, 86, 255, 0.18)");
        coreGlow.addColorStop(0.58, "rgba(56, 38, 128, 0.11)");
        coreGlow.addColorStop(1, "rgba(10, 6, 24, 0)");
      }
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, width, height);

      // 2. Multi-depth twinkling background starfield
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const driftX = prefersReducedMotion ? 0 : frame * 0.06 * s.depth;
        const x =
          (((s.xNorm * width + driftX + smoothX * 14 * s.depth) % width) +
            width) %
          width;
        const y =
          (((s.yNorm * height + smoothY * 10 * s.depth) % height) + height) %
          height;
        const twinkle = prefersReducedMotion
          ? 1
          : 0.15 +
            0.85 *
              Math.pow(
                0.5 + 0.5 * Math.sin(frame * s.twinkleSpeed + s.twinklePhase),
                1.5,
              );
        const alpha = s.baseAlpha * twinkle;

        ctx.fillStyle = isLight
          ? `rgba(130, 92, 0, ${alpha * 0.62})`
          : `rgba(255, 248, 226, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, s.size, 0, Math.PI * 2);
        ctx.fill();

        if (s.sparkle && alpha > 0.35) {
          const armLen = s.size * (3.2 + twinkle * 1.4);
          ctx.strokeStyle = isLight
            ? `rgba(180, 130, 0, ${alpha * 0.55})`
            : `rgba(255, 224, 148, ${alpha * 0.85})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(x - armLen, y);
          ctx.lineTo(x + armLen, y);
          ctx.moveTo(x, y - armLen);
          ctx.lineTo(x, y + armLen);
          ctx.stroke();
        }
      }

      // 3. Rotating spiral galaxy stardust
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(discTiltAngle);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const angle =
          p.baseAngle + (prefersReducedMotion ? 0 : frame * p.angularSpeed);
        const r = p.radiusNorm * galaxyRadius + p.radialJitter;
        const gx = Math.cos(angle) * r;
        const gy = Math.sin(angle) * r * tiltY;

        const twinkle = prefersReducedMotion
          ? 1
          : 0.6 + 0.4 * Math.sin(frame * p.twinkleSpeed + p.twinklePhase);
        const a = Math.min(1, p.alpha * twinkle);

        if (isLight) {
          if (p.hueType === "gold") {
            ctx.fillStyle = `rgba(202, 138, 4, ${a * 0.58})`;
          } else if (p.hueType === "violet") {
            ctx.fillStyle = `rgba(109, 40, 217, ${a * 0.45})`;
          } else if (p.hueType === "cyan") {
            ctx.fillStyle = `rgba(37, 99, 235, ${a * 0.36})`;
          } else {
            ctx.fillStyle = `rgba(161, 98, 7, ${a * 0.48})`;
          }
        } else {
          if (p.hueType === "gold") {
            ctx.fillStyle = `rgba(250, 204, 107, ${a})`;
          } else if (p.hueType === "violet") {
            ctx.fillStyle = `rgba(167, 139, 250, ${a * 0.9})`;
          } else if (p.hueType === "cyan") {
            ctx.fillStyle = `rgba(125, 211, 252, ${a * 0.85})`;
          } else {
            ctx.fillStyle = `rgba(255, 250, 235, ${a})`;
          }
        }

        ctx.beginPath();
        ctx.arc(gx, gy, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Tilted planetary orbit paths & asteroid belt
      for (let i = 0; i < MAJOR_PLANETS.length; i++) {
        const pl = MAJOR_PLANETS[i];
        ctx.strokeStyle = isLight
          ? "rgba(158, 113, 0, 0.14)"
          : "rgba(250, 204, 107, 0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          solarRadiusX * pl.orbitNorm,
          solarRadiusY * pl.orbitNorm,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }

      for (let i = 0; i < asteroidBelt.length; i++) {
        const ab = asteroidBelt[i];
        const aAngle = ab.angle + (prefersReducedMotion ? 0 : frame * ab.speed);
        const ax = Math.cos(aAngle) * (solarRadiusX * ab.orbitNorm);
        const ay = Math.sin(aAngle) * (solarRadiusY * ab.orbitNorm);
        ctx.fillStyle = isLight
          ? `rgba(120, 90, 40, ${ab.alpha * 0.45})`
          : `rgba(226, 209, 175, ${ab.alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(ax, ay, ab.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // 5. Compute planet screen coordinates and sort back-to-front for 3D depth
      const cosTilt = Math.cos(discTiltAngle);
      const sinTilt = Math.sin(discTiltAngle);
      const planetInstances = MAJOR_PLANETS.map((planet) => {
        const angle =
          planet.startAngle + (prefersReducedMotion ? 0 : frame * planet.speed);
        const lx = Math.cos(angle) * (solarRadiusX * planet.orbitNorm);
        const ly = Math.sin(angle) * (solarRadiusY * planet.orbitNorm);
        const rx = lx * cosTilt - ly * sinTilt;
        const ry = lx * sinTilt + ly * cosTilt;
        const depthSin = Math.sin(angle); // -1 back, +1 front
        const depthScale = 0.82 + (depthSin + 1) * 0.18;
        return {
          planet,
          px: cx + rx,
          py: cy + ry,
          depthSin,
          depthScale,
        };
      }).sort((a, b) => a.depthSin - b.depthSin);

      for (let i = 0; i < planetInstances.length; i++) {
        const item = planetInstances[i];
        drawPlanet(item.planet, item.px, item.py, item.depthScale, cx, cy);
      }

      // 6. Shooting stars / meteors
      if (!prefersReducedMotion) {
        nextMeteorTimer -= 1;
        if (nextMeteorTimer <= 0) {
          spawnShootingStar();
          nextMeteorTimer = 140 + Math.floor(Math.random() * 160);
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const m = shootingStars[i];
          m.x += m.vx;
          m.y += m.vy;
          m.life += 1;

          const progress = m.life / m.maxLife;
          const opacity =
            progress < 0.2
              ? progress / 0.2
              : Math.max(0, 1 - (progress - 0.2) / 0.8);

          const mag = Math.hypot(m.vx, m.vy) || 1;
          const tailX = m.x - (m.vx / mag) * m.length;
          const tailY = m.y - (m.vy / mag) * m.length;

          const grad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
          grad.addColorStop(0, "rgba(255, 255, 255, 0)");
          grad.addColorStop(
            1,
            isLight
              ? `rgba(180, 120, 0, ${opacity * 0.7})`
              : `rgba(255, 226, 148, ${opacity * 0.95})`,
          );

          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();

          ctx.fillStyle = isLight
            ? `rgba(180, 120, 0, ${opacity * 0.85})`
            : `rgba(255, 255, 255, ${opacity})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
          ctx.fill();

          if (m.life >= m.maxLife) {
            shootingStars.splice(i, 1);
          }
        }
      }
    };

    const tick = () => {
      if (isVisible) {
        frame += 1;
        drawFrame();
      }
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    drawFrame();
    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    const themeObserver = new MutationObserver(() => {
      const next = document.documentElement.classList.contains("light");
      if (next !== isLight) {
        isLight = next;
        drawFrame();
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Ambient drifting nebula clouds */}
      <div className="galaxy-nebula galaxy-nebula-one" />
      <div className="galaxy-nebula galaxy-nebula-two" />
      {/* Real-time rotating spiral galaxy + major orbiting planets + shooting stars */}
      <canvas ref={canvasRef} className="block size-full" />
      {/* Soft radial readability veil behind hero headline */}
      <div className="hero-readability-veil" />
    </div>
  );
}
