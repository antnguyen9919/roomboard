import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/server/app.ts";
import { addDemoData, openDatabase } from "../src/server/db.ts";
import { overlaps } from "../src/server/bookings.ts";

const date = "2027-01-15";
let app: ReturnType<typeof createApp>;
let db: ReturnType<typeof openDatabase>;
beforeEach(() => {
  db = openDatabase(":memory:");
  app = createApp(db);
});

const post = (body: object) => app.request("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const meeting = { room: "berlin", date, start: 9, end: 11, name: "Planning" };

describe("overlap", () => {
  it.each([
    [{ start: 10, end: 12 }, true],
    [{ start: 8, end: 10 }, true],
    [{ start: 9, end: 10 }, true],
    [{ start: 8, end: 12 }, true],
    [{ start: 11, end: 12 }, false],
    [{ start: 8, end: 9 }, false],
  ])("9–11 and %o: %s", (other, expected) => expect(overlaps({ start: 9, end: 11 }, other)).toBe(expected));
});

describe("bookings API", () => {
  it("saves a booking and lists it", async () => {
    expect((await post(meeting)).status).toBe(201);
    const list = await (await app.request(`/api/bookings?date=${date}`)).json();
    expect(list).toMatchObject([meeting]);
  });

  it("refuses a double booking", async () => {
    await post(meeting);
    expect((await post({ ...meeting, start: 10, end: 12 })).status).toBe(409);
  });

  it("allows the next slot, another room and another day", async () => {
    await post(meeting);
    expect((await post({ ...meeting, start: 11, end: 12 })).status).toBe(201);
    expect((await post({ ...meeting, room: "munich" })).status).toBe(201);
    expect((await post({ ...meeting, date: "2027-01-16" })).status).toBe(201);
  });

  it.each([{ start: 7 }, { end: 19 }, { start: 11 }, { room: "paris" }, { name: " " }, { date: "15.01.2027" }])("rejects %o", async (wrong) => {
    expect((await post({ ...meeting, ...wrong })).status).toBe(400);
  });

  it("cancels a booking once", async () => {
    const { id } = await (await post(meeting)).json();
    expect((await app.request(`/api/bookings/${id}`, { method: "DELETE" })).status).toBe(204);
    expect((await app.request(`/api/bookings/${id}`, { method: "DELETE" })).status).toBe(404);
  });

  it("needs a date", async () => {
    expect((await app.request("/api/bookings")).status).toBe(400);
  });
});

it("adds the demo data only to an empty database", async () => {
  addDemoData(db, date);
  addDemoData(db, date);
  expect(await (await app.request(`/api/bookings?date=${date}`)).json()).toHaveLength(5);
});

it("lists the rooms", async () => {
  expect((await (await app.request("/api/rooms")).json()).rooms).toHaveLength(4);
});

it("reports its version", async () => {
  expect(await (await app.request("/api/health")).json()).toMatchObject({ version: "development" });
});
