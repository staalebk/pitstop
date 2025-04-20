export interface LiveStream {
   videoId: string;
   channelId: string;
   channelName: string;
   title: string;
}

export interface Channel {
   id: string;
   name: string;
}

interface YouTubeSearchResult {
   items: YouTubeSearchItem[];
}

interface YouTubeSearchItem {
   id: {
      videoId: string;
   };
   snippet: {
      title: string;
      channelTitle: string;
   };
}

const YOUTUBE_API_KEY = "AIzaSyDg26O3jbO7OdhNkrYsptCfwbWfTHZ66EE";


export const fetchLiveStreams = async (channels: Channel[]): Promise<LiveStream[]> => {
   const streams: LiveStream[] = [];

   // Check each channel for active livestreams
   for (const channel of channels) {
      const response = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channel.id}&eventType=live&type=video&key=${YOUTUBE_API_KEY}`);

      if (!response.ok) {
         throw new Error(`YouTube API error: ${response.status}`);
      }

      const data = await response.json() as YouTubeSearchResult;

      // Process results if there are any live streams
      if (data.items && data.items.length > 0) {
         data.items.forEach((item: YouTubeSearchItem) => {
            streams.push({
               videoId: item.id.videoId,
               channelId: channel.id,
               channelName: channel.name,
               title: item.snippet.title,
            });
         });
      }
   }

   return streams;
};