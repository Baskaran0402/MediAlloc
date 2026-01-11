import { pgTable, text, serial, integer, boolean, timestamp, date } from "drizzle-orm/pg-core";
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
  acuityLevel: integer("acuity_level").notNull(), // 1-5, 5 being critical
  admissionDate: timestamp("admission_date").defaultNow(),
  dischargedDate: timestamp("discharged_date"),
});

export const beds = pgTable("beds", {
  id: serial("id").primaryKey(),
  bedNumber: text("bed_number").notNull(),
  departmentId: integer("department_id").notNull(),
  isOccupied: boolean("is_occupied").default(false),
  patientId: integer("patient_id"), // Nullable, if occupied
});

export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'equipment', 'staff', 'medication'
  quantity: integer("quantity").notNull(),
  departmentId: integer("department_id"), // Can be null if general pool
});

export const predictions = pgTable("predictions", {
  id: serial("id").primaryKey(),
  date: text("date").notNull(), // storing as ISO date string for simplicity in lite mode
  predictedAdmissions: integer("predicted_admissions").notNull(),
  actualAdmissions: integer("actual_admissions"),
  occupancyRate: integer("occupancy_rate"), // Percentage
});

// Schemas
export const insertDepartmentSchema = createInsertSchema(departments).omit({ id: true });
export const insertPatientSchema = createInsertSchema(patients).omit({ id: true, admissionDate: true, dischargedDate: true });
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
