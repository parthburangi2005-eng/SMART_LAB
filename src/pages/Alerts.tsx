import { Bell, CheckCircle2, Trash2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPatch, apiDelete } from "@/lib/api";
import type { Alert } from "@/types/domain";
import { toast } from "sonner";

const Alerts = () => {
  const queryClient = useQueryClient();
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["alerts"],
    queryFn: () => apiGet<Alert[]>("/api/alerts"),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => apiPatch(`/api/alerts/${id}/read`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["alerts"] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => apiPatch("/api/alerts/read-all", {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      toast.success("All alerts marked as read");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/alerts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Alert dismissed");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Bell className="h-6 w-6 text-primary" />
            Alerts Center
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {items.filter((a) => !a.read).length} unread alerts
          </p>
        </div>
        <button
          onClick={() => markAllReadMutation.mutate()}
          disabled={markAllReadMutation.isPending}
          className="text-xs font-medium text-primary hover:underline flex items-center gap-1 disabled:opacity-50"
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> Mark all read
        </button>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground text-center py-12">Loading alerts...</div>
      ) : items.length === 0 ? (
        <div className="text-sm text-muted-foreground text-center py-12">No alerts — all clear!</div>
      ) : (
        <div className="space-y-2">
          {items.map((alert) => (
            <div
              key={alert.id}
              className={`flex items-start gap-4 p-4 rounded-xl border transition-all ${
                !alert.read ? "bg-card border-border shadow-sm" : "bg-transparent border-transparent opacity-70"
              }`}
            >
              <div
                className={`mt-1 h-2.5 w-2.5 rounded-full shrink-0 cursor-pointer ${
                  alert.severity === "critical" ? "bg-destructive animate-pulse-slow" : "bg-warning"
                }`}
                onClick={() => !alert.read && markReadMutation.mutate(alert.id)}
              />
              <div className="flex-1 cursor-pointer" onClick={() => !alert.read && markReadMutation.mutate(alert.id)}>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                    alert.type === "inventory" ? "text-primary" : "text-accent"
                  }`}>{alert.type}</span>
                  <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                    alert.severity === "critical" ? "text-destructive" : "text-warning"
                  }`}>{alert.severity}</span>
                </div>
                <p className="text-sm text-card-foreground">{alert.message}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[11px] text-muted-foreground">{alert.labName}</span>
                  <span className="text-[11px] text-muted-foreground">·</span>
                  <span className="text-[11px] text-muted-foreground">{new Date(alert.timestamp).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!alert.read && <div className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                <button
                  onClick={() => deleteMutation.mutate(alert.id)}
                  className="p-1.5 hover:bg-destructive/10 rounded text-destructive transition-colors opacity-0 group-hover:opacity-100"
                  title="Dismiss alert"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Alerts;
