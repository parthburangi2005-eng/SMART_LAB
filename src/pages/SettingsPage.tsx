import { Settings, Database, RefreshCw } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import type { DashboardStats } from "@/types/domain";
import { toast } from "sonner";
import { useState } from "react";

const SettingsPage = () => {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["dashboard", "settings"],
    queryFn: () => apiGet<DashboardStats>("/api/dashboard"),
  });
  const [toggles, setToggles] = useState({
    lowStock: true,
    maintenance: true,
    critical: true,
    daily: false,
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries();
    toast.success("Data refreshed");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Settings className="h-6 w-6 text-primary" />
          Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">System configuration and preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-card-foreground mb-4">Alert Preferences</h2>
          <div className="space-y-4">
            {[
              { key: "lowStock" as const, label: "Low stock alerts" },
              { key: "maintenance" as const, label: "Equipment maintenance reminders" },
              { key: "critical" as const, label: "Critical status notifications" },
              { key: "daily" as const, label: "Daily summary reports" },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center justify-between cursor-pointer">
                <span className="text-sm text-card-foreground">{label}</span>
                <button
                  onClick={() => {
                    setToggles(prev => ({ ...prev, [key]: !prev[key] }));
                    toast.success(`${label} ${!toggles[key] ? "enabled" : "disabled"}`);
                  }}
                  className={`h-5 w-9 rounded-full relative transition-colors ${toggles[key] ? "bg-primary" : "bg-muted"}`}
                >
                  <div className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${toggles[key] ? "translate-x-4" : "translate-x-0.5"}`} />
                </button>
              </label>
            ))}
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-card-foreground mb-4">System Information</h2>
          <div className="space-y-3">
            {[
              ["Platform Version", "2.4.1"],
              ["Total Labs", String(data?.totalLabs ?? 0)],
              ["Total Inventory Items", String(data?.totalInventoryItems ?? 0)],
              ["Total Equipment", String(data?.totalEquipment ?? 0)],
              ["Connected Sensors", String((data?.totalInventoryItems ?? 0) + (data?.totalEquipment ?? 0))],
              ["Last Sync", "Just now"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="text-sm font-medium text-card-foreground">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-card-foreground mb-4">Data Management</h2>
          <div className="space-y-3">
            <button
              onClick={handleRefresh}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <RefreshCw className="h-4 w-4" /> Refresh All Data
            </button>
            <a
              href="http://localhost:5001"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-muted text-foreground rounded-lg text-sm font-medium hover:bg-muted/80 transition-colors"
            >
              <Database className="h-4 w-4" /> Open Database Viewer
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
