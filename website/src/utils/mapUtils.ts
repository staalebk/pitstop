// Map utilities for the racing application
import car_asset from "../assets/red_car_top_view.png";

// Default map settings
export const DEFAULT_ZOOM_LEVEL = 17;
export const DEFAULT_ROTATION = 0; // North up by default

// Create car marker image
export const createCarImage = () => {
	const carImage = new Image();
	carImage.src = car_asset;
	carImage.style.width = "50px";
	carImage.style.height = "50px";
	carImage.style.position = "relative";
	carImage.style.top = "25px";
	return carImage;
};

// Car image instance for reuse
export const carImage = createCarImage();

// Load Google Maps and create map instance
export const loadMaps = async (mapContainer: HTMLElement) => {
	const { Map } = (await google.maps.importLibrary(
		"maps",
	)) as google.maps.MapsLibrary;
	const { AdvancedMarkerElement } = (await google.maps.importLibrary(
		"marker",
	)) as google.maps.MarkerLibrary;

	// Create the map
	const mapObject = new Map(mapContainer, {
		zoom: DEFAULT_ZOOM_LEVEL,
		center: { lat: 59, lng: 10 },
		zoomControl: false,
		disableDefaultUI: true,
		mapId: "DEMO_MAP_ID",
		draggable: false, // Disable map dragging
	});

	// Create marker for the car
	const markerObject = new AdvancedMarkerElement({
		map: mapObject,
		position: { lat: 59, lng: 10 },
		content: carImage,
		title: "Car",
	});

	// Add smooth animation to marker
	markerObject.style.transitionProperty = "top, left";
	markerObject.style.transitionDuration = "0.1s";

	return { mapObject, markerObject };
};

// Update car marker size based on zoom level
export const updateCarMarkerSize = (zoomLevel: number) => {
	carImage.style.width = `${15 + zoomLevel * 2}px`;
	carImage.style.height = `${15 + zoomLevel * 2}px`;
};

// Common container style for map components
export const containerStyle = {
	width: "100%",
	height: "400px",
};