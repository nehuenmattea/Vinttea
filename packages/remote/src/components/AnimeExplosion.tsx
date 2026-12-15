const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);

const EMBER_PARTICLES = [
  { angle: 12, dist: 125, delay: 0.02, size: 7 },
  { angle: 44, dist: 150, delay: 0.06, size: 5 },
  { angle: 76, dist: 115, delay: 0.03, size: 8 },
  { angle: 108, dist: 145, delay: 0.08, size: 6 },
  { angle: 140, dist: 130, delay: 0.04, size: 7 },
  { angle: 172, dist: 155, delay: 0.07, size: 5 },
  { angle: 204, dist: 120, delay: 0.02, size: 8 },
  { angle: 236, dist: 148, delay: 0.05, size: 6 },
  { angle: 268, dist: 132, delay: 0.09, size: 7 },
  { angle: 300, dist: 152, delay: 0.04, size: 5 },
  { angle: 332, dist: 122, delay: 0.06, size: 8 },
  { angle: 352, dist: 140, delay: 0.03, size: 6 },
];

export function AnimeExplosion() {
  return (
    <div className="anime-explosion-overlay" aria-hidden="true">
      <div className="ki-screen-flash" />
      <div className="anime-explosion-core">
        <div className="ki-core-halo" />
        <div className="ki-wave wave-1" />
        <div className="ki-wave wave-2" />
        <div className="ki-wave wave-3" />
        <div className="ki-core-orb" />

        {RAY_ANGLES.map((angle, i) => (
          <div
            key={i}
            className={`ki-ray ${i % 2 === 0 ? 'ki-ray-major' : 'ki-ray-minor'}`}
            style={{ '--ray-angle': `${angle}deg` } as Record<string, string>}
          />
        ))}

        {EMBER_PARTICLES.map((p, i) => (
          <div
            key={i}
            className="ki-ember"
            style={
              {
                '--ember-angle': `${p.angle}deg`,
                '--ember-dist': `${p.dist}px`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: `${p.delay}s`,
              } as Record<string, string>
            }
          />
        ))}
      </div>
    </div>
  );
}
