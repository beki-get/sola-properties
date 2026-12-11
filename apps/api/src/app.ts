import cors from "cors";
import express from "express";
import { requestLogger } from "./middlewares/requestLogger";
import { errorHandler } from "./middlewares/errorHandler";
import authRoutes from "./routes/authRoutes";
import accountVerificationRoutes from "./routes/accountVerificationRoutes";
import buyerProfileRoutes from "./routes/buyerProfileRoutes";
import agentProfileRoutes from "./routes/agentProfileRoutes";
import developerProfileRoutes from "./routes/developerProfileRoutes";
import buyerPreferencesRoutes from "./routes/buyerPreferencesRoutes";
import developerProjectRoutes from "./routes/developerProjectRoutes";
import publicProjectRoutes from "./routes/publicProjectRoutes";
import propertyRoutes from "./routes/propertyRoutes";
import adminProjectRoutes from "./routes/adminProjectRoutes";
import propertyAuthorizationRoutes from "./routes/propertyAuthorizationRoutes";
import referralRoutes from "./routes/referralRoutes";
import favoriteRoutes from "./routes/favoriteRoutes";
import referralOperationsRoutes from "./routes/referralOperationsRoutes";
import referralIssueRoutes from "./routes/referralIssueRoutes";
import transactionRoutes from "./routes/transactionRoutes";
import adminAccountVerificationRoutes from "./routes/adminAccountVerificationRoutes";
import adminPropertyRoutes from "./routes/adminPropertyRoutes";
import reportRoutes from "./routes/reportRoutes";

import { openApiDocument, swaggerUiHtml } from "./docs/openapi1";
import disputeRoutes from "./routes/disputeRoutes";
import commissionAgreementRoutes from "./routes/commissionAgreementRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import notificationPreferenceRoutes from "./routes/notificationPreferenceRoutes";
import adminRoutes from "./routes/adminRoutes";

const app = express();

const normalizeOrigin = (value: string) => value.trim().replace(/\/+$/, "");

const configuredOrigins = new Set(
  [
    process.env.CLIENT_URL || "http://localhost:3000",
    ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",") : []),
    "https://sola-properties.vercel.app",
    "https://sola-properties-pasegid-7830s-projects.vercel.app",
  ]
    .map(normalizeOrigin)
    .filter(Boolean),
);

const vercelPreviewOriginPattern =
  /^https:\/\/sola-properties-[a-z0-9-]+-pasegid-7830s-projects\.vercel\.app$/;

app.use(requestLogger);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      const normalized = normalizeOrigin(origin);
      if (
        configuredOrigins.has(normalized) ||
        vercelPreviewOriginPattern.test(normalized)
      ) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  }),
);

app.use(express.json());

app.get("/api/docs/openapi.json", (_req, res) => {
  res.json(openApiDocument);
});

app.get("/api/docs", (_req, res) => {
  res.type("html").send(swaggerUiHtml);
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/account-verification", accountVerificationRoutes);
app.use("/api/v1/admin/account-verification", adminAccountVerificationRoutes);

app.use("/api/v1/buyer", buyerProfileRoutes);
app.use("/api/v1/agent", agentProfileRoutes);
app.use("/api/v1/developer/projects", developerProjectRoutes);
app.use("/api/v1/projects", publicProjectRoutes);
app.use("/api/v1/admin/projects", adminProjectRoutes);
app.use("/api/v1/developer", developerProfileRoutes);
app.use("/api/v1/buyer", buyerPreferencesRoutes);
app.use("/api/v1/properties", propertyRoutes);
app.use("/api/v1", propertyAuthorizationRoutes);

app.use("/api/v1/admin/properties", adminPropertyRoutes);
app.use("/api/v1/referrals", referralRoutes);
app.use("/api/v1/favorites", favoriteRoutes);
app.use("/api/v1/referral", referralOperationsRoutes);
app.use("/api/v1/referral-issues", referralIssueRoutes);
app.use("/api/v1/transactions", transactionRoutes);
app.use("/api/v1/disputes", disputeRoutes);

app.use("/api/v1", commissionAgreementRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/notifications/preferences", notificationPreferenceRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/reports", reportRoutes);

app.get("/", (_req, res) => {
  res.json({
    status: "ok",
    message: "Express backend is running",
  });
});

app.use(errorHandler);

export default app;
