import { Alert, Badge, Text } from "@mantine/core";
import { useCallback, useEffect, useRef } from "react";
import { carImage, containerStyle, loadMaps, updateCarMarkerSize } from "../utils/mapUtils";
import { TrackData } from "../utils/trackData";

type TrackMapProps = {
	lat: number;
	lng: number;
	heading: number;
	track: TrackData;
};

/**
 * A map component specifically for displaying a car on a known racing track
 * This component keeps the map centered on the track, not the car
 */
const TrackMap = ({ lat, lng, heading, track }: TrackMapProps) => {
	const map = useRef<google.maps.Map | null>(null);
	const marker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);

	const handleContainerAvailable = useCallback((container: HTMLDivElement) => {
		if (container && map.current === null) {
			loadMaps(container).then(({ mapObject, markerObject }) => {
				map.current = mapObject;
				marker.current = markerObject;

				// Initialize map with track-specific settings
				mapObject.setZoom(track.zoomLevel);
				mapObject.setHeading(track.rotation);
				mapObject.panTo(track.centroid);

				// Update car marker size for this zoom level
				updateCarMarkerSize(track.zoomLevel);
			});
		}
	}, [track]);

	// Update car marker position and rotation only - keep map centered on track
	useEffect(() => {
		if (map.current !== null && marker.current !== null) {
			// Keep track rotation and zoom consistent
			map.current.setHeading(track.rotation);

			// The map stays centered on the track's centroid, not the car
			map.current.panTo(track.centroid);
		}
	}, [track]);

	// Update car marker position and rotation only - keep map centered on track
	useEffect(() => {
		const carPosition = { lat, lng };

		if (map.current !== null && marker.current !== null) {
			// Update car marker rotation and position
			carImage.style.rotate = `${heading}deg`;
			marker.current.position = carPosition;
		}
	}, [lat, lng, heading]);

	return (
		<div style={{ position: "relative" }}>
			<div
				id="track-map"
				ref={handleContainerAvailable}
				style={containerStyle}
			>
				<Alert w="100%" h={400}>
					Map loading...
				</Alert>
			</div>

			<Badge color="blue" size="md" style={{ position: "absolute", top: 10, left: 10 }}>
				Track: {track.name}

			</Badge>

			<Text size="xs" color="dimmed" ta="center" mt={5}>
				Track view: {track.name} (Rotation: {track.rotation}°)
			</Text>
		</div>
	);
};

export default TrackMap;