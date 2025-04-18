import { Select, Center, Loader } from "@mantine/core";
import { map, pickBy, size } from "lodash-es";
import { useEffect, useState } from "react";
import useWebSocket, { ReadyState } from "react-use-websocket";
import { IncomingPacket, PAGE, RaceStateType } from "../commonTypes.ts";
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
  const [raceState, setRaceState] = useState<RaceStateType>({});
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);

  const { readyState } = useWebSocket(WS_URL, {
    share: true,
    shouldReconnect: () => true,
    reconnectInterval: 3000,
    onMessage: (event) => {
      const parsedData = JSON.parse(event.data) as IncomingPacket;

      console.log("Received: ", parsedData);

      const currentTime = Date.now();
      const carsUpdatedLast5Minutes = pickBy(raceState, (car) => {
        return currentTime - car.timestamp > 5 * 60 * 1000;
      });

      const newRaceState: RaceStateType = {
        ...carsUpdatedLast5Minutes,
        [parsedData.uuid]: {
          ...parsedData.vehicle,
        },
      };

      setRaceState(newRaceState);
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
  }, [readyState]);

  const carOptions = map(raceState, (carState, uuid) => ({
    value: uuid,
    label: `Car ${uuid}`,
  }));

  if (size(raceState) === 0) {
    return (
      <Center h="100%" w="100%">
        <Loader size="xl" />
        <div>No cars connected yet...</div>
      </Center>
    );
  }

  return (
    <>
      {size(raceState) > 1 && (
        <Select
          data={carOptions}
          placeholder="Select a car"
          value={selectedCarId}
          onChange={(value) => setSelectedCarId(value)}
        />
      )}
      <CarFullscreen
        carState={selectedCarId ? raceState[selectedCarId] : Object.values(raceState)[0]}
        exit={() => setSelectedCarId(null)}
        carOptions={carOptions}
        onCarSelect={setSelectedCarId}
      />
    </>
  );
};

export default RaceView;
