import { Button, Center, Stack, Text, ThemeIcon } from "@mantine/core";
import { PAGE } from "../commonTypes.ts";
import { IconAlertTriangle } from '@tabler/icons-react';

type InitPanelProps = {
  setPage: (page: PAGE) => void;
  onRetry?: () => void; // Add optional onRetry prop
};

const InitPanel = ({ setPage, onRetry }: InitPanelProps) => {
  // Handle retry click, use onRetry if provided, otherwise fallback to just changing page
  const handleRetryClick = () => {
    if (onRetry) {
      onRetry();
    } else {
      setPage(PAGE.RACE_VIEW);
    }
  };

  return (
    <Center mb="60px">
      <Stack align="center" gap="md" py="md">
        <ThemeIcon size="xl" radius="xl" color="yellow">
          <IconAlertTriangle size={24} />
        </ThemeIcon>
        <Text fw={500} ta="center" size="lg">Not connected to data server</Text>
        <Text c="dimmed" ta="center">
          Unable to establish a connection to the data server.
          <br />Check your internet connection and try again.
        </Text>
        <Button
          onClick={handleRetryClick}
          size="md"
          color="blue"
        >
          Retry Connection
        </Button>
      </Stack>
    </Center>
  );
};

export default InitPanel;
