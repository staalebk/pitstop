import asyncio
import logging
import signal
import argparse
import os
from udp_handler import UDPHandler
from websocket_handler import WebSocketServer
from logging.handlers import RotatingFileHandler

# Pad filenames to 20 characters for aligned output
log_format = "%(asctime)s - %(levelname).4s - %(filename)-20s - %(message)s"
date_format = "%Y-%m-%d %H:%M:%S"

# Create logger
logger = logging.getLogger('')
logger.setLevel(logging.DEBUG)

# Ensure logs directory exists
os.makedirs('logs', exist_ok=True)

# File handler
file_handler = RotatingFileHandler("logs/server.log", mode="w", maxBytes=50*1024*1024, backupCount=5)
file_handler.setLevel(logging.DEBUG)
file_handler.setFormatter(logging.Formatter(log_format, datefmt=date_format))
logger.addHandler(file_handler)

# Console handler
console = logging.StreamHandler()
console.setLevel(logging.INFO)
console.setFormatter(logging.Formatter(log_format, datefmt=date_format))
logger.addHandler(console)

# Global flag to signal shutdown
shutdown_requested = asyncio.Event()


async def main():
    parser = argparse.ArgumentParser(description="Pitstop Server")
    parser.add_argument("--dev", action="store_true", help="Use development host")
    args = parser.parse_args()

    devmode = False
    if args.dev:
        devmode = True
        host = "192.168.1.110"
    else:
        host = "pitstop.driftfun.no"

    ws_port = 8888
    udp_port = 5005

    logger.info(
        f"Starting server on {host} with ports {ws_port} (WebSocket) and {udp_port} (UDP)"
    )

    ws_server = WebSocketServer(host=host, port=ws_port)
    udp_handler = UDPHandler(host=host, port=udp_port)

    # Link the UDP handler to the WebSocket server for broadcasting
    udp_handler.set_websocket_server(ws_server)

    loop = asyncio.get_running_loop()

    # --- Signal Handling ---
    # Set up signal handlers for graceful shutdown on SIGINT (Ctrl+C) and SIGTERM
    def signal_handler():
        logger.info("Shutdown signal received, initiating graceful shutdown...")
        shutdown_requested.set()

    # Attempt to add signal handlers
    try:
        for sig in (signal.SIGINT, signal.SIGTERM):
            loop.add_signal_handler(sig, signal_handler)
    except NotImplementedError:
        logger.warning(
            "Signal handlers not supported on this platform, using KeyboardInterrupt instead. Use Ctrl+C to stop."
        )

    # --- Start Servers ---
    try:
        # Start WebSocket Server
        ws_server_instance = await ws_server.start(devmode)
        if not ws_server_instance:
            logger.error("Failed to start WebSocket server. Exiting.")
            return  # Exit if WebSocket server fails to start

        # Start UDP Server (doesn't block now)
        await udp_handler.start_server()

        # Keep main running until shutdown is requested
        logger.info("Servers started. Press Ctrl+C to stop.")
        await shutdown_requested.wait()  # Wait for the shutdown signal

    except OSError as e:
        logger.error(
            f"Server startup failed: {e}. Check if ports {ws_port} or {udp_port} are already in use."
        )
    except Exception as e:
        logger.error(f"An unexpected error occurred during server runtime: {e}")
    finally:
        logger.info("Shutting down servers...")
        # --- Graceful Shutdown ---
        # Stop WebSocket Server
        await ws_server.stop()

        # Stop UDP Server
        udp_handler.stop_server()

        # Clean up signal handlers if they were added
        if hasattr(loop, "remove_signal_handler"):
            for sig in (signal.SIGINT, signal.SIGTERM):
                try:
                    loop.remove_signal_handler(sig)
                except Exception as e:
                    logger.error(f"Error removing signal handler for {sig.name}: {e}")

        logger.info("Servers shut down gracefully.")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("Server stopped with keyboard interrupt (CTRL+C)")
    except Exception as e:
        logger.error(f"Unexpected error: {e}", exc_info=True)
