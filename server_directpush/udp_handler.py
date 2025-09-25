import asyncio
import logging
import json
from typing import Dict, List, Tuple, Optional
from packet_parser import PacketParser, VehicleData, PacketData
from database_handler import DatabaseHandler

# --- UDP Server Protocol ---
class UDPServerProtocol(asyncio.DatagramProtocol):
    def __init__(self, handler: "UDPHandler"):
        self.handler = handler
        self.transport = None

    def connection_made(self, transport: asyncio.DatagramTransport):
        self.transport = transport
        logging.info("UDP Endpoint opened")

    def datagram_received(self, data: bytes, addr: Tuple[str, int]):
        """Handles incoming datagrams."""
        # Use asyncio.create_task to handle processing asynchronously
        # without blocking the datagram_received method.
        asyncio.create_task(self.handler.process_datagram(data, addr))

    def error_received(self, exc: Exception):
        logging.error(f"UDP Error received: {exc}")

    def connection_lost(self, exc: Exception):
        logging.info("UDP Endpoint closed")


# --- UDP Handler Class ---
class UDPHandler:
    def __init__(self, host: str, port: int, db_path: str = "data/telemetry.db"):
        self.host = host
        self.port = port
        self.last_timestamp: Dict[Tuple[str, int], int] = ({})
        self.authenticated_clients: Dict[Tuple[str, int], str] = {}
        self.websocket_server = None
        self.udp_transport = None
        self.data_packet_count = 0
        
        # Initialize database handler
        self.db_handler = DatabaseHandler(db_path)
        logging.info("Database handler initialized")

    # Method to set WebSocket server instance
    def set_websocket_server(self, ws_server):
        self.websocket_server = ws_server
        logging.info("WebSocket server instance set in UDPHandler")

    async def start_server(self):
        """Starts the UDP server."""
        loop = asyncio.get_running_loop()
        logging.info(f"Starting UDP server on {self.host}:{self.port}")
        try:
            # Create the datagram endpoint and store the transport
            transport, protocol = await loop.create_datagram_endpoint(
                lambda: UDPServerProtocol(self), local_addr=(self.host, self.port)
            )
            self.udp_transport = transport  # Store the transport
            logging.info("UDP server running.")
            # Removed await asyncio.Future() to allow concurrent execution
        except OSError as e:
            logging.error(f"Failed to bind UDP server to {self.host}:{self.port}: {e}")
            raise  # Re-raise to indicate failure
        except Exception as e:
            logging.error(f"Error starting UDP server: {e}")
            raise  # Re-raise to indicate failure

    def stop_server(self):
        """Stops the UDP server gracefully."""
        if self.udp_transport:
            logging.info("Stopping UDP server...")
            self.udp_transport.close()
            self.udp_transport = None
            logging.info("UDP server stopped.")
        else:
            logging.info("UDP server is not running.")
        
        # Ensure pending database operations are flushed
        asyncio.create_task(self._flush_db())
    
    async def _flush_db(self):
        """Flush any pending database operations."""
        try:
            await self.db_handler.flush_pending()
            logging.info("Database operations flushed on server shutdown")
        except Exception as e:
            logging.error(f"Error flushing database operations: {e}")

    async def process_datagram(self, data: bytes, addr: Tuple[str, int]):
        """Processes a received datagram after basic validation."""
        if not data:
            logging.warning(f"Received empty packet from {addr}")
            return

        logging.debug(f"Received packet from {addr}")

        packet_type = data[0]
        payload = data[1:]

        if packet_type == 0xFF:  # Authentication packet
            await self._handle_auth_packet(payload, addr)
        elif packet_type == 0x00:  # Data packet (version 0)
            await self._handle_data_packet(payload, addr)
        else:
            logging.warning(
                f"Received unknown packet type {packet_type:#04x} from {addr}"
            )

    async def _handle_auth_packet(self, payload: bytes, addr: Tuple[str, int]):
        """Handles authentication packets."""
        uuid = PacketParser.parse_auth_packet(payload)
        if uuid:
            # Check if client is already authenticated
            if addr in self.authenticated_clients:
                logging.info(f"Client {addr} re-authenticated with UUID: {uuid}")
            else:
                logging.info(f"Client {addr} authenticated for the first time with UUID: {uuid}")
            
            # Store the UUID for this client
            self.authenticated_clients[addr] = uuid
            
            # Initialize last timestamp for this client
            self.last_timestamp[addr] = 0
        else:
            logging.warning(f"Authentication failed for client {addr}")

    async def _handle_data_packet(self, payload: bytes, addr: Tuple[str, int]):
        """Handles data packets (protocol v0)."""
        if addr not in self.authenticated_clients:
            logging.warning(f"Received data packet from unauthenticated client {addr}")
            return  # Ignore unauthenticated clients

        last_ts = self.last_timestamp.get(addr, 0)
        parsed_data = PacketParser.parse_data_packet(payload, True, last_ts)

        if not parsed_data:
            return  # Parsing failed or old packet

        timestamp, vehicle_data = parsed_data
        self.last_timestamp[addr] = timestamp

        # Store the complete raw data (including packet type byte)
        # We prefix with the packet type (0x00) that was removed before parsing
        vehicle_data["raw_data"] = bytes([0x00]) + payload

        self.data_packet_count += 1
        if self.data_packet_count % 250 == 0:
            logging.info(f"Processed {self.data_packet_count} data packets")

        # --- Process or Broadcast Data ---
        # 1. Send data to the WebSocket clients (excluding raw data)
        if self.websocket_server:
            # Create a copy of vehicle_data without the raw_data field for WebSocket transmission
            ws_vehicle_data = {k: v for k, v in vehicle_data.items() if k != 'raw_data'}
            
            # Create the packet data structure
            full_data: PacketData = {
                "uuid": self.authenticated_clients[addr],
                "vehicle": ws_vehicle_data,
            }
            # Use create_task to avoid blocking datagram processing while broadcasting
            asyncio.create_task(self.websocket_server.broadcast(json.dumps(full_data)))
            
        # 2. Insert data into the database (including raw data)
        try:
            # Create a task to insert data into the database
            uuid = self.authenticated_clients.get(addr)
            asyncio.create_task(self.db_handler.insert_telemetry_data(uuid, addr, vehicle_data))
        except Exception as e:
            logging.error(f"Error inserting data into database: {e}")
            
        logging.debug(f"Successfully processed data packet from {addr} (UUID: {self.authenticated_clients.get(addr, 'N/A')}) with timestamp {timestamp}")
        
    async def get_database_stats(self) -> Optional[Dict]:
        """Get statistics about the database."""
        try:
            return await self.db_handler.get_stats()
        except Exception as e:
            logging.error(f"Error getting database stats: {e}")
            return None
            
    async def get_latest_telemetry(self, uuid: Optional[str] = None, limit: int = 10):
        """Get latest telemetry data from database."""
        try:
            return await self.db_handler.get_latest_telemetry(uuid, limit)
        except Exception as e:
            logging.error(f"Error retrieving latest telemetry: {e}")
            return []
