import { lazy, Suspense, useEffect, useState } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import MainLayout from './components/layout/MainLayout';
import PageLoader from './components/common/PageLoader';
import PlanGuard from './components/common/PlanGuard';
// Statically imported: Profile is also statically imported by MainLayout (used as a dialog),
// so lazy-loading it here has no effect. Importing statically avoids the ineffective-dynamic-import warning.
import Profile from './features/profile/Profile';

// Lazy load pages
const LandingPage = lazy(() => import('./features/landing/LandingPage'));
const Login = lazy(() => import('./features/auth/Login'));
const AdminLogin = lazy(() => import('./features/auth/AdminLogin'));
const Signup = lazy(() => import('./features/auth/Signup'));
const RecoveryPassword = lazy(() => import('./features/auth/RecoveryPassword'));
const PublicPage = lazy(() => import('./features/pages/PublicPage'));
const AgentEntryPage   = lazy(() => import('./features/agent-login/AgentEntryPage'));
const AgentPanel       = lazy(() => import('./features/agent-login/AgentPanel'));
const Dashboard = lazy(() => import('./features/dashboard/Dashboard'));
const UserDashboard = lazy(() => import('./features/dashboard/UserDashboard'));
const AdminDashboard = lazy(() => import('./features/dashboard/AdminDashboard'));
const Inbox = lazy(() => import('./features/inbox/Inbox'));
const Kanban = lazy(() => import('./features/kanban/Kanban'));
const Chatbot = lazy(() => import('./features/chatbot/Chatbot'));
const Broadcast = lazy(() => import('./features/broadcast/Broadcast'));
const Phonebook = lazy(() => import('./features/phonebook/Phonebook'));
const LinkMetaWhatsApp = lazy(() => import('./features/whatsapp/LinkMetaWhatsApp'));
const WhatsAppForms = lazy(() => import('./features/whatsapp-forms/WhatsAppForms'));
const WhatsAppQR = lazy(() => import('./features/whatsapp-qr/WhatsAppQR'));
const AutomationFlows = lazy(() => import('./features/automation/AutomationFlows'));
const FlowBuilder = lazy(() => import('./features/automation/FlowBuilder'));
const WAChatbotList = lazy(() => import('./features/chatbot/WAChatbotList'));
const FlowSessions = lazy(() => import('./features/chatbot/FlowSessions'));
const CreateMetaTemplate = lazy(() => import('./features/broadcast/CreateMetaTemplate'));
const SendCampaign = lazy(() => import('./features/broadcast/SendCampaign'));
const CampaignDashboard = lazy(() => import('./features/broadcast/CampaignDashboard'));
const CampaignDetails = lazy(() => import('./features/broadcast/CampaignDetails'));
const AdminPanel = lazy(() => import('./features/admin/AdminPanel'));
const ManagePlans = lazy(() => import('./features/admin/ManagePlans'));
const ManageUsers = lazy(() => import('./features/admin/ManageUsers'));
const AdminOrders = lazy(() => import('./features/admin/orders/Orders'));
const AdminFaq = lazy(() => import('./features/admin/faq/Faq'));
const AdminTestimonials = lazy(() => import('./features/admin/testimonials/Testimonials'));
const AdminPages = lazy(() => import('./features/admin/pages/Pages'));
const AdminPrivacyPolicy = lazy(() => import('./features/admin/pages/PrivacyPolicy'));
const AdminTermsConditions = lazy(() => import('./features/admin/pages/TermsConditions'));
const AdminContact = lazy(() => import('./features/admin/contact/Contact'));
const AdminPartners = lazy(() => import('./features/admin/partners/Partners'));
const AdminPayments = lazy(() => import('./features/admin/payments/Payments'));
const AdminFlowTemplates = lazy(() => import('./features/admin/flow-templates/FlowTemplates'));
const AdminWaLinks = lazy(() => import('./features/admin/wa-links/WaLinks'));
const AdminSmtp = lazy(() => import('./features/admin/settings/Smtp'));
const AdminSocialLogin = lazy(() => import('./features/admin/settings/SocialLogin'));
const AdminSiteSettings = lazy(() => import('./features/admin/settings/SiteSettings'));
const AdminTheme = lazy(() => import('./features/admin/settings/Theme'));
const AdminTranslation = lazy(() => import('./features/admin/settings/Translation'));
const AdminUpdate = lazy(() => import('./features/admin/settings/Update'));
const AdminQrPlugin = lazy(() => import('./features/admin/settings/QrPlugin'));
const AdminInstagram = lazy(() => import('./features/admin/settings/Instagram'));
const AdminNotification = lazy(() => import('./features/admin/settings/Notification'));
const AdminWebPush = lazy(() => import('./features/admin/settings/WebPush'));
const AdminWaEmbed = lazy(() => import('./features/admin/settings/WaEmbed'));
const Subscription = lazy(() => import('./features/subscription/Subscription'));
const ApiDashboard = lazy(() => import('./features/api-dashboard/ApiDashboard'));
const RestApi = lazy(() => import('./features/rest-api/RestApi'));
const WhatsAppWarmer = lazy(() => import('./features/warmer/WhatsAppWarmer'));
const ManageWebhooks = lazy(() => import('./features/webhooks/ManageWebhooks'));
const WebhookAutomation = lazy(() => import('./features/webhook-automation/WebhookAutomation'));
const WebhookLogs = lazy(() => import('./features/webhook-logs/WebhookLogs'));
const TelegramSessions = lazy(() => import('./features/telegram/TelegramSessions'));
const WebNotification = lazy(() => import('./features/notifications/WebNotification'));
const AgentTask = lazy(() => import('./features/agent/AgentTask'));
const UpcomingFeatures = lazy(() => import('./features/upcoming/UpcomingFeatures'));
const LinkInstagram = lazy(() => import('./features/instagram/LinkInstagram'));
const InstaDMBot = lazy(() => import('./features/instagram/InstaDMBot'));
const InstaCommentDM = lazy(() => import('./features/instagram/InstaCommentDM'));
const CreateCallFlow = lazy(() => import('./features/ai-calling/CreateCallFlow'));
const WACallLogs = lazy(() => import('./features/ai-calling/WACallLogs'));
const SetupWACalls = lazy(() => import('./features/ai-calling/SetupWACalls'));
const LeadAutoCall = lazy(() => import('./features/ai-calling/LeadAutoCall'));
// AI Phone Calling (Twilio) - separate from AI WhatsApp Calling above
const VoiceDashboard = lazy(() => import('./features/voice-calling/VoiceDashboard'));
const VoiceAgents = lazy(() => import('./features/voice-calling/VoiceAgents'));
const VoiceCampaigns = lazy(() => import('./features/voice-calling/VoiceCampaigns'));
const VoiceLeads = lazy(() => import('./features/voice-calling/VoiceLeads'));
const VoiceCallLogs = lazy(() => import('./features/voice-calling/VoiceCallLogs'));
const VoiceUsageDnc = lazy(() => import('./features/voice-calling/VoiceUsageDnc'));
const AdminVoiceCalling = lazy(() => import('./features/admin/settings/VoiceCalling'));
const ConversationalAPI = lazy(() => import('./features/meta-api/ConversationalAPI'));
const TemplateAPI = lazy(() => import('./features/meta-api/TemplateAPI'));
const ChatWidget = lazy(() => import('./features/chat-widget/ChatWidget'));
const AgentLogin = lazy(() => import('./features/agent-login/AgentLogin'));

// Loading component — branded full-screen animation shown during lazy route loads.
// A short minimum display time keeps the animation from flashing-and-vanishing when
// a route chunk is already cached (which is what makes a loader feel "not there").
const LoadingFallback = () => {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 650);
    return () => clearTimeout(t);
  }, []);
  // Keep it mounted for the minimum window; after that Suspense will swap in the page
  // anyway once ready. `show` simply guarantees a visible beat.
  return show ? <PageLoader subtitle="Loading your workspace…" /> : <PageLoader subtitle="Almost there…" />;
};

// User Protected route wrapper
const UserProtectedRoute = () => {
  const { isAuthenticated } = useAuthStore();
  const role = localStorage.getItem('wacrm_role');
  
  if (!isAuthenticated) {
    return <Navigate to="/user/login" replace />;
  }
  
  if (role !== 'user') {
    return <Navigate to="/admin" replace />;
  }
  
  return (
    <Suspense fallback={<LoadingFallback />}>
      <MainLayout>
        <PlanGuard>
          <Outlet />
        </PlanGuard>
      </MainLayout>
    </Suspense>
  );
};

// Admin Protected route wrapper
const AdminProtectedRoute = () => {
  const { isAuthenticated } = useAuthStore();
  const role = localStorage.getItem('wacrm_role');
  
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }
  
  if (role !== 'admin') {
    return <Navigate to="/user" replace />;
  }
  
  return (
    <Suspense fallback={<LoadingFallback />}>
      <MainLayout>
        <Outlet />
      </MainLayout>
    </Suspense>
  );
};

// User Public route wrapper (redirect if authenticated)
const UserPublicRoute = () => {
  const { isAuthenticated } = useAuthStore();
  const role = localStorage.getItem('wacrm_role');
  
  if (isAuthenticated && role === 'user') {
    return <Navigate to="/user" replace />;
  }
  
  if (isAuthenticated && role === 'admin') {
    return <Navigate to="/admin" replace />;
  }
  
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Outlet />
    </Suspense>
  );
};

// Admin Public route wrapper (redirect if authenticated)
const AdminPublicRoute = () => {
  const { isAuthenticated } = useAuthStore();
  const role = localStorage.getItem('wacrm_role');
  
  if (isAuthenticated && role === 'admin') {
    return <Navigate to="/admin" replace />;
  }
  
  if (isAuthenticated && role === 'user') {
    return <Navigate to="/user" replace />;
  }
  
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Outlet />
    </Suspense>
  );
};

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <LandingPage />
      </Suspense>
    ),
  },
  
  // User Routes
  {
    path: '/user',
    children: [
      {
        path: '',
        element: <UserPublicRoute />,
        children: [
          {
            path: 'login',
            element: <Login />,
          },
          {
            path: 'signup',
            element: <Signup />,
          },
        ],
      },
      {
        path: '',
        element: <UserProtectedRoute />,
        children: [
          {
            index: true,
            element: <Dashboard />,
          },
          {
            path: 'dashboard',
            element: <Dashboard />,
          },
          {
            path: 'inbox',
            element: <Inbox />,
          },
          {
            path: 'kanban',
            element: <Kanban />,
          },
          {
            path: 'chatbot',
            element: <Chatbot />,
          },
          {
            path: 'broadcast',
            element: <Broadcast />,
          },
          {
            path: 'broadcast/create-meta-template',
            element: <CreateMetaTemplate />,
          },
          {
            path: 'broadcast/send-campaign',
            element: <SendCampaign />,
          },
          {
            path: 'broadcast/dashboard',
            element: <CampaignDashboard />,
          },
          {
            path: 'broadcast/campaign/:id',
            element: <CampaignDetails />,
          },
          {
            path: 'phonebook',
            element: <Phonebook />,
          },
          {
            path: 'link-meta-whatsapp',
            element: <LinkMetaWhatsApp />,
          },
          {
            path: 'whatsapp-qr',
            element: <WhatsAppQR />,
          },
          {
            path: 'whatsapp-forms',
            element: <WhatsAppForms />,
          },
          {
            // Single-page automation: the builder IS the automation page.
            // Users pick/create/search flows from the built-in Flows drawer.
            path: 'automation-flows',
            element: <FlowBuilder />,
          },
          {
            path: 'automation-flows/:flowId/builder',
            element: <FlowBuilder />,
          },
          {
            path: 'automation-flows/:flowId/sessions',
            element: <FlowSessions />,
          },
          {
            path: 'profile',
            element: <Profile />,
          },
          {
            path: 'subscription',
            element: <Subscription />,
          },
          {
            path: 'api-dashboard',
            element: <ApiDashboard />,
          },
          {
            path: 'rest-api',
            element: <RestApi />,
          },
          {
            path: 'whatsapp-warmer',
            element: <WhatsAppWarmer />,
          },
          {
            path: 'manage-webhooks',
            element: <ManageWebhooks />,
          },
          {
            path: 'webhook-automation',
            element: <WebhookAutomation />,
          },
          {
            path: 'webhook-logs',
            element: <WebhookLogs />,
          },
          {
            path: 'telegram-sessions',
            element: <TelegramSessions />,
          },
          {
            path: 'web-notification',
            element: <WebNotification />,
          },
          {
            path: 'agent-task',
            element: <AgentTask />,
          },
          {
            path: 'upcoming-features',
            element: <UpcomingFeatures />,
          },
          {
            path: 'link-instagram',
            element: <LinkInstagram />,
          },
          {
            path: 'insta-dm-bot',
            element: <InstaDMBot />,
          },
          {
            path: 'insta-comment-dm',
            element: <InstaCommentDM />,
          },
          {
            path: 'create-call-flow',
            element: <CreateCallFlow />,
          },
          {
            path: 'wa-call-logs',
            element: <WACallLogs />,
          },
          {
            path: 'setup-wa-calls',
            element: <SetupWACalls />,
          },
          {
            path: 'lead-auto-call',
            element: <LeadAutoCall />,
          },
          { path: 'voice-dashboard', element: <VoiceDashboard /> },
          { path: 'voice-agents', element: <VoiceAgents /> },
          { path: 'voice-campaigns', element: <VoiceCampaigns /> },
          { path: 'voice-leads', element: <VoiceLeads /> },
          { path: 'voice-call-logs', element: <VoiceCallLogs /> },
          { path: 'voice-usage', element: <VoiceUsageDnc /> },
          {
            path: 'conversational-api',
            element: <ConversationalAPI />,
          },
          {
            path: 'template-api',
            element: <TemplateAPI />,
          },
          {
            path: 'chat-widget',
            element: <ChatWidget />,
          },
          {
            path: 'agent-login',
            element: <AgentLogin />,
          },
        ],
      },
    ],
  },
  
  // Admin Routes
  {
    path: '/admin',
    children: [
      {
        path: 'login',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <AdminLogin />
          </Suspense>
        ),
      },
      {
        path: '',
        element: <AdminProtectedRoute />,
        children: [
          {
            index: true,
            element: <AdminDashboard />,
          },
          {
            path: 'dashboard',
            element: <AdminDashboard />,
          },
          {
            path: 'plans',
            element: <ManagePlans />,
          },
          {
            path: 'orders',
            element: <AdminOrders />,
          },
          {
            path: 'faq',
            element: <AdminFaq />,
          },
          {
            path: 'testimonial',
            element: <AdminTestimonials />,
          },
          {
            path: 'pages',
            element: <AdminPages />,
          },
          {
            path: 'privacy-policy',
            element: <AdminPrivacyPolicy />,
          },
          {
            path: 'terms',
            element: <AdminTermsConditions />,
          },
          {
            path: 'contact',
            element: <AdminContact />,
          },
          {
            path: 'partners',
            element: <AdminPartners />,
          },
          {
            path: 'wa-links',
            element: <AdminWaLinks />,
          },
          {
            path: 'payments',
            element: <AdminPayments />,
          },
          {
            path: 'flowbuilder',
            element: <AdminFlowTemplates />,
          },
          {
            path: 'users',
            element: <ManageUsers />,
          },
          {
            path: 'inbox',
            element: <Inbox />,
          },
          {
            path: 'chatbot',
            element: <Chatbot />,
          },
          {
            path: 'broadcast',
            element: <Broadcast />,
          },
          {
            path: 'phonebook',
            element: <Phonebook />,
          },
          {
            path: 'smtp',
            element: <AdminSmtp />,
          },
          {
            path: 'voice-calling',
            element: <AdminVoiceCalling />,
          },
          {
            path: 'social-login',
            element: <AdminSocialLogin />,
          },
          {
            path: 'site-settings',
            element: <AdminSiteSettings />,
          },
          {
            path: 'theme',
            element: <AdminTheme />,
          },
          {
            path: 'translation',
            element: <AdminTranslation />,
          },
          {
            path: 'update',
            element: <AdminUpdate />,
          },
          {
            path: 'qr-plugin',
            element: <AdminQrPlugin />,
          },
          {
            path: 'instagram',
            element: <AdminInstagram />,
          },
          {
            path: 'notification',
            element: <AdminNotification />,
          },
          {
            path: 'web-push',
            element: <AdminWebPush />,
          },
          {
            path: 'wa-embed',
            element: <AdminWaEmbed />,
          },
        ],
      },
    ],
  },
  
  // Legacy routes - redirect to new structure
  {
    path: '/login',
    element: <Navigate to="/user/login" replace />,
  },
  {
    path: '/signup',
    element: <Navigate to="/user/signup" replace />,
  },
  {
    path: '/dashboard',
    element: <Navigate to="/user" replace />,
  },
  {
    path: '/inbox',
    element: <Navigate to="/user/inbox" replace />,
  },
  {
    path: '/chatbot',
    element: <Navigate to="/user/chatbot" replace />,
  },
  {
    path: '/broadcast',
    element: <Navigate to="/user/broadcast" replace />,
  },
  {
    path: '/phonebook',
    element: <Navigate to="/user/phonebook" replace />,
  },
  
  // ── Agent login & panel (standalone — no MainLayout, no auth guard) ──
  {
    // Agent login entry is now /agent (with /agent/login kept as an alias).
    path: '/agent',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <AgentEntryPage />
      </Suspense>
    ),
  },
  {
    path: '/agent/login',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <AgentEntryPage />
      </Suspense>
    ),
  },
  {
    path: '/agent/panel',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <AgentPanel />
      </Suspense>
    ),
  },
  // Public pages managed in Admin → Manage Pages
  {
    path: '/privacy-policy',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <PublicPage fixedSlug="privacy-policy" />
      </Suspense>
    ),
  },
  {
    path: '/terms-and-conditions',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <PublicPage fixedSlug="terms-and-conditions" />
      </Suspense>
    ),
  },
  {
    path: '/page/:slug',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <PublicPage />
      </Suspense>
    ),
  },
  {
    path: '/recovery-user/:token',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <RecoveryPassword />
      </Suspense>
    ),
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
