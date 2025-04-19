import { Center, Grid, Loader } from "@mantine/core";
import { CarStateType } from "../commonTypes.ts";
import CarFollowingMap from "./CarFollowingMap.tsx";
import TrackMap from "./TrackMap.tsx";
import SpeedDisplay from "./SpeedDisplay.tsx";
import RPMDisplay from "./RPMDisplay.tsx";
import NumericDisplay from "./NumericDisplay.tsx";
import TemperatureChart from "./TemperatureChart.tsx";
import { useEffect, useState } from "react";
import { TrackData, detectTrack } from "../utils/trackData.ts";

const twitchEmbedUrl = "https://player.twitch.tv/?channel=alveussanctuary&parent=" + window.location.hostname;

// Custom map container style to match Twitch embed height
const mapContainerStyle = {
	height: "400px"
};

type CarFullscreenProps = {
	carState: CarStateType | undefined;
};

const CarFullscreen = ({ carState }: CarFullscreenProps) => {
	const [currentTrack, setCurrentTrack] = useState<TrackData | null>(null);

	// Check if car is on a known track whenever coordinates change
	useEffect(() => {
		if (carState) {
			const track = detectTrack(carState.latitude, carState.longitude);
			setCurrentTrack(track);
		}
	}, [carState]);

	if (!carState) {
		return (
			<Center h="100%" w="100%">
				<Loader size="xl" />
			</Center>
		);
	}

	return (
		<Grid>
			{/* Main content area with Twitch and Map */}
			<Grid.Col span={{ base: 12, md: 6 }}>
				<iframe
					src={twitchEmbedUrl}
					height="400"
					width="100%"
					allowFullScreen
					frameBorder="0"
				></iframe>
			</Grid.Col>
			<Grid.Col span={{ base: 12, md: 6 }}>
				<div style={mapContainerStyle}>
					{currentTrack ? (
						<TrackMap
							lat={carState.latitude}
							lng={carState.longitude}
							heading={carState.heading}
							track={currentTrack}
						/>
					) : (
						<CarFollowingMap
							lat={carState.latitude}
							lng={carState.longitude}
							heading={carState.heading}
						/>
					)}
				</div>
			</Grid.Col>

			{/* Temperature Chart */}

			{/* Gauge displays at the bottom */}
			<Grid.Col span={12}>
				<Grid>
					<Grid.Col span={{ base: 12, sm: 2 }}>
						<Center>
							<SpeedDisplay speed={carState.speed} />
						</Center>
					</Grid.Col>
					<Grid.Col span={{ base: 12, sm: 2 }}>
						<Center>
							<RPMDisplay rpm={carState.rpm} />
						</Center>
					</Grid.Col>
					<Grid.Col span={{ base: 12, sm: 2 }}>
						<Grid>
							<Grid.Col span={6}>
								<NumericDisplay
									value={carState.brake}
									max={100}
									unit="%"
									label="Brake"
								/>
							</Grid.Col>
							<Grid.Col span={6}>
								<NumericDisplay
									value={carState.accelerator}
									max={100}
									unit="%"
									label="Throttle"
								/>
							</Grid.Col>
							<Grid.Col span={6}>
								<NumericDisplay
									value={carState.coolant_temp}
									unit="°C"
									max={200}
									label="Coolant"
									alertOver={105}
								/>
							</Grid.Col>
							<Grid.Col span={6}>
								<NumericDisplay
									value={carState.oil_temp}
									max={200}
									unit="°C"
									label="Oil"
									alertOver={120}
								/>
							</Grid.Col>
						</Grid>
					</Grid.Col>
					<Grid.Col span={{ base: 12, md: 6 }}>
						<TemperatureChart carState={carState} height={300} />
					</Grid.Col>
				</Grid>
			</Grid.Col>
		</Grid>
	);
};

export default CarFullscreen;
