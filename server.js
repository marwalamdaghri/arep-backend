const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const fs = require("fs");
require("dotenv").config();

const authRoutes = require("./routes/authRoutes");
const marcheRoutes = require("./routes/marcheRoutes");
const hierarchieDocsRoutes = require("./routes/hierarchieDocsRoutes");
const piecesRoutes = require("./routes/piecesRoutes");

const app = express();

// Assure que le dossier 'uploads' existe
if (!fs.existsSync("uploads")) fs.mkdirSync("uploads", { recursive: true });

// Config CORS avec variable d'env
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
  optionsSuccessStatus: 200
}));

app.use(express.json());
app.use(cookieParser());

// Servir les fichiers uploadés
app.use("/uploads", express.static("uploads"));

// Routes
app.use("/api/marches", marcheRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/docs", hierarchieDocsRoutes);   // dossiers
app.use("/api/pieces", piecesRoutes);         // fichiers
app.use("/api/marche-geometries", require("./routes/marcheGeometryRoutes"));

const PORT = process.env.API_PORT || 5000;
app.listen(PORT, () => {
  console.log(`Serveur lancé sur http://localhost:${PORT}`);
});
