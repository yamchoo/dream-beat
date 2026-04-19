import { motion } from 'framer-motion'

/**
 * Aurora background — a deep-purple base gradient with four large,
 * slow-drifting color orbs (emerald, cyan, violet, magenta). Fixed to
 * the viewport, sits behind everything else, pointer-events disabled.
 */
export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none"
      style={{
        background:
          'linear-gradient(to bottom, #1a1033 0%, #120822 45%, #0a0618 100%)',
      }}
    >
      {/* Aurora orbs */}
      <Orb
        color="rgba(34, 197, 94, 0.35)"
        size="70vmax"
        initialX="-15%"
        initialY="-10%"
        drift={{ x: [0, 80, -40, 0], y: [0, -60, 30, 0] }}
        duration={26}
      />
      <Orb
        color="rgba(14, 165, 233, 0.3)"
        size="60vmax"
        initialX="55%"
        initialY="-5%"
        drift={{ x: [0, -60, 70, 0], y: [0, 40, -30, 0] }}
        duration={32}
      />
      <Orb
        color="rgba(168, 85, 247, 0.32)"
        size="65vmax"
        initialX="-10%"
        initialY="40%"
        drift={{ x: [0, 60, -30, 0], y: [0, -40, 60, 0] }}
        duration={34}
      />
      <Orb
        color="rgba(236, 72, 153, 0.28)"
        size="55vmax"
        initialX="45%"
        initialY="55%"
        drift={{ x: [0, -50, 40, 0], y: [0, 50, -40, 0] }}
        duration={28}
      />

      {/* Subtle SVG grain for texture — adapted from slack-demo-2 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          opacity: 0.08,
          mixBlendMode: 'overlay',
        }}
      />

      {/* Darken floor a bit so UI stays crisp over bright orbs */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at center, transparent 40%, rgba(10, 6, 24, 0.35) 100%)',
        }}
      />
    </div>
  )
}

type OrbProps = {
  color: string
  size: string
  initialX: string
  initialY: string
  drift: { x: number[]; y: number[] }
  duration: number
}

function Orb({ color, size, initialX, initialY, drift, duration }: OrbProps) {
  return (
    <motion.div
      style={{
        position: 'absolute',
        left: initialX,
        top: initialY,
        width: size,
        height: size,
        borderRadius: '50%',
        background: `radial-gradient(closest-side, ${color}, transparent 70%)`,
        filter: 'blur(40px)',
        willChange: 'transform',
      }}
      animate={{ x: drift.x, y: drift.y }}
      transition={{
        duration,
        repeat: Infinity,
        ease: 'easeInOut',
        repeatType: 'loop',
      }}
    />
  )
}
