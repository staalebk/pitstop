import { AspectRatio, Center, Grid, Loader } from "@mantine/core";
import { CarStateType } from "../commonTypes.ts";
import CarFollowingMap from "./CarFollowingMap.tsx";
import TrackMap from "./TrackMap.tsx";
import SpeedDisplay from "./SpeedDisplay.tsx";
import RPMDisplay from "./RPMDisplay.tsx";
import NumericDisplay from "./NumericDisplay.tsx";
import TemperatureChart from "./TemperatureChart.tsx";
import { useEffect, useState } from "react";
import { TrackData, detectTrack } from "../utils/trackData.ts";
import Livestream from "./Livestream.tsx";
import { useMediaQuery } from "@mantine/hooks";
import WheelSpinDisplay from "./WheelSpinDisplay.tsx";
import GForceDisplay from "./GForceDisplay.tsx";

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

	const tempAspectRatio = useMediaQuery("(min-width: 500px)") ? 3 / 1 : 2 / 1;

	if (!carState) {
		return (
			<Center h="100%" w="100%">
				<Loader size="xl" />
			</Center>
		);
	}

	return (
		<Grid mb="60px">
			<Grid.Col span={{ base: 12, md: 6 }}>
				<Livestream />
			</Grid.Col>
			<Grid.Col span={{ base: 12, md: 6 }}>
				<AspectRatio ratio={16 / 9} w="100%">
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
				</AspectRatio>
			</Grid.Col>

			{/* Gauge displays at the bottom */}
			<Grid.Col span={12}>
				<Grid>
					<Grid.Col span={{ base: 6, sm: 2 }}>
						<Center>
							<SpeedDisplay speed={carState.speed} />
						</Center>
					</Grid.Col>
					<Grid.Col span={{ base: 6, sm: 2 }}>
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
						<Grid>
							<Grid.Col span={{ base: 12, md: 6 }}>
								<WheelSpinDisplay carState={carState} />
							</Grid.Col>
							<Grid.Col span={{ base: 12, md: 6 }}>
								<GForceDisplay carState={carState} />
							</Grid.Col>
							<Grid.Col span={12}>
								<AspectRatio ratio={tempAspectRatio} w="100%">
									<TemperatureChart carState={carState} />
								</AspectRatio>
							</Grid.Col>
						</Grid>
					</Grid.Col>
				</Grid>
			</Grid.Col>
		</Grid>
	);
};

export default CarFullscreen;
