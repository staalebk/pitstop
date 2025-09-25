import struct
import logging
from typing import Dict, List, Tuple, TypedDict, Optional


# --- TypedDict Definitions ---
class VehicleData(TypedDict):
    timestamp: int
    speed: float
    heading: float
    brake_temps: List[float]
    heart_rate: int
    coolant_temp: int
    oil_temp: int
    accelerator: int
    clutch: int
    brake: int
    latitude: float
    longitude: float
    rpm: int
    gforce_x: float
    gforce_y: float
    gforce_z: float
    altitude: float
    wheel_speed_fl: float
    wheel_speed_fr: float
    wheel_speed_rl: float
    wheel_speed_rr: float
    fuel_level: float
    raw_data: bytes


class PacketData(TypedDict):
    uuid: str
    vehicle: VehicleData


class PacketParser:
    """
    Handles parsing of UDP packets for the Pitstop telemetry system.
    This class is responsible for extracting structured data from raw bytes.
    """

    @staticmethod
    def parse_auth_packet(payload: bytes) -> Optional[str]:
        """
        Parse an authentication packet.

        Args:
            payload: Raw bytes containing the authentication data

        Returns:
            UUID string if valid, None otherwise
        """
        if len(payload) == 16:  # 128-bit UUID
            return payload.hex()
        else:
            logging.warning(f"Received invalid auth packet length {len(payload)}")
            return None

    @staticmethod
    def parse_data_packet(
        payload: bytes, timestamp_check: bool = True, last_timestamp: int = 0
    ) -> Optional[Tuple[int, VehicleData]]:
        """
        Parse a data packet (protocol v0).

        Args:
            payload: Raw bytes containing the telemetry data
            timestamp_check: Whether to check if the timestamp is newer than last_timestamp
            last_timestamp: The last received timestamp for comparison

        Returns:
            Tuple of (timestamp, vehicle_data) if valid, None otherwise
        """
        # According to protocol v0, we need:
        # - 1 byte for protocol version (not in payload)
        # - 8 bytes for timestamp
        # - 2 bytes for speed
        # - 2 bytes for heading
        # - 32 bytes for brake temps (16 locations * 2 bytes)
        # - 1 byte for heart rate
        # - 1 byte for coolant temp
        # - 1 byte for oil temp
        # - 1 byte for accelerator %
        # - 1 byte for clutch %
        # - 1 byte for brake %
        # - 4 bytes for LAT
        # - 4 bytes for LONG
        # - 2 bytes for RPM
        # - 2 bytes for G Force X
        # - 2 bytes for G Force Y
        # - 2 bytes for G Force Z
        # - 4 bytes for Altitude
        # - 2 bytes for FL Wheel speed
        # - 2 bytes for FR Wheel speed
        # - 2 bytes for RL Wheel speed
        # - 2 bytes for RR Wheel speed
        # - 2 bytes for Fuel level
        # Total: 77 bytes

        min_len = 77
        if len(payload) < min_len:
            logging.warning(f"Received short data packet ({len(payload)} bytes)")
            return None

        try:
            # --- Parse Timestamp ---
            timestamp = struct.unpack("<q", payload[:8])[0]

            # Check if this is an old packet
            if timestamp_check and timestamp <= last_timestamp:
                logging.debug(
                    f"Ignoring old packet (timestamp: {timestamp} <= last: {last_timestamp})"
                )
                return None

            # --- Parse Vehicle Data ---
            offset = 8  # Start after timestamp
            
            # Speed and heading - combined unpack
            speed, heading = struct.unpack("<HH", payload[offset:offset+4])
            speed /= 100.0
            heading /= 100.0
            offset += 4
            
            # Brake temperatures (16 locations)
            brake_temps = [t * 0.1 - 100.0 for t in struct.unpack("<16H", payload[offset:offset+32])]
            offset += 32
            
            # Driver and engine data - direct access for bytes
            heart_rate, coolant_temp, oil_temp, accelerator, clutch, brake = payload[offset:offset+6]
            offset += 6
            
            # GPS coordinates, RPM, and G-forces - combined unpack
            lat_raw, lon_raw, rpm, gforce_x, gforce_y, gforce_z = struct.unpack("<IIHhhh", payload[offset:offset+16])
            offset += 16
            
            # Altitude and wheel speeds - combined unpack
            altitude, wheel_speed_fl, wheel_speed_fr, wheel_speed_rl, wheel_speed_rr, fuel_level = struct.unpack("<iHHHHH", payload[offset:offset+14])
            
            # Build the complete vehicle data dictionary
            vehicle_data: VehicleData = {
                "timestamp": timestamp,
                "speed": speed,
                "heading": heading,
                "brake_temps": brake_temps,
                "heart_rate": heart_rate,
                "coolant_temp": coolant_temp,
                "oil_temp": oil_temp,
                "accelerator": accelerator,
                "clutch": clutch,
                "brake": brake,
                "latitude": lat_raw / 6000000.0,
                "longitude": lon_raw / 6000000.0,
                "rpm": rpm,
                "gforce_x": gforce_x / 1000.0,
                "gforce_y": gforce_y / 1000.0,
                "gforce_z": gforce_z / 1000.0,
                "altitude": altitude / 1000.0,  # Convert mm to meters
                "wheel_speed_fl": wheel_speed_fl / 100.0,
                "wheel_speed_fr": wheel_speed_fr / 100.0,
                "wheel_speed_rl": wheel_speed_rl / 100.0,
                "wheel_speed_rr": wheel_speed_rr / 100.0,
                "fuel_level": fuel_level / 100.0,
                "raw_data": payload
            }

            return timestamp, vehicle_data

        except struct.error as e:
            logging.error(f"Failed to unpack data packet: {e}")
        except IndexError as e:
            logging.error(f"Data packet seems incomplete: {e}")
        except Exception as e:
            logging.error(f"Unexpected error processing data packet: {e}")

        return None
