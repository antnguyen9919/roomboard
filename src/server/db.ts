import { DatabaseSync } from "node:sqlite";
import { book } from "./bookings.ts";

export function openDatabase(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY,
    room TEXT NOT NULL,
    date TEXT NOT NULL,
    start INTEGER NOT NULL,
    end INTEGER NOT NULL,
    name TEXT NOT NULL
  )`);
  return db;
}

/** A few bookings for today, so that a new installation isn't empty. */
export function addDemoData(db: DatabaseSync, date: string) {
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM bookings").get() as { n: number };
  if (n > 0) return;
  book(db, { room: "berlin", date, start: 9, end: 10, name: "Stand-up" });
  book(db, { room: "berlin", date, start: 13, end: 15, name: "Interview" });
  book(db, { room: "hamburg", date, start: 10, end: 12, name: "Design review" });
  book(db, { room: "munich", date, start: 8, end: 11, name: "Workshop" });
  book(db, { room: "cologne", date, start: 14, end: 17, name: "Customer meeting" });
}
