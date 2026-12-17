import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Box, Typography, useTheme } from '@mui/material';

interface HorizontalBarChartProps {
  data: { label: string; value: number; max?: number; color?: string }[];
  height?: number;
}

const COLORS = [
  '#1976d2',
  '#2e7d32',
  '#ed6c02',
  '#0288d1',
  '#9c27b0',
  '#d32f2f',
  '#00796b',
];

const HorizontalBarChart = ({ data, height = 200 }: HorizontalBarChartProps) => {
  const theme = useTheme();

  const maxValue = useMemo(() => {
    return Math.max(...data.map((d) => d.value || 0), 1);
  }, [data]);

  const chartData = useMemo(() => {
    return data.map((item, index) => ({
      ...item,
      max: item.max || maxValue,
      color: item.color || COLORS[index % COLORS.length],
    }));
  }, [data, maxValue]);

  if (!data.length) {
    return (
      <Box
        sx={{
          textAlign: 'center',
          py: 4,
          bgcolor: 'background.default',
          borderRadius: 3,
        }}
      >
        <Typography variant="caption" color="text.disabled">
          No data yet
        </Typography>
      </Box>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
      >
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="label"
          stroke={theme.palette.text.secondary}
          fontSize={12}
          tickLine={false}
          axisLine={false}
          width={100}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 8,
          }}
        />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default HorizontalBarChart;
