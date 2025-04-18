import { Center, Grid, Loader, Text, Select, Button } from "@mantine/core";
import { CarStateType } from "../commonTypes.ts";

const twitchEmbedUrl = "https://player.twitch.tv/?channel=your_channel_name&parent=localhost";

type CarFullscreenProps = {
  carState: CarStateType | undefined;
  exit: () => void;
  carOptions: { value: string; label: string }[];
  onCarSelect: (carId: string) => void;
};

const CarFullscreen = ({ carState, exit, carOptions, onCarSelect }: CarFullscreenProps) => {
  if (!carState) {
    return (
      <Center h="100%" w="100%">
        <Loader size="xl" />
      </Center>
    );
  }

  return (
    <Grid>
      <Grid.Col span={12}>
        <Select
          data={carOptions}
          placeholder="Select a car"
          onChange={(value) => value && onCarSelect(value)}
        />
        <Button onClick={exit} mt={10} variant="outline">Back</Button>
      </Grid.Col>
      <Grid.Col span={12}>
        <iframe
          src={twitchEmbedUrl}
          height="400"
          width="100%"
          allowFullScreen
          frameBorder="0"
        ></iframe>
      </Grid.Col>
      <Grid.Col span={6}>
        <Text>Speed: {carState.speed} km/h</Text>
        <Text>RPM: {carState.rpm}</Text>
        <Text>Throttle: {carState.accelerator}%</Text>
      </Grid.Col>
      <Grid.Col span={6}>
        <Text>Coolant Temp: {carState.coolant_temp}°C</Text>
        <Text>Oil Temp: {carState.oil_temp}°C</Text>
      </Grid.Col>
    </Grid>
  );
};

export default CarFullscreen;
