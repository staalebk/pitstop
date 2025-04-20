import {
  AppShell,
  Button,
  Grid,
  MantineProvider,
  Text,
  Title,
  Center,
} from "@mantine/core";
import "@mantine/core/styles.css";
import { StrictMode, useState } from "react";
import { ReadyState } from "react-use-websocket";
import { PAGE } from "./commonTypes.ts";
import InitPanel from "./components/InitPanel.tsx";
import DataHandler from "./components/DataHandler.tsx";
import StatusBadge from "./components/StatusBadge.tsx";

const App = () => {
  const [page, setPage] = useState<PAGE>(PAGE.INIT);
  const [time, setTime] = useState<number | null>(null);
  const [connectionState, setConnectionState] = useState<ReadyState>(
    ReadyState.CLOSED,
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
            {page === PAGE.INIT && <InitPanel setPage={setPage} />}
            {page === PAGE.RACE_VIEW && (
              <DataHandler
                setPage={setPage}
                setConnectionState={setConnectionState}
                setTime={setTime}
              />
            )}
            {page === PAGE.WAITING && (
              <Center h="100%" w="100%">
                <Text size="xl">Waiting for car data...</Text>
              </Center>
            )}
          </AppShell.Main>
          <AppShell.Footer>
            {page === PAGE.RACE_VIEW && (
              <Grid justify="space-between">
                <Grid.Col span="content">
                  <Text ms={10} mt={15}>
                    {time &&
                      `Last update: ${new Date(time).toLocaleTimeString("no-NO")}`}
                  </Text>
                </Grid.Col>
                <Grid.Col span="content">
                  <Button onClick={() => setPage(PAGE.INIT)} m={10}>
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
