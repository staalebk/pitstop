import { Alert, AspectRatio, Button, Center, Loader } from "@mantine/core";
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

   // If there are no livestreams or we're still loading
   if (isLoading) {
      return (
         <AspectRatio ratio={16 / 9} w="100%">
            <Alert color="blue" variant="light">
               <Center inline><Loader size="sm" variant="bars" me={10} /> Checking for active livestreams...</Center>
            </Alert>
         </AspectRatio>
      );
   }

   if (error || liveStreams.length === 0) {
      return (
         <AspectRatio ratio={16 / 9} w="100%">
            <Alert color="red" variant="outline" title="Error fetching livestreams" w="100%" h="100%">
               <p>{error}. Will retry in 5 minutes...</p>
               <p>Checked the following channels:</p>
               <ul>
                  {channels.map((channel) => (
                     <li key={channel.id}>
                        <a href={`https://www.youtube.com/channel/${channel.id}`}>{channel.name}</a>
                     </li>
                  ))}
               </ul>
               <Button onClick={() => updateLiveStreams()} mt="md">
                  Retry Now
               </Button>
            </Alert>
         </AspectRatio>
      );
   }

   // If we have livestreams
   const currentStream = liveStreams.length > 0 ? liveStreams[currentStreamIndex] : null;

   return (
      <AspectRatio ratio={16 / 9}>
         <div style={{ position: "relative", width: "100%", height: "100%" }}>
            {currentStream ? (
               <>
                  <iframe
                     width="100%"
                     height="100%"
                     src={`https://www.youtube.com/embed/${currentStream.videoId}?autoplay=1&mute=1`}
                     title={currentStream.title}
                     frameBorder="0"
                     allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                     allowFullScreen
                  />

                  {liveStreams.length > 1 && (
                     <Button onClick={nextStream} style={{ position: "absolute", top: 10, right: 10, width: 175 }}>
                        Next Stream ({currentStreamIndex + 1}/{liveStreams.length})
                     </Button>
                  )}
               </>
            ) : <Alert color="red" variant="outline">No stream selected</Alert>}
         </div>
      </AspectRatio>
   );
};
// Quota: 2100 - 15:24

export default Livestream;

