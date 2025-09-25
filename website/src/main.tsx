import ReactDOM from "react-dom/client";
import { useState, useEffect } from "react";
import App from "./App.tsx";
import { Center, Loader, MantineProvider, Stack, Text } from "@mantine/core";
import "@mantine/core/styles.css";

// Wrapper component to handle initial loading state
const AppLoader = () => {
   const [isLoading, setIsLoading] = useState(true);

   useEffect(() => {
      // Pre-initialize any resources we need
      // Set a short timeout to show loading state but then proceed quickly
      const timer = setTimeout(() => {
         setIsLoading(false);
      }, 300);

      return () => clearTimeout(timer);
   }, []);

   if (isLoading) {
      return (
         <MantineProvider>
            <Center h="100vh">
               <Stack align="center" gap="md">
                  <Loader size="xl" color="blue" />
                  <Text size="lg" fw={500}>Loading Pitstop Client...</Text>
               </Stack>
            </Center>
         </MantineProvider>
      );
   }

   return <App />;
};

ReactDOM.createRoot(document.getElementById("root")!).render(<AppLoader />);
