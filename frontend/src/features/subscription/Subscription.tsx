import { useState } from 'react';
import {
  Box, Typography, Button, CircularProgress, Chip,
  Card, CardContent, Stack, Dialog, Collapse, Alert,
  DialogTitle, DialogContent, DialogActions, IconButton, useTheme,
  Checkbox, FormControlLabel,
  LinearProgress, ToggleButton, ToggleButtonGroup,
} from '@mui/material';
import {
  Check as CheckIcon,
  Close as CloseIcon,
  WorkspacePremium as PremiumIcon,
  CalendarToday as CalendarIcon,
  ExpandMore as ExpandIcon,
  ExpandLess as CollapseIcon,
  LockOutlined as LockIcon,
  VerifiedUser as SecureIcon,
  Bolt as BoltIcon,
} from '@mui/icons-material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { subscriptionAPI } from '../../api/subscription.service';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';
import { isSalesPlan, salesHref, sortPlansForDisplay } from '../../utils/salesContact';
import EnterprisePlanCard from '../../components/plans/EnterprisePlanCard';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

// Load the Razorpay Checkout script once
const loadRazorpayScript = (): Promise<boolean> =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const existing = document.getElementById('razorpay-checkout-js');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-js';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

// ─── Feature list ─────────────────────────────────────────────────────────────
const PLAN_FEATURES: { key: string; label: string }[] = [
  { key: 'contact_limit',   label: 'Contact Limit' },
  { key: 'allow_tag',       label: 'Chat Tags' },
  { key: 'allow_note',      label: 'Chat Notes' },
  { key: 'allow_chatbot',   label: 'Chatbot' },
  { key: 'allow_api',       label: 'Cloud API' },
  { key: 'allow_wa_forms',  label: 'Allow WhatsApp Forms' },
  { key: 'qr_account',      label: 'QR Accounts' },
  { key: 'wa_warmer',       label: 'WA Warmer' },
  { key: 'rest_api_qr',     label: 'QR REST API' },
  { key: 'instagram_inbox', label: 'Instagram Inbox' },
  { key: 'allow_ai_voice',  label: 'AI Phone Calling' },
  { key: 'allow_webhook',   label: 'Webhook Automation' },
  { key: 'allow_chat_widget', label: 'Chat Widget' },
  { key: 'allow_agents',    label: 'Team Agents' },
];

// numeric limits shown with a count chip
const COUNT_FEATURES = ['contact_limit', 'qr_account'];

const addonPriceLabel = (a: any) => {
  const price = Number(a.price ?? 0);
  if (price === 0) return 'Free';
  const d = Number(a.plan_duration_in_days) || 30;
  const per = d >= 28 && d <= 31 ? 'month' : d >= 89 && d <= 92 ? 'quarter' : d >= 360 && d <= 366 ? 'year' : `${d} days`;
  return `₹${price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}/${per}`;
};

// ─── GST (added on top of the plan price for Razorpay payments) ──────────────
const GST_PERCENT = 18;
/** total in paise = price × 118. Must match gstPaise() in routes/user.js. */
const gstPaise = (price: number) => Math.round(price * (100 + GST_PERCENT));
const inr = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ─── Terms & conditions shown before paying ──────────────────────────────────
const TERMS: { en: string; highlight?: boolean }[] = [
  {
    en: 'The plan prices shown here apply to customers who already have their own WhatsApp API key and know how to set it up.',
  },
  {
    en: 'If you do not know the WhatsApp API setup, an extra setup fee is charged. Please contact sales for the setup fee details before you pay.',
    highlight: true,
  },
  {
    en: 'If you pay without reading these terms and conditions, the company is not responsible for it.',
  },
];

// ─── Utils ────────────────────────────────────────────────────────────────────
const parsePlan = (user: any) => {
  if (!user?.plan) return null;
  try { return typeof user.plan === 'string' ? JSON.parse(user.plan) : user.plan; }
  catch { return null; }
};

const daysLeft = (s?: string) =>
  s ? Math.max(0, Math.ceil((new Date(s).getTime() - Date.now()) / 86400000)) : null;

const safeArray = (v: any): any[] => (Array.isArray(v) ? v : []);

const safeObj = (v: any): any =>
  v && typeof v === 'object' && !Array.isArray(v) ? v : {};

// ─── Plan Card ────────────────────────────────────────────────────────────────
const PlanCard = ({
  plan, payConfig, qc, isCurrent, user, hasBase, addons = [], popular = false,
}: {
  /** highlight this card as the recommended one */
  popular?: boolean;
  /** add-on plans to list inside a base plan card */
  addons?: any[];
  plan: any; payConfig: any;
  qc: ReturnType<typeof useQueryClient>;
  isCurrent: boolean;
  user: any;
  /** true when the user has an active (non-expired) base plan */
  hasBase: boolean;
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [loading, setLoading] = useState(false);
  const [showMissing, setShowMissing] = useState(false);
  const price = Number(plan.price ?? 0);
  const strike = Number(plan.price_strike ?? 0);
  const isAddon = plan.plan_type === 'addon';
  const isSales = isSalesPlan(plan);
  const isTrial = !isAddon && Number(plan.is_trial) === 1;
  // add-ons sit on top of a base plan, so they cannot be bought without one
  const addonLocked = isAddon && !hasBase;

  const enabledFeatures = PLAN_FEATURES.filter(f => {
    const v = plan[f.key];
    if (f.key === 'contact_limit') return Number(v) > 0;
    return typeof v === 'boolean' ? v : Number(v) > 0;
  });

  // Base plans list every feature (missing ones greyed out) so users can see what
  // they are not getting. Add-ons only list what they unlock.
  const listedFeatures = isAddon
    ? enabledFeatures.map(f => ({ ...f, on: true }))
    : PLAN_FEATURES.map(f => ({ ...f, on: enabledFeatures.includes(f) }));

  // Paid plans must be agreed to first: the button opens the terms dialog, and
  // only "Pay now" there starts the real payment (onGetStarted).
  const [termsOpen, setTermsOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const razorpayOn = Number(payConfig?.rz_active) === 1 && !!payConfig?.rz_id;
  const gstAmount = razorpayOn ? price * (GST_PERCENT / 100) : 0;
  const totalAmount = price + gstAmount;

  const onChoose = () => {
    // Enterprise plans have no online checkout: open the sales contact instead.
    if (isSales) {
      const href = salesHref(plan.sales_contact);
      if (!href) {
        toast.error('Sales contact is not set yet. Please contact support.');
        return;
      }
      window.open(href, '_blank', 'noopener,noreferrer');
      return;
    }
    if (addonLocked) {
      toast.error('Add-ons need an active base plan. Please buy or renew a base plan first.');
      return;
    }
    if (price === 0) {
      onGetStarted(); // free plans have nothing to pay
      return;
    }
    setAgreed(false);
    setTermsOpen(true);
  };

  const onConfirmPay = () => {
    if (!agreed) return;
    setTermsOpen(false);
    onGetStarted();
  };

  const onGetStarted = async () => {
    if (addonLocked) {
      toast.error('Add-ons need an active base plan. Please buy or renew a base plan first.');
      return;
    }
    setLoading(true);
    try {
      if (price === 0) {
        // Free plan: try the one-time trial first; if the user already used
        // their trial, fall back to renew_free_plan so they can re-activate.
        // Free add-ons skip the trial and always use renew_free_plan.
        let r = isAddon
          ? await subscriptionAPI.renewFreePlan(plan.id)
          : await subscriptionAPI.startFreeTrial(plan.id);
        if (!r.data?.success && !isAddon) {
          r = await subscriptionAPI.renewFreePlan(plan.id);
        }
        if (r.data?.success) {
          toast.success(r.data.msg || 'Plan activated!');
          qc.invalidateQueries({ queryKey: ['subscriptionMe'] });
          qc.invalidateQueries({ queryKey: ['user'] });
        } else {
          toast.error(r.data?.msg || 'Failed to activate plan');
        }
        return;
      }

      const razorpayActive = Number(payConfig?.rz_active) === 1 && !!payConfig?.rz_id;
      const stripeActive  = Number(payConfig?.stripe_active) === 1;
      const mercadoActive = Number(payConfig?.mercadopago_active) === 1;
      if (!razorpayActive && !stripeActive && !mercadoActive) {
        toast.error('No payment gateway configured. Contact administrator.');
        return;
      }

      // Razorpay (INR) — client-side checkout, then verify on the backend.
      if (razorpayActive) {
        const ok = await loadRazorpayScript();
        if (!ok || !window.Razorpay) {
          toast.error('Could not load Razorpay. Please try again.');
          return;
        }

        const rzOptions = {
          key: payConfig.rz_id,
          // plan price + 18% GST, in paise. The server captures this exact amount
          // (routes/user.js pay_with_rz), so both sides must use the same formula.
          amount: gstPaise(price),
          currency: 'INR',
          name: payConfig?.app_name || 'Subscription',
          description: `${plan.title} plan (incl. 18% GST)`,
          prefill: {
            name: user?.name || '',
            email: user?.email || '',
            contact: user?.mobile || '',
          },
          theme: { color: '#00796b' },
          handler: async (rzResp: any) => {
            try {
              const verify = await subscriptionAPI.payWithRazorpay({
                rz_payment_id: rzResp.razorpay_payment_id,
                plan: { id: plan.id },
                amount: price,
              });
              if (verify.data?.success) {
                toast.success(verify.data.msg || 'Payment successful!');
                qc.invalidateQueries({ queryKey: ['subscriptionMe'] });
                qc.invalidateQueries({ queryKey: ['user'] });
              } else {
                toast.error(verify.data?.msg || 'Payment could not be verified.');
              }
            } catch (err: any) {
              toast.error(err?.response?.data?.msg || 'Payment verification failed.');
            }
          },
          modal: {
            ondismiss: () => setLoading(false),
          },
        };

        const rz = new window.Razorpay(rzOptions);
        rz.on('payment.failed', (resp: any) => {
          toast.error(resp?.error?.description || 'Payment failed.');
          setLoading(false);
        });
        rz.open();
        return;
      }

      let url = '';
      if (stripeActive) {
        const r = await subscriptionAPI.createStripeSession(plan.id);
        url = r.data?.session?.url || '';
      } else if (mercadoActive) {
        const r = await subscriptionAPI.createMercadoPagoPreference(plan.id);
        url = r.data?.init_point || '';
      }

      if (url) { toast.success('Redirecting to payment…'); window.location.href = url; }
      else { toast.error('Could not get payment URL.'); }
    } catch (e: any) {
      toast.error(e?.response?.data?.msg || 'Payment failed.');
    } finally {
      setLoading(false);
    }
  };

  // ── Visual design ──────────────────────────────────────────────────────────
  const ACCENT = isAddon ? '#7c3aed' : '#00a884';
  const ACCENT_DARK = isAddon ? '#6d28d9' : '#008069';
  const ACCENT_SOFT = isAddon ? (isDark ? 'rgba(124,58,237,0.16)' : '#f3efff') : (isDark ? 'rgba(0,168,132,0.14)' : '#e8f8f4');
  const included = listedFeatures.filter(f => f.on);
  const notIncluded = listedFeatures.filter(f => !f.on);
  const highlights = included.filter(f => COUNT_FEATURES.includes(f.key));
  const plainIncluded = included.filter(f => !COUNT_FEATURES.includes(f.key));
  const savePct = strike > price && price >= 0 ? Math.round(((strike - price) / strike) * 100) : 0;
  const perDay = price > 0 && Number(plan.plan_duration_in_days) > 0
    ? price / Number(plan.plan_duration_in_days)
    : 0;

  const ctaLabel = loading
    ? null
    : isSales
      ? 'Talk to sales'
    : addonLocked
      ? 'Needs a base plan'
      : isCurrent
        ? (isAddon ? 'Extend add-on' : 'Renew plan')
        : (isAddon ? 'Add to my plan' : price === 0 ? 'Start free' : 'Choose plan');

  return (
    <>
    <Card
      elevation={0}
      sx={{
        position: 'relative',
        borderRadius: 3,
        overflow: 'visible',
        height: '100%',
        width: '100%',
        maxWidth: 320,
        mx: 'auto',
        display: 'flex',
        flexDirection: 'column',
        border: '1.5px solid',
        borderColor: isCurrent || popular ? ACCENT : 'divider',
        bgcolor: 'background.paper',
        boxShadow: popular ? '0 10px 24px rgba(0,168,132,0.14)' : 'none',
        transition: 'transform .2s ease, box-shadow .2s ease, border-color .2s ease',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 10px 24px rgba(0,0,0,0.10)', borderColor: ACCENT },
      }}
    >
      {(popular || isCurrent) && (
        <Chip
          icon={popular && !isCurrent ? <BoltIcon sx={{ fontSize: 14, color: '#fff !important' }} /> : <CheckIcon sx={{ fontSize: 14, color: '#fff !important' }} />}
          label={isCurrent ? 'Your current plan' : 'Most popular'}
          size="small"
          sx={{
            position: 'absolute', top: -11, left: '50%', transform: 'translateX(-50%)',
            bgcolor: ACCENT, color: '#fff', fontWeight: 700, fontSize: 11, height: 22, px: 0.25,
            boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
          }}
        />
      )}

      <CardContent sx={{ p: { xs: 2, md: 2.25 }, '&:last-child': { pb: { xs: 2, md: 2.25 } }, flex: 1, display: 'flex', flexDirection: 'column', gap: 0 }}>
        {/* Title + type */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.75, mb: 0.25, flexWrap: 'wrap' }}>
          <Typography sx={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.2px' }}>{plan.title}</Typography>
          {isTrial && <Chip label="Free trial" size="small" sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, height: 22, fontSize: 11 }} />}
          {isAddon && <Chip label="Add-on" size="small" sx={{ bgcolor: ACCENT_SOFT, color: ACCENT_DARK, fontWeight: 700, height: 22, fontSize: 11 }} />}
        </Box>
        {plan.short_description && (
          <Typography sx={{ color: 'text.secondary', fontSize: 12.5, lineHeight: 1.4, mb: 1, textAlign: 'center' }}>
            {plan.short_description}
          </Typography>
        )}

        {/* Price */}
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 0.75, flexWrap: 'wrap', mt: 0.5 }}>
          <Typography sx={{ fontWeight: 800, fontSize: isSales ? '1.5rem' : '1.9rem', lineHeight: 1, color: ACCENT_DARK, letterSpacing: '-0.5px' }}>
            {isSales ? 'Custom pricing' : price === 0 ? 'Free' : `₹${price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
          </Typography>
          {!isSales && price > 0 && (
            <Typography sx={{ color: 'text.secondary', fontSize: 12.5 }}>
              / {Number(plan.plan_duration_in_days)} days
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.75, mt: 0.5, minHeight: 20, flexWrap: 'wrap' }}>
          {isSales && (
            <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>Tailored to your business. Talk to our sales team.</Typography>
          )}
          {!isSales && strike > price && (
            <Typography sx={{ textDecoration: 'line-through', color: 'text.disabled', fontSize: 14 }}>
              ₹{strike.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </Typography>
          )}
          {savePct > 0 && (
            <Chip label={`Save ${savePct}%`} size="small" sx={{ bgcolor: '#fef3c7', color: '#b45309', fontWeight: 700, height: 20, fontSize: 11 }} />
          )}
          {perDay > 0 && (
            <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>≈ ₹{perDay.toFixed(perDay < 10 ? 2 : 0)}/day</Typography>
          )}
        </Box>

        {/* CTA (above the list so it is always visible) */}
        <Button
          fullWidth
          size="large"
          variant={isCurrent || addonLocked ? 'outlined' : 'contained'}
          onClick={onChoose}
          disabled={loading || addonLocked}
          startIcon={addonLocked && !loading ? <LockIcon /> : undefined}
          sx={{
            mt: 1.5, mb: 1.5, borderRadius: 2, fontWeight: 700, textTransform: 'none', py: 0.8, fontSize: 14, boxShadow: 'none',
            ...(isCurrent || addonLocked
              ? { borderColor: ACCENT, color: ACCENT_DARK, borderWidth: 1.5, '&:hover': { borderWidth: 1.5, bgcolor: ACCENT_SOFT } }
              : { bgcolor: ACCENT_DARK, color: '#fff', '&:hover': { bgcolor: ACCENT, boxShadow: '0 8px 18px rgba(0,0,0,0.18)' } }),
          }}
        >
          {loading ? <CircularProgress size={20} color="inherit" /> : ctaLabel}
        </Button>

        {/* Key limits as tiles */}
        {highlights.length > 0 && (
          <Box sx={{ display: 'grid', gridTemplateColumns: highlights.length > 1 ? '1fr 1fr' : '1fr', gap: 0.75, mb: 1.25 }}>
            {highlights.map(f => (
              <Box key={f.key} sx={{ bgcolor: ACCENT_SOFT, borderRadius: 2, px: 1.25, py: 0.6, textAlign: 'center' }}>
                <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: ACCENT_DARK, lineHeight: 1.2 }}>
                  {Number(plan[f.key]).toLocaleString('en-IN')}
                </Typography>
                <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{f.label}</Typography>
              </Box>
            ))}
          </Box>
        )}

        {/* Included */}
        <Typography sx={{ fontWeight: 700, fontSize: 10.5, letterSpacing: 0.6, color: 'text.secondary', mb: 0.75 }}>
          {isAddon ? 'WHAT YOU GET' : 'INCLUDED'}
        </Typography>
        <Stack spacing={0.6} sx={{ mb: notIncluded.length ? 1 : 0.5 }}>
          {plainIncluded.length === 0 && highlights.length === 0 && (
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Basic access</Typography>
          )}
          {plainIncluded.map(f => (
            <Box key={f.key} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: ACCENT_SOFT, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <CheckIcon sx={{ fontSize: 11, color: ACCENT_DARK }} />
              </Box>
              <Typography sx={{ fontSize: 12.5, lineHeight: 1.3 }}>{f.label}</Typography>
            </Box>
          ))}
        </Stack>

        {/* Not included (collapsed) */}
        {notIncluded.length > 0 && (
          <>
            <Button
              size="small"
              onClick={() => setShowMissing(s => !s)}
              endIcon={showMissing ? <CollapseIcon /> : <ExpandIcon />}
              sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 600, fontSize: 12, color: 'text.secondary', px: 0.5, py: 0, minHeight: 0, mb: 0.25 }}
            >
              {showMissing ? 'Hide' : 'See'} {notIncluded.length} not included
            </Button>
            <Collapse in={showMissing} unmountOnExit>
              <Stack spacing={0.6} sx={{ pt: 0.5, pb: 1 }}>
                {notIncluded.map(f => (
                  <Box key={f.key} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: 'action.hover', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <CloseIcon sx={{ fontSize: 10, color: 'text.disabled' }} />
                    </Box>
                    <Typography sx={{ fontSize: 12, color: 'text.disabled', textDecoration: 'line-through' }}>{f.label}</Typography>
                  </Box>
                ))}
              </Stack>
            </Collapse>
          </>
        )}

        {/* Add-ons (charged separately) */}
        {!isAddon && addons.length > 0 && (
          <Box sx={{ mt: 'auto', pt: 1.25, borderTop: '1px dashed', borderColor: 'divider' }}>
            <Typography sx={{ fontWeight: 700, fontSize: 10.5, letterSpacing: 0.6, color: 'text.secondary', mb: 0.75 }}>
              ADD-ONS · CHARGED SEPARATELY
            </Typography>
            <Stack spacing={0.6}>
              {addons.map((a: any) => (
                <Box key={a.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                  <Typography sx={{ fontWeight: 600, fontSize: 12 }}>+ {a.title}</Typography>
                  <Typography sx={{ fontSize: 11, color: '#6d28d9', fontWeight: 700, whiteSpace: 'nowrap' }}>{addonPriceLabel(a)}</Typography>
                </Box>
              ))}
            </Stack>
          </Box>
        )}
      </CardContent>
    </Card>

    {/* Terms & conditions — must be accepted before the payment starts */}
    <Dialog
      open={termsOpen}
      onClose={() => setTermsOpen(false)}
      maxWidth="sm"
      fullWidth
      slotProps={{ paper: { sx: { borderRadius: 4 } } }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Typography sx={{ fontWeight: 800, fontSize: '1.2rem' }}>Terms &amp; Conditions</Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', fontWeight: 400 }}>
          Please read before you pay
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        {/* what you are paying for */}
        <Box sx={{ bgcolor: ACCENT_SOFT, borderRadius: 3, p: 2, mb: 2.5 }}>
          <Typography sx={{ fontWeight: 700, mb: 1 }}>{plan.title}{isAddon ? ' (add-on)' : ''}</Typography>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span>{isAddon ? 'Add-on price' : 'Plan price'}</span>
            <span>{inr(price)}</span>
          </Box>
          {razorpayOn && (
            <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, mt: 0.5 }}>
              <span>GST ({GST_PERCENT}%)</span>
              <span>{inr(gstAmount)}</span>
            </Box>
          )}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 16, mt: 1, pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
            <span>Total to pay</span>
            <span>{inr(totalAmount)}</span>
          </Box>
        </Box>

        <Stack spacing={2}>
          {TERMS.map((t, i) => (
            <Box
              key={i}
              sx={{
                display: 'flex', gap: 1.25,
                ...(t.highlight && { bgcolor: isDark ? 'rgba(245,158,11,0.12)' : '#fffbeb', border: '1px solid', borderColor: '#fcd34d', borderRadius: 2.5, p: 1.5, mx: -0.5 }),
              }}
            >
              <Typography sx={{ fontWeight: 800, color: t.highlight ? '#b45309' : ACCENT_DARK, minWidth: 18 }}>{i + 1}.</Typography>
              <Box>
                <Typography sx={{ fontSize: 14, lineHeight: 1.5, fontWeight: t.highlight ? 600 : 400 }}>{t.en}</Typography>
              </Box>
            </Box>
          ))}
        </Stack>

        <FormControlLabel
          sx={{ mt: 2.5, alignItems: 'flex-start', ml: 0 }}
          control={<Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)} sx={{ pt: 0.5 }} />}
          label={
            <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
              I have read and agree to the Terms &amp; Conditions
            </Typography>
          }
        />
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button onClick={() => setTermsOpen(false)} sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!agreed}
          onClick={onConfirmPay}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 3, px: 3, bgcolor: ACCENT_DARK, boxShadow: 'none', '&:hover': { bgcolor: ACCENT } }}
        >
          Pay now · {inr(totalAmount)}
        </Button>
      </DialogActions>
    </Dialog>
    </>
  );
};

// ─── Main ─────────────────────────────────────────────────────────────────────
const Subscription = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const qc = useQueryClient();
  const [tab, setTab] = useState<'plans' | 'addons'>('plans');

  const { data: meResp,    isLoading: meLoading    } = useQuery({ queryKey: ['subscriptionMe'],   queryFn: subscriptionAPI.getMe });
  const { data: plansResp, isLoading: plansLoading } = useQuery({ queryKey: ['availablePlans'],   queryFn: subscriptionAPI.getAvailablePlans });
  const { data: payResp                            } = useQuery({ queryKey: ['paymentDetails'],   queryFn: subscriptionAPI.getPaymentDetails });

  // Safe extraction
  const rawMe   = meResp?.data;
  const userData  = safeObj(rawMe?.data ?? rawMe);
  const plans     = safeArray(plansResp?.data?.data ?? plansResp?.data);
  const rawPay  = payResp?.data;
  const payConfig = safeObj(rawPay?.data ?? rawPay);

  const activePlan = parsePlan(userData);
  const expiry     = userData?.plan_expire;
  const remaining  = daysLeft(expiry);

  // base plans and add-ons are shown separately
  const basePlans  = sortPlansForDisplay(plans.filter((p: any) => p.plan_type !== 'addon'));
  const addonPlans = plans.filter((p: any) => p.plan_type === 'addon');
  const hasBase    = !!activePlan && remaining !== null && remaining > 0;
  const activeAddons: { id: number; title: string; expires: string }[] = safeArray(activePlan?._addons)
    .filter((a: any) => new Date(a.expires).getTime() > Date.now());
  const activeAddonIds = new Set(activeAddons.map((a) => a.id));

  // progress of the current period
  const totalDays = Number(activePlan?.plan_duration_in_days) || 0;
  const usedPct = totalDays > 0 && remaining !== null
    ? Math.min(100, Math.max(0, Math.round(((totalDays - remaining) / totalDays) * 100)))
    : 0;
  const expiringSoon = hasBase && remaining !== null && remaining <= 7;
  // highlight a normally priced plan (never the enterprise one)
  const fixedBase = basePlans.filter((p: any) => !isSalesPlan(p));
  const enterprisePlans = basePlans.filter((p: any) => isSalesPlan(p));
  const popularId = fixedBase.length >= 3 ? fixedBase[1]?.id : undefined;

  const isLoading = meLoading || plansLoading;
  const handleClose = () => navigate(-1);

  const cardGrid = (count: number) => ({
    display: 'grid',
    gap: { xs: 2.5, md: 2.5 },
    gridTemplateColumns: {
      xs: 'minmax(0, 320px)',
      sm: count > 1 ? 'repeat(2, minmax(0, 320px))' : 'minmax(0, 320px)',
      lg: `repeat(${Math.min(Math.max(count, 1), 3)}, minmax(0, 320px))`,
    },
    justifyContent: 'center',
    alignItems: 'stretch',
    pt: 1.5,
  });

  return (
    <Dialog
      open
      onClose={handleClose}
      maxWidth="lg"
      fullWidth
      scroll="paper"
      slotProps={{ paper: { sx: { borderRadius: 4, maxWidth: 1180, maxHeight: '94vh', bgcolor: isDark ? 'background.paper' : '#f7faf9' } } }}
    >
      {/* ── Header ── */}
      <DialogTitle sx={{ p: 0 }}>
        <Box
          sx={{
            display: 'flex', alignItems: 'center', gap: 2, px: { xs: 2.5, md: 4 }, py: 2.5,
            background: 'linear-gradient(120deg, #006d5b 0%, #00a884 60%, #25d3a8 100%)', color: '#fff',
          }}
        >
          <Box sx={{ width: 46, height: 46, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.2)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <PremiumIcon sx={{ fontSize: 26 }} />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 800, fontSize: '1.3rem', lineHeight: 1.2 }}>Plans &amp; Billing</Typography>
            <Typography sx={{ fontSize: 13, opacity: 0.9 }}>Pick the plan that fits your business. Upgrade or add features anytime.</Typography>
          </Box>
          <IconButton onClick={handleClose} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.15)', '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' } }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
      </DialogTitle>

      {/* ── Body ── */}
      <DialogContent sx={{ p: { xs: 2, md: 4 } }}>
        {isLoading ? (
          <PageLoader inline subtitle="Loading plans…" />
        ) : (
          <>
            {/* Current plan summary */}
            <Box
              sx={{
                borderRadius: 3.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper',
                p: { xs: 2, md: 2.75 }, mb: 3,
              }}
            >
              {hasBase ? (
                <>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                    <Box sx={{ width: 44, height: 44, borderRadius: 3, bgcolor: '#e8f8f4', display: 'grid', placeItems: 'center' }}>
                      <PremiumIcon sx={{ color: '#008069' }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 200 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography sx={{ fontWeight: 800, fontSize: '1.1rem' }}>{activePlan?.title}</Typography>
                        <Chip label="Active" size="small" sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, height: 22, fontSize: 11 }} />
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: 'text.secondary', mt: 0.25 }}>
                        <CalendarIcon sx={{ fontSize: 14 }} />
                        <Typography sx={{ fontSize: 13 }}>
                          Renews / expires {new Date(expiry).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography sx={{ fontWeight: 800, fontSize: '1.6rem', lineHeight: 1, color: expiringSoon ? '#dc2626' : '#008069' }}>{remaining}</Typography>
                      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>days left</Typography>
                    </Box>
                  </Box>
                  {totalDays > 0 && (
                    <LinearProgress
                      variant="determinate"
                      value={usedPct}
                      sx={{
                        mt: 2, height: 8, borderRadius: 4, bgcolor: 'action.hover',
                        '& .MuiLinearProgress-bar': { borderRadius: 4, bgcolor: expiringSoon ? '#dc2626' : '#00a884' },
                      }}
                    />
                  )}
                  {activeAddons.length > 0 && (
                    <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mt: 2, alignItems: 'center' }}>
                      <Typography sx={{ fontSize: 12, color: 'text.secondary', mr: 0.5 }}>Active add-ons:</Typography>
                      {activeAddons.map((a) => (
                        <Chip
                          key={a.id} size="small"
                          label={`${a.title} · till ${new Date(a.expires).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`}
                          sx={{ bgcolor: '#ede9fe', color: '#6d28d9', fontWeight: 600, fontSize: 11, height: 24 }}
                        />
                      ))}
                    </Box>
                  )}
                  {expiringSoon && (
                    <Alert severity="warning" sx={{ mt: 2, borderRadius: 2.5 }}>
                      Your plan ends in {remaining} day{remaining === 1 ? '' : 's'}. Renew below to avoid losing access.
                    </Alert>
                  )}
                </>
              ) : (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ width: 44, height: 44, borderRadius: 3, bgcolor: 'action.hover', display: 'grid', placeItems: 'center' }}>
                    <PremiumIcon sx={{ color: 'text.secondary' }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 800 }}>{activePlan ? 'Your plan has expired' : 'No active plan'}</Typography>
                    <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Choose a plan below to get started.</Typography>
                  </Box>
                </Box>
              )}
            </Box>

            {/* Tabs */}
            {addonPlans.length > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2.5 }}>
                <ToggleButtonGroup
                  exclusive value={tab} onChange={(_, v) => v && setTab(v)}
                  sx={{ bgcolor: 'background.paper', borderRadius: 999, p: 0.5, border: '1px solid', borderColor: 'divider', '& .MuiToggleButtonGroup-grouped': { border: 0, borderRadius: '999px !important' } }}
                >
                  <ToggleButton value="plans" sx={{ textTransform: 'none', fontWeight: 700, px: 3, '&.Mui-selected': { bgcolor: '#008069', color: '#fff', '&:hover': { bgcolor: '#006e5a' } } }}>
                    Plans ({basePlans.length})
                  </ToggleButton>
                  <ToggleButton value="addons" sx={{ textTransform: 'none', fontWeight: 700, px: 3, '&.Mui-selected': { bgcolor: '#6d28d9', color: '#fff', '&:hover': { bgcolor: '#5b21b6' } } }}>
                    Add-ons ({addonPlans.length})
                  </ToggleButton>
                </ToggleButtonGroup>
              </Box>
            )}

            {/* Plans */}
            {tab === 'plans' && (
              fixedBase.length === 0 && enterprisePlans.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 6, borderRadius: 3, border: '1.5px dashed', borderColor: 'divider' }}>
                  <Typography color="text.secondary">No plans available yet.</Typography>
                </Box>
              ) : (
                <>
                  {fixedBase.length > 0 && (
                    <Box sx={cardGrid(fixedBase.length)}>
                      {fixedBase.map((plan: any) => (
                        <PlanCard
                          key={plan.id}
                          plan={plan}
                          payConfig={payConfig}
                          qc={qc}
                          user={userData}
                          hasBase={hasBase}
                          addons={addonPlans}
                          popular={plan.id === popularId}
                          isCurrent={hasBase && (activePlan?.id === plan.id || activePlan?.title === plan.title)}
                        />
                      ))}
                    </Box>
                  )}

                  {/* Enterprise / custom pricing: wide card, no online checkout */}
                  {enterprisePlans.map((ep: any) => (
                    <Box key={ep.id} sx={{ mt: 3.5 }}>
                      <EnterprisePlanCard
                        plan={ep}
                        fallbackFeatures={PLAN_FEATURES.filter((f) => Number(ep[f.key]) > 0).map((f) => f.label)}
                        onTalkToSales={() => {
                          const href = salesHref(ep.sales_contact);
                          if (!href) {
                            toast.error('Sales contact is not set yet. Please contact support.');
                            return;
                          }
                          window.open(href, '_blank', 'noopener,noreferrer');
                        }}
                      />
                    </Box>
                  ))}
                </>
              )
            )}

            {/* Add-ons */}
            {tab === 'addons' && (
              <>
                {!hasBase && (
                  <Alert severity="info" sx={{ mb: 2.5, borderRadius: 2.5 }}>
                    Add-ons work on top of a base plan. Buy or renew a plan first, then come back here.
                  </Alert>
                )}
                <Box sx={cardGrid(addonPlans.length)}>
                  {addonPlans.map((plan: any) => (
                    <PlanCard
                      key={plan.id}
                      plan={plan}
                      payConfig={payConfig}
                      qc={qc}
                      user={userData}
                      hasBase={hasBase}
                      isCurrent={activeAddonIds.has(plan.id)}
                    />
                  ))}
                </Box>
              </>
            )}

            {/* Footer */}
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, flexWrap: 'wrap', mt: 4, color: 'text.secondary' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <SecureIcon sx={{ fontSize: 16, color: '#00a884' }} />
                <Typography sx={{ fontSize: 12.5 }}>Secure online payment</Typography>
              </Box>
              <Typography sx={{ fontSize: 12.5 }}>Prices in ₹ (INR)</Typography>
              <Typography sx={{ fontSize: 12.5 }}>Add-ons are billed separately and expire on their own date</Typography>
            </Box>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default Subscription;
