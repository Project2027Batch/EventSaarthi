import "dotenv/config";
import express from "express";
import mongoose from "mongoose";

const app = express();
const port = Number(process.env.PORT) || 5001;

app.use(express.json());

app.get("/api/health", (_request, response) => {
  const databaseStatus =
    ["disconnected", "connected", "connecting", "disconnecting"][
      mongoose.connection.readyState
    ] ?? "unknown";

  response.json({ message: "Backend connected", database: databaseStatus });
});

function startServer() {
  const mongoUri = process.env.MONGODB_URI;

  const server = app.listen(port, () => {
    console.log(`Capstone backend listening on http://localhost:${port}`);

    if (!mongoUri) {
      console.warn("MONGODB_URI is not set; starting without a database connection.");
      return;
    }

    mongoose.connect(mongoUri).catch((error) => {
      console.error("Failed to connect to MongoDB:", error);
    });
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${port} is already in use. Set PORT to another available port.`,
      );
    } else {
      console.error("Failed to start Capstone backend:", error);
    }
    process.exitCode = 1;
  });
}

startServer();
