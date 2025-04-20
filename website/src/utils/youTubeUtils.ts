export interface LiveStream {
   videoId: string;
   channelId: string;
   channelName: string;
   title: string;
}

export interface Channel {
   id: string;
   playlistId: string;
   name: string;
}

interface YouTubeSearchResult {
   items: YouTubeSearchItem[];
   nextPageToken?: string;
}

interface YouTubeSearchItem {
   id: string;
   snippet: {
      title: string;
      channelTitle: string;
      channelId: string;
      resourceId: {
         videoId: string;
      };
      liveBroadcastContent: string;
   };
}

const YOUTUBE_API_KEY = "AIzaSyBRBDJrW1G1s9NAlm5WUf8tHyJVn6MRD0Y";

export const fetchLiveStreams = async (channels: Channel[]): Promise<LiveStream[]> => {
   const streams: LiveStream[] = [];
   const allVideoIds: string[] = [];

   for (const channel of channels) {
      const response = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${channel.playlistId}&key=${YOUTUBE_API_KEY}&maxResults=10`);

      if (!response.ok) {
         throw new Error(`YouTube API error: ${response.status}`);
      }

      const data = await response.json() as YouTubeSearchResult;

      if (data.items && data.items.length > 0) {
         data.items.forEach((item: YouTubeSearchItem) => {
            allVideoIds.push(item.snippet.resourceId.videoId);
         });
      }
   }

   if (allVideoIds.length > 0) {
      const videosResponse = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${allVideoIds.join(',')}&key=${YOUTUBE_API_KEY}`);

      if (!videosResponse.ok) {
         throw new Error(`YouTube API error: ${videosResponse.status}`);
      }

      const videosData = await videosResponse.json() as YouTubeSearchResult;

      if (videosData.items && videosData.items.length > 0) {
         videosData.items.forEach((item: YouTubeSearchItem) => {
            if (item.id && item.snippet.liveBroadcastContent === 'live') {
               streams.push({
                  videoId: item.id,
                  channelId: item.snippet.channelId,
                  channelName: item.snippet.channelTitle,
                  title: item.snippet.title,
               });
            }
         });
      }
   }

   return streams;
};