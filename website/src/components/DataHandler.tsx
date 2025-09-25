import { Center, Loader, Text, Stack, Progress } from "@mantine/core";
import { useEffect, useRef } from "react";
import useWebSocket, { ReadyState } from "react-use-websocket";
import { CarStateType, IncomingPacket, PAGE } from "../commonTypes.ts";
import { useState } from "react";
import CarFullscreen from "./CarFullscreen.tsx";

type RaceViewProps = {
	setConnectionState: (connectionState: ReadyState) => void;
	setTime: (time: number | null) => void;
	reconnectKey?: number; // Add reconnect key prop to force new WebSocket instance
	setPage: (page: PAGE) => void; // Add setPage prop
};

const WS_URL =
	import.meta.env.MODE === "development"
		? "ws://192.168.1.110:8888"
		: "wss://pitstop.driftfun.no:8888";

const MAX_RECONNECT_ATTEMPTS = 5;

const DataHandler = ({ setConnectionState, setTime, reconnectKey = 0, setPage }: RaceViewProps) => {
	const [carState, setCarState] = useState<CarStateType | undefined>(undefined);
	const [connectionAttempts, setConnectionAttempts] = useState<number>(0);
	const [isConnecting, setIsConnecting] = useState<boolean>(true);
	const reconnectKeyRef = useRef(reconnectKey);

	// Update reconnectKey ref when it changes
	useEffect(() => {
		reconnectKeyRef.current = reconnectKey;
	}, [reconnectKey]);

	// Reset connection attempts when reconnect key changes (button pressed)
	useEffect(() => {
		console.log(`Reconnect key changed to ${reconnectKey}, resetting connection state`);
		setConnectionAttempts(0);
		setIsConnecting(true);
		setCarState(undefined);
	}, [reconnectKey]);

	// Define options object with proper dependencies
	const options = {
		share: false, // Changed from true to ensure new connection each time
		shouldReconnect: () => true,
		reconnectInterval: 3000, // Made faster for better UX
		reconnectAttempts: MAX_RECONNECT_ATTEMPTS, // Try 5 times before we consider it a failure
		onMessage: (event: MessageEvent) => {
			const parsedData = JSON.parse(event.data) as IncomingPacket;
			setCarState(parsedData.vehicle);
			setTime(Date.now());
		},

		onError: (event: Event) => {
			console.error("WebSocket error observed:", event);
			setConnectionState(ReadyState.CLOSED);
			setIsConnecting(false);
		},

		onClose: () => {
			setTime(null);
			setConnectionAttempts(prev => prev + 1);
			setIsConnecting(true);

			// Only reset page if we've tried reconnecting several times
			if (connectionAttempts >= MAX_RECONNECT_ATTEMPTS - 1) {
				setConnectionState(ReadyState.CLOSED);
				setPage(PAGE.INIT); // Reset to initial page after max reconnection attempts
				setIsConnecting(false);
			}
		},

		onOpen: () => {
			// Reset connection attempts on successful connection
			setConnectionAttempts(0);
			setIsConnecting(false);
		}
	};

	// Use correct syntax for useWebSocket - third parameter is a boolean for connect/disconnect
	const { readyState } = useWebSocket(
		// Dynamically create the WebSocket URL with reconnectKey to force new instance
		WS_URL + (reconnectKey > 0 ? '?reconnect=' + reconnectKey : ''),
		options,
		true // Connect immediately
	);

	useEffect(() => {
		setConnectionState(readyState);

		// Update connecting state based on readyState
		if (readyState === ReadyState.CONNECTING) {
			setIsConnecting(true);
		} else if (readyState === ReadyState.OPEN) {
			setIsConnecting(false);
		}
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
				return "Connection failed. Unable to connect to server.";
			default:
				return "Initializing connection...";
		}
	};

	// Show loading state when there's no car data
	if (!carState) {
		const progressValue = (connectionAttempts / MAX_RECONNECT_ATTEMPTS) * 100;

		return (
			<Center h="100%" w="100%" mb="60px">
				<Stack align="center" gap="md" w={{ base: "100%", sm: 400 }}>
					<Loader size="xl" color={isConnecting ? "blue" : "green"} />
					<Text fw={500} ta="center">{getConnectionStatusMessage()}</Text>

					{connectionAttempts > 0 && (
						<>
							<Text size="sm" c="dimmed" ta="center">
								Reconnection attempt {connectionAttempts}/{MAX_RECONNECT_ATTEMPTS}
							</Text>
							<Progress
								value={progressValue}
								w="100%"
								color={connectionAttempts < MAX_RECONNECT_ATTEMPTS ? "blue" : "red"}
								animated={isConnecting}
								striped={isConnecting}
							/>
						</>
					)}
				</Stack>
			</Center>
		);
	}

	return (
		<CarFullscreen carState={carState} />
	);
};

export default DataHandler;
