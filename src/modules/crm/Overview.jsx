// NEW FILE — Overview tab: KPI cards + priority actions, then the existing Team Monitor as "Team performance".
import { useEffect, useState } from "react";
import { Box, Typography, Alert, CircularProgress, Table, TableBody, TableCell, TableHead, TableRow, Link } from "@mui/material";
import TeamMonitorTab from "./TeamMonitorTab";
import { KpiCard, UI } from "./ui";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL ||
  (["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? "http://localhost:5000/api"
    : "https://invoice.vjcoverseas.com/api");
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });
const get = (path) => fetch(`${API}${path}`, { headers: authHeader() }).then((r) => r.json());

export default function Overview({ onGoAll, onGoControl, onGoPending }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    Promise.allSettled([
      get("/leads/team-monitor?range=all"),
      get("/leads/team-monitor?range=today"),
      get("/recycle/control?days=30"),
    ]).then(([all, today, control]) => {
      if (!live) return;
      const ok = (r) => (r.status === "fulfilled" && r.value?.success ? r.value : null);
      if (!ok(all) && !ok(control)) { setError("Could not load the overview numbers."); return; }
      setD({
        total: ok(all)?.overall?.total ?? ok(all)?.summary?.received,
        newToday: ok(today)?.summary?.received,
        unassigned: ok(all)?.overall?.total - ok(all)?.overall?.assigned || ok(all)?.summary?.pending_assignment,
        online: ok(all)?.summary?.agents_online,
        agents: ok(all)?.summary?.agents_total,
        cards: ok(control)?.cards || null,
      });
    });
    return () => { live = false; };
  }, []);

  const c = d?.cards;
  const actions = [
    ["Overdue follow-ups", c?.overdue, "Open in Lead Control", onGoControl],
    ["Stagnant warm / cold", c?.stagnant, "Review", onGoControl],
    ["Recycling pending", c?.auto_recycle_pending, "Open queue", onGoControl],
    ["Exceptions", c?.exceptions, "Review reason", onGoControl],
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
      {error && <Alert severity="error">{error}</Alert>}
      {!d && !error && <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box>}
      {d && (
        <>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 1.5 }}>
            <KpiCard label="Total leads" value={d.total} note="All time" onClick={onGoAll} />
            <KpiCard label="New today" value={d.newToday} note="Today" onClick={onGoAll} />
            <KpiCard label="Overdue" value={c?.overdue} note="Last 30 days (Lead Control)" onClick={onGoControl} />
            <KpiCard label="Recycle pending" value={c?.auto_recycle_pending} note="Eligible, awaiting reassignment" onClick={onGoControl} />
          </Box>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 1.5 }}>
            <KpiCard label="Agents online" value={d.agents != null ? `${d.online ?? 0} / ${d.agents}` : "—"} />
            <KpiCard label="Unassigned leads" value={d.unassigned} onClick={onGoPending} />
            <KpiCard label="Active leads" value={c?.active} note="With a consultant (Lead Control)" />
          </Box>
          <Box sx={{ bgcolor: "#fff", border: `1px solid ${UI.border}`, borderRadius: "10px", overflowX: "auto" }}>
            <Typography fontWeight={700} sx={{ p: 2 }}>Priority actions</Typography>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: "#EDF2F7" }}>
                  <TableCell sx={{ fontWeight: 700 }}>Priority action</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Count</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {actions.map(([label, n, cta, go]) => (
                  <TableRow key={label}>
                    <TableCell>{label}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{n ?? "—"}</TableCell>
                    <TableCell><Link component="button" onClick={go} sx={{ color: UI.blue }}>{cta}</Link></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
          <Alert severity="info">
            Different cards use different time scopes (labelled on each card). Total leads is all time; Overdue and the recycling counts use the last 30 days.
          </Alert>
        </>
      )}
      <Typography variant="h6" fontWeight={700} sx={{ mt: 1 }}>Team performance</Typography>
      <TeamMonitorTab onGoPending={onGoPending} onGoView={onGoAll} />
    </Box>
  );
}
