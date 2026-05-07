import express from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { findNearbyCare } from "../services/locationService.js";

export const locationRoutes = express.Router();

locationRoutes.post("/nearby", requireAuth, validate(z.object({
  lat: z.number(),
  lon: z.number(),
  radius: z.number().min(500).max(10000).default(3500)
})), async (req, res) => {
  res.json(await findNearbyCare(req.body));
});
