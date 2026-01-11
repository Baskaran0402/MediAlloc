import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  capacity: integer("capacity").notNull(),
});

export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  diagnosis: text("diagnosis").notNull(),
  acuityLevel: integer("acuity_level").notNull(), // 1-5 (ESI)
  priorityScore: integer("priority_score").default(0),
  waitingTimeMinutes: integer("waiting_time_minutes").default(0),
  riskLevel: text("risk_level").default("low"), // low, medium, high, critical
  admissionDate: timestamp("admission_date").defaultNow(),
  dischargedDate: timestamp("discharged_date"),
  expectedDischargeDate: timestamp("expected_discharge_date"), // For Virtual Capacity Expansion
});

export const beds = pgTable("beds", {
  id: serial("id").primaryKey(),
  bedNumber: text("bed_number").notNull(),
  departmentId: integer("department_id").notNull(),
  isOccupied: boolean("is_occupied").default(false),
  patientId: integer("patient_id"),
  isIsolation: boolean("is_isolation").default(false),
  hasVentilator: boolean("has_ventilator").default(false),
  lastMaintenanceDate: timestamp("last_maintenance_date").defaultNow(),
  maintenanceStatus: text("maintenance_status").default("operational"), // operational, needs_service, out_of_order
});

export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'equipment', 'staff', 'medication'
  quantity: integer("quantity").notNull(),
  departmentId: integer("department_id"),
  maintenanceCycleDays: integer("maintenance_cycle_days").default(30),
  nextMaintenanceDate: timestamp("next_maintenance_date"),
});

export const predictions = pgTable("predictions", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(),
  predictedAdmissions: integer("predicted_admissions").notNull(),
  actualAdmissions: integer("actual_admissions"),
  occupancyRate: integer("occupancy_rate"),
  surgeRisk: text("surge_risk").default("low"), // low, moderate, high, extreme
});

// Schemas
export const insertDepartmentSchema = createInsertSchema(departments).omit({ id: true });
export const insertPatientSchema = createInsertSchema(patients).omit({ id: true, admissionDate: true, dischargedDate: true, priorityScore: true, waitingTimeMinutes: true });
export const insertBedSchema = createInsertSchema(beds).omit({ id: true });
export const insertResourceSchema = createInsertSchema(resources).omit({ id: true });
export const insertPredictionSchema = createInsertSchema(predictions).omit({ id: true });

// Types
export type Department = typeof departments.$inferSelect;
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;

export type Patient = typeof patients.$inferSelect;
export type InsertPatient = z.infer<typeof insertPatientSchema>;

export type Bed = typeof beds.$inferSelect;
export type InsertBed = z.infer<typeof insertBedSchema>;

export type Resource = typeof resources.$inferSelect;
export type InsertResource = z.infer<typeof insertResourceSchema>;

export type Prediction = typeof predictions.$inferSelect;
export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
