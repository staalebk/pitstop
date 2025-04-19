import { Center, Loader, Text, Stack } from "@mantine/core";
import { useEffect } from "react";
import useWebSocket, { ReadyState } from "react-use-websocket";
import { CarStateType, IncomingPacket, PAGE } from "../commonTypes.ts";
import { useState } from "react";
import CarFullscreen from "./CarFullscreen.tsx";

type RaceViewProps = {
	setPage: (page: PAGE) => void;
	setConnectionState: (connectionState: ReadyState) => void;
	setTime: (time: number | null) => void;
};

const WS_URL =
	import.meta.env.MODE === "development"
		? "ws://192.168.1.110:8888"
		: "wss://pitstop.driftfun.no:8888";

const RaceView = ({ setPage, setConnectionState, setTime }: RaceViewProps) => {
	const [carState, setCarState] = useState<CarStateType | undefined>(undefined);

	const { readyState } = useWebSocket(WS_URL, {
		share: true,
		shouldReconnect: () => true,
		reconnectInterval: 3000,
		onMessage: (event) => {
			const parsedData = JSON.parse(event.data) as IncomingPacket;
			//console.log("Received: ", parsedData);

			// Simply update with the latest vehicle data
			setCarState(parsedData.vehicle);

			// Update timestamp for parent component
			setTime(Date.now());
		},

		onError: (event) => {
			console.error("WebSocket error observed:", event);
			setConnectionState(ReadyState.CLOSED);
		},

		onClose: () => {
			setTime(null);
			setPage(PAGE.INIT);
			setConnectionState(ReadyState.CLOSED);
		},
	});

	useEffect(() => {
		setConnectionState(readyState);
	}, [readyState, setConnectionState]);

	const getConnectionStatusMessage = () => {
		switch (readyState) {
			case ReadyState.CONNECTING:
				return "Connecting to server...";
			case ReadyState.OPEN:
				return "Connected to server. Waiting for vehicle data...";
			case ReadyState.CLOSING:
				return "Connection closing...";
			case ReadyState.CLOSED:
				return "Connection closed. Unable to connect to server.";
			default:
				return "No vehicle connected yet...";
		}
	};

	// Show loading state when there's no car data
	if (!carState) {
		return (
			<Center h="100%" w="100%">
				<Stack align="center" gap="md">
					<Loader size="xl" />
					<Text>{getConnectionStatusMessage()}</Text>
				</Stack>
			</Center>
		);
	}

	return (
		<CarFullscreen
			carState={carState}
		/>
	);
};

export default RaceView;
