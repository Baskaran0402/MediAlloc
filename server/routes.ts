import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get(api.stats.get.path, async (req, res) => {
    const stats = await storage.getStats();
    res.json(stats);
  });

  app.get(api.departments.list.path, async (req, res) => {
    const depts = await storage.getDepartments();
    res.json(depts);
  });

  app.get(api.patients.list.path, async (req, res) => {
    const patients = await storage.getPatients();
    res.json(patients);
  });

  app.post(api.patients.create.path, async (req, res) => {
    try {
        const input = api.patients.create.input.parse(req.body);
        const patient = await storage.createPatient(input);
        res.status(201).json(patient);
    } catch (err) {
        if (err instanceof z.ZodError) {
            return res.status(400).json({
                message: err.errors[0].message,
                field: err.errors[0].path.join('.'),
            });
        }
        throw err;
    }
  });

  app.patch(api.patients.updatePriority.path, async (req, res) => {
    const input = api.patients.updatePriority.input.parse(req.body);
    const patient = await storage.updatePatientPriority(Number(req.params.id), input.score);
    if (!patient) return res.status(404).json({ message: "Patient not found" });
    res.json(patient);
  });

  app.post(api.patients.discharge.path, async (req, res) => {
    const patient = await storage.dischargePatient(Number(req.params.id));
    if (!patient) return res.status(404).json({ message: "Patient not found" });
    res.json(patient);
  });

  app.get(api.beds.list.path, async (req, res) => {
    const beds = await storage.getBeds();
    res.json(beds);
  });

  app.patch(api.beds.assign.path, async (req, res) => {
    const input = api.beds.assign.input.parse(req.body);
    const bed = await storage.assignBed(Number(req.params.id), input.patientId);
    if (!bed) return res.status(404).json({ message: "Bed not found" });
    res.json(bed);
  });

  app.patch(api.beds.release.path, async (req, res) => {
    const bed = await storage.releaseBed(Number(req.params.id));
    if (!bed) return res.status(404).json({ message: "Bed not found" });
    res.json(bed);
  });

  app.get(api.resources.list.path, async (req, res) => {
    const resources = await storage.getResources();
    res.json(resources);
  });

  app.get(api.predictions.list.path, async (req, res) => {
    const predictions = await storage.getPredictions();
    res.json(predictions);
  });

  await storage.seed();
  return httpServer;
}
