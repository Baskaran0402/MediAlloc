import { Layout } from "@/components/Layout";
import { useResources } from "@/hooks/use-hospital";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Package, Stethoscope, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Resources() {
  const { data: resources, isLoading } = useResources();

  const getTypeIcon = (type: string) => {
    switch(type) {
      case 'staff': return <Users className="h-4 w-4 text-purple-500" />;
      case 'medication': return <Package className="h-4 w-4 text-blue-500" />;
      default: return <Stethoscope className="h-4 w-4 text-green-500" />;
    }
  };

  return (
    <Layout title="Hospital Resources">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {['Equipment', 'Staff', 'Medication'].map((type) => (
          <div key={type} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground font-medium">{type}</p>
              <h3 className="text-2xl font-bold font-display mt-1">
                {resources?.filter(r => r.type === type.toLowerCase()).reduce((acc, curr) => acc + curr.quantity, 0) || 0}
              </h3>
            </div>
            <div className="h-10 w-10 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
              {getTypeIcon(type.toLowerCase())}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[300px]">Resource Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead className="text-right">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={4} className="text-center py-8">Loading resources...</TableCell></TableRow>
            ) : (
              resources?.map((resource) => (
                <TableRow key={resource.id}>
                  <TableCell className="font-medium">{resource.name}</TableCell>
                  <TableCell className="capitalize flex items-center gap-2">
                    {getTypeIcon(resource.type)}
                    {resource.type}
                  </TableCell>
                  <TableCell>{resource.quantity} units</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className={
                      resource.quantity > 10 
                        ? "bg-green-50 text-green-700 border-green-200" 
                        : "bg-red-50 text-red-700 border-red-200"
                    }>
                      {resource.quantity > 10 ? "In Stock" : "Low Stock"}
                    </Badge>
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
