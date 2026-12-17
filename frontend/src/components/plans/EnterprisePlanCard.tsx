import { Box, Button, Typography, useTheme } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { parseRates, toLines } from '../../utils/salesContact';

interface Props {
  /** the plan row (pricing_mode = 'contact_sales') */
  plan: any;
  /** called when "Talk to Sales" is pressed */
  onTalkToSales: () => void;
  /** used for the feature list when the admin has not written custom features */
  fallbackFeatures?: string[];
}

const GREEN = '#16a34a';

/**
 * Wide "Enterprise / Custom pricing" card (AiSensy style):
 * title + tagline, "Custom" price, description, Talk to Sales button,
 * optional rates box, and a two-column feature list.
 *
 * Everything except the button text is edited in Admin > Manage Plans.
 */
const EnterprisePlanCard = ({ plan, onTalkToSales, fallbackFeatures = [] }: Props) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const features = toLines(plan.custom_features);
  const shownFeatures = features.length ? features : fallbackFeatures;
  const rates = parseRates(plan.rate_rows);

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: 820,
        mx: 'auto',
        textAlign: 'left',
        borderRadius: 4,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        p: { xs: 2.5, md: 4 },
        boxShadow: isDark ? 'none' : '0 10px 30px rgba(15,23,42,0.06)',
      }}
    >
      {/* Title + price */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h3" sx={{ fontWeight: 800, fontSize: { xs: '1.5rem', md: '1.75rem' }, lineHeight: 1.15, color: 'text.primary' }}>
            {plan.title}
          </Typography>
          {plan.tagline && (
            <Typography sx={{ color: GREEN, fontWeight: 700, fontSize: '0.95rem', mt: 1 }}>{plan.tagline}</Typography>
          )}
        </Box>
        <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
          <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.7rem', md: '2.2rem' }, lineHeight: 1.1, color: 'text.primary' }}>
            Custom
          </Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 12.5, mt: 0.5 }}>Tailored to your scale</Typography>
        </Box>
      </Box>

      {plan.short_description && (
        <Typography sx={{ color: 'text.secondary', fontSize: '0.98rem', lineHeight: 1.7, mt: 2.25 }}>
          {plan.short_description}
        </Typography>
      )}

      <Button
        fullWidth
        variant="outlined"
        onClick={onTalkToSales}
        sx={{
          mt: 3,
          py: 1.35,
          borderRadius: 2.5,
          textTransform: 'none',
          fontWeight: 700,
          fontSize: '1rem',
          color: 'text.primary',
          borderColor: 'text.primary',
          borderWidth: 1.5,
          '&:hover': { borderWidth: 1.5, borderColor: GREEN, bgcolor: isDark ? 'rgba(22,163,74,0.12)' : 'rgba(22,163,74,0.06)' },
        }}
      >
        Talk to Sales
      </Button>

      {/* Rates box */}
      {rates.length > 0 && (
        <Box
          sx={{
            mt: 3,
            borderRadius: 3,
            border: '1px solid',
            borderColor: isDark ? 'rgba(22,163,74,0.35)' : 'rgba(22,163,74,0.2)',
            bgcolor: isDark ? 'rgba(22,163,74,0.10)' : '#f2f8f4',
            p: 2.25,
          }}
        >
          <Typography sx={{ color: GREEN, fontWeight: 800, fontSize: 12.5, letterSpacing: 0.6, textTransform: 'uppercase', mb: 1.25 }}>
            {plan.rates_title || 'Rates'}
          </Typography>
          {rates.map((r) => (
            <Box key={r.label} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.5 }}>
              <Typography sx={{ color: 'text.secondary', fontSize: '0.95rem' }}>{r.label}</Typography>
              <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', color: 'text.primary', textAlign: 'right' }}>{r.value}</Typography>
            </Box>
          ))}
        </Box>
      )}

      {/* Features */}
      {shownFeatures.length > 0 && (
        <Box sx={{ mt: 3, pt: 2.5, borderTop: '1px solid', borderColor: 'divider' }}>
          <Typography sx={{ color: 'text.secondary', fontWeight: 800, fontSize: 12.5, letterSpacing: 0.6, textTransform: 'uppercase', mb: 1.75 }}>
            Features
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 4, rowGap: 1.5 }}>
            {shownFeatures.map((f) => (
              <Box key={f} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <CheckIcon sx={{ fontSize: 20, color: GREEN, flexShrink: 0 }} />
                <Typography sx={{ fontSize: '0.95rem', color: 'text.primary' }}>{f}</Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default EnterprisePlanCard;
