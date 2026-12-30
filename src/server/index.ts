import { mkdirSync } from "node:fs";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApp } from "./app.ts";
import { addDemoData, openDatabase } from "./db.ts";

mkdirSync("data", { recursive: true });
const db = openDatabase("data/roomboard.db");
addDemoData(db, new Date().toISOString().slice(0, 10));

const app = createApp(db);
app.use("*", serveStatic({ root: "./dist" }));

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port, hostname: "0.0.0.0" }, () => console.log(`RoomBoard: http://localhost:${port}`));
