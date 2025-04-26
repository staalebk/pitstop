import { useEffect, useRef, useState } from "react";
import {
	LineChart,
	Line,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	Legend,
	ResponsiveContainer,
	ReferenceLine
} from 'recharts';
import { CarStateType } from "../commonTypes";

// Update interval in milliseconds
const TEMP_UPDATE_INTERVAL = 2000;

// Total duration for x-axis in milliseconds
const X_AXIS_DURATION = 10 * 60 * 1000;

// Maximum number of data points to store (10 minutes with a data point every second)
const MAX_TEMP_HISTORY_POINTS = X_AXIS_DURATION / TEMP_UPDATE_INTERVAL;

// Define types for data points
interface DataPoint {
	timeIndex: number;
	coolant?: number;
	oil?: number;
	[key: string]: number | undefined;
}

interface TemperatureChartProps {
	carState: CarStateType;
}

const generateInitialDataPoints = (numPoints: number): DataPoint[] => {
	const dataPoints: DataPoint[] = [];
	for (let i = 0; i < numPoints; i++) {
		dataPoints.push({
			timeIndex: i,
		});
	}
	return dataPoints;
}

const TemperatureChart = ({ carState }: TemperatureChartProps) => {
	const currentCarState = useRef<CarStateType>(carState);
	const temperatureHistory = useRef<DataPoint[]>(generateInitialDataPoints(MAX_TEMP_HISTORY_POINTS));
	const lastRecordedTimestamp = useRef<number>(0);
	const [, setLastUpdateTime] = useState<number>(Date.now());

	currentCarState.current = carState;

	// Independent timer effect to refresh chart window regardless of car data updates
	useEffect(() => {
		const timer = setInterval(() => {
			const newDataPoint: DataPoint = (currentCarState.current.timestamp !== lastRecordedTimestamp.current) ? ({
				timeIndex: MAX_TEMP_HISTORY_POINTS,
				coolant: currentCarState.current.coolant_temp,
				oil: currentCarState.current.oil_temp
			}) : ({ timeIndex: MAX_TEMP_HISTORY_POINTS });

			const movedHistory = temperatureHistory.current
				.map(point => ({ ...point, timeIndex: point.timeIndex - 1 }))
				.filter(point => point.timeIndex >= 0)
				.concat(newDataPoint);

			temperatureHistory.current = movedHistory;
			lastRecordedTimestamp.current = currentCarState.current.timestamp;
			setLastUpdateTime(Date.now()); // Trigger re-render
		}, TEMP_UPDATE_INTERVAL);

		return () => clearInterval(timer);
	}, []);

	// Format the time as an offset in seconds
	const formatTimeOffset = (timeIndex: number) => {
		const timeOffset = ((MAX_TEMP_HISTORY_POINTS - timeIndex) / MAX_TEMP_HISTORY_POINTS) * X_AXIS_DURATION / 1000;
		return `${timeOffset.toFixed(0)}s`;
	};

	const chartData = temperatureHistory.current;

	// Handle empty data case
	if (chartData.length === 0) {
		return (
			<ResponsiveContainer width="100%" height="100%">
				<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#666' }}>
					No data available yet
				</div>
			</ResponsiveContainer>
		);
	}

	return (
		<ResponsiveContainer width="100%" height="100%">
			<LineChart
				data={chartData}
				margin={{ top: 10, right: 30, bottom: 30, left: 20 }}
			>
				<CartesianGrid strokeDasharray="3 3" opacity={0.5} />

				<XAxis
					dataKey="timeIndex"
					name="Time"
					tickFormatter={formatTimeOffset}
					domain={[0, MAX_TEMP_HISTORY_POINTS]}
					tickCount={12}
					type="number"
					label={{ value: "Time", position: 'insideBottomRight', offset: -10 }}
				/>

				<YAxis
					tickCount={7}
					label={{ value: "°C", angle: -90, position: 'insideLeft' }}
					domain={[20, 140]}
				/>

				<Tooltip
					labelFormatter={formatTimeOffset}
				/>

				<Legend verticalAlign="top" height={36} />

				<ReferenceLine y={105} stroke="#3498db" strokeDasharray="3 3" />
				<ReferenceLine y={120} stroke="#e74c3c" strokeDasharray="3 3" />

				<Line
					type="monotone"
					dataKey="coolant"
					name="Coolant Temperature"
					stroke="#3498db"
					strokeWidth={2}
					dot={false}
					activeDot={{ r: 5 }}
					isAnimationActive={false}
					connectNulls={false}
				/>

				<Line
					type="monotone"
					dataKey="oil"
					name="Oil Temperature"
					stroke="#e74c3c"
					strokeWidth={2}
					dot={false}
					activeDot={{ r: 5 }}
					isAnimationActive={false}
					connectNulls={false}
				/>
			</LineChart>
		</ResponsiveContainer>
	);
};

export default TemperatureChart;