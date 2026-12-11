// src/components/ParticlesBackground.tsx
import { useEffect, useMemo, useState } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

export function Particles() {
  const [ParticlesComponent, setParticlesComponent] = useState<React.ComponentType<any> | null>(null);
  const [init, setInit] = useState(false);
  const reduced = usePrefersReducedMotion();
  // Celular: menos partículas, sem multiplicador retina e menos quadros por segundo.
  const compact = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

  useEffect(() => {
    const loadParticles = async () => {
      try {
        const { default: Particles, initParticlesEngine } = await import("@tsparticles/react");
        const { loadSlim } = await import("@tsparticles/slim");

        await initParticlesEngine(async (engine) => {
          await loadSlim(engine);
        });

        setParticlesComponent(() => Particles);
        setInit(true);
      } catch (error) {
        console.warn('Particles failed to load:', error);
      }
    };

    loadParticles();
  }, []);

  const options = useMemo(
    () => ({
      fullScreen: { enable: false },
      background: { color: { value: "transparent" } },
      fpsLimit: compact ? 30 : 60,
      interactivity: {
        events: {
          onHover: { enable: !reduced && !compact, mode: "repulse" },
          onClick: { enable: !reduced && !compact, mode: "push" },
          resize: { enable: true },
        },
        modes: {
          repulse: { distance: 120, duration: 0.4 },
          push: { quantity: 4 },
        },
      },
      particles: {
        number: { value: compact ? 110 : 200, density: { enable: true, area: 800 } },
        color: { value: "#ffffff" },
        links: {
          enable: true,
          color: "#2dd4bf",
          distance: compact ? 120 : 150,
          opacity: 0.22,
          width: 1,
        },
        move: {
          // prefers-reduced-motion: as partículas ficam paradas (desenho estático).
          enable: !reduced,
          speed: compact ? 1.2 : 2,
          direction: "none",
          random: true,
          straight: false,
          outModes: { default: "out" as const },
        },
        size: { value: { min: 1, max: 4 } },
        opacity: { value: { min: 0.3, max: 0.8 } },
        shape: { type: "circle" },
      },
      detectRetina: !compact,
    }),
    [reduced, compact]
  );

  if (!ParticlesComponent || !init) return null;

  return (
    <ParticlesComponent
      id="tsparticles"
      className="absolute inset-0 z-0"
      options={options}
    />
  );
}
