import { useState, useMemo } from "react";
import { Wrench, Search, Calendar, Plus, X, Trash2, CheckCircle } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api";
import type { Equipment as EquipmentType, Lab } from "@/types/domain";
import { toast } from "sonner";

const typeFilters = ["All", "3D Printer", "CNC", "Laser", "Press", "Testing", "Oven"];
const statusFilters = ["All", "healthy", "due", "critical"] as const;

const Equipment = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [showAdd, setShowAdd] = useState(false);
  const [serviceItem, setServiceItem] = useState<EquipmentType | null>(null);
  const [serviceDate, setServiceDate] = useState("");
  const [form, setForm] = useState({
    name: "", type: "3D Printer", manufacturer: "", model: "",
    lastService: "", serviceIntervalDays: "90", labId: "",
  });

  const { data: equipmentList = [], isLoading } = useQuery({
    queryKey: ["equipment"],
    queryFn: () => apiGet<EquipmentType[]>("/api/equipment"),
  });
  const { data: labs = [] } = useQuery({
    queryKey: ["labs"],
    queryFn: () => apiGet<Lab[]>("/api/labs"),
  });

  const addMutation = useMutation({
    mutationFn: (data: object) => apiPost("/api/equipment", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setShowAdd(false);
      setForm({ name: "", type: "3D Printer", manufacturer: "", model: "", lastService: "", serviceIntervalDays: "90", labId: "" });
      toast.success("Equipment added");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const serviceMutation = useMutation({
    mutationFn: ({ id, lastService }: { id: string; lastService: string }) =>
      apiPatch(`/api/equipment/${id}/service`, { lastService }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setServiceItem(null);
      setServiceDate("");
      toast.success("Service date updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/equipment/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["equipment"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Equipment deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    return equipmentList.filter((eq) => {
      const matchSearch =
        eq.name.toLowerCase().includes(search.toLowerCase()) ||
        eq.labName.toLowerCase().includes(search.toLowerCase()) ||
        eq.manufacturer.toLowerCase().includes(search.toLowerCase());
      const matchType = typeFilter === "All" || eq.type === typeFilter;
      const matchStatus = statusFilter === "All" || eq.status === statusFilter;
      return matchSearch && matchType && matchStatus;
    });
  }, [equipmentList, search, typeFilter, statusFilter]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.manufacturer || !form.model || !form.lastService || !form.labId) {
      toast.error("All fields are required");
      return;
    }
    addMutation.mutate({
      name: form.name, type: form.type, manufacturer: form.manufacturer,
      model: form.model, lastService: form.lastService,
      serviceIntervalDays: parseInt(form.serviceIntervalDays), labId: form.labId,
    });
  };

  const handleMarkServiced = (eq: EquipmentType) => {
    const today = new Date().toISOString().split("T")[0];
    serviceMutation.mutate({ id: eq.id, lastService: today });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Wrench className="h-6 w-6 text-primary" />
            Equipment Maintenance
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Track maintenance schedules and equipment health</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
          <Plus className="h-4 w-4" /> Add Equipment
        </button>
      </div>

      {/* Add Equipment Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl border border-border p-6 shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-card-foreground">Add Equipment</h2>
              <button onClick={() => setShowAdd(false)} className="p-1 hover:bg-muted rounded"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Equipment Name</label>
                  <input type="text" placeholder="e.g. FDM 3D Printer" value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Type</label>
                  <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30">
                    {["3D Printer", "CNC", "Laser", "Press", "Testing", "Oven"].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Manufacturer</label>
                  <input type="text" placeholder="e.g. Stratasys" value={form.manufacturer}
                    onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                    className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Model</label>
                  <input type="text" placeholder="e.g. F370" value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Last Service Date</label>
      
                  <input type="date" value={form.lastService}
                    onChange={(e) => setForm({ ...form, lastService: e.target.value })}
                    className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Service Interval (days)</label>
                  <input type="number" min="1" value={form.serviceIntervalDays}
                    onChange={(e) => setForm({ ...form, serviceIntervalDays: e.target.value })}
                    className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Lab</label>
                  <select value={form.labId} onChange={(e) => setForm({ ...form, labId: e.target.value })}
                    className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30">
                    <option value="">Select a lab...</option>
                    {labs.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)}
                  className="flex-1 px-4 py-2 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors">Cancel</button>
                <button type="submit" disabled={addMutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50">
                  {addMutation.isPending ? "Adding..." : "Add Equipment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Service Modal */}
      {serviceItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl border border-border p-6 shadow-xl w-full max-w-sm mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-card-foreground">Log Service</h2>
              <button onClick={() => setServiceItem(null)} className="p-1 hover:bg-muted rounded"><X className="h-4 w-4" /></button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">{serviceItem.name} — {serviceItem.labName}</p>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Service Date</label>
                <input type="date" value={serviceDate}
                  onChange={(e) => setServiceDate(e.target.value)}
                  max={new Date().toISOString().split("T")[0]}
                  className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setServiceItem(null)}
                  className="flex-1 px-4 py-2 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors">Cancel</button>
                <button onClick={() => serviceMutation.mutate({ id: serviceItem.id, lastService: serviceDate })}
                  disabled={!serviceDate || serviceMutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50">
                  {serviceMutation.isPending ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm bg-card border border-border rounded-lg px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input type="text" placeholder="Search equipment..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground" />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {typeFilters.map((t) => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                typeFilter === t ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}>{t}</button>
          ))}
        </div>
        <div className="flex gap-1.5">
          {statusFilters.map((sf) => (
            <button key={sf} onClick={() => setStatusFilter(sf)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                statusFilter === sf ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}>{sf}</button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground text-center py-12">Loading equipment...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.slice(0, 30).map((eq) => {
            const daysUntil = Math.ceil((new Date(eq.nextService).getTime() - Date.now()) / 86400000);
            return (
              <div key={eq.id} className="bg-card rounded-xl border border-border p-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-card-foreground truncate">{eq.name}</h3>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{eq.manufacturer} · {eq.model}</p>
                  </div>
                  <StatusBadge status={eq.status} />
                </div>
                <p className="text-xs text-muted-foreground mb-3">{eq.labName}</p>
                <div className="space-y-2 pt-3 border-t border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                      <Calendar className="h-3 w-3" /> Last Service
                    </span>
                    <span className="text-xs font-medium text-card-foreground">{new Date(eq.lastService).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                      <Calendar className="h-3 w-3" /> Next Service
                    </span>
                    <span className={`text-xs font-medium ${daysUntil < 0 ? "text-destructive" : daysUntil < 14 ? "text-warning" : "text-card-foreground"}`}>
                      {new Date(eq.nextService).toLocaleDateString()}
                      {daysUntil < 0 ? ` (${Math.abs(daysUntil)}d overdue)` : daysUntil < 14 ? ` (${daysUntil}d left)` : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">Interval</span>
                    <span className="text-xs text-card-foreground">Every {eq.serviceInterval} days</span>
                  </div>
                </div>
                <div className="flex gap-2 mt-3 pt-3 border-t border-border">
                  <button onClick={() => handleMarkServiced(eq)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-success/10 text-success rounded-lg text-xs font-medium hover:bg-success/20 transition-colors">
                    <
CheckCircle className="h-3.5 w-3.5" /> Mark Serviced Today
                  </button>
                  <button onClick={() => { setServiceItem(eq); setServiceDate(new Date().toISOString().split("T")[0]); }}
                    className="px-3 py-1.5 bg-muted text-muted-foreground rounded-lg text-xs font-medium hover:bg-muted/80 transition-colors">
                    Log Date
                  </button>
                  <button onClick={() => { if (confirm(`Delete "${eq.name}"?`)) deleteMutation.mutate(eq.id); }}
                    className="p-1.5 hover:bg-destructive/10 rounded text-destructive transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="text-xs text-muted-foreground">
        Showing {Math.min(filtered.length, 30)} of {filtered.length} equipment
      </div>
    </div>
  );
};

export default Equipment;
