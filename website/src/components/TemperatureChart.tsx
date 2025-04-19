import { useEffect, useRef } from "react";
import TimeSeriesChart, { DataPoint } from "./TimeSeriesChart";
import { CarStateType } from "../commonTypes";

// Update interval in milliseconds (1 second)
const TEMP_UPDATE_INTERVAL = 1000;

// Total duration for x-axis in milliseconds (10 minutes)
const X_AXIS_DURATION = 10 * 60 * 1000;

// Maximum number of data points to store (10 minutes with a data point every second)
const MAX_TEMP_HISTORY_POINTS = X_AXIS_DURATION / TEMP_UPDATE_INTERVAL;

// Chart refresh rate (even with no new car data)
const CHART_REFRESH_INTERVAL = 1000; // Update chart window every second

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

	// Independent timer effect to refresh chart window regardless of car data updates
	useEffect(() => {
		const timer = setInterval(() => {
			const newDataPoint: DataPoint = {
				timeIndex: MAX_TEMP_HISTORY_POINTS,
				coolant: currentCarState.current.coolant_temp,
				oil: currentCarState.current.oil_temp
			};

			const movedHistory = temperatureHistory.current.map(point => ({
				...point,
				timeIndex: point.timeIndex--
			}))
				.filter(point => point.timeIndex >= 0) // Remove points that are out of the window
				.concat([newDataPoint]); // Add the new data point at the end

			temperatureHistory.current = movedHistory;
		}, CHART_REFRESH_INTERVAL);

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
			connectNulls: true
		},
		{
			dataKey: 'oil',
			name: 'Oil Temperature',
			color: '#e74c3c',
			type: 'monotone' as const,
			strokeWidth: 2,
			connectNulls: true
		}
	];

	// Format the time as an offset in seconds or minutes
	const formatTimeOffset = (timestamp: number) => {
		if (chartData.length === 0) return '';

		// Get the most recent timestamp
		const latestTimestamp = Math.ceil(Date.now() / 1000) * 1000;

		// Calculate seconds difference
		const diffInSeconds = Math.round((latestTimestamp - timestamp) / 1000);

		if (diffInSeconds < 60) {
			return `-${diffInSeconds}s`;
		} else {
			const minutes = Math.floor(diffInSeconds / 60);
			const seconds = diffInSeconds % 60;
			return seconds > 0 ? `-${minutes}m ${seconds}s` : `-${minutes}m`;
		}
	};

	return (
		<TimeSeriesChart
			data={chartData}
			series={temperatureSeries}
			height={height}
			yAxisLabel="°C"
			xAxisLabel="Time"
			timeFormatter={formatTimeOffset}
			domain={[
				// Fixed 10-minute domain - earliest time to latest time
				Math.min(...chartData.map(d => d.timeIndex)),
				Math.max(...chartData.map(d => d.timeIndex))
			]}
		/>
	);
};

export default TemperatureChart;