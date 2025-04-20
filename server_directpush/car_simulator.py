import socket
import time
import struct
import uuid
import math
import random
from typing import List, Tuple, Optional


class CarSimulator:
    """
    Simulates a car driving around a circuit and sends telemetry data via UDP.
    """

    def __init__(
        self,
        server_ip: str = "192.168.1.110",
        server_port: int = 5005,
        uuid_seed: Optional[str] = None,
    ):
        # Server connection details
        self.server_ip = server_ip
        self.server_port = server_port
        self.socket = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

        # Car identifier - use seed if provided, otherwise generate random UUID
        if uuid_seed:
            # Create a UUID based on the provided seed
            self.car_uuid = uuid.uuid5(uuid.NAMESPACE_DNS, uuid_seed).bytes
            print(f"Using seeded UUID: {self.car_uuid.hex()} (from seed: {uuid_seed})")
        else:
            self.car_uuid = uuid.uuid4().bytes
            print(f"Using random UUID: {self.car_uuid.hex()}")

        # Circuit parameters (simple oval track)
        self.track_points = self._generate_track()
        self.current_point_index = 0
        self.next_point_index = 1
        self.segment_length = 0  # Length of current track segment in meters
        self.total_track_length = self._calculate_track_length()
        self.track_position = 0  # Position on track (0 to total_track_length)

        # Car physics constants - more refined for realistic behavior
        self.MAX_SPEED = 220.0  # km/h
        self.MAX_RPM = 8500  # max engine RPM
        self.IDLE_RPM = 800  # idle RPM
        self.MAX_ACCELERATION = 6.0  # m/s^2 - realistic car acceleration
        self.MAX_DECELERATION = 10.0  # m/s^2 - realistic braking deceleration
        self.DRAG_COEFFICIENT = 0.3  # Air resistance factor
        self.ROLLING_RESISTANCE = 0.015  # Rolling resistance coefficient
        self.MASS = 1200  # kg - car mass
        self.GEAR_RATIOS = [3.909, 2.636, 1.791, 1.325, 1.054, 0.851]  # 6-speed gearbox
        self.FINAL_DRIVE = 3.73  # Final drive ratio
        self.WHEEL_RADIUS = 0.33  # meters - wheel radius
        self.ENGINE_BRAKING = 0.5  # Engine braking coefficient
        self.CORNERING_GRIP_FACTOR = 0.6  # Lower means more grip in corners
        self.MAX_LATERAL_G = 1.5  # Maximum lateral G the car can handle

        # Initialize car state
        self.current_gear = 1
        self.target_speed = 0.0  # Target speed based on upcoming corners
        self.speed_ms = 0.0  # Speed in meters per second
        self.throttle_input = 0.0  # 0.0 to 1.0
        self.brake_input = 0.0  # 0.0 to 1.0
        self.steering_angle = 0.0  # degrees
        self.distance_along_segment = 0.0  # Distance traveled along current segment
        self.lateral_g = 0.0  # Current lateral G force

        # Car state for telemetry
        self.timestamp = int(time.time() * 1000000)  # Current timestamp in microseconds
        self.speed = 0.0  # km/h
        self.heading = 0.0  # degrees
        self.brake_temps = [60.0] * 16  # 16 brake temperature sensors
        self.heart_rate = 80  # driver's heart rate
        self.coolant_temp = 85  # engine coolant temperature
        self.oil_temp = 90  # engine oil temperature
        self.accelerator = 0  # 0-100%
        self.clutch = 0  # 0-100%
        self.brake = 0  # 0-100%
        self.latitude = self.track_points[0][0]  # current latitude
        self.longitude = self.track_points[0][1]  # current longitude
        self.rpm = self.IDLE_RPM  # engine RPM
        self.gforce_x = 0.0  # lateral G-force
        self.gforce_y = 0.0  # longitudinal G-force
        self.gforce_z = 0.0  # vertical G-force
        self.altitude = 100.0  # altitude in meters
        self.wheel_speed_fl = 0.0  # front left wheel speed in km/h
        self.wheel_speed_fr = 0.0  # front right wheel speed in km/h
        self.wheel_speed_rl = 0.0  # rear left wheel speed in km/h
        self.wheel_speed_rr = 0.0  # rear right wheel speed in km/h
        self.fuel_level = 50.0  # fuel level in liters

        # Historical position data (40 entries with 100ms time difference)
        self.position_history = []
        for _ in range(40):
            self.position_history.append((self.latitude, self.longitude, self.rpm))

        # Authentication tracking
        self.last_auth_time = 0  # Last time authentication packet was sent

        # Simulation parameters
        self.authenticated = False

    def _generate_track(self) -> List[Tuple[float, float]]:
        """
        Generate an oval track with realistic GPS coordinates.
        Returns a list of (latitude, longitude) points.
        """
        # Center point (can be adjusted to any location)
        track_points = [
            (58.36926, 15.28448),
            (58.36975, 15.2865),
            (58.36999, 15.28703),
            (58.37018, 15.28733),
            (58.37053, 15.28747),
            (58.37081, 15.28742),
            (58.37104, 15.2872),
            (58.37123, 15.2869),
            (58.37147, 15.28602),
            (58.37166, 15.28534),
            (58.37178, 15.28509),
            (58.37186, 15.28499),
            (58.37201, 15.28491),
            (58.37213, 15.28493),
            (58.37223, 15.28499),
            (58.37233, 15.28507),
            (58.37242, 15.28518),
            (58.37256, 15.2855),
            (58.37261, 15.28568),
            (58.37262, 15.28588),
            (58.37259, 15.28614),
            (58.37254, 15.28638),
            (58.37243, 15.28685),
            (58.37222, 15.28752),
            (58.37211, 15.28779),
            (58.37197, 15.28808),
            (58.37189, 15.28821),
            (58.3718, 15.28832),
            (58.3716, 15.28842),
            (58.37138, 15.28847),
            (58.37056, 15.28858),
            (58.37045, 15.2886),
            (58.3703, 15.28877),
            (58.37018, 15.28885),
            (58.37013, 15.28884),
            (58.37007, 15.28882),
            (58.3698, 15.28831),
            (58.36931, 15.28729),
            (58.36621, 15.27502),
            (58.36616, 15.27465),
            (58.36616, 15.27422),
            (58.36627, 15.27398),
            (58.36641, 15.27382),
            (58.36656, 15.27372),
            (58.36669, 15.2737),
            (58.36681, 15.27374),
            (58.36695, 15.27382),
            (58.36721, 15.27425),
            (58.36745, 15.27476),
            (58.36851, 15.27789),
            (58.36872, 15.27829),
            (58.36899, 15.27858),
            (58.36934, 15.27869),
            (58.36974, 15.27866),
            (58.37029, 15.27862),
            (58.37035, 15.27867),
            (58.37039, 15.27877),
            (58.37041, 15.27894),
            (58.3704, 15.27916),
            (58.37037, 15.27937),
            (58.37032, 15.27965),
            (58.37024, 15.27987),
            (58.37012, 15.28009),
            (58.37, 15.28025),
            (58.36993, 15.28032),
            (58.36985, 15.28033),
            (58.36967, 15.28032),
            (58.36912, 15.28019),
            (58.36857, 15.28001),
            (58.36849, 15.28002),
            (58.36842, 15.28007),
            (58.36836, 15.28013),
            (58.36831, 15.28025),
            (58.3683, 15.28036),
            (58.3683, 15.28047),
        ]

        return track_points

    def _calculate_track_length(self) -> float:
        """Calculate the total length of the track in meters."""
        total_length = 0.0
        for i in range(len(self.track_points)):
            next_idx = (i + 1) % len(self.track_points)
            p1 = self.track_points[i]
            p2 = self.track_points[next_idx]
            
            # Calculate distance between points in meters
            dx = (p2[1] - p1[1]) * 111000 * math.cos(math.radians((p1[0] + p2[0]) / 2))
            dy = (p2[0] - p1[0]) * 111000
            segment_length = math.sqrt(dx * dx + dy * dy)
            total_length += segment_length
            
        return total_length

    def authenticate(self):
        """Send authentication packet to the server."""
        # Packet format: 0xFF (auth packet type) + 16 bytes UUID
        auth_packet = bytes([0xFF]) + self.car_uuid
        self.socket.sendto(auth_packet, (self.server_ip, self.server_port))
        self.authenticated = True
        print(f"Sent authentication packet with UUID: {self.car_uuid.hex()}")

    def update_car_state(self):
        """Update the car's state for the next simulation step."""
        # Time delta (100ms as that's our update interval)
        dt = 0.1

        # Calculate the appropriate target speed based on track curvature
        self._calculate_target_speed()
        
        # Calculate appropriate throttle and brake inputs based on target speed
        self._adjust_driver_inputs(dt)
        
        # Apply physics to determine acceleration based on inputs
        acceleration = self._calculate_acceleration(dt)
        
        # Update speed based on acceleration
        self.speed_ms = max(0, self.speed_ms + acceleration * dt)
        
        # Convert m/s to km/h for the car's speed property
        self.speed = self.speed_ms * 3.6
        
        # Calculate the proper gear based on speed
        self._calculate_gear_and_rpm()
        
        # Calculate distance traveled in this time step
        distance_traveled = self.speed_ms * dt
        
        # Update position along the track
        self._update_position(distance_traveled)
        
        # Calculate current heading based on position on track
        self._update_heading()
        
        # Update temperatures and other state
        self._update_temperatures()
        self._update_driver_state()
        
        # Update pedal positions for telemetry
        self.accelerator = int(self.throttle_input * 100)
        self.brake = int(self.brake_input * 100)
        
        # Update G-force values based on car dynamics
        # Lateral G-force is calculated in _update_heading based on cornering
        self.gforce_x = self.lateral_g  # Lateral G-force (side to side)
        # Longitudinal G-force based on acceleration/deceleration
        self.gforce_y = acceleration / 9.81  # Convert m/s² to G
        # Vertical G-force (simplified - add some noise around 1G)
        self.gforce_z = 1.0 + random.uniform(-0.05, 0.05)
        
        # Update wheel speeds - add some variation between wheels in corners
        base_wheel_speed = self.speed
        if abs(self.lateral_g) > 0.2:
            # In corners, outer wheels turn faster than inner wheels
            # Determine which side is the outside of the turn
            turning_right = self.lateral_g < 0  # Negative G means turning right
            
            if turning_right:
                # Right turn - left wheels are outer
                self.wheel_speed_fl = base_wheel_speed * (1 + 0.03 * abs(self.lateral_g))
                self.wheel_speed_rl = base_wheel_speed * (1 + 0.02 * abs(self.lateral_g))
                self.wheel_speed_fr = base_wheel_speed * (1 - 0.03 * abs(self.lateral_g))
                self.wheel_speed_rr = base_wheel_speed * (1 - 0.02 * abs(self.lateral_g))
            else:
                # Left turn - right wheels are outer
                self.wheel_speed_fr = base_wheel_speed * (1 + 0.03 * abs(self.lateral_g))
                self.wheel_speed_rr = base_wheel_speed * (1 + 0.02 * abs(self.lateral_g))
                self.wheel_speed_fl = base_wheel_speed * (1 - 0.03 * abs(self.lateral_g))
                self.wheel_speed_rl = base_wheel_speed * (1 - 0.02 * abs(self.lateral_g))
        else:
            # On straight sections, all wheels close to same speed with tiny variations
            self.wheel_speed_fl = base_wheel_speed * random.uniform(0.995, 1.005)
            self.wheel_speed_fr = base_wheel_speed * random.uniform(0.995, 1.005)
            self.wheel_speed_rl = base_wheel_speed * random.uniform(0.995, 1.005)
            self.wheel_speed_rr = base_wheel_speed * random.uniform(0.995, 1.005)
            
        # Update altitude based on track position - create a hilly circuit
        # Use sine waves based on track position to create elevation changes
        track_fraction = self.track_position / self.total_track_length
        altitude_variation = 50 * math.sin(track_fraction * 2 * math.pi) 
        altitude_variation += 20 * math.sin(track_fraction * 6 * math.pi)
        self.altitude = 100.0 + altitude_variation  # Base altitude + variations
        
        # Update fuel level - slowly decrease fuel as we drive
        # Higher consumption at higher RPM and throttle
        fuel_consumption_factor = (self.rpm / self.MAX_RPM) * self.throttle_input
        self.fuel_level -= 0.002 * fuel_consumption_factor
        if self.fuel_level < 0:
            self.fuel_level = 0
        
        # Update timestamp
        current_time_us = int(time.time() * 1000000)
        self.timestamp = current_time_us - (current_time_us % 100000)
        
        # Update position history
        self.position_history.insert(0, (self.latitude, self.longitude, self.rpm))
        if len(self.position_history) > 40:
            self.position_history.pop()

    def _calculate_target_speed(self):
        """Calculate target speed based on upcoming track curvature."""
        # Look ahead for upcoming corners to determine safe speed
        max_curvature = 0
        look_ahead_distance = 50 + (self.speed_ms * 3)  # Look ahead farther at higher speeds
        
        # Find maximum curvature in the upcoming track segment
        cumulative_distance = 0
        idx = self.current_point_index
        while cumulative_distance < look_ahead_distance:
            next_idx = (idx + 1) % len(self.track_points)
            next_next_idx = (next_idx + 1) % len(self.track_points)
            
            # Get three consecutive points to calculate curvature
            p1 = self.track_points[idx]
            p2 = self.track_points[next_idx]
            p3 = self.track_points[next_next_idx]
            
            # Convert GPS coordinates to approximate meters for better curvature calculation
            # Calculate vectors between points in meters (approximate)
            lat_to_meters = 111000  # 1 degree latitude ≈ 111 km
            
            # Calculate the longitude scaling factor based on current latitude
            # (longitude distances vary with latitude)
            lon_scale = math.cos(math.radians((p1[0] + p2[0]) / 2))
            lon_to_meters = 111000 * lon_scale  # 1 degree longitude at this latitude
            
            # Calculate vectors in meters
            v1_meters = (
                (p2[0] - p1[0]) * lat_to_meters,
                (p2[1] - p1[1]) * lon_to_meters
            )
            v2_meters = (
                (p3[0] - p2[0]) * lat_to_meters,
                (p3[1] - p2[1]) * lon_to_meters
            )
            
            # Calculate angle between vectors
            dot_product = v1_meters[0] * v2_meters[0] + v1_meters[1] * v2_meters[1]
            v1_mag = math.sqrt(v1_meters[0]**2 + v1_meters[1]**2)
            v2_mag = math.sqrt(v2_meters[0]**2 + v2_meters[1]**2)
            
            if v1_mag > 0.1 and v2_mag > 0.1:  # Avoid very small segments
                cos_angle = max(-1, min(1, dot_product / (v1_mag * v2_mag)))
                angle = math.acos(cos_angle)
                
                # Curvature is approximately 1/radius = angle/arc_length
                segment_length = (v1_mag + v2_mag) / 2
                if segment_length > 0:
                    # A more accurate curvature calculation
                    curvature = angle / segment_length
                    max_curvature = max(max_curvature, curvature)
            
            # Add distance to next point
            dx = (p2[1] - p1[1]) * lon_to_meters
            dy = (p2[0] - p1[0]) * lat_to_meters
            segment_length = math.sqrt(dx * dx + dy * dy)
            cumulative_distance += segment_length
            
            idx = next_idx
        
        # Calculate safe speed based on curvature
        # v^2 = a * r where a is lateral acceleration and r is radius (1/curvature)
        if max_curvature > 0.001:  # Avoid division by zero
            # Calculate radius from curvature
            radius = 1 / max_curvature
            # Calculate safe speed where lateral acceleration = MAX_LATERAL_G * g
            safe_speed_ms = math.sqrt(self.MAX_LATERAL_G * 9.81 * radius * self.CORNERING_GRIP_FACTOR)
            safe_speed_kmh = safe_speed_ms * 3.6
            self.target_speed = min(self.MAX_SPEED, safe_speed_kmh)
        else:
            # On a straight, gradually increase target speed to maximum
            self.target_speed = min(self.target_speed + 5, self.MAX_SPEED)

        # Debug output to monitor curvature and speed calculations
        print(f"Speed: {self.speed:.1f} km/h, Target: {self.target_speed:.1f} km/h, Curvature: {max_curvature:.6f}, Throttle: {self.throttle_input:.2f}")

    def _adjust_driver_inputs(self, dt):
        """Simulate driver inputs (throttle/brake) based on target speed."""
        # Convert target speed to m/s for calculations
        target_speed_ms = self.target_speed / 3.6
        
        # Calculate speed difference
        speed_diff = target_speed_ms - self.speed_ms
        
        # Significantly increase response factor for more realistic driver inputs
        # Real drivers can go from 0 to full throttle in a fraction of a second
        response_factor = 0.8  # Much faster response (was 0.15)
        
        # Adjust throttle and brake based on speed difference
        if speed_diff > 0:
            # Need to accelerate - much more aggressive throttle application
            # Apply more throttle when we're further from target speed
            throttle_aggression = min(1.0, abs(speed_diff) / 5) * response_factor
            self.throttle_input = min(1.0, self.throttle_input + throttle_aggression)
            
            # Release brake much faster
            self.brake_input = max(0.0, self.brake_input - 8 * response_factor * dt)
        else:
            # Need to slow down - much quicker brake application
            # Braking force should be proportional to how much we're over the target speed
            brake_needed = min(1.0, abs(speed_diff) / 5)  # More aggressive braking
            brake_aggression = brake_needed * response_factor
            
            # Release throttle almost immediately when braking needed
            self.throttle_input = max(0.0, self.throttle_input - 10 * response_factor * dt)
            
            # Apply brakes much more quickly
            self.brake_input = min(1.0, self.brake_input + brake_aggression)
            
        # Simulate "pedal dance" - occasional quick throttle adjustments for track position
        if random.random() < 0.02 and self.speed > 20:
            # Slight throttle adjustments while cornering
            self.throttle_input += random.uniform(-0.08, 0.08)
            self.throttle_input = max(0.0, min(1.0, self.throttle_input))

    def _calculate_acceleration(self, dt):
        """Calculate acceleration based on physics and driver inputs."""
        # Engine force
        max_engine_force = self.MAX_ACCELERATION * self.MASS  # Maximum possible engine force
        engine_force = max_engine_force * self.throttle_input
        
        # Braking force
        max_brake_force = self.MAX_DECELERATION * self.MASS  # Maximum possible brake force
        brake_force = max_brake_force * self.brake_input
        
        # Air resistance (drag) - increases with the square of speed
        drag_force = 0.5 * self.DRAG_COEFFICIENT * self.speed_ms * self.speed_ms
        
        # Rolling resistance
        rolling_resistance = self.ROLLING_RESISTANCE * self.MASS * 9.81  # g = 9.81 m/s²
        
        # Engine braking when throttle is released
        engine_braking_force = 0
        if self.throttle_input < 0.1:
            engine_braking_force = self.ENGINE_BRAKING * self.MASS * (self.speed_ms / self.MAX_SPEED * 3.6)
        
        # Calculate net force
        net_force = engine_force - brake_force - drag_force - rolling_resistance - engine_braking_force
        
        # F = ma, so a = F/m
        acceleration = net_force / self.MASS
        
        return acceleration

    def _calculate_gear_and_rpm(self):
        """Calculate the appropriate gear and RPM based on speed."""
        # For each gear, calculate what the RPM would be
        rpm_per_gear = []
        
        for gear_ratio in self.GEAR_RATIOS:
            # RPM calculation: speed (m/s) → wheel rotation (rad/s) → engine rotation with gear ratio
            wheel_rps = self.speed_ms / self.WHEEL_RADIUS  # Radians per second
            wheel_rpm = wheel_rps * 60 / (2 * math.pi)  # Convert to RPM
            engine_rpm = wheel_rpm * gear_ratio * self.FINAL_DRIVE
            rpm_per_gear.append(max(self.IDLE_RPM, engine_rpm))
        
        # Find the optimal gear that keeps RPM in good range (2000-7000)
        optimal_gear = 1
        for i, rpm in enumerate(rpm_per_gear, 1):
            if self.IDLE_RPM < rpm < self.MAX_RPM * 0.85:
                optimal_gear = i
                # Don't upshift too early
                if i > self.current_gear and rpm < 3500:
                    optimal_gear = self.current_gear
                    break
                
        # Don't shift too frequently - simple hysteresis
        if self.speed_ms > 1:  # Only shift when moving
            if optimal_gear > self.current_gear:
                # Upshift
                if self.rpm > 6500:
                    self.current_gear = optimal_gear
            elif optimal_gear < self.current_gear:
                # Downshift
                if self.rpm < 2000:
                    self.current_gear = optimal_gear
        else:
            self.current_gear = 1  # First gear when almost stopped
        
        # Calculate actual RPM based on current gear
        if self.speed_ms < 0.5:
            # Engine idle when nearly stopped
            self.rpm = self.IDLE_RPM + random.randint(-50, 50)
        else:
            # Calculate RPM based on current gear
            current_gear_ratio = self.GEAR_RATIOS[self.current_gear - 1]
            wheel_rps = self.speed_ms / self.WHEEL_RADIUS
            wheel_rpm = wheel_rps * 60 / (2 * math.pi)
            self.rpm = max(self.IDLE_RPM, int(wheel_rpm * current_gear_ratio * self.FINAL_DRIVE))

    def _update_position(self, distance_traveled):
        """Update car position based on distance traveled."""
        remaining_distance = distance_traveled
        
        while remaining_distance > 0 and len(self.track_points) > 1:
            # Get current and next point
            p1 = self.track_points[self.current_point_index]
            p2 = self.track_points[(self.current_point_index + 1) % len(self.track_points)]
            
            # Calculate the length of this segment
            dx = (p2[1] - p1[1]) * 111000 * math.cos(math.radians((p1[0] + p2[0]) / 2))
            dy = (p2[0] - p1[0]) * 111000
            segment_length = math.sqrt(dx * dx + dy * dy)
            
            # How much of this segment remains to be traveled
            segment_remaining = segment_length - self.distance_along_segment
            
            if remaining_distance < segment_remaining:
                # We stay on this segment
                self.distance_along_segment += remaining_distance
                
                # Calculate new position by interpolation
                fraction = self.distance_along_segment / segment_length
                self.latitude = p1[0] + (p2[0] - p1[0]) * fraction
                self.longitude = p1[1] + (p2[1] - p1[1]) * fraction
                
                # Update track position
                self.track_position += remaining_distance
                if self.track_position > self.total_track_length:
                    self.track_position -= self.total_track_length
                
                remaining_distance = 0
            else:
                # Move to next segment
                remaining_distance -= segment_remaining
                self.current_point_index = (self.current_point_index + 1) % len(self.track_points)
                self.distance_along_segment = 0
                
                # Update track position
                self.track_position += segment_remaining
                if self.track_position > self.total_track_length:
                    self.track_position -= self.total_track_length
                
                # Set position to the next point
                self.latitude = self.track_points[self.current_point_index][0]
                self.longitude = self.track_points[self.current_point_index][1]

    def _update_heading(self):
        """Calculate the current heading based on position on track."""
        # Get current and next point
        p1 = self.track_points[self.current_point_index]
        p2 = self.track_points[(self.current_point_index + 1) % len(self.track_points)]
        
        # Calculate direction vector between points
        dx = p2[1] - p1[1]
        dy = p2[0] - p1[0]
        
        # Calculate heading in degrees (0 = north, 90 = east)
        # The correct formula for heading from lat/lon differences
        heading_rad = math.atan2(dx, dy)  # Note the order is dx, dy for correct orientation
        self.heading = (math.degrees(heading_rad) + 360) % 360  # Convert to degrees and ensure 0-360 range
        
        # Calculate vehicle dynamics parameters
        if self.speed_ms > 1:  # Only when moving
            # Curvature approximation
            next_next_idx = (self.current_point_index + 2) % len(self.track_points)
            p3 = self.track_points[next_next_idx]
            
            # Calculate vectors between points
            v1 = (p2[0] - p1[0], p2[1] - p1[1])
            v2 = (p3[0] - p2[0], p3[1] - p2[1])
            
            # Calculate track radius
            dot_product = v1[0] * v2[0] + v1[1] * v2[1]
            v1_mag = math.sqrt(v1[0] * v1[0] + v1[1] * v1[1])
            v2_mag = math.sqrt(v2[0] * v2[0] + v2[1] * v2[1])
            
            if v1_mag > 0 and v2_mag > 0:
                cos_angle = max(-1, min(1, dot_product / (v1_mag * v2_mag)))
                angle = math.acos(cos_angle)
                
                if angle > 0.001:  # Avoid division by zero
                    # Simple curvature approximation
                    avg_segment_length = (v1_mag + v2_mag) / 2 * 111000
                    radius = avg_segment_length / angle
                    
                    # Calculate lateral G force: v²/r
                    self.lateral_g = (self.speed_ms ** 2) / radius / 9.81 if radius > 0 else 0
                else:
                    self.lateral_g = 0
            else:
                self.lateral_g = 0

    def _update_temperatures(self):
        """Update various temperature values based on car state."""
        # Update brake temperatures - brake temps rise faster with higher speed and brake input
        base_temp = 60  # minimum brake temp (ambient)
        max_temp = 800  # maximum brake temperature
        
        for i in range(16):
            # Calculate brake heating based on brake input, speed and some variation between discs
            disc_variation = 1 + (i % 4) * 0.1  # Front discs typically get hotter than rears
            
            if self.brake_input > 0.1:
                # Brake heating rate depends on speed and brake input
                # Increased heating rate for more dynamic temperature changes
                heating_rate = self.brake_input * (self.speed_ms / 20) * disc_variation * 1.5
                # Add more randomness between brake positions
                random_factor = random.uniform(0.7, 1.3)
                self.brake_temps[i] = min(
                    self.brake_temps[i] + heating_rate * random_factor,
                    max_temp
                )
            else:
                # Brake cooling depends on speed (faster airflow = faster cooling)
                # Increased cooling rate for more dynamic temperature changes
                cooling_rate = 1.0 + (self.speed_ms / 30)  # Faster cooling at higher speeds
                # Add more randomness between brake positions
                random_factor = random.uniform(0.7, 1.3)
                self.brake_temps[i] = max(
                    self.brake_temps[i] - cooling_rate * random_factor,
                    base_temp + random.uniform(-8, 8)  # More random ambient temp variation
                )

        # Engine temperatures increase with RPM and throttle input
        rpm_factor = self.rpm / self.MAX_RPM
        throttle_factor = self.throttle_input
        
        # Coolant temperature simulation with more dynamic changes
        target_coolant = 85 + (25 * rpm_factor * throttle_factor)  # Increased range
        # Temperature changes more rapidly
        if self.coolant_temp < target_coolant:
            self.coolant_temp = min(self.coolant_temp + 1.2, target_coolant)
        else:
            self.coolant_temp = max(self.coolant_temp - 0.8, target_coolant)
        # Add more randomness
        self.coolant_temp += random.uniform(-1.0, 1.0)
        # Ensure within limits and convert to integer
        self.coolant_temp = int(max(75, min(120, self.coolant_temp)))  # Increased upper limit
        
        # Oil temperature simulation - follows coolant but with more thermal inertia
        target_oil = 90 + (30 * rpm_factor * throttle_factor)  # Increased range
        # Oil changes temperature more dynamically now
        if self.oil_temp < target_oil:
            self.oil_temp = min(self.oil_temp + 0.8, target_oil)
        else:
            self.oil_temp = max(self.oil_temp - 0.5, target_oil)
        # Add more randomness
        self.oil_temp += random.uniform(-1.2, 1.2)
        # Ensure within limits and convert to integer
        self.oil_temp = int(max(80, min(130, self.oil_temp)))  # Increased upper limit

    def _update_driver_state(self):
        """Update driver-related state (heart rate, clutch, etc.)."""
        # Heart rate increases with speed, braking, and lateral G forces
        base_rate = 70  # Resting heart rate
        speed_factor = (self.speed / self.MAX_SPEED) * 30
        brake_factor = (self.brake_input) * 25
        g_force_factor = self.lateral_g * 20
        
        # Calculate target heart rate with some randomness
        target_hr = base_rate + speed_factor + brake_factor + g_force_factor + random.uniform(-3, 3)
        
        # Heart rate changes gradually (can't jump too quickly)
        if target_hr > self.heart_rate:
            # Heart rate rises quickly with exertion
            self.heart_rate = min(
                int(self.heart_rate + min(5, (target_hr - self.heart_rate) * 0.3)), 
                180
            )
        else:
            # Heart rate falls more slowly
            self.heart_rate = max(
                int(self.heart_rate - min(3, (self.heart_rate - target_hr) * 0.15)),
                int(base_rate)
            )

        # Clutch simulation for gear shifts
        if random.random() < 0.01 and self.speed > 10:  # Occasional shifts when moving
            # Simulate quick clutch press and release when shifting
            self.clutch = random.randint(70, 100)
        else:
            # Gradually release clutch
            self.clutch = max(0, self.clutch - random.randint(5, 20))

    def send_telemetry(self):
        """Send telemetry data to the server."""
        if not self.authenticated:
            print("Cannot send telemetry: not authenticated")
            return

        # Packet format: 0x00 (data packet type) + payload
        # Payload format as per protocol in README.md:
        # - 8 bytes: timestamp (microseconds since 1970)
        # - 2 bytes: speed * 100
        # - 2 bytes: heading * 100
        # - 32 bytes: 16 brake temps, 0.1 C per bit, -100 C offset
        # - 1 byte: heart rate
        # - 1 byte: coolant temp
        # - 1 byte: oil temp
        # - 1 byte: accelerator %
        # - 1 byte: clutch %
        # - 1 byte: brake %
        # - 4 bytes: LAT * 6000000.0
        # - 4 bytes: LONG * 6000000.0
        # - 2 bytes: RPM
        # - 2 bytes: G Force X * 1000 (signed)
        # - 2 bytes: G Force Y * 1000 (signed)
        # - 2 bytes: G Force Z * 1000 (signed)
        # - 4 bytes: Altitude in mm (signed)
        # - 2 bytes: FL Wheel speed * 100
        # - 2 bytes: FR Wheel speed * 100
        # - 2 bytes: RL Wheel speed * 100
        # - 2 bytes: RR Wheel speed * 100
        # - 2 bytes: Fuel level * 100

        # Pack timestamp (microseconds since 1970)
        payload = struct.pack("<q", self.timestamp)

        # Pack basic vehicle data
        payload += struct.pack("<H", int(self.speed * 100))
        payload += struct.pack("<H", int(self.heading * 100))

        # Pack brake temperatures
        for temp in self.brake_temps:
            # Convert to format expected by server: 0.1 C per bit, -100 C offset
            # Formula: (temp + 100) * 10
            adjusted_temp = int((temp + 100) * 10)
            payload += struct.pack("<H", adjusted_temp)

        # Pack other basic vehicle data
        payload += bytes([
            self.heart_rate,
            self.coolant_temp,
            self.oil_temp,
            self.accelerator,
            self.clutch,
            self.brake,
        ])

        # Pack GPS coordinates
        lat_int = int(self.latitude * 6000000)
        lon_int = int(self.longitude * 6000000)
        payload += struct.pack("<II", lat_int, lon_int)
        
        # Pack RPM
        payload += struct.pack("<H", self.rpm)
        
        # Pack G-forces (convert float to int * 1000)
        payload += struct.pack("<h", int(self.gforce_x * 1000))
        payload += struct.pack("<h", int(self.gforce_y * 1000))
        payload += struct.pack("<h", int(self.gforce_z * 1000))
        
        # Pack altitude (convert meters to millimeters)
        payload += struct.pack("<i", int(self.altitude * 1000))
        
        # Pack wheel speeds
        payload += struct.pack("<H", int(self.wheel_speed_fl * 100))
        payload += struct.pack("<H", int(self.wheel_speed_fr * 100))
        payload += struct.pack("<H", int(self.wheel_speed_rl * 100))
        payload += struct.pack("<H", int(self.wheel_speed_rr * 100))
        
        # Pack fuel level
        payload += struct.pack("<H", int(self.fuel_level * 100))

        # Create and send the complete packet
        packet = bytes([0x00]) + payload
        self.socket.sendto(packet, (self.server_ip, self.server_port))

    def run_simulation(self, duration_seconds: int = 60, interval_ms: int = 40):
        """
        Run the simulation for the specified duration, sending packets at the given interval.

        Args:
            duration_seconds: How long to run the simulation (in seconds)
            interval_ms: Interval between packets (in milliseconds)
        """
        # First authenticate
        self.authenticate()
        self.last_auth_time = time.time()
        time.sleep(0.5)  # Wait a bit for authentication to be processed

        # Calculate number of iterations
        iterations = int(duration_seconds * 1000 / interval_ms)

        print(
            f"Starting simulation for {duration_seconds} seconds ({iterations} packets)..."
        )
        for i in range(iterations):
            start_time = time.time()

            # Check if it's time to re-authenticate (every 10 seconds)
            current_time = time.time()
            if current_time - self.last_auth_time >= 10:
                self.authenticate()
                self.last_auth_time = current_time

            # Update car state and send telemetry
            self.update_car_state()
            self.send_telemetry()

            # Calculate time to sleep to maintain the desired interval
            elapsed = (time.time() - start_time) * 1000  # in ms
            sleep_time = max(0, (interval_ms - elapsed) / 1000)  # in seconds

            if i % 10 == 0:  # Print status every 10 packets
                print(
                    f"Packet {i+1}/{iterations} - Speed: {self.speed:.1f} km/h, RPM: {self.rpm}, Position: ({self.latitude:.6f}, {self.longitude:.6f})"
                )

            time.sleep(sleep_time)

        print("Simulation completed!")


if __name__ == "__main__":
    import argparse

    # Set up command line argument parsing
    parser = argparse.ArgumentParser(description="Car telemetry simulator")
    parser.add_argument("--ip", default="192.168.1.110", help="Server IP address")
    parser.add_argument("--port", type=int, default=5005, help="Server port")
    parser.add_argument(
        "--duration", type=int, default=300, help="Simulation duration in seconds"
    )
    parser.add_argument(
        "--interval", type=int, default=100, help="Packet interval in milliseconds"
    )
    parser.add_argument("--seed", help="UUID seed for consistent car identification")

    args = parser.parse_args()

    # Create simulator with provided parameters
    simulator = CarSimulator(
        server_ip=args.ip, server_port=args.port, uuid_seed=args.seed
    )

    # Run simulation with provided duration and interval
    try:
        simulator.run_simulation(
            duration_seconds=args.duration, interval_ms=args.interval
        )
    except KeyboardInterrupt:
        print("Simulation stopped by user")
    except Exception as e:
        print(f"Error during simulation: {e}")
