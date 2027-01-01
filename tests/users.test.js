
process.env.REDIS_URL = "redis://localhost:6379/1";

const request = require("supertest");
const { app, redisClient } = require("../app");

beforeAll(async () => {
    if (!redisClient.isOpen) {
        await redisClient.connect();
    }
});

afterEach(async () => {
    await redisClient.flushDb();
});

afterAll(async () => {
    if (redisClient.isOpen) {
        await redisClient.quit();
    }
});

describe("DSTI User Management API", () => {

    test("GET / should return welcome message", async () => {
        const response = await request(app).get("/");

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe(
            "Welcome to DSTI User Management API!"
        );
    });

    test("GET /health should return application status", async () => {
        const response = await request(app).get("/health");

        expect(response.statusCode).toBe(200);
        expect(response.body.status).toBe("OK");
        expect(response.body.redis).toBe("Connected");
    });

    test("POST /users should create a user", async () => {
        const response = await request(app)
            .post("/users")
            .send({
                name: "Mohamed",
                email: "mohamed@example.com"
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.user.name).toBe("Mohamed");
        expect(response.body.user.email).toBe("mohamed@example.com");
        expect(response.body.user.id).toBeDefined();
    });

    test("POST /users should reject invalid input", async () => {
        const response = await request(app)
            .post("/users")
            .send({
                name: "",
                email: "mohamed@example.com"
            });

        expect(response.statusCode).toBe(400);
    });

    test("POST /users should reject duplicate email", async () => {
        const user = {
            name: "Mohamed",
            email: "mohamed@example.com"
        };

        await request(app).post("/users").send(user);

        const response = await request(app)
            .post("/users")
            .send(user);

        expect(response.statusCode).toBe(409);
    });

    test("GET /users should return all users", async () => {
        await request(app)
            .post("/users")
            .send({
                name: "Mohamed",
                email: "mohamed@example.com"
            });

        const response = await request(app).get("/users");

        expect(response.statusCode).toBe(200);
        expect(response.body.count).toBe(1);
    });

    test("GET /users/:id should return a specific user", async () => {
        const created = await request(app)
            .post("/users")
            .send({
                name: "Mohamed",
                email: "mohamed@example.com"
            });

        const id = created.body.user.id;

        const response = await request(app).get(`/users/${id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.name).toBe("Mohamed");
    });

    test("GET /users/:id should return 404 for missing user", async () => {
        const response = await request(app).get("/users/unknown-id");

        expect(response.statusCode).toBe(404);
    });

    test("PUT /users/:id should update a user", async () => {
        const created = await request(app)
            .post("/users")
            .send({
                name: "Mohamed",
                email: "mohamed@example.com"
            });

        const id = created.body.user.id;

        const response = await request(app)
            .put(`/users/${id}`)
            .send({
                name: "Mohamed Updated",
                email: "updated@example.com"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.user.name).toBe("Mohamed Updated");
        expect(response.body.user.email).toBe("updated@example.com");
    });

    test("DELETE /users/:id should delete a user", async () => {
        const created = await request(app)
            .post("/users")
            .send({
                name: "Mohamed",
                email: "mohamed@example.com"
            });

        const id = created.body.user.id;

        const response = await request(app)
            .delete(`/users/${id}`);

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe("User deleted successfully");

        const check = await request(app).get(`/users/${id}`);

        expect(check.statusCode).toBe(404);
    });

});
