import type { GenreId } from "./music";

export interface Station {
  id: string;
  name: string;
  /** Dial frequency shown in the radio player. */
  frequency: string;
  genre: GenreId;
}

export const stations: Station[] = [
  { id: "station-bollywood", name: "Rangrez FM", frequency: "92.4", genre: "bollywood" },
  { id: "station-english-pop", name: "Golden Hour Radio", frequency: "95.8", genre: "english-pop" },
  { id: "station-indie", name: "Porch Light FM", frequency: "98.1", genre: "indie" },
  { id: "station-lo-fi", name: "Night Bus Radio", frequency: "89.6", genre: "lo-fi" },
  { id: "station-classical", name: "Candlelit Concert Hall", frequency: "101.3", genre: "classical" },
  { id: "station-rock", name: "Asphalt Gospel FM", frequency: "104.7", genre: "rock" },
  { id: "station-jazz", name: "The Corner Table", frequency: "90.9", genre: "jazz" },
  { id: "station-retro", name: "Wireless Nights", frequency: "107.2", genre: "retro" },
];

export function getStationById(id: string): Station | undefined {
  return stations.find((s) => s.id === id);
}
