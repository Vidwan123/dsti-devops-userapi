
const express = require("express");
const { createClient } = require("redis");
const { randomUUID } = require("node:crypto");

const app = express();

app.use(express.json());

// Redis connection
const redisClient = createClient({
    url: process.env.REDIS_URL || "redis://localhost:6379"
});

redisClient.on("error", (err) => {
    console.error("Redis Error:", err);
});

// WELCOME ENDPOINT
app.get("/", (req, res) => {
    res.status(200).json({
        message: "Welcome to DSTI User Management API!"
    });
});

// HEALTH CHECK
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "Application is running",
        redis: redisClient.isReady ? "Connected" : "Disconnected"
    });
});

// REDIS TEST
app.get("/redis-test", async (req, res) => {
    try {
        await redisClient.set("project", "DSTI DevOps");
        const value = await redisClient.get("project");

        res.status(200).json({
            redis: "Connected",
            value
        });
    } catch (error) {
        console.error("Redis test error:", error);
        res.status(500).json({
            error: "Redis connection failed"
        });
    }
});

// CREATE USER
app.post("/users", async (req, res) => {
    try {
        const { name, email } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            !name.trim() ||
            !email.trim()
        ) {
            return res.status(400).json({
                error: "Valid name and email are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingId = await redisClient.get(
            `user:email:${normalizedEmail}`
        );

        if (existingId) {
            return res.status(409).json({
                error: "Email already exists"
            });
        }

        const user = {
            id: randomUUID(),
            name: name.trim(),
            email: normalizedEmail
        };

        await redisClient
            .multi()
            .set(`user:${user.id}`, JSON.stringify(user))
            .set(`user:email:${normalizedEmail}`, user.id)
            .sAdd("users", user.id)
            .exec();

        res.status(201).json({
            message: "User created successfully",
            user
        });
    } catch (error) {
        console.error("Create user error:", error);
        res.status(500).json({
            error: "Failed to create user"
        });
    }
});

// READ ALL USERS
app.get("/users", async (req, res) => {
    try {
        const userIds = await redisClient.sMembers("users");

        const users = await Promise.all(
            userIds.map(async (id) => {
                const user = await redisClient.get(`user:${id}`);
                return user ? JSON.parse(user) : null;
            })
        );

        const validUsers = users.filter(Boolean);

        res.status(200).json({
            count: validUsers.length,
            users: validUsers
        });
    } catch (error) {
        console.error("Read users error:", error);
        res.status(500).json({
            error: "Failed to retrieve users"
        });
    }
});

// READ ONE USER
app.get("/users/:id", async (req, res) => {
    try {
        const userData = await redisClient.get(
            `user:${req.params.id}`
        );

        if (!userData) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        res.status(200).json(JSON.parse(userData));
    } catch (error) {
        console.error("Read user error:", error);
        res.status(500).json({
            error: "Failed to retrieve user"
        });
    }
});

// UPDATE USER
app.put("/users/:id", async (req, res) => {
    try {
        const { name, email } = req.body;
        const id = req.params.id;

        const userData = await redisClient.get(`user:${id}`);

        if (!userData) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            !name.trim() ||
            !email.trim()
        ) {
            return res.status(400).json({
                error: "Valid name and email are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingId = await redisClient.get(
            `user:email:${normalizedEmail}`
        );

        if (existingId && existingId !== id) {
            return res.status(409).json({
                error: "Email already belongs to another user"
            });
        }

        const oldUser = JSON.parse(userData);

        const updatedUser = {
            id,
            name: name.trim(),
            email: normalizedEmail
        };

        const transaction = redisClient.multi();

        if (oldUser.email !== normalizedEmail) {
            transaction.del(`user:email:${oldUser.email}`);
        }

        transaction
            .set(`user:${id}`, JSON.stringify(updatedUser))
            .set(`user:email:${normalizedEmail}`, id);

        await transaction.exec();

        res.status(200).json({
            message: "User updated successfully",
            user: updatedUser
        });
    } catch (error) {
        console.error("Update user error:", error);
        res.status(500).json({
            error: "Failed to update user"
        });
    }
});

// DELETE USER
app.delete("/users/:id", async (req, res) => {
    try {
        const id = req.params.id;

        const userData = await redisClient.get(`user:${id}`);

        if (!userData) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        const user = JSON.parse(userData);

        await redisClient
            .multi()
            .del(`user:${id}`)
            .del(`user:email:${user.email}`)
            .sRem("users", id)
            .exec();

        res.status(200).json({
            message: "User deleted successfully",
            id
        });
    } catch (error) {
        console.error("Delete user error:", error);
        res.status(500).json({
            error: "Failed to delete user"
        });
    }
});

// EXPORT APP AND REDIS CLIENT
module.exports = { app, redisClient };
