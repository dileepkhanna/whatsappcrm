import { ReactNode, useState, useEffect, useRef, useMemo } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Button,
  IconButton,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  Badge,
  Breadcrumbs,
  Link,
  Tooltip,
  Chip,
  TextField,
  InputAdornment,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Chat as ChatIcon,
  SmartToy as BotIcon,
  Campaign as CampaignIcon,
  Contacts as ContactsIcon,
  AdminPanelSettings as AdminIcon,
  AccountCircle,
  Logout,
  Home as HomeIcon,
  Notifications as NotificationsIcon,
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
  Language as LanguageIcon,
  NavigateNext as NavigateNextIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  AttachMoney as MoneyIcon,
  Instagram as InstagramIcon,
  QrCode as QrCodeIcon,
  Whatshot as WarmIcon,
  Code as ApiIcon,
  Facebook as FacebookIcon,
  AutoAwesome as AutomationIcon,
  AccountTree as FlowIcon,
  Phone as PhoneIcon,
  PhoneInTalk as PhoneTalkIcon,
  SupportAgent as VoiceAgentIcon,
  CallEnd as CallIcon,
  Webhook as WebhookIcon,
  List as ListIcon,
  Widgets as WidgetIcon,
  Person as PersonIcon,
  Assignment as TaskIcon,
  Description as FormIcon,
  Message as MessageIcon,
  ViewKanban as KanbanIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useThemeMode } from '../common/ThemeProvider';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import Profile from '../../features/profile/Profile';
import { useFcmTokenSync } from '../../hooks/useFcmTokenSync';
import { usePlan } from '../../hooks/usePlan';
import { findPlanGate } from '../../config/planFeatures';
import { useSocket } from '../../hooks/useSocket';
import { useNewMessageNotification } from '../../hooks/useNewMessageNotification';

const drawerWidth = 260;
const miniDrawerWidth = 72;

interface MainLayoutProps {
  children: ReactNode;
}

interface NavItem {
  title: string;
  path: string;
  icon: ReactNode;
  badge?: string;
}

interface NavSection {
  category: string;
  items: NavItem[];
}

const menuItems: NavSection[] = [
  {
    category: '',
    items: [
      { title: 'Dashboard', path: '/user/dashboard', icon: <DashboardIcon /> },
      { title: 'Inbox', path: '/user/inbox', icon: <ChatIcon /> },
      { title: 'Kanban', path: '/user/kanban', icon: <KanbanIcon /> },
    ]
  },
  {
    category: 'WHATSAPP FORMS',
    items: [
      { title: 'WhatsApp Forms', path: '/user/whatsapp-forms', icon: <FormIcon /> },
    ]
  },
  {
    category: 'INSTAGRAM',
    items: [
      { title: 'Link Instagram', path: '/user/link-instagram', icon: <InstagramIcon /> },
      { title: 'Insta DM Bot', path: '/user/insta-dm-bot', icon: <BotIcon /> },
      { title: 'Insta Comment DM', path: '/user/insta-comment-dm', icon: <MessageIcon /> },
    ]
  },
  {
    category: 'WHATSAPP QR PLUGIN',
    items: [
      { title: 'Add WhatsApp by QR', path: '/user/whatsapp-qr', icon: <QrCodeIcon /> },
      { title: 'WhatsApp Warmer', path: '/user/whatsapp-warmer', icon: <WarmIcon /> },
      { title: 'Rest API', path: '/user/rest-api', icon: <ApiIcon /> },
    ]
  },
  {
    category: 'WA META CONNECT',
    items: [
      { title: 'Link Meta WhatsApp', path: '/user/link-meta-whatsapp', icon: <FacebookIcon /> },
    ]
  },
  {
    category: 'AUTOMATION & BOTS',
    items: [
      { title: 'Automation Flows', path: '/user/automation-flows', icon: <AutomationIcon /> },
      { title: 'WA Chatbot', path: '/user/chatbot', icon: <BotIcon /> },
    ]
  },
  {
    category: 'BROADCASTING',
    items: [
      { title: 'Campaign Dashboard', path: '/user/broadcast/dashboard', icon: <DashboardIcon /> },
      { title: 'Create Meta Template', path: '/user/broadcast/create-meta-template', icon: <MessageIcon /> },
      { title: 'Send Campaign', path: '/user/broadcast/send-campaign', icon: <CampaignIcon /> },
      { title: 'Phonebook', path: '/user/phonebook', icon: <ContactsIcon /> },
    ]
  },
  // AI WHATSAPP CALLING section is hidden for now (Create Call Flow, Lead Auto-Call, WA Call Logs, Setup WA Calls)
  {
    category: 'AI PHONE CALLING',
    items: [
      { title: 'AI Voice Dashboard', path: '/user/voice-dashboard', icon: <DashboardIcon /> },
      { title: 'Voice Agents', path: '/user/voice-agents', icon: <VoiceAgentIcon /> },
      { title: 'Call Campaigns', path: '/user/voice-campaigns', icon: <CampaignIcon /> },
      { title: 'Leads & Sources', path: '/user/voice-leads', icon: <ContactsIcon /> },
      { title: 'Call Logs', path: '/user/voice-call-logs', icon: <ListIcon /> },
      { title: 'Usage & DNC', path: '/user/voice-usage', icon: <DashboardIcon /> },
    ]
  },
  {
    category: 'META REST API',
    items: [
      { title: 'Conversational API', path: '/user/conversational-api', icon: <ChatIcon /> },
      { title: 'Template API', path: '/user/template-api', icon: <FormIcon /> },
      { title: 'API Dashboard', path: '/user/api-dashboard', icon: <DashboardIcon /> },
    ]
  },
  {
    category: 'WEBHOOK AUTOMATION',
    items: [
      { title: 'Manage Webhooks', path: '/user/manage-webhooks', icon: <WebhookIcon /> },
      { title: 'Webhook Automation', path: '/user/webhook-automation', icon: <AutomationIcon /> },
      { title: 'Webhook Logs', path: '/user/webhook-logs', icon: <ListIcon /> },
    ]
  },
  // TELEGRAM PLUGIN hidden in user panel (Telegram Sessions removed from sidebar)
  {
    category: 'MORE OPTIONS',
    items: [
      // Upcoming Features hidden from user panel
      { title: 'Web Notification', path: '/user/web-notification', icon: <NotificationsIcon /> },
      { title: 'Agent Login', path: '/user/agent-login', icon: <PersonIcon /> },
      { title: 'Agent Task', path: '/user/agent-task', icon: <TaskIcon /> },
      { title: 'Chat Widget', path: '/user/chat-widget', icon: <WidgetIcon /> },
    ]
  },
];

const adminMenuItems: NavSection[] = [
  {
    category: '',
    items: [
      { title: 'Dashboard', path: '/admin/dashboard', icon: <DashboardIcon /> },
    ]
  },
  {
    category: 'USERS & PLANS',
    items: [
      { title: 'Manage Plans', path: '/admin/plans', icon: <AdminIcon /> },
      { title: 'Manage Users', path: '/admin/users', icon: <ContactsIcon /> },
      { title: 'Orders', path: '/admin/orders', icon: <CampaignIcon /> },
    ]
  },
  {
    category: 'FRONT-END CONTENT',
    items: [
      { title: 'Front Partners', path: '/admin/partners', icon: <AdminIcon /> },
      { title: 'FAQ', path: '/admin/faq', icon: <ChatIcon /> },
      { title: 'Manage Pages', path: '/admin/pages', icon: <DashboardIcon /> },
      { title: 'Testimonial', path: '/admin/testimonial', icon: <ChatIcon /> },
      { title: 'Contact Form', path: '/admin/contact', icon: <ContactsIcon /> },
    ]
  },
  {
    category: 'DATA & INTEGRATIONS',
    items: [
      { title: 'WA Links data', path: '/admin/wa-links', icon: <ChatIcon /> },
      { title: 'Payment Gateways', path: '/admin/payments', icon: <CampaignIcon /> },
      { title: 'Flowbuilder Template', path: '/admin/flowbuilder', icon: <BotIcon /> },
    ]
  },
  {
    category: 'SETTINGS',
    items: [
      { title: 'Theme Settings', path: '/admin/theme', icon: <AdminIcon /> },
      { title: 'Social Login', path: '/admin/social-login', icon: <ContactsIcon /> },
      { title: 'Site Settings', path: '/admin/site-settings', icon: <DashboardIcon /> },
      { title: 'SMTP', path: '/admin/smtp', icon: <ChatIcon /> },
      { title: 'AI Phone Calling', path: '/admin/voice-calling', icon: <PhoneTalkIcon /> },
      { title: 'Web Translation', path: '/admin/translation', icon: <AdminIcon /> },
      { title: 'Update Web', path: '/admin/update', icon: <DashboardIcon /> },
    ]
  },
  {
    category: 'PRO ADDONS',
    items: [
      { title: 'QR Plugin Settings', path: '/admin/qr-plugin', icon: <DashboardIcon /> },
      { title: 'Instagram Config', path: '/admin/instagram', icon: <ChatIcon /> },
      { title: 'Web Notification', path: '/admin/notification', icon: <NotificationsIcon /> },
      { title: 'Manual Web Push', path: '/admin/web-push', icon: <CampaignIcon /> },
      { title: 'WA Embed Login', path: '/admin/wa-embed', icon: <AdminIcon /> },
    ]
  },
];

const MainLayout = ({ children }: MainLayoutProps) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [notifAnchorEl, setNotifAnchorEl] = useState<null | HTMLElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<{ id: number; title: string; body: string; time: Date; read: boolean }[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  // Silently register this browser for FCM push notifications.
  useFcmTokenSync((user?.role as any) ?? null);
  // Fire browser push + in-app toast on every new incoming message.
  useNewMessageNotification();
  const { darkMode, toggleDarkMode } = useThemeMode();
  const { data: siteSettings } = useSiteSettings();

  // ── Real-time notifications via socket ──
  const { listen } = useSocket();
  useEffect(() => {
    const off = listen('ring', (data: any) => {
      const msg = data?.message || data;
      const sender = msg?.senderName || msg?.senderMobile || 'New message';
      const body =
        msg?.type === 'text'
          ? msg?.msgContext?.text?.body || 'New message'
          : msg?.type
            ? `${msg.type.charAt(0).toUpperCase() + msg.type.slice(1)} received`
            : 'New message';

      setNotifications((prev) => [
        { id: Date.now(), title: sender, body, time: new Date(), read: false },
        ...prev.slice(0, 19), // keep latest 20
      ]);
      setUnreadCount((c) => c + 1);
    });
    return off;
  }, [listen]);

  const handleNotifOpen = (event: React.MouseEvent<HTMLElement>) => {
    setNotifAnchorEl(event.currentTarget);
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleNotifClose = () => setNotifAnchorEl(null);
  const handleClearNotifs = () => { setNotifications([]); setNotifAnchorEl(null); };
  
  // Pages that fill exactly the space under the header (no page scroll), so
  // their own toolbars can never scroll out of view.
  const isFullPage =
    location.pathname === '/user/inbox' ||
    location.pathname === '/user/automation-flows' ||
    /^\/user\/automation-flows\/[^/]+\/builder$/.test(location.pathname);

  // Determine which sidebar item is "active". We match the current URL against
  // every menu path and pick the LONGEST prefix match, so sub-routes (e.g.
  // /user/broadcast/send-campaign or /user/automation-flows/:id/builder) still
  // highlight their parent nav item, and only ONE item is ever highlighted.
  const activePath = useMemo(() => {
    const path = location.pathname;
    const allPaths = [
      ...menuItems.flatMap((s) => s.items.map((i) => i.path)),
      ...adminMenuItems.flatMap((s) => s.items.map((i) => i.path)),
    ];
    let best = '';
    for (const p of allPaths) {
      if ((path === p || path.startsWith(p + '/')) && p.length > best.length) {
        best = p;
      }
    }
    return best;
  }, [location.pathname]);

  // The user sidebar shows only what the user's plan (set in Manage Plans) includes.
  // Items that are not tied to a plan feature (Dashboard, Inbox, ...) are always shown.
  const { hasFeature, isLoading: planLoading } = usePlan();
  const visibleMenu = useMemo(() => {
    if (user?.role === 'admin') return menuItems;
    return menuItems
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          const gate = findPlanGate(item.path);
          if (!gate) return true;
          // while the plan is still loading, do not flash features the user may not have
          return !planLoading && hasFeature(gate.flag);
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [user?.role, planLoading, hasFeature]);

  const displayName = user?.name || 'User';
  const displayEmail = user?.email || '';
  const userInitial = displayName.charAt(0).toUpperCase();
  
  // Get app name and logo from settings, with fallback
  const appName = siteSettings?.app_name || 'WhatsCRM';
  const appLogo = siteSettings?.logo ? `/media/${siteSettings.logo}` : null;
  
  // Auto-collapse the sidebar ONLY when entering the Inbox page (it needs the
  // horizontal space). On every other page we leave the sidebar exactly how the
  // user left it, instead of force-opening on every navigation — that earlier
  // behaviour made the sidebar feel like it jumped around on its own.
  const prevPathRef = useRef(location.pathname);
  useEffect(() => {
    const prev = prevPathRef.current;
    if (location.pathname === '/user/inbox' && prev !== '/user/inbox') {
      // just navigated INTO inbox → collapse for space
      setDesktopOpen(false);
    } else if (location.pathname !== '/user/inbox' && prev === '/user/inbox') {
      // just navigated OUT of inbox → restore expanded
      setDesktopOpen(true);
    }
    prevPathRef.current = location.pathname;
  }, [location.pathname]);
  
  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };
  
  const handleDesktopDrawerToggle = () => {
    setDesktopOpen(!desktopOpen);
  };
  
  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };
  
  const handleMenuClose = () => {
    setAnchorEl(null);
  };
  
  const handleLogout = () => {
    handleMenuClose();
    logout();
  };
  
  // Get current page title
  const getCurrentTitle = () => {
    // Check admin menu
    for (const section of adminMenuItems) {
      const item = section.items.find(i => i.path === location.pathname);
      if (item) return item.title;
    }
    // Check user menu
    for (const section of menuItems) {
      const item = section.items.find(i => i.path === location.pathname);
      if (item) return item.title;
    }
    return 'Dashboard';
  };
  
  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ display: 'flex', justifyContent: desktopOpen ? 'space-between' : 'center', alignItems: 'center', px: 2 }}>
        {desktopOpen && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            {appLogo ? (
              <Box
                component="img"
                src={appLogo}
                alt={appName}
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2,
                  objectFit: 'contain',
                }}
              />
            ) : (
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2,
                  bgcolor: '#25D366',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ChatIcon sx={{ fontSize: 24, color: '#fff' }} />
              </Box>
            )}
            <Typography variant="h6" noWrap component="div" sx={{ fontWeight: 'bold', color: 'text.primary' }}>
              {appName}
            </Typography>
          </Box>
        )}
        {!desktopOpen && (
          appLogo ? (
            <Box
              component="img"
              src={appLogo}
              alt={appName}
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                objectFit: 'contain',
                mx: 'auto',
              }}
            />
          ) : (
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                bgcolor: '#25D366',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
              }}
            >
              <ChatIcon sx={{ fontSize: 24, color: '#fff' }} />
            </Box>
          )
        )}
        {/* Collapse (close) button — top, only when expanded */}
        {desktopOpen && (
          <Tooltip title="Collapse sidebar" placement="right" arrow>
            <IconButton
              onClick={handleDesktopDrawerToggle}
              size="small"
              sx={{
                display: { xs: 'none', md: 'flex' },
                border: '1px solid',
                borderColor: '#c9e9d6',
                bgcolor: '#e7f7ee',
                color: '#008069',
                width: 30,
                height: 30,
                '&:hover': { bgcolor: '#008069', color: '#fff', borderColor: '#008069' },
              }}
            >
              <ChevronLeftIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Toolbar>
      <Divider />
      
      {/* Search Box (Admin only, when expanded) */}
      {desktopOpen && user?.role === 'admin' && (
        <Box sx={{ p: 1.75, pb: 1 }}>
          <TextField
            placeholder="Search menu..."
            size="small"
            fullWidth
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <MenuIcon sx={{ fontSize: 18, color: 'text.disabled' }} />
                  </InputAdornment>
                ),
              }
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                bgcolor: 'action.hover',
                '& fieldset': {
                  border: 'none',
                },
              },
            }}
          />
        </Box>
      )}
      
      <List
        sx={{
          px: 1,
          flex: 1,
          overflowY: 'auto',
          // Hide the scrollbar but keep scrolling functional
          scrollbarWidth: 'none', // Firefox
          msOverflowStyle: 'none', // IE/Edge legacy
          '&::-webkit-scrollbar': { width: 0, display: 'none' }, // Chrome/Safari/Edge
        }}
      >
        {user?.role === 'admin' ? (
          // Admin Menu with Categories
          adminMenuItems.map((section, sectionIdx) => (
            <Box key={sectionIdx}>
              {section.category && desktopOpen && (
                <Typography
                  variant="caption"
                  sx={{
                    px: 2,
                    py: 0.8,
                    mt: 1,
                    display: 'block',
                    color: 'text.disabled',
                    fontWeight: 600,
                    fontSize: '10px',
                    letterSpacing: '0.8px',
                    textTransform: 'uppercase',
                  }}
                >
                  {section.category}
                </Typography>
              )}
              {section.items.map((item) => (
                <ListItem key={item.path} disablePadding sx={{ mb: 0 }}>
                  <Tooltip title={!desktopOpen ? item.title : ''} placement="right" arrow>
                    <ListItemButton
                      selected={activePath === item.path}
                      onClick={() => navigate(item.path)}
                      sx={{
                        justifyContent: desktopOpen ? 'initial' : 'center',
                        px: 2,
                        py: 1,
                        borderRadius: 1.5,
                        minHeight: 'auto',
                        '&.Mui-selected': {
                          bgcolor: '#e7f7ee',
                          borderLeft: '3px solid #008069',
                          pl: 'calc(16px - 3px)',
                          '&:hover': {
                            bgcolor: '#dcf3e6',
                          },
                        },
                      }}
                    >
                      <ListItemIcon
                        sx={{
                          minWidth: 0,
                          mr: desktopOpen ? 1.2 : 'auto',
                          justifyContent: 'center',
                          color: activePath === item.path ? '#008069' : 'text.secondary',
                          '& .MuiSvgIcon-root': {
                            fontSize: '20px',
                          },
                        }}
                      >
                        {item.icon}
                      </ListItemIcon>
                      {desktopOpen && (
                        <ListItemText 
                          primary={item.title}
                          sx={{
                            '& .MuiListItemText-primary': {
                              fontSize: '14.5px',
                              fontWeight: activePath === item.path ? 700 : 500,
                              color: activePath === item.path ? '#008069' : 'text.primary',
                              lineHeight: 1.4,
                            }
                          }}
                        />
                      )}
                      {desktopOpen && item.badge && (
                        <Chip
                          label={item.badge}
                          size="small"
                          color="error"
                          sx={{
                            height: 18,
                            fontSize: '9px',
                            fontWeight: 700,
                          }}
                        />
                      )}
                    </ListItemButton>
                  </Tooltip>
                </ListItem>
              ))}
            </Box>
          ))
        ) : (
          // User Menu with Categories
          visibleMenu.map((section, sectionIdx) => (
            <Box key={sectionIdx}>
              {section.category && desktopOpen && (
                <Typography
                  variant="caption"
                  sx={{
                    px: 2,
                    py: 0.5,
                    mt: 0.5,
                    display: 'block',
                    color: 'text.disabled',
                    fontWeight: 600,
                    fontSize: '9px',
                    letterSpacing: '0.8px',
                    textTransform: 'uppercase',
                  }}
                >
                  {section.category}
                </Typography>
              )}
              {section.items.map((item) => (
                <ListItem key={item.path} disablePadding sx={{ mb: 0 }}>
                  <Tooltip title={!desktopOpen ? item.title : ''} placement="right" arrow>
                    <ListItemButton
                      selected={activePath === item.path}
                      onClick={() => navigate(item.path)}
                      sx={{
                        justifyContent: desktopOpen ? 'initial' : 'center',
                        px: 2,
                        py: 1,
                        borderRadius: 1.5,
                        minHeight: 'auto',
                        '&.Mui-selected': {
                          bgcolor: '#e7f7ee',
                          borderLeft: '3px solid #008069',
                          pl: 'calc(16px - 3px)',
                          '&:hover': {
                            bgcolor: '#dcf3e6',
                          },
                        },
                      }}
                    >
                      <ListItemIcon
                        sx={{
                          minWidth: 0,
                          mr: desktopOpen ? 1.2 : 'auto',
                          justifyContent: 'center',
                          color: activePath === item.path ? '#008069' : 'text.secondary',
                          '& .MuiSvgIcon-root': {
                            fontSize: '20px',
                          },
                        }}
                      >
                        {item.icon}
                      </ListItemIcon>
                      {desktopOpen && (
                        <ListItemText 
                          primary={item.title}
                          sx={{
                            '& .MuiListItemText-primary': {
                              fontSize: '14.5px',
                              fontWeight: activePath === item.path ? 700 : 500,
                              color: activePath === item.path ? '#008069' : 'text.primary',
                              lineHeight: 1.4,
                            }
                          }}
                        />
                      )}
                      {desktopOpen && item.badge && (
                        <Chip
                          label={item.badge}
                          size="small"
                          color="error"
                          sx={{
                            height: 18,
                            fontSize: '9px',
                            fontWeight: 700,
                          }}
                        />
                      )}
                    </ListItemButton>
                  </Tooltip>
                </ListItem>
              ))}
            </Box>
          ))
        )}
      </List>

      {/* Expand (open) button — bottom, only when collapsed */}
      {!desktopOpen && (
        <>
          <Divider />
          <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'center', py: 1 }}>
            <Tooltip title="Expand sidebar" placement="right" arrow>
              <IconButton
                onClick={handleDesktopDrawerToggle}
                size="small"
                sx={{
                  border: '1px solid',
                  borderColor: '#c9e9d6',
                  bgcolor: '#e7f7ee',
                  color: '#008069',
                  width: 32,
                  height: 32,
                  '&:hover': { bgcolor: '#008069', color: '#fff', borderColor: '#008069' },
                }}
              >
                <ChevronRightIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </>
      )}

      {/* Version Badge at Bottom */}
      {desktopOpen && (
        <Box sx={{ p: 1.75, pt: 0 }}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              px: 2,
              py: 1,
              borderRadius: 2,
              bgcolor: 'action.hover',
            }}
          >
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              {appName}
            </Typography>
            <Chip
              label="5.9.5"
              size="small"
              sx={{
                height: 20,
                fontSize: '10px',
                fontWeight: 600,
                bgcolor: 'background.paper',
              }}
            />
          </Box>
        </Box>
      )}
    </Box>
  );
  
  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${desktopOpen ? drawerWidth : miniDrawerWidth}px)` },
          ml: { md: `${desktopOpen ? drawerWidth : miniDrawerWidth}px` },
          bgcolor: 'background.paper',
          color: 'text.primary',
          borderBottom: '1px solid',
          borderColor: 'divider',
          transition: 'width 0.3s, margin 0.3s',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 1, sm: 2 }, gap: 1 }}>
          {/* Left: Mobile Menu + Breadcrumbs */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, minWidth: 0 }}>
            <IconButton
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ 
                display: { md: 'none' },
                color: 'text.primary',
              }}
            >
              <MenuIcon />
            </IconButton>
            
            {/* Compact page title — shown on mobile/tablet where breadcrumbs are hidden */}
            <Typography
              noWrap
              sx={{
                display: { xs: 'block', md: 'none' },
                color: 'text.primary',
                fontWeight: 600,
                fontSize: { xs: '15px', sm: '16px' },
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {getCurrentTitle()}
            </Typography>

            {/* Breadcrumbs */}
            <Breadcrumbs
              separator={<NavigateNextIcon fontSize="small" sx={{ color: 'text.disabled' }} />}
              sx={{ display: { xs: 'none', md: 'flex' } }}
            >
              <Link
                underline="hover"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  color: 'text.secondary',
                  cursor: 'pointer',
                  '&:hover': { color: 'primary.main' },
                }}
                onClick={() => navigate('/dashboard')}
              >
                <HomeIcon sx={{ mr: 0.5, fontSize: 18 }} />
              </Link>
              <Typography 
                sx={{ 
                  color: 'text.primary',
                  fontWeight: 500,
                  fontSize: '14px',
                }}
              >
                {getCurrentTitle()}
              </Typography>
            </Breadcrumbs>
          </Box>
          
          {/* Right: Actions */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
            {/* Language Selector */}
            <Tooltip title="Change Language">
              <IconButton 
                size="small"
                sx={{ 
                  color: 'text.secondary',
                  '&:hover': { bgcolor: 'action.hover' },
                  borderRadius: 1,
                  px: { xs: 0.5, sm: 1 },
                }}
              >
                <LanguageIcon sx={{ fontSize: 18, mr: { xs: 0, sm: 0.5 } }} />
                <Typography 
                  variant="body2" 
                  sx={{ 
                    display: { xs: 'none', sm: 'block' },
                    fontWeight: 500,
                    fontSize: '12px',
                    color: 'text.primary',
                  }}
                >
                  English
                </Typography>
              </IconButton>
            </Tooltip>
            
            {/* Notifications */}
            <Tooltip title="Notifications">
              <IconButton
                onClick={handleNotifOpen}
                size="small"
                sx={{ color: 'text.secondary', '&:hover': { bgcolor: 'action.hover' } }}
              >
                <Badge badgeContent={unreadCount} color="error" max={99}>
                  <NotificationsIcon sx={{ fontSize: 18 }} />
                </Badge>
              </IconButton>
            </Tooltip>

            <Menu
              anchorEl={notifAnchorEl}
              open={Boolean(notifAnchorEl)}
              onClose={handleNotifClose}
              slotProps={{ paper: { sx: { width: 340, maxWidth: '100%', mt: 1, borderRadius: 2 } } }}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              {/* Header */}
              <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Notifications</Typography>
                {notifications.length > 0 && (
                  <Button size="small" onClick={handleClearNotifs} sx={{ fontSize: 11, p: 0, minWidth: 0 }}>
                    Clear all
                  </Button>
                )}
              </Box>
              <Divider />

              {notifications.length === 0 ? (
                <Box sx={{ py: 4, textAlign: 'center' }}>
                  <NotificationsIcon sx={{ fontSize: 36, color: 'text.disabled', mb: 1 }} />
                  <Typography variant="body2" color="text.secondary">No new notifications</Typography>
                </Box>
              ) : (
                notifications.map((n) => (
                  <MenuItem
                    key={n.id}
                    onClick={() => { navigate('/user/inbox'); handleNotifClose(); }}
                    sx={{
                      py: 1.5, px: 2, alignItems: 'flex-start', gap: 1.5,
                      bgcolor: n.read ? 'transparent' : 'action.selected',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <Box
                      sx={{
                        width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                        bgcolor: 'primary.main', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 15, fontWeight: 700,
                      }}
                    >
                      {n.title.charAt(0).toUpperCase()}
                    </Box>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{n.title}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
                        {n.body}
                      </Typography>
                      <Typography variant="caption" color="text.disabled">
                        {n.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </Box>
                    {!n.read && (
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', mt: 0.5, flexShrink: 0 }} />
                    )}
                  </MenuItem>
                ))
              )}

              {notifications.length > 0 && (
                <>
                  <Divider />
                  <Box sx={{ p: 1, textAlign: 'center' }}>
                    <Button size="small" fullWidth onClick={() => { navigate('/user/inbox'); handleNotifClose(); }}>
                      Open Inbox
                    </Button>
                  </Box>
                </>
              )}
            </Menu>
            
            {/* Theme Toggle */}
            <Tooltip title={darkMode ? 'Light mode' : 'Dark mode'}>
              <IconButton
                onClick={toggleDarkMode}
                size="small"
                sx={{ 
                  color: 'text.secondary',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                {darkMode ? <LightModeIcon sx={{ fontSize: 18 }} /> : <DarkModeIcon sx={{ fontSize: 18 }} />}
              </IconButton>
            </Tooltip>
            
            {/* User Avatar */}
            <Tooltip title="Account">
              <IconButton 
                onClick={handleMenuOpen}
                size="small"
                sx={{ 
                  ml: 0.5,
                  p: 0.5,
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <Avatar 
                  sx={{ 
                    width: 34, 
                    height: 34,
                    bgcolor: '#00bfa5',
                    color: '#fff',
                    fontSize: '14px',
                    fontWeight: 600,
                    border: (theme) =>
                      theme.palette.mode === 'dark'
                        ? '1px solid rgba(255,255,255,0.25)'
                        : 'none',
                  }}
                >
                  {userInitial}
                </Avatar>
              </IconButton>
            </Tooltip>
            
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              slotProps={{
                paper: {
                  sx: { 
                    minWidth: 280,
                    mt: 1.5,
                    borderRadius: 3,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                    overflow: 'visible',
                  }
                }
              }}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              {/* User Profile Header */}
              <Box 
                sx={{ 
                  p: 1.75, 
                  pb: 1.25,
                  background: darkMode
                    ? 'linear-gradient(135deg, #14342e 0%, #0f2622 100%)'
                    : 'linear-gradient(135deg, #e0f2f1 0%, #f1f8f6 100%)',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  {/* Avatar with Status */}
                  <Box sx={{ position: 'relative' }}>
                    <Avatar 
                      sx={{ 
                        width: 48, 
                        height: 48,
                        bgcolor: '#00bfa5',
                        fontSize: '20px',
                        fontWeight: 700,
                      }}
                    >
                      {userInitial}
                    </Avatar>
                    {/* Online Status Indicator */}
                    <Box
                      sx={{
                        position: 'absolute',
                        bottom: 2,
                        right: 2,
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        bgcolor: '#00bfa5',
                        border: '2px solid white',
                      }}
                    />
                  </Box>
                  
                  {/* User Info */}
                  <Box sx={{ flex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.25 }}>
                      <Typography 
                        variant="h6" 
                        sx={{ 
                          fontWeight: 700,
                          fontSize: '16px',
                          color: darkMode ? '#e4e6eb' : '#1a1a1a',
                          lineHeight: 1.2,
                        }}
                      >
                        {displayName}
                      </Typography>
                      {/* Role / Plan Badge */}
                      <Chip
                        label={user?.role === 'admin' ? 'Admin' : 'Pro'}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '10px',
                          fontWeight: 700,
                          bgcolor: user?.role === 'admin' ? '#00bfa5' : '#fbbf24',
                          color: 'white',
                          borderRadius: '5px',
                          px: 0.5,
                        }}
                      />
                    </Box>
                    <Typography 
                      variant="body2" 
                      sx={{ 
                        color: '#757575',
                        fontSize: '12px',
                        lineHeight: 1.3,
                      }}
                    >
                      {displayEmail}
                    </Typography>
                  </Box>
                </Box>
              </Box>

              {/* Menu Items */}
              <Box sx={{ py: 0.25, px: 0.75 }}>
                <MenuItem 
                  onClick={() => { handleMenuClose(); setProfileOpen(true); }}
                  sx={{ 
                    py: 1,
                    px: 1.25,
                    mb: 0.25,
                    borderRadius: 1.5,
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        bgcolor: darkMode ? 'rgba(0,191,165,0.18)' : '#e0f2f1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AccountCircle sx={{ fontSize: 20, color: '#00bfa5' }} />
                    </Box>
                  </ListItemIcon>
                  <Typography sx={{ flex: 1, fontSize: '14px', fontWeight: 500, color: 'text.primary' }}>
                    Profile
                  </Typography>
                  <NavigateNextIcon sx={{ color: 'text.disabled', fontSize: 20 }} />
                </MenuItem>

                {user?.role !== 'admin' && (
                  <MenuItem 
                    onClick={() => { handleMenuClose(); navigate('/user/subscription'); }}
                    sx={{ 
                      py: 1,
                      px: 1.25,
                      mb: 0.25,
                      borderRadius: 1.5,
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <Box
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          bgcolor: darkMode ? 'rgba(0,191,165,0.18)' : '#e0f2f1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <MoneyIcon sx={{ fontSize: 20, color: '#00bfa5' }} />
                      </Box>
                    </ListItemIcon>
                    <Typography sx={{ flex: 1, fontSize: '14px', fontWeight: 500, color: 'text.primary' }}>
                      Subscription
                    </Typography>
                    <NavigateNextIcon sx={{ color: 'text.disabled', fontSize: 20 }} />
                  </MenuItem>
                )}
              </Box>

              <Divider sx={{ mx: 0.75, my: 0.25 }} />

              {/* Logout */}
              <Box sx={{ px: 0.75, pb: 0.75, pt: 0.5 }}>
                <MenuItem 
                  onClick={handleLogout}
                  sx={{ 
                    py: 1,
                    px: 1.25,
                    borderRadius: 1.5,
                    '&:hover': { bgcolor: '#ffebee' },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        bgcolor: '#ffebee',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Logout sx={{ fontSize: 20, color: '#ef5350' }} />
                    </Box>
                  </ListItemIcon>
                  <Typography sx={{ flex: 1, fontSize: '14px', fontWeight: 600, color: '#ef5350' }}>
                    Logout
                  </Typography>
                </MenuItem>
              </Box>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>
      
      <Box
        component="nav"
        sx={{ width: { md: desktopOpen ? drawerWidth : miniDrawerWidth }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              maxWidth: '85vw',
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: desktopOpen ? drawerWidth : miniDrawerWidth,
              transition: 'width 0.3s',
              overflowX: 'hidden',
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          p: isFullPage ? 0 : { xs: 1.5, sm: 2, md: 3 },
          width: { xs: '100%', md: `calc(100% - ${desktopOpen ? drawerWidth : miniDrawerWidth}px)` },
          height: isFullPage ? { xs: 'calc(100vh - 56px)', sm: 'calc(100vh - 64px)' } : 'auto',
          mt: isFullPage ? { xs: '56px', sm: '64px' } : { xs: 7, sm: 8 },
          overflowY: isFullPage ? 'hidden' : undefined,
          transition: 'width 0.3s',
          overflowX: 'hidden',
        }}
      >
        {children}
      </Box>

      {/* Profile Dialog */}
      <Profile open={profileOpen} onClose={() => setProfileOpen(false)} user={user} />
    </Box>
  );
};

export default MainLayout;

