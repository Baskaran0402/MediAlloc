import { Layout } from "@/components/Layout";
import { StatsCard } from "@/components/StatsCard";
import { useStats, usePredictions } from "@/hooks/use-hospital";
import { Bed, Users, Activity, TrendingUp, AlertTriangle, Stethoscope } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: stats, isLoading: statsLoading } = useStats();
  const { data: predictions, isLoading: predLoading } = usePredictions();

  if (statsLoading || predLoading) {
    return (
      <Layout title="Dashboard">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
        <Skeleton className="h-[400px] w-full rounded-2xl mt-8" />
      </Layout>
    );
  }

  return (
    <Layout title="Dashboard">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <StatsCard
          title="Occupancy Rate"
          value={`${stats?.occupancyRate || 0}%`}
          description="Total hospital capacity"
          icon={<Activity className="h-6 w-6" />}
          trend={{ value: 2.5, label: "vs last week", positive: false }}
          className="border-l-4 border-l-blue-500"
        />
        <StatsCard
          title="Available Beds"
          value={stats?.availableBeds || 0}
          description={`${stats?.occupiedBeds} currently occupied`}
          icon={<Bed className="h-6 w-6" />}
          className="border-l-4 border-l-green-500"
        />
        <StatsCard
          title="Critical Patients"
          value={stats?.criticalPatients || 0}
          description="Acuity Level 4 & 5"
          icon={<AlertTriangle className="h-6 w-6" />}
          className="border-l-4 border-l-red-500"
        />
        <StatsCard
          title="Predicted Admissions"
          value={24} 
          description="Forecast for next 24h"
          icon={<TrendingUp className="h-6 w-6" />}
          className="border-l-4 border-l-purple-500"
        />
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-4">
        
        {/* Prediction Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-display font-bold">Admission Trends & Forecast</h3>
              <p className="text-sm text-muted-foreground">Actual vs Predicted patient admissions over time</p>
            </div>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={predictions || []} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="#94a3b8" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, {weekday: 'short'})}
                />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    borderRadius: '12px', 
                    border: '1px solid #e2e8f0', 
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' 
                  }}
                />
                <Legend iconType="circle" />
                <Line 
                  type="monotone" 
                  dataKey="actualAdmissions" 
                  name="Actual Admissions" 
                  stroke="#0ea5e9" 
                  strokeWidth={3} 
                  dot={{ r: 4, strokeWidth: 2 }} 
                  activeDot={{ r: 6 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="predictedAdmissions" 
                  name="AI Prediction" 
                  stroke="#8b5cf6" 
                  strokeWidth={3} 
                  strokeDasharray="5 5" 
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Actions / Status Panel */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-6 text-white shadow-lg shadow-primary/20">
            <h3 className="text-xl font-display font-bold mb-2">System Status</h3>
            <p className="text-primary-foreground/90 text-sm mb-6">
              Hospital is operating at normal capacity. Resource allocation is optimal.
            </p>
            <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl backdrop-blur-sm border border-white/20">
              <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-sm font-medium">All Systems Operational</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-display font-bold mb-4">Department Load</h3>
            <div className="space-y-4">
              {[
                { name: "Emergency", load: 85, color: "bg-red-500" },
                { name: "ICU", load: 60, color: "bg-orange-500" },
                { name: "General Ward", load: 45, color: "bg-blue-500" },
                { name: "Pediatrics", load: 30, color: "bg-green-500" },
              ].map((dept) => (
                <div key={dept.name}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{dept.name}</span>
                    <span className="text-muted-foreground">{dept.load}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${dept.color}`} 
                      style={{ width: `${dept.load}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
