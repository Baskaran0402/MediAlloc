import { db } from "./db";
import {
  departments, patients, beds, resources, predictions,
  type Department, type Patient, type Bed, type Resource, type Prediction,
  type InsertPatient, type InsertBed, type InsertResource, type InsertPrediction
} from "@shared/schema";
import { eq, count, and, isNull, sql } from "drizzle-orm";

export interface IStorage {
  // Stats
  getStats(): Promise<{
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    occupancyRate: number;
    criticalPatients: number;
    totalResources: number;
  }>;

  // Departments
  getDepartments(): Promise<Department[]>;
  
  // Patients
  getPatients(): Promise<Patient[]>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  dischargePatient(id: number): Promise<Patient | undefined>;
  getPatient(id: number): Promise<Patient | undefined>;

  // Beds
  getBeds(): Promise<Bed[]>;
  assignBed(bedId: number, patientId: number): Promise<Bed | undefined>;
  releaseBed(bedId: number): Promise<Bed | undefined>;
  
  // Resources
  getResources(): Promise<Resource[]>;

  // Predictions
  getPredictions(): Promise<Prediction[]>;
  
  // Seeding
  seed(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getStats() {
    const [totalBedsRes] = await db.select({ count: count() }).from(beds);
    const [occupiedBedsRes] = await db.select({ count: count() }).from(beds).where(eq(beds.isOccupied, true));
    const [criticalPatientsRes] = await db.select({ count: count() }).from(patients).where(eq(patients.acuityLevel, 5));
    const [totalResourcesRes] = await db.select({ count: count() }).from(resources);

    const totalBeds = totalBedsRes.count;
    const occupiedBeds = occupiedBedsRes.count;
    const availableBeds = totalBeds - occupiedBeds;
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    return {
      totalBeds,
      occupiedBeds,
      availableBeds,
      occupancyRate,
      criticalPatients: criticalPatientsRes.count,
      totalResources: totalResourcesRes.count,
    };
  }

  async getDepartments(): Promise<Department[]> {
    return await db.select().from(departments);
  }

  async getPatients(): Promise<Patient[]> {
    return await db.select().from(patients).where(isNull(patients.dischargedDate));
  }

  async getPatient(id: number): Promise<Patient | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.id, id));
    return patient;
  }

  async createPatient(patient: InsertPatient): Promise<Patient> {
    const [newPatient] = await db.insert(patients).values(patient).returning();
    return newPatient;
  }

  async dischargePatient(id: number): Promise<Patient | undefined> {
    const [patient] = await db.update(patients)
      .set({ dischargedDate: new Date() })
      .where(eq(patients.id, id))
      .returning();
      
    // Also release any bed they might be in
    await db.update(beds)
        .set({ isOccupied: false, patientId: null })
        .where(eq(beds.patientId, id));

    return patient;
  }

  async getBeds(): Promise<Bed[]> {
    return await db.select().from(beds);
  }

  async assignBed(bedId: number, patientId: number): Promise<Bed | undefined> {
    const [bed] = await db.update(beds)
      .set({ isOccupied: true, patientId })
      .where(eq(beds.id, bedId))
      .returning();
    return bed;
  }

  async releaseBed(bedId: number): Promise<Bed | undefined> {
    const [bed] = await db.update(beds)
      .set({ isOccupied: false, patientId: null })
      .where(eq(beds.id, bedId))
      .returning();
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

    // Departments
    const depts = await db.insert(departments).values([
      { name: "Emergency Room", capacity: 20 },
      { name: "ICU", capacity: 10 },
      { name: "General Ward", capacity: 50 },
      { name: "Pediatrics", capacity: 15 },
    ]).returning();

    // Beds
    const bedsData: InsertBed[] = [];
    depts.forEach(dept => {
        for(let i=1; i<=dept.capacity; i++) {
            bedsData.push({
                bedNumber: `${dept.name.substring(0, 2).toUpperCase()}-${i.toString().padStart(3, '0')}`,
                departmentId: dept.id,
                isOccupied: false
            });
        }
    });
    // Shuffle and insert
    await db.insert(beds).values(bedsData);

    // Resources
    await db.insert(resources).values([
        { name: "Ventilator", type: "equipment", quantity: 15, departmentId: depts.find(d => d.name === "ICU")?.id },
        { name: "ECG Machine", type: "equipment", quantity: 8 },
        { name: "Defibrillator", type: "equipment", quantity: 10 },
        { name: "Nurses (Shift A)", type: "staff", quantity: 25 },
        { name: "Doctors (Shift A)", type: "staff", quantity: 12 },
        { name: "Wheelchairs", type: "equipment", quantity: 30 },
    ]);

    // Historical/Predictive Data
    const today = new Date();
    const predictionData: InsertPrediction[] = [];
    
    // Past 7 days
    for(let i=7; i>0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        predictionData.push({
            date: d.toISOString().split('T')[0],
            predictedAdmissions: Math.floor(Math.random() * 20) + 30,
            actualAdmissions: Math.floor(Math.random() * 20) + 30,
            occupancyRate: Math.floor(Math.random() * 20) + 60,
        });
    }
    // Next 7 days
    for(let i=0; i<7; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        predictionData.push({
            date: d.toISOString().split('T')[0],
            predictedAdmissions: Math.floor(Math.random() * 20) + 35, // Slightly higher trend
            actualAdmissions: null,
            occupancyRate: null
        });
    }
    await db.insert(predictions).values(predictionData);

    // Some initial patients
    await this.createPatient({ name: "John Doe", age: 45, gender: "Male", diagnosis: "Flu", acuityLevel: 2 });
    await this.createPatient({ name: "Jane Smith", age: 72, gender: "Female", diagnosis: "Cardiac Arrest", acuityLevel: 5 });
    await this.createPatient({ name: "Bob Johnson", age: 12, gender: "Male", diagnosis: "Broken Arm", acuityLevel: 3 });
  }
}

export const storage = new DatabaseStorage();
