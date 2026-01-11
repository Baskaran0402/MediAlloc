import { Layout } from "@/components/Layout";
import { useBeds, useAssignBed, useReleaseBed, usePatients } from "@/hooks/use-hospital";
import { cn } from "@/lib/utils";
import { BedDouble, CheckCircle2, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Beds() {
  const { data: beds, isLoading } = useBeds();
  const { data: patients } = usePatients();
  const assignBed = useAssignBed();
  const releaseBed = useReleaseBed();
  
  const [selectedBed, setSelectedBed] = useState<number | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<string>("");

  if (isLoading) return <Layout title="Bed Management">Loading...</Layout>;

  // Filter patients who don't have a bed yet? 
  // For simplicity, we just list all patients in the dropdown
  // Ideally, filter out those already admitted/assigned to a bed
  
  const handleAssign = async () => {
    if (selectedBed && selectedPatient) {
      await assignBed.mutateAsync({ bedId: selectedBed, patientId: parseInt(selectedPatient) });
      setSelectedBed(null);
      setSelectedPatient("");
    }
  };

  const handleRelease = async (bedId: number) => {
    if (confirm("Are you sure you want to release this bed?")) {
      await releaseBed.mutateAsync(bedId);
    }
  };

  return (
    <Layout title="Bed Management">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex gap-4 mb-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span>Available</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span>Occupied</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {beds?.map((bed) => (
            <div 
              key={bed.id}
              className={cn(
                "relative group p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer flex flex-col items-center justify-center gap-2 min-h-[120px]",
                bed.isOccupied 
                  ? "bg-red-50 border-red-200 hover:border-red-300 dark:bg-red-900/10 dark:border-red-900/30" 
                  : "bg-green-50 border-green-200 hover:border-green-300 hover:shadow-md dark:bg-green-900/10 dark:border-green-900/30"
              )}
              onClick={() => !bed.isOccupied && setSelectedBed(bed.id)}
            >
              <BedDouble className={cn(
                "h-8 w-8 mb-1",
                bed.isOccupied ? "text-red-500" : "text-green-500"
              )} />
              <div className="text-center">
                <p className="font-bold text-slate-900 dark:text-slate-100">{bed.bedNumber}</p>
                <p className="text-xs text-muted-foreground">
                  {bed.isOccupied ? "Occupied" : "Available"}
                </p>
              </div>

              {/* Quick Action Overlay for Occupied Beds */}
              {bed.isOccupied && (
                <div className="absolute inset-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl">
                  <Button 
                    variant="destructive" 
                    size="sm"
                    className="h-8 text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRelease(bed.id);
                    }}
                  >
                    Release Bed
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <Dialog open={!!selectedBed} onOpenChange={(open) => !open && setSelectedBed(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Patient to Bed</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Patient</label>
              <Select onValueChange={setSelectedPatient} value={selectedPatient}>
                <SelectTrigger>
                  <SelectValue placeholder="Search for patient..." />
                </SelectTrigger>
                <SelectContent>
                  {patients?.map(p => (
                    <SelectItem key={p.id} value={p.id.toString()}>
                      {p.name} (Acuity: {p.acuityLevel})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSelectedBed(null)}>Cancel</Button>
              <Button onClick={handleAssign} disabled={!selectedPatient || assignBed.isPending}>
                {assignBed.isPending ? "Assigning..." : "Confirm Assignment"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
