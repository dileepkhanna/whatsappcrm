import { useState, useRef, useLayoutEffect, useEffect } from 'react';
import {
  Box, Button, Container, Typography, Card, Chip, Avatar, Stack,
  Divider, IconButton, Rating, useTheme,
  Accordion, AccordionSummary, AccordionDetails, useMediaQuery,
} from '@mui/material';
import { keyframes } from '@mui/system';
import { useNavigate } from 'react-router-dom';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CampaignIcon from '@mui/icons-material/Campaign';
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import InboxIcon from '@mui/icons-material/Inbox';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import WebhookIcon from '@mui/icons-material/Webhook';
import GroupsIcon from '@mui/icons-material/Groups';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import StarIcon from '@mui/icons-material/Star';
import LanguageIcon from '@mui/icons-material/Language';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import BoltIcon from '@mui/icons-material/Bolt';
import { useQuery } from '@tanstack/react-query';
import { isSalesPlan, salesHref, sortPlansForDisplay } from '../../utils/salesContact';
import EnterprisePlanCard from '../../components/plans/EnterprisePlanCard';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { client } from '../../api/client';
import { useThemeMode } from '../../components/common/ThemeProvider';

gsap.registerPlugin(ScrollTrigger);

/* ── Accent (same in both themes) ── */
const GREEN = '#00a884';
const GREEN2 = '#25D366';
const DARK = '#0b3d36';
const CONTAINER = 'lg' as const;

const floaty = keyframes`0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}`;
const marquee = keyframes`from{transform:translateX(-50%)}to{transform:translateX(0)}`;

/* ── Data ── */
const FEATURES = [
  { icon: WhatsAppIcon, c: GREEN, bg: '#e7f7ef', badge: 'Multi-channel', title: 'Connect WhatsApp Your Way', desc: 'Link via QR scan, Meta Embed Login, or manual API setup — QR Plugin and Meta Business API, all in one dashboard.', chips: ['QR connect', 'Meta embed', 'REST API'] },
  { icon: AccountTreeIcon, c: '#6366f1', bg: '#eef2ff', badge: 'No-code', title: 'Automation & Chatbots', desc: 'Build powerful chatbots and automation flows with a drag-and-drop builder. Route conversations and reply instantly.', chips: ['Flow builder', 'WA Chatbot', 'Webhooks'] },
  { icon: CampaignIcon, c: '#f59e0b', bg: '#fff4e5', badge: 'Broadcasting', title: 'Campaigns & Broadcasts', desc: 'Create Meta-approved templates, send bulk campaigns to your phonebook, and track every message live.', chips: ['Templates', 'Bulk send', 'Analytics'] },
  { icon: PhoneInTalkIcon, c: '#ec4899', bg: '#fce7f3', badge: 'AI · Premium', title: 'AI WhatsApp Calling', desc: 'Deploy an AI voice agent that handles calls 24/7. Build call flows, review logs and qualify leads automatically.', chips: ['Call flows', 'Call logs', 'Auto qualify'] },
  { icon: WebhookIcon, c: '#10b981', bg: '#ecfdf5', badge: 'Developer', title: 'Webhooks & REST API', desc: 'Integrate any external tool with webhooks and the Meta REST API. Automate routing and sync data in real time.', chips: ['Webhooks', 'REST API', 'Templates'] },
  { icon: GroupsIcon, c: '#0ea5e9', bg: '#f0f9ff', badge: 'Team', title: 'Inbox, Agents & Tasks', desc: 'Run your whole support team from one unified inbox. Assign chats, track tasks and embed a chat widget on your site.', chips: ['Unified inbox', 'Agents', 'Chat widget'] },
];

const SHOWCASE = [
  { icon: PhoneInTalkIcon, num: '01', label: 'AI Voice Calling', headline: ['AI that answers every', 'WhatsApp call'], desc: 'Deploy an AI voice agent powered by ElevenLabs. Handle inbound calls 24/7, build call flows, and qualify leads automatically.' },
  { icon: InboxIcon, num: '02', label: 'Smart Inbox', headline: ['Every conversation,', 'one place'], desc: 'Assign agents, add labels, write notes and reply — all from a single unified inbox. Works with WhatsApp API, QR and Instagram.' },
  { icon: AccountTreeIcon, num: '03', label: 'Flow Builder', headline: ['Build chatbots', 'without code'], desc: 'Drag-and-drop flow builder with text, media, buttons, conditions, AI and webhook nodes. Design once, deploy everywhere.' },
];

const PLAN_FEATURES = [
  { key: 'contact_limit', label: 'Contact Limit', count: true },
  { key: 'allow_tag', label: 'Chat Tags' },
  { key: 'allow_note', label: 'Notes' },
  { key: 'allow_chatbot', label: 'Chatbot' },
  { key: 'allow_api', label: 'Cloud API' },
  { key: 'qr_account', label: 'QR Accounts', count: true },
  { key: 'wa_warmer', label: 'WA Warmer' },
  { key: 'rest_api_qr', label: 'QR REST API' },
  { key: 'allow_wa_forms', label: 'WhatsApp Forms' },
  { key: 'instagram_inbox', label: 'Instagram Inbox' },
  { key: 'allow_wa_call', label: 'AI WhatsApp Calling' },
  { key: 'allow_ai_voice', label: 'AI Phone Calling' },
  { key: 'ai_voice_minutes', label: 'AI Phone minutes / month', count: true },
  { key: 'allow_webhook', label: 'Webhook Automation' },
  { key: 'allow_chat_widget', label: 'Chat Widget' },
  { key: 'allow_agents', label: 'Team Agents' },
];

/* "₹1,350/month" style label for an add-on */
const periodLabel = (days: number) => {
  const d = Number(days) || 30;
  if (d >= 28 && d <= 31) return 'month';
  if (d >= 89 && d <= 92) return 'quarter';
  if (d >= 360 && d <= 366) return 'year';
  return `${d} days`;
};
const addonPriceLabel = (a: any, currency: string) => {
  const price = Number(a.price ?? 0);
  if (price === 0) return 'Free';
  return `${currency}${price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}/${periodLabel(a.plan_duration_in_days)}`;
};

/* Extra capabilities shown as a chip row under features */
const EVERYTHING = [
  'Kanban Board', 'Instagram Inbox', 'Telegram', 'WhatsApp Forms', 'Chat Widget',
  'WA Warmer', 'AI Replies', 'Team Agents', 'Phonebook', 'Templates', 'Webhooks', 'REST API',
];

/* Why-choose-us comparison rows */
const COMPARISON = [
  'Official WhatsApp Business API + QR devices',
  'No-code chatbot & automation flow builder',
  'AI voice calling that answers 24/7',
  'Unified team inbox with agents & tasks',
  'Bulk broadcasts with live delivery analytics',
  'Developer REST API & webhooks',
];

const LandingPage = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { darkMode, toggleDarkMode } = useThemeMode();
  const [activeTab, setActiveTab] = useState(0);

  const root = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);
  const testimonialsRef = useRef<HTMLDivElement>(null);
  const faqRef = useRef<HTMLDivElement>(null);

  /* ── Theme-aware palette ── */
  const c = {
    page: isDark ? '#0f1114' : '#f6f9f8',
    surface: isDark ? '#1a1d21' : '#ffffff',
    surface2: isDark ? '#22262b' : '#f7f9f9',
    text: isDark ? '#e4e6eb' : '#0f1b17',
    sub: isDark ? '#9aa4b2' : '#5f6b68',
    border: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)',
    navBg: isDark ? 'rgba(20,24,28,0.85)' : 'rgba(255,255,255,0.9)',
    chipBg: isDark ? 'rgba(0,168,132,0.16)' : '#eafaf3',
    chipBorder: isDark ? 'rgba(0,168,132,0.35)' : '#bfeeda',
    heroGlow: isDark ? 'rgba(0,168,132,0.22)' : 'rgba(0,168,132,0.16)',
    dot: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
    shadow: isDark ? '0 18px 40px rgba(0,0,0,0.5)' : '0 18px 40px rgba(0,0,0,0.09)',
  };

  const { data: testimonialsData } = useQuery({ queryKey: ['public-testimonials'], queryFn: async () => (await client.get('/api/admin/get_testi')).data });
  const { data: webData } = useQuery({ queryKey: ['public-web'], queryFn: async () => (await client.get('/api/web/get_web_public')).data });
  const { data: plansData } = useQuery({ queryKey: ['public-plans'], queryFn: async () => (await client.get('/api/user/get_available_plans')).data });
  const { data: brandsData } = useQuery({ queryKey: ['public-brands'], queryFn: async () => (await client.get('/api/admin/get_brands')).data });
  const { data: faqData } = useQuery({ queryKey: ['public-faq'], queryFn: async () => (await client.get('/api/admin/get_faq')).data });

  const testimonials: any[] = testimonialsData?.data || [];
  const web: any = webData?.data?.[0] || webData?.data || {};
  const allPlans: any[] = plansData?.data || [];
  // up to 3 normally priced plans, plus one enterprise ("talk to sales") plan at the end
  const sortedBase: any[] = sortPlansForDisplay(allPlans.filter((p: any) => p.plan_type !== 'addon'));
  const plans: any[] = sortedBase.filter((p: any) => !isSalesPlan(p)).slice(0, 3);
  // the enterprise plan is shown as its own wide card under the plans
  const enterprisePlans: any[] = sortedBase.filter((p: any) => isSalesPlan(p)).slice(0, 1);
  const addonPlans: any[] = allPlans.filter((p: any) => p.plan_type === 'addon').slice(0, 6);
  const brands: any[] = brandsData?.data || [];
  const faqs: any[] = faqData?.data || [];

  const brand = web?.app_name || 'WhatsCRM';
  const logo = web?.logo ? `/media/${web.logo}` : '';
  const currency = web?.currency_symbol || '₹';

  const goSignup = () => navigate('/user/signup');
  const goLogin = () => navigate('/user/login');
  const scrollTo = (r: React.RefObject<HTMLDivElement | null>) => r.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const tab = SHOWCASE[activeTab];

  /* ── Dynamic SEO / Open Graph meta tags from web_public ── */
  useEffect(() => {
    if (!web) return;
    const title = web.page_title || `${brand} — WhatsApp CRM, Chatbot & Broadcast Platform`;
    const desc = web.meta_description || 'Send bulk messages, deploy AI chatbots, run voice-call campaigns and manage your team inbox — all on WhatsApp, no code needed.';
    const img = web.logo ? `${window.location.origin}/media/${web.logo}` : '';
    const url = window.location.origin;

    document.title = title;

    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      if (!content) return;
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', url);
    if (img) setMeta('property', 'og:image', img);
    setMeta('name', 'twitter:card', img ? 'summary_large_image' : 'summary');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', desc);
    if (img) setMeta('name', 'twitter:image', img);

    // Favicon
    if (web.favicon) {
      let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = `/media/${web.favicon}`;
    }
  }, [web, brand]);

  /* ── GSAP animations ── */
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const ctx = gsap.context(() => {
      // Hero entrance timeline
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.gsap-hero-badge', { y: 20, opacity: 0, duration: 0.5 })
        .from('.gsap-hero-title', { y: 30, opacity: 0, duration: 0.7 }, '-=0.2')
        .from('.gsap-hero-sub', { y: 24, opacity: 0, duration: 0.6 }, '-=0.4')
        .from('.gsap-hero-cta', { y: 20, opacity: 0, duration: 0.5, stagger: 0.1 }, '-=0.35')
        .from('.gsap-hero-social', { y: 16, opacity: 0, duration: 0.5 }, '-=0.3')
        .from('.gsap-hero-visual', { x: 40, opacity: 0, duration: 0.8 }, '-=0.7');

      // Scroll-reveal any element tagged .gsap-reveal
      gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none none' },
        });
      });

      // Staggered card grids tagged .gsap-stagger (children animate in sequence)
      gsap.utils.toArray<HTMLElement>('.gsap-stagger').forEach((grid) => {
        gsap.from(grid.children, {
          y: 40,
          opacity: 0,
          duration: 0.6,
          ease: 'power3.out',
          stagger: 0.08,
          scrollTrigger: { trigger: grid, start: 'top 82%', toggleActions: 'play none none none' },
        });
      });

      // Count-up stats: animate 0 → target, formatted (K/M/decimals/suffix)
      gsap.utils.toArray<HTMLElement>('.gsap-count').forEach((el) => {
        const target = parseFloat(el.dataset.target || '0');
        const divide = parseFloat(el.dataset.divide || '1') || 1;
        const suffix = el.dataset.suffix || '';
        const decimals = parseInt(el.dataset.decimals || '0');
        const obj = { v: 0 };
        ScrollTrigger.create({
          trigger: el,
          start: 'top 90%',
          once: true,
          onEnter: () => {
            gsap.to(obj, {
              v: target,
              duration: 1.6,
              ease: 'power2.out',
              onUpdate: () => {
                const shown = obj.v / divide;
                el.textContent = shown.toFixed(decimals) + suffix;
              },
            });
          },
        });
      });

      ScrollTrigger.refresh();
    }, root);

    return () => ctx.revert();
  }, [isDark, plans.length, testimonials.length, brands.length]);

  /* ── Section header ── */
  const SectionHead = ({ eyebrow, title, accent, sub }: { eyebrow: string; title: string; accent?: string; sub?: string }) => (
    <Box className="gsap-reveal" sx={{ textAlign: 'center', maxWidth: 680, mx: 'auto', mb: { xs: 5, md: 7 } }}>
      <Chip label={eyebrow} sx={{ bgcolor: c.chipBg, border: `1px solid ${c.chipBorder}`, color: GREEN, fontWeight: 700, letterSpacing: 0.4, mb: 2.5 }} />
      <Typography component="h2" sx={{ fontWeight: 800, fontSize: { xs: '1.85rem', md: '2.6rem' }, letterSpacing: '-1px', lineHeight: 1.15, mb: 1.5, color: c.text }}>
        {title}{' '}
        {accent && <Box component="span" sx={{ background: `linear-gradient(90deg,${GREEN},${GREEN2})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{accent}</Box>}
      </Typography>
      {sub && <Typography sx={{ color: c.sub, fontSize: { xs: '0.95rem', md: '1.05rem' }, lineHeight: 1.6 }}>{sub}</Typography>}
    </Box>
  );

  return (
    <Box ref={root} sx={{ minHeight: '100vh', bgcolor: c.page, color: c.text }}>
      {/* ══ NAV ══ */}
      <Box component="nav" sx={{ position: 'sticky', top: 0, zIndex: 100, bgcolor: c.navBg, backdropFilter: 'blur(14px)', borderBottom: `1px solid ${c.border}` }}>
        <Container maxWidth={CONTAINER}>
          <Box sx={{ py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              {logo
                ? <Box component="img" src={logo} alt={`${brand} logo`} sx={{ height: 32 }} />
                : <Box sx={{ width: 34, height: 34, borderRadius: 2, bgcolor: GREEN, display: 'grid', placeItems: 'center' }}><WhatsAppIcon sx={{ color: '#fff', fontSize: 20 }} /></Box>}
              <Typography sx={{ fontWeight: 800, fontSize: '1.25rem', color: c.text }}>{brand}</Typography>
            </Box>
            <Stack direction="row" spacing={0.5} sx={{ display: { xs: 'none', md: 'flex' } }}>
              <Button onClick={() => scrollTo(featuresRef)} sx={{ textTransform: 'none', fontWeight: 500, color: c.sub }}>Features</Button>
              <Button onClick={() => scrollTo(pricingRef)} sx={{ textTransform: 'none', fontWeight: 500, color: c.sub }}>Pricing</Button>
              <Button onClick={() => scrollTo(testimonialsRef)} sx={{ textTransform: 'none', fontWeight: 500, color: c.sub }}>Testimonials</Button>
              {faqs.length > 0 && <Button onClick={() => scrollTo(faqRef)} sx={{ textTransform: 'none', fontWeight: 500, color: c.sub }}>FAQ</Button>}
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 0.5, color: c.sub }}>
                <LanguageIcon sx={{ fontSize: 18 }} /><Typography sx={{ fontSize: 13, fontWeight: 500 }}>English</Typography>
              </Box>
              <IconButton size="small" onClick={toggleDarkMode} sx={{ color: c.sub }} aria-label="Toggle dark mode">
                {darkMode ? <LightModeIcon sx={{ fontSize: 20 }} /> : <DarkModeIcon sx={{ fontSize: 20 }} />}
              </IconButton>
              <Button onClick={goLogin} variant="outlined" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 999, borderColor: c.border, color: c.text, px: 2.25 }}>Sign in</Button>
            </Stack>
          </Box>
        </Container>
      </Box>

      {/* ══ HERO ══ */}
      <Box sx={{ position: 'relative', overflow: 'hidden', background: `radial-gradient(900px 460px at 50% -80px, ${c.heroGlow}, transparent 70%)` }}>
        <Box sx={{ position: 'absolute', inset: 0, opacity: 0.6, backgroundImage: `radial-gradient(${c.dot} 1px, transparent 1px)`, backgroundSize: '22px 22px', pointerEvents: 'none' }} />
        <Container maxWidth={CONTAINER} sx={{ position: 'relative' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.05fr 0.95fr' }, gap: { xs: 5, md: 6 }, alignItems: 'center', py: { xs: 7, md: 11 } }}>
            <Box sx={{ textAlign: { xs: 'center', md: 'left' } }}>
              <Chip className="gsap-hero-badge" icon={<BoltIcon sx={{ fontSize: 15, color: `${GREEN} !important` }} />} label="Now with AI Voice Calling" sx={{ bgcolor: c.surface, border: `1px solid ${c.chipBorder}`, color: isDark ? '#7fe7c8' : DARK, fontWeight: 600, mb: 3, boxShadow: c.shadow }} />
              <Typography className="gsap-hero-title" component="h1" sx={{ fontWeight: 800, fontSize: { xs: '2.5rem', sm: '3.1rem', md: '3.8rem' }, letterSpacing: '-2px', lineHeight: 1.08, mb: 2.5, color: c.text }}>
                Grow your business on{' '}
                <Box component="span" sx={{ background: `linear-gradient(90deg,${GREEN},${GREEN2})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>WhatsApp</Box>
              </Typography>
              <Typography className="gsap-hero-sub" sx={{ color: c.sub, fontSize: { xs: '1rem', md: '1.18rem' }, lineHeight: 1.7, mb: 4, maxWidth: 520, mx: { xs: 'auto', md: 0 } }}>
                Send bulk messages, deploy AI chatbots, run voice-call campaigns and manage your whole team inbox — all in one platform, no code needed.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent={{ xs: 'center', md: 'flex-start' }} sx={{ mb: 3 }}>
                <Button className="gsap-hero-cta" onClick={goSignup} variant="contained" endIcon={<ArrowForwardIcon />} sx={{ px: 4, py: 1.5, fontSize: '1.02rem', fontWeight: 700, textTransform: 'none', borderRadius: 999, bgcolor: GREEN, boxShadow: '0 10px 26px rgba(0,168,132,0.4)', '&:hover': { bgcolor: '#008c6e' } }}>Get started free</Button>
                <Button className="gsap-hero-cta" onClick={goLogin} variant="outlined" startIcon={<WhatsAppIcon />} sx={{ px: 4, py: 1.5, fontSize: '1.02rem', fontWeight: 700, textTransform: 'none', borderRadius: 999, borderColor: c.border, color: c.text, '&:hover': { borderColor: GREEN, bgcolor: 'rgba(0,168,132,0.06)' } }}>Sign in</Button>
              </Stack>
              <Stack className="gsap-hero-social" direction="row" spacing={1.5} alignItems="center" justifyContent={{ xs: 'center', md: 'flex-start' }}>
                <Stack direction="row" sx={{ '& > *': { ml: '-8px !important' }, ml: '8px !important' }}>
                  {['SJ', 'ML', 'PS', 'CR', 'AK'].map((n, i) => (
                    <Avatar key={i} sx={{ width: 30, height: 30, fontSize: 10, fontWeight: 700, bgcolor: [GREEN, '#f59e0b', '#6366f1', '#ec4899', '#0ea5e9'][i], border: `2px solid ${c.surface}` }}>{n}</Avatar>
                  ))}
                </Stack>
                <Box sx={{ textAlign: 'left' }}>
                  <Rating value={5} readOnly size="small" icon={<StarIcon sx={{ color: '#f59e0b', fontSize: 15 }} />} emptyIcon={<StarIcon sx={{ fontSize: 15, color: c.border }} />} />
                  <Typography sx={{ fontSize: 12, color: c.sub, mt: -0.25 }}>Loved by <b>50,000+</b> businesses</Typography>
                </Box>
              </Stack>
            </Box>

            {/* mock chat */}
            <Box className="gsap-hero-visual" sx={{ display: 'flex', justifyContent: 'center' }}>
              <Box sx={{ position: 'relative', width: { xs: 290, sm: 330 } }}>
                <Box sx={{ borderRadius: 5, overflow: 'hidden', border: '9px solid #0b141a', boxShadow: '0 30px 70px rgba(11,20,26,0.35)', bgcolor: '#fff', animation: `${floaty} 6s ease-in-out infinite` }}>
                  <Box sx={{ bgcolor: DARK, px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Avatar sx={{ width: 34, height: 34, bgcolor: '#fff', color: DARK }}><WhatsAppIcon fontSize="small" /></Avatar>
                    <Box><Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>{brand} Bot</Typography><Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>online</Typography></Box>
                  </Box>
                  <Box sx={{ p: 1.75, bgcolor: '#e5ddd5', minHeight: 300, display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {[{ me: false, t: 'Hi! 👋 How can I help today?' }, { me: true, t: 'Show me your pricing' }, { me: false, t: 'Sure! Starter, Pro & Business 🚀' }, { me: true, t: 'Sign me up!' }].map((m, i) => (
                      <Box key={i} sx={{ alignSelf: m.me ? 'flex-end' : 'flex-start', bgcolor: m.me ? '#dcf8c6' : '#fff', color: '#111', px: 1.5, py: 1, borderRadius: 2, maxWidth: '82%', fontSize: 13, boxShadow: '0 1px 1px rgba(0,0,0,0.08)' }}>
                        {m.t}{m.me && <DoneAllIcon sx={{ fontSize: 14, color: GREEN, ml: 0.5, verticalAlign: 'middle' }} />}
                      </Box>
                    ))}
                  </Box>
                </Box>
                <Card sx={{ position: 'absolute', top: 14, left: { xs: -6, sm: -26 }, px: 1.5, py: 1, borderRadius: 3, display: 'flex', alignItems: 'center', gap: 1, boxShadow: c.shadow, bgcolor: c.surface, animation: `${floaty} 5s ease-in-out infinite` }}>
                  <CampaignIcon sx={{ color: '#f59e0b', fontSize: 20 }} /><Box><Typography sx={{ fontWeight: 800, fontSize: 12, lineHeight: 1, color: c.text }}>12,480</Typography><Typography sx={{ fontSize: 9, color: c.sub }}>sent today</Typography></Box>
                </Card>
                <Card sx={{ position: 'absolute', bottom: 26, right: { xs: -6, sm: -22 }, px: 1.5, py: 1, borderRadius: 3, display: 'flex', alignItems: 'center', gap: 1, boxShadow: c.shadow, bgcolor: c.surface, animation: `${floaty} 7s ease-in-out infinite` }}>
                  <CheckCircleIcon sx={{ color: GREEN, fontSize: 20 }} /><Box><Typography sx={{ fontWeight: 800, fontSize: 12, lineHeight: 1, color: c.text }}>98%</Typography><Typography sx={{ fontSize: 9, color: c.sub }}>delivered</Typography></Box>
                </Card>
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* ══ STATS (count-up) ══ */}
      <Container maxWidth={CONTAINER}>
        <Box className="gsap-reveal" sx={{ mt: { xs: -2, md: -4 }, mb: { xs: 7, md: 10 }, p: { xs: 3, md: 4 }, borderRadius: 4, bgcolor: c.surface, boxShadow: c.shadow, border: `1px solid ${c.border}`, display: 'grid', gridTemplateColumns: { xs: 'repeat(2,1fr)', sm: 'repeat(4,1fr)' }, gap: 3, textAlign: 'center' }}>
          {[
            { target: 50000, suffix: 'K+', divide: 1000, label: 'Businesses' },
            { target: 1000000, suffix: 'M+', divide: 1000000, label: 'Messages / day' },
            { target: 99.9, suffix: '%', divide: 1, label: 'Uptime SLA', decimals: 1 },
            { target: 150, suffix: '+', divide: 1, label: 'Countries' },
          ].map((s) => (
            <Box key={s.label}>
              <Typography
                className="gsap-count"
                data-target={s.target}
                data-divide={s.divide}
                data-suffix={s.suffix}
                data-decimals={s.decimals ?? 0}
                sx={{ fontWeight: 800, fontSize: { xs: '1.7rem', md: '2.2rem' }, color: GREEN }}
              >
                0{s.suffix}
              </Typography>
              <Typography sx={{ color: c.sub, fontWeight: 500, fontSize: { xs: 12, md: 14 } }}>{s.label}</Typography>
            </Box>
          ))}
        </Box>
      </Container>

      {/* ══ FEATURES ══ */}
      <Box ref={featuresRef} sx={{ scrollMarginTop: 80 }}>
        <Container maxWidth={CONTAINER} sx={{ py: { xs: 5, md: 8 } }}>
          <SectionHead eyebrow="ALL-IN-ONE PLATFORM" title="Everything you need to" accent="sell on WhatsApp" sub="One platform for conversations, automation and growth — no juggling multiple tools." />
          <Box className="gsap-stagger" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)', md: 'repeat(3,1fr)' }, gap: 3 }}>
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title} elevation={0} sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 4, border: `1px solid ${c.border}`, bgcolor: c.surface, p: 3, transition: 'transform .25s, box-shadow .25s', '&:hover': { transform: 'translateY(-6px)', boxShadow: c.shadow } }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box sx={{ width: 52, height: 52, borderRadius: 3, bgcolor: isDark ? `${f.c}22` : f.bg, display: 'grid', placeItems: 'center' }}><Icon sx={{ fontSize: 26, color: f.c }} /></Box>
                    <Chip label={f.badge} size="small" sx={{ bgcolor: `${f.c}22`, color: f.c, fontWeight: 700, fontSize: 11, borderRadius: 999 }} />
                  </Box>
                  <Typography sx={{ fontWeight: 700, fontSize: '1.1rem', mb: 1, color: c.text }}>{f.title}</Typography>
                  <Typography sx={{ color: c.sub, fontSize: '0.9rem', lineHeight: 1.7, mb: 2, flex: 1 }}>{f.desc}</Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {f.chips.map((ch) => (
                      <Box key={ch} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <CheckCircleIcon sx={{ fontSize: 14, color: f.c }} />
                        <Typography sx={{ fontSize: 12, fontWeight: 600, color: c.text }}>{ch}</Typography>
                      </Box>
                    ))}
                  </Stack>
                </Card>
              );
            })}
          </Box>

          {/* Everything-included chip row */}
          <Box className="gsap-reveal" sx={{ mt: 5, textAlign: 'center' }}>
            <Typography sx={{ color: c.sub, fontWeight: 600, mb: 2, fontSize: 14 }}>…and everything else included</Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap justifyContent="center">
              {EVERYTHING.map((e) => (
                <Chip key={e} label={e} sx={{ bgcolor: c.surface, border: `1px solid ${c.border}`, color: c.text, fontWeight: 600, fontSize: 12.5 }} />
              ))}
            </Stack>
          </Box>
        </Container>
      </Box>

      {/* ══ WHY CHOOSE US ══ */}
      <Container maxWidth={CONTAINER} sx={{ py: { xs: 5, md: 8 } }}>
        <Box
          className="gsap-reveal"
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: { xs: 4, md: 6 },
            alignItems: 'center',
            p: { xs: 3, md: 5 },
            borderRadius: 5,
            bgcolor: c.surface,
            border: `1px solid ${c.border}`,
            boxShadow: c.shadow,
          }}
        >
          <Box>
            <Chip label="WHY CHOOSE US" sx={{ bgcolor: c.chipBg, border: `1px solid ${c.chipBorder}`, color: GREEN, fontWeight: 700, mb: 2 }} />
            <Typography component="h2" sx={{ fontWeight: 800, fontSize: { xs: '1.7rem', md: '2.3rem' }, letterSpacing: '-1px', lineHeight: 1.15, mb: 1.5, color: c.text }}>
              One platform.{' '}
              <Box component="span" sx={{ background: `linear-gradient(90deg,${GREEN},${GREEN2})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Everything WhatsApp.</Box>
            </Typography>
            <Typography sx={{ color: c.sub, lineHeight: 1.7, mb: 3 }}>
              Stop stitching together five different tools. {brand} brings messaging, automation, calling, analytics and your whole team into a single dashboard.
            </Typography>
            <Button onClick={goSignup} variant="contained" endIcon={<ArrowForwardIcon />} sx={{ px: 3.5, py: 1.25, fontWeight: 700, textTransform: 'none', borderRadius: 999, bgcolor: GREEN, '&:hover': { bgcolor: '#008c6e' } }}>
              Start free today
            </Button>
          </Box>
          <Stack spacing={1.5}>
            {COMPARISON.map((row) => (
              <Box key={row} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25, p: 1.5, borderRadius: 2, bgcolor: c.surface2, border: `1px solid ${c.border}` }}>
                <CheckCircleIcon sx={{ fontSize: 20, color: GREEN, mt: 0.1, flexShrink: 0 }} />
                <Typography sx={{ color: c.text, fontWeight: 500, fontSize: '0.95rem' }}>{row}</Typography>
              </Box>
            ))}
          </Stack>
        </Box>
      </Container>

      {/* ══ SHOWCASE ══ */}
      <Container maxWidth={CONTAINER} sx={{ py: { xs: 5, md: 8 } }}>
        <Stack className="gsap-reveal" direction="row" sx={{ mb: 5, mx: 'auto', maxWidth: 560, p: 0.5, borderRadius: 999, bgcolor: c.surface, border: `1px solid ${c.border}`, boxShadow: c.shadow }}>
          {SHOWCASE.map((t, i) => {
            const TIcon = t.icon; const sel = i === activeTab;
            return (
              <Box key={t.label} role="button" tabIndex={0} aria-label={`Show ${t.label}`} onClick={() => setActiveTab(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setActiveTab(i); }} sx={{ flex: 1, py: 1.25, px: 1, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, borderRadius: 999, bgcolor: sel ? GREEN : 'transparent', color: sel ? '#fff' : c.sub, transition: 'all .2s' }}>
                <TIcon sx={{ fontSize: 18 }} />
                <Typography sx={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', display: { xs: 'none', sm: 'block' } }}>{t.label}</Typography>
              </Box>
            );
          })}
        </Stack>
        <Box className="gsap-reveal" sx={{ textAlign: 'center', maxWidth: 640, mx: 'auto', mb: 5 }}>
          <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.8rem', md: '2.5rem' }, letterSpacing: '-1px', lineHeight: 1.15, mb: 1.5, color: c.text }}>
            {tab.headline[0]}{' '}
            <Box component="span" sx={{ background: `linear-gradient(90deg,${GREEN},${GREEN2})`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{tab.headline[1]}</Box>
          </Typography>
          <Typography sx={{ color: c.sub, fontSize: '1rem', lineHeight: 1.7 }}>{tab.desc}</Typography>
        </Box>
        <Box className="gsap-reveal" sx={{ maxWidth: 860, mx: 'auto', borderRadius: 3, overflow: 'hidden', boxShadow: c.shadow, border: `1px solid ${c.border}` }}>
          <Box sx={{ bgcolor: isDark ? '#2a2e33' : '#eceef0', px: 2, py: 1, display: 'flex', alignItems: 'center', gap: 0.75 }}>
            {['#ff5f57', '#febc2e', '#28c840'].map((col) => <Box key={col} sx={{ width: 11, height: 11, borderRadius: '50%', bgcolor: col }} />)}
            <Box sx={{ flex: 1, ml: 2, bgcolor: c.surface, borderRadius: 1, py: 0.5, px: 1.5 }}><Typography sx={{ fontSize: 11, color: c.sub }}>app.{brand.toLowerCase()}.com/{tab.label.toLowerCase().replace(/\s/g, '-')}</Typography></Box>
          </Box>
          <Box sx={{ display: 'flex', bgcolor: c.surface, height: { xs: 280, md: 420 } }}>
            <Box sx={{ width: 210, bgcolor: c.surface2, borderRight: `1px solid ${c.border}`, p: 2, display: { xs: 'none', md: 'block' } }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}><WhatsAppIcon sx={{ color: GREEN, fontSize: 22 }} /><Typography sx={{ fontWeight: 700, fontSize: 14, color: c.text }}>{tab.label}</Typography></Box>
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <Box key={n} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1.25, borderBottom: `1px solid ${c.border}` }}>
                  <Box sx={{ width: 30, height: 30, borderRadius: '50%', bgcolor: n === 0 ? GREEN : c.border }} />
                  <Box sx={{ flex: 1 }}><Box sx={{ width: '70%', height: 7, borderRadius: 1, bgcolor: c.border, mb: 0.6 }} /><Box sx={{ width: '45%', height: 6, borderRadius: 1, bgcolor: c.border, opacity: 0.6 }} /></Box>
                </Box>
              ))}
            </Box>
            <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', p: 3 }}>
              <Stack spacing={1.5} alignItems="center">
                <Box sx={{ width: 60, height: 60, borderRadius: '50%', bgcolor: `${GREEN}22`, display: 'grid', placeItems: 'center' }}>{(() => { const TI = tab.icon; return <TI sx={{ fontSize: 30, color: GREEN }} />; })()}</Box>
                <Typography sx={{ fontWeight: 700, color: c.text }}>{tab.label}</Typography>
                <Typography sx={{ color: c.sub, fontSize: 13, textAlign: 'center', maxWidth: 320 }}>{tab.desc}</Typography>
              </Stack>
            </Box>
          </Box>
        </Box>
      </Container>

      {/* ══ PARTNERS marquee ══ */}
      {brands.length > 0 && (
        <Box className="gsap-reveal" sx={{ py: { xs: 4, md: 6 } }}>
          <Container maxWidth={CONTAINER}>
            <Typography sx={{ textAlign: 'center', color: c.sub, fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase', fontSize: 13, mb: 4 }}>Trusted by teams &amp; partners worldwide</Typography>
          </Container>
          <Box sx={{ position: 'relative', overflow: 'hidden', maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)', '&:hover .marquee-track': { animationPlayState: 'paused' } }}>
            <Box className="marquee-track" sx={{ display: 'flex', width: 'max-content', gap: 4, px: 3, animation: `${marquee} ${Math.max(12, brands.length * 2.2)}s linear infinite` }}>
              {[...brands, ...brands].map((b: any, i: number) => (
                <Box key={`${b.id}-${i}`} sx={{ height: 110, minWidth: 220, px: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: c.surface, borderRadius: 4, border: `1px solid ${c.border}`, boxShadow: c.shadow, flexShrink: 0 }}>
                  <Box component="img" src={`/media/${b.filename}`} alt="partner" sx={{ maxHeight: 72, maxWidth: 180, objectFit: 'contain', filter: isDark ? 'grayscale(1) brightness(2)' : 'grayscale(1)', opacity: 0.85, transition: 'filter .2s, opacity .2s', '&:hover': { filter: 'none', opacity: 1 } }} />
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      )}

      {/* ══ PRICING ══ */}
      {(plans.length > 0 || enterprisePlans.length > 0) && (
        <Box ref={pricingRef} sx={{ scrollMarginTop: 80 }}>
          <Container maxWidth={CONTAINER} sx={{ py: { xs: 5, md: 8 } }}>
            <SectionHead eyebrow="SIMPLE PRICING" title="Plans for every" accent="team size" sub="Start free, scale as you grow. No hidden fees, cancel anytime." />
            <Box className="gsap-stagger" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: plans.length > 1 ? 'repeat(2,1fr)' : '1fr', lg: `repeat(${Math.min(plans.length, 4)},1fr)` }, gap: 3, alignItems: 'stretch', maxWidth: plans.length < 3 ? 760 : '100%', mx: 'auto' }}>
              {plans.map((p: any, idx: number) => {
                const isSales = isSalesPlan(p);
                const featured = !isSales && (idx === 1 || plans.length === 1);
                const price = Number(p.price ?? 0);
                const strike = Number(p.price_strike ?? 0);
                // every feature is listed: the ones this plan has first, then the ones it does not
                const allFeats = PLAN_FEATURES.map((f) => ({ ...f, on: f.count ? Number(p[f.key]) > 0 : (typeof p[f.key] === 'boolean' ? p[f.key] : Number(p[f.key]) > 0) }));
                const feats = [...allFeats.filter((f) => f.on), ...allFeats.filter((f) => !f.on)];
                return (
                  <Card key={p.id} elevation={0} sx={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 4, overflow: 'visible', p: 3.5, border: featured ? `2px solid ${GREEN}` : `1px solid ${c.border}`, bgcolor: featured ? (isDark ? 'rgba(0,168,132,0.10)' : 'rgba(0,168,132,0.035)') : c.surface, boxShadow: featured ? '0 24px 50px rgba(0,168,132,0.18)' : 'none' }}>
                    {featured && <Chip icon={<StarIcon sx={{ fontSize: 13, color: '#fff !important' }} />} label="Most Popular" size="small" sx={{ position: 'absolute', top: -13, left: '50%', transform: 'translateX(-50%)', bgcolor: GREEN, color: '#fff', fontWeight: 700 }} />}
                    <Box sx={{ width: 46, height: 46, borderRadius: 3, bgcolor: featured ? `${GREEN}22` : c.surface2, display: 'grid', placeItems: 'center', mb: 2 }}><WhatsAppIcon sx={{ fontSize: 24, color: featured ? GREEN : c.sub }} /></Box>
                    <Typography sx={{ fontWeight: 700, fontSize: '1.2rem', color: c.text }}>{p.title}</Typography>
                    <Chip label={isSales ? 'Enterprise' : price === 0 ? 'Free' : 'Paid'} size="small" sx={{ width: 'fit-content', bgcolor: isSales ? 'rgba(245,158,11,0.18)' : price === 0 ? 'rgba(34,197,94,0.18)' : `${GREEN}22`, color: isSales ? '#d97706' : price === 0 ? '#22c55e' : GREEN, fontWeight: 700, fontSize: 11, my: 1 }} />
                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}>
                      {!isSales && strike > 0 && <Typography sx={{ textDecoration: 'line-through', color: c.sub }}>{currency}{strike}</Typography>}
                      <Typography sx={{ fontWeight: 800, fontSize: isSales ? '1.7rem' : '2rem', color: c.text }}>{isSales ? 'Custom pricing' : price === 0 ? 'Free' : `${currency}${price.toFixed(2)}`}</Typography>
                    </Box>
                    <Typography sx={{ color: c.sub, fontSize: 13, mb: 2.5 }}>{isSales ? 'Tailored to your business' : <>For <b>{p.plan_duration_in_days}</b> days</>}</Typography>
                    <Button
                      onClick={() => {
                        if (!isSales) return goSignup();
                        const href = salesHref(p.sales_contact);
                        if (href) window.open(href, '_blank', 'noopener,noreferrer');
                        else goSignup();
                      }}
                      fullWidth
                      variant={featured || isSales ? 'contained' : 'outlined'}
                      sx={{ borderRadius: 999, textTransform: 'none', fontWeight: 700, py: 1.2, mb: 3, ...(isSales ? { bgcolor: '#111b21', color: '#fff', '&:hover': { bgcolor: '#2a3942' } } : featured ? { bgcolor: GREEN, '&:hover': { bgcolor: '#008c6e' } } : { borderColor: c.border, color: c.text, '&:hover': { borderColor: GREEN } }) }}
                    >
                      {isSales ? 'Talk to sales' : 'Get Started'}
                    </Button>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.85rem', mb: 1.5, color: c.text }}>What's included</Typography>
                    <Stack spacing={1.1} sx={{ flex: 1 }}>
                      {feats.map((f) => (
                        <Box key={f.key} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {f.on
                            ? <CheckCircleIcon sx={{ fontSize: 18, color: GREEN }} />
                            : <CancelIcon sx={{ fontSize: 18, color: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.22)' }} />}
                          <Typography sx={{ fontSize: '0.88rem', color: f.on ? c.text : c.sub, opacity: f.on ? 1 : 0.7, textDecoration: f.on ? 'none' : 'line-through' }}>{f.label}</Typography>
                          {f.on && f.count && <Chip label={Number(p[f.key]).toLocaleString()} size="small" sx={{ ml: 0.5, height: 20, fontSize: 11, bgcolor: c.chipBg, color: GREEN, fontWeight: 700 }} />}
                        </Box>
                      ))}
                    </Stack>

                    {/* Add-ons (charged separately), like AiSensy */}
                    {addonPlans.length > 0 && (
                      <Box sx={{ mt: 2.5, pt: 2, borderTop: `1px solid ${c.border}` }}>
                        <Typography sx={{ fontWeight: 700, fontSize: 11, letterSpacing: 0.6, color: c.sub, mb: 1.25 }}>ADD-ONS</Typography>
                        <Stack spacing={1.25}>
                          {addonPlans.map((a: any) => (
                            <Box key={a.id} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                              <CheckCircleIcon sx={{ fontSize: 17, color: GREEN, mt: '2px' }} />
                              <Box>
                                <Typography sx={{ fontWeight: 700, fontSize: '0.85rem', color: c.text, lineHeight: 1.3 }}>{a.title}</Typography>
                                <Typography sx={{ fontSize: 11.5, color: c.sub }}>{addonPriceLabel(a, currency)} · charged separately</Typography>
                              </Box>
                            </Box>
                          ))}
                        </Stack>
                      </Box>
                    )}
                  </Card>
                );
              })}
            </Box>

            {/* Enterprise / custom pricing card, full width under the plans */}
            {enterprisePlans.map((ep: any) => (
              <Box key={ep.id} sx={{ mt: { xs: 4, md: 5 } }}>
                <EnterprisePlanCard
                  plan={ep}
                  fallbackFeatures={PLAN_FEATURES.filter((f) => (f.count ? Number(ep[f.key]) > 0 : Number(ep[f.key]) > 0)).map((f) => f.label)}
                  onTalkToSales={() => {
                    const href = salesHref(ep.sales_contact);
                    if (href) window.open(href, '_blank', 'noopener,noreferrer');
                    else goSignup();
                  }}
                />
              </Box>
            ))}
          </Container>
        </Box>
      )}

      {/* ══ TESTIMONIALS ══ */}
      {testimonials.length > 0 && (
        <Box ref={testimonialsRef} sx={{ scrollMarginTop: 80 }}>
          <Container maxWidth={CONTAINER} sx={{ py: { xs: 5, md: 8 } }}>
            <SectionHead eyebrow="CUSTOMER STORIES" title="Loved by" accent="50,000+ teams" sub={`Real results from real teams — see how ${brand} helps businesses grow on WhatsApp.`} />
            <Box className="gsap-stagger" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)', md: 'repeat(3,1fr)' }, gap: 3, alignItems: 'stretch' }}>
              {testimonials.map((t: any) => (
                <Card key={t.id} elevation={0} sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 4, border: `1px solid ${c.border}`, bgcolor: c.surface, p: 3 }}>
                  <Box sx={{ width: 42, height: 42, borderRadius: 2.5, bgcolor: c.chipBg, display: 'grid', placeItems: 'center', mb: 2 }}><FormatQuoteIcon sx={{ fontSize: 22, color: GREEN }} /></Box>
                  <Rating value={5} readOnly size="small" sx={{ mb: 1.5 }} icon={<StarIcon sx={{ color: '#f59e0b', fontSize: 17 }} />} emptyIcon={<StarIcon sx={{ fontSize: 17, color: c.border }} />} />
                  <Typography sx={{ color: c.sub, fontStyle: 'italic', lineHeight: 1.75, mb: 2.5, fontSize: '0.92rem', flex: 1 }}>"{t.description}"</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar src={t.image ? `/media/${t.image}` : ''} sx={{ width: 40, height: 40, bgcolor: GREEN, fontWeight: 700, fontSize: 14 }}>{t.reviewer_name?.slice(0, 2).toUpperCase()}</Avatar>
                    <Box><Typography sx={{ fontWeight: 700, fontSize: '0.88rem', color: c.text }}>{t.reviewer_name}</Typography><Typography sx={{ color: c.sub, fontSize: '0.78rem' }}>{t.position}</Typography></Box>
                  </Box>
                </Card>
              ))}
            </Box>
          </Container>
        </Box>
      )}

      {/* ══ FAQ ══ */}
      {faqs.length > 0 && (
        <Box ref={faqRef} sx={{ scrollMarginTop: 80 }}>
          <Container maxWidth="md" sx={{ py: { xs: 5, md: 8 } }}>
            <SectionHead eyebrow="FAQ" title="Frequently asked" accent="questions" sub="Everything you need to know before getting started." />
            <Box className="gsap-reveal">
              {faqs.map((f: any) => (
                <Accordion
                  key={f.id}
                  disableGutters
                  elevation={0}
                  sx={{
                    mb: 1.5, borderRadius: '12px !important', bgcolor: c.surface,
                    border: `1px solid ${c.border}`, '&:before': { display: 'none' },
                    overflow: 'hidden',
                  }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: GREEN }} />} sx={{ px: 2.5, py: 0.5 }}>
                    <Typography sx={{ fontWeight: 700, color: c.text, fontSize: '1rem' }}>{f.question}</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 2.5, pb: 2.5, pt: 0 }}>
                    <Typography sx={{ color: c.sub, lineHeight: 1.75 }}>{f.answer}</Typography>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>
          </Container>
        </Box>
      )}

      {/* ══ CTA ══ */}
      <Container maxWidth={CONTAINER} sx={{ py: { xs: 5, md: 8 } }}>
        <Box className="gsap-reveal" sx={{ borderRadius: 5, px: { xs: 3, md: 8 }, py: { xs: 6, md: 9 }, textAlign: 'center', color: '#fff', background: `linear-gradient(135deg,${DARK},${GREEN})`, boxShadow: '0 30px 70px rgba(11,61,54,0.35)' }}>
          <Typography sx={{ fontWeight: 800, fontSize: { xs: '1.9rem', md: '2.7rem' }, letterSpacing: '-1px', mb: 1.5 }}>Ready to grow on WhatsApp?</Typography>
          <Typography sx={{ opacity: 0.9, fontSize: { xs: '1rem', md: '1.15rem' }, mb: 4, maxWidth: 580, mx: 'auto' }}>Join thousands of businesses using {brand} to automate conversations and win more customers.</Typography>
          <Button onClick={goSignup} endIcon={<ArrowForwardIcon />} sx={{ px: 5, py: 1.5, fontSize: '1.05rem', fontWeight: 800, textTransform: 'none', borderRadius: 999, bgcolor: '#fff', color: DARK, boxShadow: '0 14px 30px rgba(0,0,0,0.2)', '&:hover': { bgcolor: '#f0fdf4' } }}>Start your free trial</Button>
        </Box>
      </Container>

      {/* ══ FOOTER ══ */}
      <Box component="footer" sx={{ bgcolor: isDark ? '#0a0c0e' : '#0f1b17', color: 'rgba(255,255,255,0.65)', py: 5, pb: { xs: 12, sm: 5 } }}>
        <Container maxWidth={CONTAINER}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {logo && <Box component="img" src={logo} alt="" sx={{ height: 26, filter: 'brightness(0) invert(1)' }} />}
              <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '1.1rem' }}>{brand}</Typography>
            </Box>
            <Stack direction="row" spacing={3} flexWrap="wrap">
              <Typography sx={{ cursor: 'pointer', fontSize: 14, '&:hover': { color: '#fff' } }} onClick={goLogin}>Login</Typography>
              <Typography sx={{ cursor: 'pointer', fontSize: 14, '&:hover': { color: '#fff' } }} onClick={goSignup}>Sign up</Typography>
              <Typography sx={{ cursor: 'pointer', fontSize: 14, '&:hover': { color: '#fff' } }} onClick={() => navigate('/agent')}>Agent login</Typography>
            </Stack>
          </Box>
          <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.1)' }} />
          <Typography sx={{ fontSize: 13 }}>© {new Date().getFullYear()} {brand}. All rights reserved.</Typography>
        </Container>
      </Box>

      {/* ══ STICKY MOBILE CTA ══ */}
      {isMobile && (
        <Box
          sx={{
            position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 1200,
            p: 1.5, display: 'flex', gap: 1,
            bgcolor: c.navBg, backdropFilter: 'blur(14px)',
            borderTop: `1px solid ${c.border}`,
            boxShadow: '0 -6px 20px rgba(0,0,0,0.12)',
          }}
        >
          <Button onClick={goLogin} variant="outlined" sx={{ flexShrink: 0, textTransform: 'none', fontWeight: 700, borderRadius: 999, borderColor: c.border, color: c.text }}>
            Sign in
          </Button>
          <Button onClick={goSignup} variant="contained" fullWidth endIcon={<ArrowForwardIcon />} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 999, bgcolor: GREEN, '&:hover': { bgcolor: '#008c6e' } }}>
            Get started free
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default LandingPage;
