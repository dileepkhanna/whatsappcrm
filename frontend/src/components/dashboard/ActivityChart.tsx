import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Box, Typography, useTheme } from '@mui/material';
import { PerformanceDataPoint } from '../../types/dashboard.types';

interface ActivityChartProps {
  data: PerformanceDataPoint[];
}

const ActivityChart = ({ data }: ActivityChartProps) => {
  const theme = useTheme();

  const chartData = useMemo(() => {
    return data.map((item) => ({
      date: new Date(item.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      incoming: item.incoming,
      outgoing: item.outgoing,
    }));
  }, [data]);

  if (!data.length) {
    return (
      <Box
        sx={{
          textAlign: 'center',
          py: 8,
          bgcolor: 'background.default',
          borderRadius: 3,
          mt: 2,
        }}
      >
        <Typography variant="body2" color="text.secondary" fontWeight={500}>
          No data available
        </Typography>
        <Typography variant="caption" color="text.disabled">
          Start conversations to see activity
        </Typography>
      </Box>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
        <XAxis
          dataKey="date"
          stroke={theme.palette.text.secondary}
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke={theme.palette.text.secondary}
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 8,
          }}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="incoming"
          stroke={theme.palette.primary.main}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 6 }}
          name="Incoming"
        />
        <Line
          type="monotone"
          dataKey="outgoing"
          stroke={theme.palette.success.main}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 6 }}
          name="Outgoing"
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default ActivityChart;
