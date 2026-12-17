/**
 * PlanGuard — dynamic plan-based access control for user-panel routes.
 *
 * Wraps the user routes' <Outlet />. For the current path it looks up the
 * required plan feature (from config/planFeatures). If the user's plan
 * includes it, the page renders normally. If not, an upgrade alert is shown
 * with a button to view plans — instead of the page content.
 *
 * Routes not listed in PLAN_GATE_RULES are always allowed.
 */

import { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Box, Paper, Typography, Button, CircularProgress } from '@mui/material';
import {
  LockOutlined as LockIcon,
  WorkspacePremium as UpgradeIcon,
  WarningAmber as ExpiredIcon,
} from '@mui/icons-material';
import { usePlan } from '../../hooks/usePlan';
import { findPlanGate } from '../../config/planFeatures';

interface PlanGuardProps {
  children: ReactNode;
}

const PlanGuard = ({ children }: PlanGuardProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoading, hasPlan, planExpired, hasFeature } = usePlan();

  const gate = findPlanGate(location.pathname);

  // Route isn't gated — always allow.
  if (!gate) return <>{children}</>;

  // Still loading the plan — show a spinner rather than flashing the alert.
  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const allowed = hasFeature(gate.flag);
  if (allowed) return <>{children}</>;

  // ── Blocked — decide the message ──
  const noPlanAtAll = !hasPlan && !planExpired;
  const title = planExpired
    ? 'Your plan has expired'
    : noPlanAtAll
      ? 'No active plan'
      : `${gate.label} is not in your plan`;

  const description = planExpired
    ? 'Renew your subscription to continue using this feature.'
    : noPlanAtAll
      ? 'Subscribe to a plan to unlock this section.'
      : `Your current plan doesn't include ${gate.label}. Upgrade to a plan that includes it to get access.`;

  const Icon = planExpired ? ExpiredIcon : noPlanAtAll ? LockIcon : UpgradeIcon;
  const accent = planExpired ? '#ef5350' : '#008069';

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', p: { xs: 2, md: 6 } }}>
      <Paper
        elevation={0}
        sx={{
          maxWidth: 460,
          width: '100%',
          textAlign: 'center',
          p: { xs: 3, md: 5 },
          borderRadius: 4,
          border: '1px solid',
          borderColor: 'divider',
          mt: { xs: 2, md: 6 },
        }}
      >
        <Box
          sx={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            bgcolor: `${accent}1a`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mx: 'auto',
            mb: 2.5,
          }}
        >
          <Icon sx={{ fontSize: 36, color: accent }} />
        </Box>

        <Typography variant="h6" fontWeight={700} gutterBottom>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {description}
        </Typography>

        <Button
          variant="contained"
          size="large"
          startIcon={<UpgradeIcon />}
          onClick={() => navigate('/user/subscription')}
          sx={{
            px: 4,
            bgcolor: accent,
            textTransform: 'none',
            fontWeight: 700,
            '&:hover': { bgcolor: '#00695c' },
          }}
        >
          {planExpired || noPlanAtAll ? 'View Plans' : 'Upgrade Plan'}
        </Button>
      </Paper>
    </Box>
  );
};

export default PlanGuard;
