import {
  AppShell,
  Button,
  Grid,
  MantineProvider,
  Text,
  Title,
  Center,
  Loader,
  Stack,
} from "@mantine/core";
import "@mantine/core/styles.css";
import { StrictMode, useState, useEffect, useCallback } from "react";
import { ReadyState } from "react-use-websocket";
import { PAGE } from "./commonTypes.ts";
import InitPanel from "./components/InitPanel.tsx";
import DataHandler from "./components/DataHandler.tsx";
import StatusBadge from "./components/StatusBadge.tsx";

const App = () => {
  // Start in RACE_VIEW mode to auto-connect
  const [page, setPage] = useState<PAGE>(PAGE.RACE_VIEW);
  const [time, setTime] = useState<number | null>(null);
  const [connectionState, setConnectionState] = useState<ReadyState>(
    ReadyState.UNINSTANTIATED,
  );

  // Track connection failures to show InitPanel when needed
  const [connectionFailed, setConnectionFailed] = useState<boolean>(false);

  // Track when we're actively attempting to reconnect
  const [isReconnecting, setIsReconnecting] = useState<boolean>(false);

  // Add reconnect key that will force WebSocket to reconnect when changed
  const [reconnectKey, setReconnectKey] = useState<number>(0);

  // Handle disconnecting from server
  const handleDisconnect = useCallback(() => {
    // First set the page to INIT
    setPage(PAGE.INIT);

    // Reset connection state
    setConnectionState(ReadyState.CLOSED);
    setConnectionFailed(true);
    setIsReconnecting(false);

    // Clear any timestamp data
    setTime(null);
  }, []);

  // Create a function to handle connection retry attempts
  const handleRetryConnection = useCallback(() => {
    // Set reconnecting state to true to show appropriate feedback
    setIsReconnecting(true);

    // Increment the reconnect key to force WebSocket to reconnect
    setReconnectKey(prev => prev + 1);

    // Switch to RACE_VIEW page
    setPage(PAGE.RACE_VIEW);

    // Reset connection failed state
    setConnectionFailed(false);
  }, []);

  // Listen for connection state changes
  useEffect(() => {
    if (connectionState === ReadyState.CLOSED) {
      setConnectionFailed(true);
      setIsReconnecting(false);
    } else if (connectionState === ReadyState.OPEN) {
      setConnectionFailed(false);
      setIsReconnecting(false);
    } else if (connectionState === ReadyState.CONNECTING) {
      // Keep the reconnecting state true while connecting
      if (isReconnecting) {
        setConnectionFailed(false);
      }
    }
  }, [connectionState, isReconnecting]);

  // Render the reconnecting UI if we're actively reconnecting
  const renderReconnectingUI = () => (
    <Center style={{ height: 'calc(100vh - 150px)' }}>
      <Stack align="center" gap="sm" py="md">
        <Loader size="lg" color="blue" />
        <Text fw={500} ta="center" size="lg">Connecting to server...</Text>
        <Text c="dimmed" ta="center" size="sm">
          Reconnection attempt {reconnectKey}/5
        </Text>
      </Stack>
    </Center>
  );

  return (
    <StrictMode>
      <MantineProvider>
        <AppShell header={{ height: 60 }} padding="md" ff="Inter">
          <AppShell.Header>
            <Grid justify="space-between" align="stretch">
              <Grid.Col span="content">
                <Title ms={10} mt={5}>
                  Pitstop Client
                </Title>
              </Grid.Col>
              <Grid.Col span="content">
                <StatusBadge connectionState={connectionState} />
              </Grid.Col>
            </Grid>
          </AppShell.Header>
          <AppShell.Main>
            {connectionFailed && !isReconnecting && <InitPanel setPage={setPage} onRetry={handleRetryConnection} />}
            {isReconnecting && renderReconnectingUI()}
            {page === PAGE.RACE_VIEW && !isReconnecting && (
              <DataHandler
                setPage={setPage}
                setConnectionState={setConnectionState}
                setTime={setTime}
                reconnectKey={reconnectKey}
              />
            )}
            {page === PAGE.WAITING && !isReconnecting && (
              <Center h="100%" w="100%">
                <Text size="xl">Waiting for car data...</Text>
              </Center>
            )}
          </AppShell.Main>
          <AppShell.Footer>
            {page === PAGE.RACE_VIEW && !connectionFailed && !isReconnecting && (
              <Grid justify="space-between">
                <Grid.Col span="content">
                  <Text ms={10} mt={15}>
                    {time &&
                      `Last update: ${new Date(time).toLocaleTimeString("no-NO")}`}
                  </Text>
                </Grid.Col>
                <Grid.Col span="content">
                  <Button onClick={handleDisconnect} m={10}>
                    Disconnect
                  </Button>
                </Grid.Col>
              </Grid>
            )}
          </AppShell.Footer>
        </AppShell>
      </MantineProvider>
    </StrictMode>
  );
};

export default App;
