/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface IataLocation {
  code: string;
  name: string;
  city: string;
  country: string;
  type: "AIR" | "SEA";
}

export const IATA_LOCATIONS: IataLocation[] = [
  // ORIGINS CODES
  { code: "PVG", name: "Shanghai Pudong International Airport", city: "Shanghai", country: "China", type: "AIR" },
  { code: "MIA", name: "Miami International Airport", city: "Miami", country: "USA", type: "AIR" },
  { code: "FRA", name: "Frankfurt Airport", city: "Frankfurt", country: "Germany", type: "AIR" },
  { code: "LHR", name: "London Heathrow Airport", city: "London", country: "UK", type: "AIR" },
  { code: "CDG", name: "Charles de Gaulle Airport", city: "Paris", country: "France", type: "AIR" },
  { code: "SFO", name: "San Francisco International Airport", city: "San Francisco", country: "USA", type: "AIR" },
  { code: "HKG", name: "Hong Kong International Airport", city: "Hong Kong", country: "China", type: "AIR" },
  { code: "MXP", name: "Malpensa Airport", city: "Milan", country: "Italy", type: "AIR" },
  
  { code: "SHG", name: "Port of Shanghai", city: "Shanghai", country: "China", type: "SEA" },
  { code: "NGB", name: "Port of Ningbo-Zhoushan", city: "Ningbo", country: "China", type: "SEA" },
  { code: "SZX", name: "Port of Shenzhen", city: "Shenzhen", country: "China", type: "SEA" },
  { code: "HAM", name: "Port of Hamburg", city: "Hamburg", country: "Germany", type: "SEA" },
  { code: "RTM", name: "Port of Rotterdam", city: "Rotterdam", country: "Netherlands", type: "SEA" },
  { code: "ANV", name: "Port of Antwerp", city: "Antwerp", country: "Belgium", type: "SEA" },
  { code: "NYC", name: "Port of New York", city: "New York", country: "USA", type: "SEA" },
  { code: "GEN", name: "Port of Genoa", city: "Genoa", country: "Italy", type: "SEA" },

  // DESTINATIONS (BRAZIL)
  { code: "GRU", name: "Aeroporto Internacional de Guarulhos", city: "São Paulo", country: "Brasil", type: "AIR" },
  { code: "VCP", name: "Aeroporto Internacional de Viracopos", city: "Campinas", country: "Brasil", type: "AIR" },
  { code: "GIG", name: "Aeroporto Internacional do Galeão", city: "Rio de Janeiro", country: "Brasil", type: "AIR" },
  { code: "CNF", name: "Aeroporto Internacional de Confins", city: "Belo Horizonte", country: "Brasil", type: "AIR" },
  { code: "CWB", name: "Aeroporto Internacional de Curitiba", city: "Curitiba", country: "Brasil", type: "AIR" },
  
  { code: "SSZ", name: "Porto de Santos", city: "Santos", country: "Brasil", type: "SEA" },
  { code: "ITJ", name: "Porto de Itajaí", city: "Itajaí", country: "Brasil", type: "SEA" },
  { code: "PNG", name: "Porto de Paranaguá", city: "Paranaguá", country: "Brasil", type: "SEA" },
  { code: "RIO", name: "Porto do Rio de Janeiro", city: "Rio de Janeiro", country: "Brasil", type: "SEA" },
  { code: "SSK", name: "Porto de Suape", city: "Ipojuca", country: "Brasil", type: "SEA" },
  { code: "PEC", name: "Porto de Pecém", city: "São Gonçalo do Amarante", country: "Brasil", type: "SEA" },
];

export function getIataDetails(code: string): IataLocation | undefined {
  return IATA_LOCATIONS.find((l) => l.code.toUpperCase() === code.toUpperCase());
}
