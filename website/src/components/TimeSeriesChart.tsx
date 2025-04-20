import React from 'react';
import {
	LineChart,
	Line,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	Legend,
	ResponsiveContainer
} from 'recharts';
import { Formatter } from 'recharts/types/component/DefaultTooltipContent';

// Define types for series data
export interface DataPoint {
	timeIndex: number; // Unix timestamp or any numeric time representation
	[key: string]: number | string; // Allow for any data property
}

export interface SeriesConfig {
	dataKey: string;
	name: string;
	color: string;
	strokeWidth?: number;
	dot?: boolean | object;
	activeDot?: object;
	type?: 'monotone' | 'linear' | 'step' | 'stepBefore' | 'stepAfter' | 'natural' | 'basis';
	connectNulls?: boolean;
}

interface TimeSeriesChartProps {
	data: DataPoint[];
	series: SeriesConfig[];
	xAxisKey: string;
	height?: number | string;
	className?: string;
	width?: number | string;
	timeFormatter?: (timestamp: number) => string;
	tooltipFormatter?: Formatter<number, string>;
	syncId?: string; // Use this to sync multiple charts
	grid?: boolean;
	margin?: { top?: number; right?: number; bottom?: number; left?: number };
	yAxisLabel?: string;
	xAxisLabel?: string;
	animationDuration?: number;
	domain?: [number, number]; // Added domain property for fixed x-axis
}

const TimeSeriesChart: React.FC<TimeSeriesChartProps> = ({
	data,
	series,
	xAxisKey,
	height = "100%",
	width = '100%',
	timeFormatter,
	tooltipFormatter,
	className,
	syncId,
	grid = true,
	margin = { top: 10, right: 30, bottom: 30, left: 20 },
	yAxisLabel,
	xAxisLabel,
	animationDuration = 300,
	domain,
}) => {
	// Handle empty data case
	if (data.length === 0) {
		return (
			<ResponsiveContainer width={width} height={height}>
				<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#666' }}>
					No data available yet
				</div>
			</ResponsiveContainer>
		);
	}

	return (
		<ResponsiveContainer width={width} height={height} className={className}>
			<LineChart
				data={data}
				margin={margin}
				syncId={syncId}
			>
				{grid && <CartesianGrid strokeDasharray="3 3" opacity={0.5} />}

				<XAxis
					dataKey={xAxisKey}
					name={xAxisLabel}
					tickFormatter={timeFormatter}
					domain={domain || ['auto', 'auto']}
					tickCount={30}
					type="number"
					label={xAxisLabel ? { value: xAxisLabel, position: 'insideBottomRight', offset: -10 } : undefined}
				/>

				<YAxis
					label={yAxisLabel ? { value: yAxisLabel, angle: -90, position: 'insideLeft' } : undefined}
				/>

				<Tooltip
					formatter={tooltipFormatter}
					labelFormatter={timeFormatter}
				/>

				<Legend verticalAlign="top" height={36} />

				{series.map((s, index) => (
					<Line
						key={`${s.dataKey}-${index}`}
						type={s.type || 'monotone'}
						dataKey={s.dataKey}
						name={s.name}
						stroke={s.color}
						strokeWidth={s.strokeWidth || 2}
						dot={s.dot === undefined ? false : s.dot}
						activeDot={s.activeDot || { r: 5 }}
						isAnimationActive={animationDuration > 0}
						animationDuration={animationDuration}
						connectNulls={s.connectNulls}
					/>
				))}
			</LineChart>
		</ResponsiveContainer>
	);
};

export default TimeSeriesChart;