import { db } from "./db";
import {
  departments, patients, beds, resources, predictions,
  type Department, type Patient, type Bed, type Resource, type Prediction,
  type InsertPatient, type InsertBed
} from "@shared/schema";
import { eq, count, isNull, desc, gt, and, sql } from "drizzle-orm";

export interface IStorage {
  getStats(): Promise<{
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    phantomBeds: number; // Virtual capacity: beds expected to open soon
    occupancyRate: number;
    criticalPatients: number;
    totalResources: number;
    maintenanceAlerts: number;
  }>;
  getDepartments(): Promise<Department[]>;
  getPatients(): Promise<Patient[]>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  dischargePatient(id: number): Promise<Patient | undefined>;
  getPatient(id: number): Promise<Patient | undefined>;
  updatePatientPriority(id: number, score: number): Promise<Patient | undefined>;
  getBeds(): Promise<Bed[]>;
  assignBed(bedId: number, patientId: number): Promise<Bed | undefined>;
  releaseBed(bedId: number): Promise<Bed | undefined>;
  getResources(): Promise<Resource[]>;
  getPredictions(): Promise<Prediction[]>;
  seed(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getStats() {
    const [totalBedsRes] = await db.select({ count: count() }).from(beds);
    const [occupiedBedsRes] = await db.select({ count: count() }).from(beds).where(eq(beds.isOccupied, true));
    const [criticalPatientsRes] = await db.select({ count: count() }).from(patients).where(eq(patients.acuityLevel, 1));
    const [totalResourcesRes] = await db.select({ count: count() }).from(resources);
    
    // Virtual Capacity: beds with patients expected to discharge in next 4 hours
    const fourHoursFromNow = new Date(Date.now() + 4 * 60 * 60 * 1000);
    const phantomBedsRes = await db.select({ count: count() })
      .from(patients)
      .where(and(isNull(patients.dischargedDate), gt(patients.expectedDischargeDate, new Date()), sql`${patients.expectedDischargeDate} <= ${fourHoursFromNow}`));

    // Predictive Maintenance Alerts
    const maintenanceAlertsRes = await db.select({ count: count() })
      .from(beds)
      .where(eq(beds.maintenanceStatus, "needs_service"));

    const totalBeds = totalBedsRes.count;
    const occupiedBeds = occupiedBedsRes.count;
    const availableBeds = totalBeds - occupiedBeds;
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    return {
      totalBeds,
      occupiedBeds,
      availableBeds,
      phantomBeds: phantomBedsRes[0].count,
      occupancyRate,
      criticalPatients: criticalPatientsRes.count,
      totalResources: totalResourcesRes.count,
      maintenanceAlerts: maintenanceAlertsRes[0].count,
    };
  }

  async getDepartments(): Promise<Department[]> {
    return await db.select().from(departments);
  }

  async getPatients(): Promise<Patient[]> {
    return await db.select().from(patients)
      .where(isNull(patients.dischargedDate))
      .orderBy(desc(patients.priorityScore));
  }

  async getPatient(id: number): Promise<Patient | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.id, id));
    return patient;
  }

  async createPatient(patient: InsertPatient): Promise<Patient> {
    const priorityScore = (6 - patient.acuityLevel) * 20;
    // Mock LOS prediction: ESI 1 = 7 days, ESI 5 = 1 day
    const expectedDischargeDate = new Date();
    expectedDischargeDate.setDate(expectedDischargeDate.getDate() + (6 - patient.acuityLevel));
    
    const [newPatient] = await db.insert(patients).values({ 
      ...patient, 
      priorityScore,
      expectedDischargeDate 
    }).returning();
    return newPatient;
  }

  async updatePatientPriority(id: number, score: number): Promise<Patient | undefined> {
    const [patient] = await db.update(patients)
      .set({ priorityScore: score })
      .where(eq(patients.id, id))
      .returning();
    return patient;
  }

  async dischargePatient(id: number): Promise<Patient | undefined> {
    const [patient] = await db.update(patients)
      .set({ dischargedDate: new Date() })
      .where(eq(patients.id, id))
      .returning();
    await db.update(beds).set({ isOccupied: false, patientId: null }).where(eq(beds.patientId, id));
    return patient;
  }

  async getBeds(): Promise<Bed[]> {
    return await db.select().from(beds);
  }

  async assignBed(bedId: number, patientId: number): Promise<Bed | undefined> {
    const [bed] = await db.update(beds).set({ isOccupied: true, patientId }).where(eq(beds.id, bedId)).returning();
    return bed;
  }

  async releaseBed(bedId: number): Promise<Bed | undefined> {
    const [bed] = await db.update(beds).set({ isOccupied: false, patientId: null }).where(eq(beds.id, bedId)).returning();
    return bed;
  }

  async getResources(): Promise<Resource[]> {
    return await db.select().from(resources);
  }

  async getPredictions(): Promise<Prediction[]> {
    return await db.select().from(predictions).orderBy(predictions.date);
  }

  async seed(): Promise<void> {
    const existingDepts = await db.select().from(departments);
    if (existingDepts.length > 0) return;

    const depts = await db.insert(departments).values([
      { name: "Emergency Room", capacity: 20 },
      { name: "ICU", capacity: 10 },
      { name: "General Ward", capacity: 50 },
    ]).returning();

    const bedsData: InsertBed[] = [];
    depts.forEach(dept => {
      for(let i=1; i<=dept.capacity; i++) {
        bedsData.push({
          bedNumber: `${dept.name.substring(0, 2).toUpperCase()}-${i.toString().padStart(3, '0')}`,
          departmentId: dept.id,
          isOccupied: false,
          isIsolation: dept.name === "ICU" && i <= 2,
          hasVentilator: dept.name === "ICU" && i <= 5,
          maintenanceStatus: Math.random() > 0.9 ? "needs_service" : "operational",
        });
      }
    });
    await db.insert(beds).values(bedsData);

    await db.insert(resources).values([
      { name: "Ventilator", type: "equipment", quantity: 15, maintenanceCycleDays: 14 },
      { name: "Crash Cart", type: "equipment", quantity: 5, maintenanceCycleDays: 30 },
      { name: "ECG Machine", type: "equipment", quantity: 10, maintenanceCycleDays: 90 },
    ]);

    const today = new Date();
    for(let i=7; i>0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      await db.insert(predictions).values({
        date: d.toISOString().split('T')[0],
        predictedAdmissions: Math.floor(Math.random() * 20) + 30,
        actualAdmissions: Math.floor(Math.random() * 20) + 30,
        occupancyRate: Math.floor(Math.random() * 20) + 60,
        surgeRisk: i === 1 ? "high" : "low",
      });
    }

    await this.createPatient({ name: "Critical Patient", age: 65, gender: "Male", diagnosis: "Heart Attack", acuityLevel: 1 });
    // Add one patient expected to discharge soon to test phantom beds
    const soon = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const [p] = await db.insert(patients).values({
        name: "Phantom Patient",
        age: 40,
        gender: "Female",
        diagnosis: "Recovery",
        acuityLevel: 5,
        expectedDischargeDate: soon,
        priorityScore: 0
    }).returning();
    await db.update(beds).set({ isOccupied: true, patientId: p.id }).where(eq(beds.bedNumber, "GE-001"));
  }
}

export const storage = new DatabaseStorage();
