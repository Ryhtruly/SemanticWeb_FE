export interface Line {
  iri: string;
  id: string;
  label: string;
  numStations: number;
}

export interface Station {
  iri: string;
  id: string;
  code: string;
  label: string;
  name: string;
}

export interface Trip {
  iri: string;
  id: string;
  startTime: string;
  fromLabel: string;
  toLabel: string;
}

export interface Ticket {
  iri: string;
  id: string;
  buyer: string;
  fare: string;
  amount: number;
  date: string;
}

export interface TicketSummary {
  date: string;
  total: number;
}

export interface FareRule {
  iri: string;
  id: string;
  code: string;
  label: string;
  price: number | null;
  validFrom: string | null;
}

// src/types.ts
export type Passenger = {
  id?: string;
  code: string;
  name?: string;
  contact?: string;
  label?: string;
};

export type PassengerTicket = {
  id: string;
  fare?: string;
  amount?: number;
  date?: string;     // YYYY-MM-DD
  method?: string;   // "cash" | "bank card" | "e-ticket"
};

