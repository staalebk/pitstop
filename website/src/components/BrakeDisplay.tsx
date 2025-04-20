import { Alert, Tooltip } from "@mantine/core";
import { clamp } from "@mantine/hooks";

type BrakeDisplayProps = {
  brake_temps: number[];
};

// Function to map temperature to a color
const getTempColor = (temp: number) => {
  const maxTemp = 900;
  const minTemp = 90;
  const normalizedTemp = clamp((temp - minTemp) / (maxTemp - minTemp), 0, 1); // Normalize to 0-1
  const hue = (1 - normalizedTemp) * 120; // Hue for green is 120, for red is 0
  return `hsl(${hue}, 100%, 50%)`;
};

/**
 * Displays brake temperature for a wheel. Temperature rendered so the first temperature in array is the innermost
 * circle, and the last temperature in the array is the outermost circle.
 */
const BrakeDisplay = ({ brake_temps }: BrakeDisplayProps) => {
  if (brake_temps == null || brake_temps.length === 0) {
    return (
      <Alert w={200} h={200}>
        Waiting for brake data
      </Alert>
    );
  }

  // Use only up to 16 temperature values for display
  const displayTemps = brake_temps.slice(0, 16);
  const maxTemp = Math.max(...displayTemps);

  return (
    <div>
      <div>Brake temperature</div>
      <svg width="200" height="200">
        <Tooltip.Group openDelay={500} closeDelay={100}>
          {displayTemps
            .slice()
            .reverse()
            .map((temp, index) => (
              <Tooltip key={index} label={`${temp} °C`} withArrow>
                <circle
                  cx="100" // Center the circles
                  cy="100"
                  r={100 - index * (100 / displayTemps.length)} // Adjust radius scaling based on array length
                  fill={getTempColor(temp)}
                />
              </Tooltip>
            ))}
        </Tooltip.Group>
        <circle cx="100" cy="100" r="20" fill="white" />
        <text
          x={100}
          y={100}
          fontSize={12}
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {maxTemp}°C
        </text>
      </svg>
    </div>
  );
};

export default BrakeDisplay;
