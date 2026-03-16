import { useState, useMemo } from "react";
import { Building2, Search, MapPin, Plus, Trash2, X } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiDelete } from "@/lib/api";
import type { Lab } from "@/types/domain";
import { toast } from "sonner";

const Labs = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", city: "" });

  const { data: labs = [], isLoading } = useQuery({
    queryKey: ["labs"],
    queryFn: () => apiGet<Lab[]>("/api/labs"),
  });

  const addMutation = useMutation({
    mutationFn: (data: { code: string; name: string; city: string }) =>
      apiPost("/api/labs", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["labs"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setShowAdd(false);
      setForm({ code: "", name: "", city: "" });
      toast.success("Lab added successfully");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/labs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["labs"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Lab deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    return labs.filter((lab) => {
      const matchSearch =
        lab.name.toLowerCase().includes(search.toLowerCase()) ||
        lab.city.toLowerCase().includes(search.toLowerCase()) ||
        lab.code.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === "All" || lab.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [labs, search, statusFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim() || !form.city.trim()) {
      toast.error("All fields are required");
      return;
    }
    addMutation.mutate(form);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" />
            Lab Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Overview of all {labs.length} lab facilities
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" /> Add Lab
        </button>
      </div>

      {/* Add Lab Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl border border-border p-6 shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-card-foreground">Add New Lab</h2>
              <button onClick={() => setShowAdd(false)} className="p-1 hover:bg-muted rounded">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Lab Code</label>
                <input
                  type="text"
                  placeholder="e.g. LAB-MUM-01"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Lab Name</label>
                <input
                  type="text"
                  placeholder="e.g. Research Lab Mumbai"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">City</label>
                <input
                  type="text"
                  placeholder="e.g. Mumbai"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="mt-1 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 px-4 py-2 border border-border rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addMutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {addMutation.isPending ? "Adding..." : "Add Lab"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm bg-card border border-border rounded-lg px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search labs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <div className="flex gap-1.5">
          {["All", "operational", "warning", "critical"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${
                statusFilter === s
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground text-center py-12">Loading labs...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((lab) => (
            <div
              key={lab.id}
              className="bg-card rounded-xl border border-border p-4 shadow-sm hover:shadow-md transition-shadow group"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-mono text-muted-foreground">{lab.code}</p>
                  <h3 className="text-sm font-semibold text-card-foreground mt-0.5 truncate">{lab.name}</h3>
                </div>
                <div className="flex items-center gap-1 ml-2">
                  <StatusBadge status={lab.status} />
                  <button
                    onClick={() => {
                      if (confirm(`Delete "${lab.name}"? This will also delete all inventory and equipment in this lab.`)) {
                        deleteMutation.mutate(lab.id);
                      }
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded text-destructive transition-all"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mb-3">
                <MapPin className="h-3 w-3" /> {lab.city}
              </p>
              <div className="flex gap-3 pt-3 border-t border-border">
                {lab.inventoryAlerts > 0 && (
                  <span className="text-[11px] font-medium text-warning">
                    {lab.inventoryAlerts} stock alert{lab.inventoryAlerts > 1 ? "s" : ""}
                  </span>
                )}
                {lab.equipmentAlerts > 0 && (
                  <span className="text-[11px] font-medium text-destructive">
                    {lab.equipmentAlerts} equip. alert{lab.equipmentAlerts > 1 ? "s" : ""}
                  </span>
                )}
                {lab.inventoryAlerts === 0 && lab.equipmentAlerts === 0 && (
                  <span className="text-[11px] text-muted-foreground">No active alerts</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground text-sm">
          No labs found. Try adjusting your filters or add a new lab.
        </div>
      )}
    </div>
  );
};

export default Labs;
