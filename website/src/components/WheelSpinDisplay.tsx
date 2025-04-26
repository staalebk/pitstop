import { Box, Group, Text } from "@mantine/core";
import { CarStateType } from "../commonTypes";
import { useState, useEffect, useRef } from "react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, XAxis, YAxis } from "recharts";

interface WheelSpinDisplayProps {
   carState: CarStateType;
}

// Define the data point structure for the chart
interface WheelDataPoint {
   timeIndex: number;
   throttle?: number;
   wheelSpin?: number;
}

// Threshold for wheel spin detection in kph
const WHEEL_SPIN_THRESHOLD = 3;

const X_AXIS_DURATION = 6000; // milliseconds
const UPDATE_INTERVAL = 100; // milliseconds

// Number of data points to store (6 seconds at 200ms intervals = 30 points)
const MAX_DATA_POINTS = X_AXIS_DURATION / UPDATE_INTERVAL

const generateInitialDataPoints = (numPoints: number): WheelDataPoint[] => {
   const dataPoints: WheelDataPoint[] = [];
   for (let i = 0; i < numPoints; i++) {
      dataPoints.push({
         timeIndex: i
      });
   }
   return dataPoints;
};

// Helper function to calculate difference between rear wheels in kph
const calculateMaxWheelDiff = (state: CarStateType) => {
   // Calculate the absolute difference between rear wheels in kph
   return Math.abs(state.wheel_speed_rl - state.wheel_speed_rr);
};

const WheelSpinDisplay = ({ carState }: WheelSpinDisplayProps) => {
   const currentCarStateRef = useRef<CarStateType>(carState);
   const wheelSpinHistory = useRef<WheelDataPoint[]>(generateInitialDataPoints(MAX_DATA_POINTS));
   const currentlySpinning = useRef(false);
   const lastRecordedTimestamp = useRef<number>(0);

   const [, setLastUpdateTime] = useState<number>(Date.now());
   const [wheelSpinCount, setWheelSpinCount] = useState(0);


   currentCarStateRef.current = carState;

   // Update data on interval
   useEffect(() => {
      const timer = setInterval(() => {
         let newDataPoint: WheelDataPoint;

         if (currentCarStateRef.current.timestamp !== lastRecordedTimestamp.current) {
            const maxWheelSpin = calculateMaxWheelDiff(currentCarStateRef.current);
            newDataPoint = {
               timeIndex: MAX_DATA_POINTS,
               throttle: currentCarStateRef.current.accelerator,
               wheelSpin: maxWheelSpin,
            };

            if (!currentlySpinning.current) {
               if (maxWheelSpin > WHEEL_SPIN_THRESHOLD) {
                  setWheelSpinCount(prev => prev + 1);
                  currentlySpinning.current = true;
               }
            } else {
               if (maxWheelSpin <= WHEEL_SPIN_THRESHOLD) {
                  currentlySpinning.current = false;
               }
            }

         } else {
            newDataPoint = { timeIndex: MAX_DATA_POINTS };
         }

         const movedHistory = wheelSpinHistory.current
            .map(point => ({ ...point, timeIndex: point.timeIndex - 1 }))
            .filter(point => point.timeIndex >= 0)
            .concat(newDataPoint);

         wheelSpinHistory.current = movedHistory;
         lastRecordedTimestamp.current = currentCarStateRef.current.timestamp;
         setLastUpdateTime(Date.now()); // Trigger re-render
      }, UPDATE_INTERVAL); // Run frequently but throttle actual updates

      return () => clearInterval(timer);
   }, []);

   // For the current state display
   const maxDiff = calculateMaxWheelDiff(carState);

   const formatTimeOffset = (timeIndex: number) => {
      return `${((MAX_DATA_POINTS - timeIndex) / MAX_DATA_POINTS) * X_AXIS_DURATION / 1000}s`;
   };

   // Helper function to determine status color based on difference in kph
   const getStatusColor = (diffKph: number): string => {
      if (diffKph < 1.5) return "#2ecc71"; // Green - normal
      if (diffKph < 3) return "#f39c12"; // Orange - moderate spin
      return "#e74c3c"; // Red - significant spin
   };

   return (
      <Box w="100%" h="100%">
         <Group justify="space-between">
            <Text fw={500} mb={8}>Wheel Spin Analysis</Text>
            <Text size="xs">Spin events: {wheelSpinCount}</Text>
         </Group>

         <Box p="sm">
            {/* Chart for historical wheel spin data */}
            <Box h={200} mb={10}>
               <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                     data={wheelSpinHistory.current}
                  >
                     <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                     <XAxis
                        dataKey="timeIndex"
                        domain={[0, MAX_DATA_POINTS]}
                        type="number"
                        tickFormatter={formatTimeOffset}
                        tickCount={7}
                        label={{ value: 'seconds ago', position: 'insideBottom', offset: -5 }}
                     />
                     <YAxis
                        yAxisId="throttle"
                        domain={[0, 100]}
                        label={{ value: 'Throttle %', angle: -90, position: 'left', offset: -10 }}
                     />
                     <YAxis
                        yAxisId="wheelSpin"
                        orientation="right"
                        tickCount={5}
                        tickFormatter={(value) => value.toFixed(0)}
                        domain={[2, 10]}  // Starting at 1 kph to hide minor differences
                        allowDataOverflow={true}
                        label={{ value: 'kph diff', angle: -90, position: 'center', offset: 0 }}
                     />
                     <Legend verticalAlign="top" />

                     <Line
                        yAxisId="throttle"
                        type="monotone"
                        dataKey="throttle"
                        name="Throttle"
                        stroke="#2ecc71"
                        strokeWidth={3}
                        animationDuration={0}
                        connectNulls={true}
                     />

                     <Bar
                        yAxisId="wheelSpin"
                        dataKey="wheelSpin"
                        name="Wheel Spin (kph diff)"
                        fill="#e74c3c"
                        fillOpacity={0.7}
                        animationDuration={0}
                     />
                  </ComposedChart>
               </ResponsiveContainer>
            </Box>

            {/* Current state indicator */}
            <Group justify="space-between" mt="xs">
               <Group>
                  <Box w={20} h={20} style={{ backgroundColor: getStatusColor(maxDiff || 0), borderRadius: '50%' }} />
                  <Text size="sm">Wheel status</Text>
               </Group>
               <Text size="sm">Rear wheel diff: {maxDiff?.toFixed(1) || 'N/A'} kph</Text>
            </Group>
         </Box>
      </Box>
   );
};

export default WheelSpinDisplay;