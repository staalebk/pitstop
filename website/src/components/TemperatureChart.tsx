import { useEffect, useRef, useState } from "react";
import TimeSeriesChart, { DataPoint } from "./TimeSeriesChart";
import { CarStateType } from "../commonTypes";

// Update interval in milliseconds (1 second)
const TEMP_UPDATE_INTERVAL = 1000;

// Total duration for x-axis in milliseconds (10 minutes)
const X_AXIS_DURATION = 10 * 60 * 1000;

// Maximum number of data points to store (10 minutes with a data point every second)
const MAX_TEMP_HISTORY_POINTS = X_AXIS_DURATION / TEMP_UPDATE_INTERVAL;

interface TemperatureChartProps {
	carState: CarStateType;
	height: number;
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


const TemperatureChart = ({ carState, height }: TemperatureChartProps) => {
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

	// Create a fixed 10-minute window for the chart
	const chartData = temperatureHistory.current;

	// Define series configuration for the temperature chart
	const temperatureSeries = [
		{
			dataKey: 'coolant',
			name: 'Coolant Temperature',
			color: '#3498db',
			type: 'monotone' as const,
			strokeWidth: 2,
			connectNulls: false
		},
		{
			dataKey: 'oil',
			name: 'Oil Temperature',
			color: '#e74c3c',
			type: 'monotone' as const,
			strokeWidth: 2,
			connectNulls: false
		}
	];

	// Format the time as an offset in seconds or minutes
	const formatTimeOffset = (timeIndex: number) => {
		return `${MAX_TEMP_HISTORY_POINTS - timeIndex}s`;
	};

	return (
		<TimeSeriesChart
			data={chartData}
			series={temperatureSeries}
			xAxisKey="timeIndex"
			height={height}
			yAxisLabel="°C"
			xAxisLabel="Time"
			timeFormatter={formatTimeOffset}
			domain={[0, MAX_TEMP_HISTORY_POINTS]}
			animationDuration={0}
		/>
	);
};

export default TemperatureChart;