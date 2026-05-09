import "dotenv/config";
import express from "express";
import cors from "cors";
import schemeRoutes from "./routes/schemeRoutes.js";
import { initializeSchemeIndex } from "./services/embeddingService.js";

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  }),
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/", schemeRoutes);

async function startServer() {
  try {
    await initializeSchemeIndex();

    app.listen(port, () => {
      console.log(`Backend running on http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
