import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";

export const ROOMS = [
  { id: "berlin", name: "Berlin", seats: 4 },
  { id: "hamburg", name: "Hamburg", seats: 6 },
  { id: "munich", name: "Munich", seats: 10 },
  { id: "cologne", name: "Cologne", seats: 16 },
];
export const OPENS = 8;
export const CLOSES = 18;

export interface Booking {
  id: number;
  room: string;
  date: string;
  /** Full hours: 9 to 11 means 09:00–11:00. */
  start: number;
  end: number;
  name: string;
}

export const newBooking = z
  .object({
    room: z.enum(ROOMS.map((room) => room.id)),
    date: z.iso.date(),
    start: z.int().min(OPENS),
    end: z.int().max(CLOSES),
    name: z.string().trim().min(1).max(40),
  })
  .refine((booking) => booking.start < booking.end, { message: "The end must be after the start", path: ["end"] });

/** Two bookings overlap when each one starts before the other one ends. */
export const overlaps = (a: Pick<Booking, "start" | "end">, b: Pick<Booking, "start" | "end">) => a.start < b.end && b.start > a.start;

export function bookingsOn(db: DatabaseSync, date: string): Booking[] {
  return db.prepare("SELECT * FROM bookings WHERE date = ? ORDER BY room, start").all(date) as unknown as Booking[];
}

/** Saves the booking, or returns null when the room is already taken at that time. */
export function book(db: DatabaseSync, input: Omit<Booking, "id">): Booking | null {
  const taken = bookingsOn(db, input.date).some((other) => other.room === input.room && overlaps(other, input));
  if (taken) return null;
  const { lastInsertRowid } = db
    .prepare("INSERT INTO bookings (room, date, start, end, name) VALUES (?, ?, ?, ?, ?)")
    .run(input.room, input.date, input.start, input.end, input.name);
  return { id: Number(lastInsertRowid), ...input };
}

export function cancel(db: DatabaseSync, id: number): boolean {
  return db.prepare("DELETE FROM bookings WHERE id = ?").run(id).changes > 0;
}
