import { Alert, Slider, Text } from "@mantine/core";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_ZOOM_LEVEL,
  carImage,
  containerStyle,
  loadMaps,
} from "../utils/mapUtils";

type CarTrackingMapProps = {
  lat: number;
  lng: number;
  heading: number;
};

/**
 * A map component specifically for tracking a car in free driving mode
 * This component centers the map on the car's position and follows it
 */
const CarFollowingMap = ({ lat, lng, heading }: CarTrackingMapProps) => {
  const [zoomLevel, setZoomLevel] = useState(DEFAULT_ZOOM_LEVEL);
  const map = useRef<google.maps.Map | null>(null);
  const marker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);

  const handleContainerAvailable = useCallback((container: HTMLDivElement) => {
    if (container && map.current === null) {
      loadMaps(container).then(({ mapObject, markerObject }) => {
        map.current = mapObject;
        marker.current = markerObject;
      });
    }
  }, []);

  // Handle map centering and marker positioning
  useEffect(() => {
    if (map.current !== null && marker.current !== null) {
      const center = { lat, lng };

      // Update car marker rotation and position
      carImage.style.rotate = `${heading}deg`;
      marker.current.position = center;

      // Keep the map centered on the car
      map.current.panTo(center);

      // Use the car's heading to rotate the map (rotate in opposite direction for map orientation)
      map.current.setHeading(heading);
    }
  }, [lat, lng, heading]);

  // Apply zoom level changes
  useEffect(() => {
    if (map.current !== null) {
      map.current.setZoom(zoomLevel);
      //updateCarMarkerSize(zoomLevel);
    }
  }, [zoomLevel]);

  return (
    <div>
      <div
        id="car-tracking-map"
        ref={handleContainerAvailable}
        style={containerStyle}
      >
        <Alert w="100%" h={200}>
          Map loading...
        </Alert>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: "5px",
        }}
      >
        <Text size="sm">
          Coordinates: {lat.toFixed(5)}, {lng.toFixed(5)}
        </Text>
        <Text size="sm" fw={500}>
          Free Driving
        </Text>
      </div>

      <Slider
        color="blue"
        step={2}
        min={5}
        max={22}
        value={zoomLevel}
        onChange={setZoomLevel}
        marks={[
          { value: 5, label: "Space" },
          { value: 22, label: "Ant" },
        ]}
      />

      <Text size="xs" color="dimmed" ta="center" mt={5}>
        Following car (Car-centered view with heading: {heading}°)
      </Text>
    </div>
  );
};

export default CarFollowingMap;
