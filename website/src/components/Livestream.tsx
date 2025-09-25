import { Alert, AspectRatio, Button, Center, Group, Loader, Paper, Stack, Text, ThemeIcon } from "@mantine/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { Channel, fetchLiveStreams, LiveStream } from "../utils/youTubeUtils";

// List of channels to check for livestreams
const channels: Channel[] = [
   { id: "UCUepnGzYn8_zNiVCHYhXJfA", playlistId: "UUUepnGzYn8_zNiVCHYhXJfA", name: "Team Driftfun" },
   { id: "UCDVUJW8_XusVy4s24maWzlg", playlistId: "UUDVUJW8_XusVy4s24maWzlg", name: "STEC Racing" },
   { id: "UCvGNmByIVMxAWS-96zZr_Jg", playlistId: "UUvGNmByIVMxAWS-96zZr_Jg", name: "Hillclimb TV" }
];

const Livestream = () => {
   const [liveStreams, setLiveStreams] = useState<LiveStream[]>([]);
   const [currentStreamIndex, setCurrentStreamIndex] = useState<number>(0);
   const [isLoading, setIsLoading] = useState<boolean>(true);
   const [error, setError] = useState<string | null>(null);
   const [isActive, setIsActive] = useState<boolean>(false);
   const hasFetched = useRef(false);

   const updateLiveStreams = useCallback(async () => {
      console.log("Fetching livestreams...");

      setIsLoading(true);
      setError(null);

      try {
         const streams: LiveStream[] = await fetchLiveStreams(channels);
         setLiveStreams(streams);

         if (streams.length === 0) {
            setError("No active live streams found");
         }
      } catch (err) {
         console.error("Error occured during live stream fetch: ", err);
         setError(`Failed to fetch livestreams: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
         setIsLoading(false);
      }
   }, []);

   // Trigger the fetch when the component mounts, unless it has already been fetched
   useEffect(() => {
      if (!hasFetched.current) {
         hasFetched.current = true;
         updateLiveStreams();
      }
   }, [updateLiveStreams]);

   const nextStream = () => {
      if (liveStreams.length > 0) {
         setCurrentStreamIndex((prevIndex) => (prevIndex + 1) % liveStreams.length);
      }
   };

   // Handle refresh of streams
   const handleRefresh = () => {
      updateLiveStreams();
   };

   // Function to determine if we can activate the livestream view
   const canActivateLivestream = !isLoading && liveStreams.length > 0;

   // Handle activation - only if we have streams
   const handleActivate = () => {
      if (canActivateLivestream) {
         setIsActive(true);
      }
   };

   // Inactive state display
   if (!isActive) {
      // Calculate the opacity and background color based on stream availability
      const isDisabled = !isLoading && (liveStreams.length === 0 || error);

      return (
         <Paper
            shadow="xs"
            p="md"
            h={{ base: 135, sm: 150 }}
            withBorder
            style={(theme) => ({
               opacity: isDisabled ? 0.7 : 1,
               backgroundColor: isDisabled ? theme.colors.gray[0] : undefined
            })}
         >
            <Stack h="100%" justify="center" align="center" gap="sm">
               <Group>
                  <ThemeIcon
                     color={isDisabled ? "gray" : "red"}
                     size="lg"
                     radius="xl"
                  >
                     <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512" fill="currentColor" width="18" height="18">
                        <path d="M549.655 124.083c-6.281-23.65-24.787-42.276-48.284-48.597C458.781 64 288 64 288 64S117.22 64 74.629 75.486c-23.497 6.322-42.003 24.947-48.284 48.597-11.412 42.867-11.412 132.305-11.412 132.305s0 89.438 11.412 132.305c6.281 23.65 24.787 41.5 48.284 47.821C117.22 448 288 448 288 448s170.78 0 213.371-11.486c23.497-6.321 42.003-24.171 48.284-47.821 11.412-42.867 11.412-132.305 11.412-132.305s0-89.438-11.412-132.305zm-317.51 213.508V175.185l142.739 81.205-142.739 81.201z" />
                     </svg>
                  </ThemeIcon>
                  <Text fw={500}>
                     {isLoading ? "Checking for streams..." :
                        liveStreams.length > 0
                           ? "Live Streams Available"
                           : "No Live Streams Available"}
                  </Text>
               </Group>

               {!isLoading && (
                  <>
                     {liveStreams.length > 0 ? (
                        <Text size="sm" c="dimmed" ta="center">
                           {liveStreams.length} active stream{liveStreams.length !== 1 ? 's' : ''} found
                        </Text>
                     ) : (
                        <Text size="sm" c="dimmed" ta="center">
                           No active streams from monitored channels
                        </Text>
                     )}

                     {/* Only show "Watch Stream" button if streams are available */}
                     {liveStreams.length > 0 ? (
                        <Button
                           onClick={handleActivate}
                           variant="light"
                           color="red"
                        >
                           Watch Stream
                        </Button>
                     ) : (
                        <Button
                           onClick={handleRefresh}
                           variant="light"
                           color="green"
                        >
                           Refresh
                        </Button>
                     )}
                  </>
               )}

               {isLoading && (
                  <Loader size="sm" />
               )}
            </Stack>
         </Paper>
      );
   }

   // Active state displays below - only shown when streams are available and active mode is enabled

   // If there are no livestreams or we're still loading (safety check, should never happen)
   if (isLoading) {
      return (
         <AspectRatio ratio={16 / 9} w="100%">
            <Alert color="blue" variant="light">
               <Center inline><Loader size="sm" variant="bars" me={10} /> Checking for active livestreams...</Center>
            </Alert>
         </AspectRatio>
      );
   }

   // Safety check - if somehow we get to active state but don't have streams
   if (liveStreams.length === 0) {
      setIsActive(false); // Reset to inactive state
      return null; // Return null while state updates
   }

   // If we have livestreams
   const currentStream = liveStreams[currentStreamIndex];

   return (
      <AspectRatio ratio={16 / 9}>
         <div style={{ position: "relative", width: "100%", height: "100%" }}>
            <iframe
               width="100%"
               height="100%"
               src={`https://www.youtube.com/embed/${currentStream.videoId}?autoplay=1&mute=1`}
               title={currentStream.title}
               frameBorder="0"
               allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
               allowFullScreen
            />

            <div style={{ position: "absolute", top: 10, right: 10, display: "flex", gap: "10px" }}>
               {liveStreams.length > 1 && (
                  <Button onClick={nextStream} style={{ width: 175 }}>
                     Next Stream ({currentStreamIndex + 1}/{liveStreams.length})
                  </Button>
               )}
               <Button variant="filled" color="gray" onClick={() => setIsActive(false)}>
                  Close
               </Button>
            </div>
         </div>
      </AspectRatio>
   );
};

export default Livestream;

