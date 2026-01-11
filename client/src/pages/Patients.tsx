import { Layout } from "@/components/Layout";
import { PatientAdmissionModal } from "@/components/PatientAdmissionModal";
import { usePatients, useDischargePatient } from "@/hooks/use-hospital";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LogOut, User } from "lucide-react";
import { format } from "date-fns";

export default function Patients() {
  const { data: patients, isLoading } = usePatients();
  const dischargePatient = useDischargePatient();

  const getAcuityColor = (level: number) => {
    switch(level) {
      case 5: return "bg-red-100 text-red-700 border-red-200";
      case 4: return "bg-orange-100 text-orange-700 border-orange-200";
      case 3: return "bg-yellow-100 text-yellow-700 border-yellow-200";
      default: return "bg-green-100 text-green-700 border-green-200";
    }
  };

  const handleDischarge = async (id: number) => {
    if (confirm("Discharge this patient?")) {
      await dischargePatient.mutateAsync(id);
    }
  };

  return (
    <Layout 
      title="Patient Management" 
      actions={<PatientAdmissionModal />}
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-slate-800/50">
            <TableRow>
              <TableHead className="w-[250px] font-semibold">Patient Name</TableHead>
              <TableHead className="font-semibold">Age/Gender</TableHead>
              <TableHead className="font-semibold">Diagnosis</TableHead>
              <TableHead className="font-semibold">Acuity Level</TableHead>
              <TableHead className="font-semibold">Admission Date</TableHead>
              <TableHead className="font-semibold text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading patients...</TableCell>
              </TableRow>
            ) : patients?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No active patients found</TableCell>
              </TableRow>
            ) : (
              patients?.filter(p => !p.dischargedDate).map((patient) => (
                <TableRow key={patient.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-full">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                      <span className="font-medium">{patient.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {patient.age} / {patient.gender}
                  </TableCell>
                  <TableCell>{patient.diagnosis}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={getAcuityColor(patient.acuityLevel)}>
                      Level {patient.acuityLevel}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {patient.admissionDate ? format(new Date(patient.admissionDate), "MMM dd, yyyy HH:mm") : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => handleDischarge(patient.id)}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Discharge
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}
