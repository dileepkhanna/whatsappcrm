import { Box, Typography, useTheme, keyframes } from '@mui/material';

/**
 * PageLoader — a clean, abstract loading animation (no logo).
 *
 * Composition:
 *  • Three brand-colored dots orbiting a shared center at staggered offsets
 *  • A soft pulsing ring that expands and fades behind them
 *
 * Pure CSS (no deps), theme-aware, and disabled for reduced-motion users.
 */

// ── Keyframes ────────────────────────────────────────────────────────────────
const orbit = keyframes`
  0%   { transform: rotate(0deg)   translateX(22px) rotate(0deg); }
  100% { transform: rotate(360deg) translateX(22px) rotate(-360deg); }
`;

const pulse = keyframes`
  0%   { transform: scale(0.6); opacity: 0.55; }
  70%  { transform: scale(1.25); opacity: 0; }
  100% { transform: scale(1.25); opacity: 0; }
`;

const dotScale = keyframes`
  0%, 100% { transform: scale(0.7); }
  50%      { transform: scale(1); }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

interface PageLoaderProps {
  /** Optional sub-text under the animation. */
  subtitle?: string;
  /** When true, fills the parent instead of the full viewport. */
  inline?: boolean;
}

const PageLoader = ({ subtitle, inline = false }: PageLoaderProps) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const c1 = isDark ? '#25d366' : '#008069';
  const c2 = isDark ? '#128c7e' : '#25d366';
  const c3 = isDark ? '#4ade80' : '#00bfa5';
  const bg = isDark ? '#0f1114' : '#f6f8fa';
  const ring = isDark ? 'rgba(37,211,102,0.35)' : 'rgba(0,128,105,0.30)';

  const dots = [
    { color: c1, delay: '0s' },
    { color: c2, delay: '-0.4s' },
    { color: c3, delay: '-0.8s' },
  ];

  return (
    <Box
      role="status"
      aria-label="Loading"
      sx={{
        position: inline ? 'relative' : 'fixed',
        inset: inline ? 'auto' : 0,
        width: inline ? '100%' : undefined,
        minHeight: inline ? 280 : '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        bgcolor: bg,
        zIndex: inline ? 'auto' : (t) => t.zIndex.modal + 1,
        animation: `${fadeIn} 0.3s ease both`,
        '@media (prefers-reduced-motion: reduce)': {
          '& *': { animation: 'none !important' },
        },
      }}
    >
      {/* Animation stage */}
      <Box sx={{ position: 'relative', width: 72, height: 72, display: 'grid', placeItems: 'center' }}>
        {/* Pulsing ring behind the dots */}
        <Box
          sx={{
            position: 'absolute',
            width: 72,
            height: 72,
            borderRadius: '50%',
            border: `2px solid ${ring}`,
            animation: `${pulse} 1.6s ease-out infinite`,
          }}
        />
        {/* Orbiting dots */}
        {dots.map((d, i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              width: 14,
              height: 14,
              animation: `${orbit} 1.2s linear ${d.delay} infinite`,
            }}
          >
            <Box
              sx={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                bgcolor: d.color,
                boxShadow: `0 0 8px ${d.color}`,
                animation: `${dotScale} 1.2s ease-in-out ${d.delay} infinite`,
              }}
            />
          </Box>
        ))}
      </Box>

      {subtitle && (
        <Typography sx={{ fontSize: 13, color: 'text.secondary', letterSpacing: 0.3 }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
};

export default PageLoader;
