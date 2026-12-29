
const { app, redisClient } = require("./app");

const PORT = 3000;

async function startServer() {
    try {
        await redisClient.connect();

        console.log("Connected to Redis!");

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Failed to start:", error);
        process.exit(1);
    }
}

startServer();
