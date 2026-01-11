import { z } from 'zod';
import { insertPatientSchema, departments, patients, beds, resources, predictions } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  stats: {
    get: {
      method: 'GET' as const,
      path: '/api/stats',
      responses: {
        200: z.object({
          totalBeds: z.number(),
          occupiedBeds: z.number(),
          availableBeds: z.number(),
          phantomBeds: z.number(),
          occupancyRate: z.number(),
          criticalPatients: z.number(),
          totalResources: z.number(),
          maintenanceAlerts: z.number(),
        }),
      },
    },
  },
  departments: {
    list: {
      method: 'GET' as const,
      path: '/api/departments',
      responses: {
        200: z.array(z.custom<typeof departments.$inferSelect>()),
      },
    },
  },
  patients: {
    list: {
      method: 'GET' as const,
      path: '/api/patients',
      responses: {
        200: z.array(z.custom<typeof patients.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/patients',
      input: insertPatientSchema,
      responses: {
        201: z.custom<typeof patients.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updatePriority: {
        method: 'PATCH' as const,
        path: '/api/patients/:id/priority',
        input: z.object({ score: z.number() }),
        responses: {
          200: z.custom<typeof patients.$inferSelect>(),
          404: errorSchemas.notFound,
        },
    },
    discharge: {
        method: 'POST' as const,
        path: '/api/patients/:id/discharge',
        responses: {
            200: z.custom<typeof patients.$inferSelect>(),
            404: errorSchemas.notFound,
        }
    }
  },
  beds: {
    list: {
      method: 'GET' as const,
      path: '/api/beds',
      responses: {
        200: z.array(z.custom<typeof beds.$inferSelect>()),
      },
    },
    assign: {
      method: 'PATCH' as const,
      path: '/api/beds/:id/assign',
      input: z.object({ patientId: z.number() }),
      responses: {
        200: z.custom<typeof beds.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    release: {
        method: 'PATCH' as const,
        path: '/api/beds/:id/release',
        responses: {
          200: z.custom<typeof beds.$inferSelect>(),
          404: errorSchemas.notFound,
        },
      },
  },
  resources: {
    list: {
      method: 'GET' as const,
      path: '/api/resources',
      responses: {
        200: z.array(z.custom<typeof resources.$inferSelect>()),
      },
    },
  },
  predictions: {
    list: {
        method: 'GET' as const,
        path: '/api/predictions',
        responses: {
            200: z.array(z.custom<typeof predictions.$inferSelect>()),
        }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
