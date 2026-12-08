import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/database.js";

const startServer = async (): Promise<void> => {
    try {
        await connectDB();

        const server = app.listen(env.PORT, () => {
            console.log(
                `LinkForge API running on port ${env.PORT}`
            );
        });

        server.on("error", (error) => {
            console.error("HTTP server error:", error);
            process.exit(1);
        });

    } catch (error) {
        console.error("Server startup failed", error);
        process.exit(1);
    }
};

startServer();