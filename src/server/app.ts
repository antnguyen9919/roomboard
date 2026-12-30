import type { DatabaseSync } from "node:sqlite";
import { Hono } from "hono";
import { z } from "zod";
import { book, bookingsOn, cancel, CLOSES, newBooking, OPENS, ROOMS } from "./bookings.ts";

export function createApp(db: DatabaseSync) {
  const app = new Hono();

  // Which version runs here, and can it read its database? The pipeline asks after each deployment.
  app.get("/api/health", (c) => {
    db.prepare("SELECT COUNT(*) FROM bookings").get();
    c.header("Cache-Control", "no-store");
    return c.json({ version: process.env.APP_VERSION ?? "development", environment: process.env.APP_ENV ?? "local" });
  });

  app.get("/api/rooms", (c) => c.json({ rooms: ROOMS, opens: OPENS, closes: CLOSES }));

  app.get("/api/bookings", (c) => {
    const date = z.iso.date().safeParse(c.req.query("date"));
    if (!date.success) return c.json({ error: "date is missing or not a date" }, 400);
    return c.json(bookingsOn(db, date.data));
  });

  app.post("/api/bookings", async (c) => {
    const input = newBooking.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ error: input.error.issues[0].message }, 400);
    const booking = book(db, input.data);
    return booking ? c.json(booking, 201) : c.json({ error: "The room is already booked at this time" }, 409);
  });

  app.delete("/api/bookings/:id", (c) => (cancel(db, Number(c.req.param("id"))) ? c.body(null, 204) : c.json({ error: "No such booking" }, 404)));

  return app;
}
