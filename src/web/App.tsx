import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Booking } from "../server/bookings.ts";
import { moveStart } from "./draft.ts";

interface Rooms {
  rooms: { id: string; name: string; seats: number }[];
  opens: number;
  closes: number;
}

const today = () => new Date().toISOString().slice(0, 10);
const shift = (date: string, days: number) => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
const clock = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

export function App() {
  const [info, setInfo] = useState<Rooms>();
  const [date, setDate] = useState(today);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [draft, setDraft] = useState({ room: "berlin", start: 11, end: 12, name: "" });
  const [people, setPeople] = useState(1);
  const [error, setError] = useState("");
  const [running, setRunning] = useState<{ version: string; environment: string }>();

  const load = useCallback(() => fetch(`/api/bookings?date=${date}`).then(async (res) => setBookings(await res.json())), [date]);
  useEffect(() => {
    fetch("/api/rooms").then(async (res) => setInfo(await res.json()));
    fetch("/api/health").then(async (res) => setRunning(await res.json()));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function save(event: FormEvent) {
    event.preventDefault();
    const res = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, date }) });
    setError(res.ok ? "" : (await res.json()).error);
    if (res.ok) setDraft({ ...draft, name: "" });
    load();
  }

  async function remove(booking: Booking) {
    if (!confirm(`Cancel "${booking.name}"?`)) return;
    await fetch(`/api/bookings/${booking.id}`, { method: "DELETE" });
    load();
  }

  if (!info) return null;
  const hours = Array.from({ length: info.closes - info.opens }, (_, i) => info.opens + i);
  const column = (hour: number) => hour - info.opens + 2;

  return (
    <main>
      <header>
        <h1>RoomBoard</h1>
        <nav>
          <select aria-label="Room size" value={people} onChange={(e) => setPeople(Number(e.target.value))}>
            <option value={1}>All rooms</option>
            {[6, 10, 16].map((seats) => (
              <option key={seats} value={seats}>
                {seats} seats or more
              </option>
            ))}
          </select>
          <button aria-label="Previous day" onClick={() => setDate(shift(date, -1))}>
            ‹
          </button>
          <input type="date" aria-label="Day" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          <button aria-label="Next day" onClick={() => setDate(shift(date, 1))}>
            ›
          </button>
        </nav>
      </header>

      <section className="board" style={{ gridTemplateColumns: `9rem repeat(${hours.length}, minmax(3.2rem, 1fr))` }}>
        <span className="corner" />
        {hours.map((hour) => (
          <span key={hour} className="hour">
            {clock(hour)}
          </span>
        ))}
        {info.rooms.filter((room) => room.seats >= people).map((room, row) => (
          <div key={room.id} className="row">
            <span className="room" style={{ gridRow: row + 2 }}>
              <b>{room.name}</b> {room.seats} seats
            </span>
            {hours.map((hour) => (
              <button key={hour} className="free" style={{ gridRow: row + 2, gridColumn: column(hour) }} aria-label={`Book ${room.name} at ${clock(hour)}`} onClick={() => setDraft({ ...draft, room: room.id, start: hour, end: hour + 1 })} />
            ))}
            {bookings
              .filter((booking) => booking.room === room.id)
              .map((booking) => (
                <button key={booking.id} className="booking" style={{ gridRow: row + 2, gridColumn: `${column(booking.start)} / ${column(booking.end)}` }} title="Cancel this booking" onClick={() => remove(booking)}>
                  {booking.name}
                </button>
              ))}
          </div>
        ))}
      </section>

      <form onSubmit={save}>
        <label>
          Room
          <select value={draft.room} onChange={(e) => setDraft({ ...draft, room: e.target.value })}>
            {info.rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          From
          <select value={draft.start} onChange={(e) => setDraft(moveStart(draft, Number(e.target.value), info.closes))}>
            {hours.map((hour) => (
              <option key={hour} value={hour}>
                {clock(hour)}
              </option>
            ))}
          </select>
        </label>
        <label>
          To
          <select value={draft.end} onChange={(e) => setDraft({ ...draft, end: Number(e.target.value) })}>
            {hours.map((hour) => (
              <option key={hour} value={hour + 1}>
                {clock(hour + 1)}
              </option>
            ))}
          </select>
        </label>
        <label className="wide">
          For
          <input required maxLength={40} placeholder="Team meeting" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </label>
        <button>Book room</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {running && (
        <footer>
          {running.environment} · version {running.version.slice(0, 7)}
        </footer>
      )}
    </main>
  );
}
