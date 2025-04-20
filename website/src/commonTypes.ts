export enum PAGE {
	INIT,
	RACE_VIEW,
	WAITING,
}

export type IncomingPacket = {
	uuid: string;
	vehicle: CarStateType;
};

export type CarStateType = {
	accelerator: number;
	brake: number;
	brake_temps: number[]; // Changed from brake_temp: SixteenNumberArray
	clutch: number;
	coolant_temp: number;
	heading: number;
	heart_rate: number;
	latitude: number;
	longitude: number;
	oil_temp: number;
	rpm: number;
	speed: number;
	timestamp: number;
	gforce_x: number;
	gforce_y: number;
	gforce_z: number;
	altitude: number;
	wheel_speed_fl: number;
	wheel_speed_fr: number;
	wheel_speed_rl: number;
	wheel_speed_rr: number;
	fuel_level: number;
};

export type SixteenNumberArray = [
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
];
