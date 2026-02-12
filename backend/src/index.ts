import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { authRoutes } from "./auth";
import { googleAuthRoutes } from "./googleAuth";
import { driveRoutes } from "./drive";
import { resourceRoutes } from "./resources";
import { quizRoutes } from "./quizzes";
import { imageUploadRoutes } from "./lib/imageUpload";
import { passwordResetRoutes } from "./passwordReset";

const app = new Elysia()
  .use(
    cors({
      origin: [
        process.env.FRONTEND_URL || "http://localhost:5173",
        "http://localhost:5173"
      ],
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  )
  .use(authRoutes)
  .use(googleAuthRoutes)
  .use(driveRoutes)
  .use(passwordResetRoutes)
  .use(resourceRoutes)
  .use(quizRoutes)
  .use(imageUploadRoutes)
  .get("/", () => "Hello Elysia")
  .post("/health", () => {
    return { status: "ok" };
  })
  .listen(3000);

console.log(
  `🦊 Elysia is currently running at ${app.server?.hostname}:${app.server?.port}`
);
