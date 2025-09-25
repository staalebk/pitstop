// Map utilities for the racing application
import car_asset from "../assets/reddot.svg";

// Default map settings
export const DEFAULT_ZOOM_LEVEL = 17;

// Create car marker image
export const createCarImage = () => {
  const carImage = new Image();
  carImage.src = car_asset;
  carImage.style.position = "relative";
  carImage.style.top = "10px";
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
    mapId: "ea39a6264bb7f00ef3c0dc12",
    zoom: DEFAULT_ZOOM_LEVEL,
    center: { lat: 59, lng: 10 },
    headingInteractionEnabled: false,
    zoomControl: false,
    disableDefaultUI: true,
    draggable: true,
    mapTypeId: google.maps.MapTypeId.SATELLITE, // Use satellite imagery instead of roadmap
  } as google.maps.MapOptions);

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
  height: "100%",
};
