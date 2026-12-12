// NEW FILE — Legacy Import panel: counts, Validate, Approve, Activate (preview first), exceptions, error report, audit.
// Put in: src/pages/RecyclingLegacy.jsx
import { useState, useEffect, useCallback } from "react";
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, Button,
  CircularProgress, Alert, Stack, TextField, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions, Select, FormControl, InputLabel,
} from "@mui/material";
import LegacyImportExtras from "./LegacyImportExtras";
const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });
const jsonHeaders = () => ({ "Content-Type": "application/json", ...authHeader() });
const GRID = "1px solid #d5dbe5";
const cell = { border: GRID, py: 1, px: 1.2, fontSize: 13, verticalAlign: "middle" };
const head = { border: "1px solid #0b3471", bgcolor: "#0b3471", color: "#fff", fontWeight: 700, fontSize: 12.5, py: 1.1, px: 1.2, whiteSpace: "nowrap" };
const fmt = (v) => (v ? new Date(v).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" }) : "-");
const fmtD = (v) => (v ? new Date(v).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" }) : "-");

const STATE = {
  imported_pending: ["Pending validation", "default"],
  reactivation_eligible: ["Reactivation eligible", "success"],
  active_retained: ["Active retained", "info"],
  exception: ["Exception", "error"],
  suppressed: ["Suppressed", "warning"],
  archived: ["Archived", "default"],
  activated: ["Activated (L1)", "primary"],
};
const FILTERS = ["all", "imported_pending", "reactivation_eligible", "active_retained", "exception", "suppressed", "archived", "activated"];

function ActionDialog({ dlg, departments, busy, onClose, onSubmit }) {
  const [note, setNote] = useState("");
  const [dept, setDept] = useState("");
  if (!dlg) return null;
  const titles = { archive: "Archive lead", retain: "Keep with current owner (never auto-assign)", make_eligible: "Make reactivation-eligible (manager decision)", set_department: "Set department / team" };
  const problem = note.trim().length < 3 ? "Reason is mandatory" : dlg.action === "set_department" && !dept ? "Select a department" : "";
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{titles[dlg.action]} <Typography component="span" variant="body2" color="text.secondary">— {dlg.lead.lead_name}</Typography></DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Typography variant="body2" color="text.secondary">Current: {dlg.lead.validation_reason || "-"}</Typography>
          {dlg.action === "set_department" && (
            <FormControl size="small" fullWidth><InputLabel>Department</InputLabel>
              <Select label="Department" value={dept} onChange={(e) => setDept(e.target.value)}>
                {departments.map((d) => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
              </Select>
            </FormControl>
          )}
          <TextField size="small" multiline minRows={2} label="Reason — required (recorded with your name)" value={note} onChange={(e) => setNote(e.target.value)} inputProps={{ maxLength: 255 }} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} sx={{ textTransform: "none" }}>Cancel</Button>
        <Button variant="contained" disabled={!!problem || busy} sx={{ textTransform: "none" }}
          onClick={() => onSubmit(dlg, { action: dlg.action, note: note.trim(), department_id: dept ? Number(dept) : undefined })}>{problem || "Confirm"}</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function RecyclingLegacy() {
  const [sum, setSum] = useState(null);
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [limit, setLimit] = useState("");
  const [note, setNote] = useState("");
  const [dlg, setDlg] = useState(null);
  const [quota, setQuota] = useState({ per_consultant_per_day: 5, per_run_limit: 50 });

  const load = useCallback(async () => {
    setError("");
    try {
      const qs = new URLSearchParams();
      if (filter !== "all") qs.set("state", filter);
      if (search.trim()) qs.set("q", search.trim());
      const [s, l] = await Promise.all([
        fetch(`${API}/recycle/legacy/summary`, { headers: authHeader() }).then((r) => r.json()),
        fetch(`${API}/recycle/legacy/leads?${qs}`, { headers: authHeader() }).then((r) => r.json()),
      ]);
      if (!s.success) throw new Error(s.message || "Failed to load");
      setSum(s); setQuota(s.settings); setRows(l.success ? l.items : []);
    } catch (e) { setError(e.message); }
  }, [filter, search]);
  useEffect(() => { load(); }, [load]);

  const post = async (path, body, okMsg) => {
    setBusy(true);
    try {
      const r = await fetch(`${API}/recycle/legacy/${path}`, { method: "POST", headers: jsonHeaders(), body: JSON.stringify(body) }).then((x) => x.json());
      if (!r.success) alert("❌ " + (r.message || "Failed")); else { if (okMsg) setResult({ title: okMsg, data: r }); setNote(""); }
      return r;
    } catch { alert("❌ Request failed"); return null; } finally { setBusy(false); load(); }
  };

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!sum) return <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box>;

  const can = sum.can_edit;
  const count = (s) => (sum.states.find((x) => x.state === s) || {}).n || 0;
  const batch = sum.batches[0];
  const downloadReport = () => {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [["Lead ID", "Name", "Mobile", "Old status", "Owner", "Service", "State", "Reason"].join(",")]
      .concat(rows.map((r) => [r.id, r.lead_name, r.contact_number, r.legacy_original_status || r.status, r.owner, r.service_type, r.migration_state, r.validation_reason].map(esc).join(",")));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `legacy-leads-${filter}.csv`; a.click();
  };
  const doRowAction = async (d, body) => { const r = await post(`lead/${d.lead.id}/action`, body); if (r && r.success) setDlg(null); };

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h6" fontWeight="bold" sx={{ mb: 1 }}>Legacy lead import</Typography>
        <Alert severity="info" sx={{ mb: 2 }}>
          Old CRM leads keep their old status as <b>history only</b>. They are never recycled just because they were Dead / Warm / Cold. Flow:
          <b> 1 Validate → 2 Approve (Director sign-off) → 3 Activate</b> (preview first). Activated leads go to the consultant as a new cycle (L1) with a fresh 30-minute SLA,
          using a separate legacy round-robin cursor and a daily quota per consultant. Only a new Dead event in L1 can start normal recycling.
        </Alert>
        <Stack direction="row" spacing={1} flexWrap="wrap" rowGap={1} sx={{ mb: 2 }}>
          {Object.keys(STATE).map((k) => <Chip key={k} color={STATE[k][1]} variant={count(k) ? "filled" : "outlined"} label={`${STATE[k][0]}: ${count(k)}`} />)}
          <Chip variant="outlined" label={`Fresh (not legacy): ${count("fresh")}`} />
        </Stack>

        {batch ? (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" rowGap={1} sx={{ mb: 1 }}>
              <Typography variant="subtitle1" fontWeight="bold">Batch {batch.batch_id}</Typography>
              <Chip size="small" color={batch.state === "approved" ? "success" : batch.state === "activated" ? "primary" : "default"} label={`State: ${batch.state}`} />
              {batch.approved_at && <Typography variant="caption" color="text.secondary">Approved {fmt(batch.approved_at)} by {batch.approved_by_name || "-"}</Typography>}
              <Typography variant="caption" color="text.secondary">Imported {fmtD(batch.imported_at)}</Typography>
            </Stack>
            {can ? (
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" rowGap={1}>
                  <Button variant="outlined" disabled={busy} sx={{ textTransform: "none" }}
                    onClick={() => post("validate", { batch_id: batch.batch_id }, "Validation finished")}>1 · Validate batch</Button>
                  <TextField size="small" label="Approval note (required)" value={note} onChange={(e) => setNote(e.target.value)} inputProps={{ maxLength: 255 }} sx={{ minWidth: 260 }} />
                  <Button variant="outlined" disabled={busy || batch.state !== "validated" || note.trim().length < 3} sx={{ textTransform: "none" }}
                    onClick={() => post("approve", { batch_id: batch.batch_id, note: note.trim() }, "Batch approved")}>2 · Approve batch</Button>
                </Stack>
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" rowGap={1}>
                  <TextField size="small" type="number" label={`How many now (max ${quota.per_run_limit})`} value={limit} onChange={(e) => setLimit(e.target.value)} sx={{ width: 190 }} />
                  <Button variant="outlined" disabled={busy || !["approved", "activated"].includes(batch.state)} sx={{ textTransform: "none" }}
                    onClick={() => post("activate", { batch_id: batch.batch_id, limit: limit || undefined, dry: true }, "Activation preview (nothing assigned)")}>3a · Preview activation</Button>
                  <Button variant="contained" disabled={busy || !["approved", "activated"].includes(batch.state)} sx={{ textTransform: "none" }}
                    onClick={() => { if (window.confirm(`Activate ${limit || "the next batch of"} legacy lead(s) now? They will be assigned to consultants.`)) post("activate", { batch_id: batch.batch_id, limit: limit || undefined, dry: false }, "Activation finished"); }}>3b · Activate now</Button>
                </Stack>
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" rowGap={1}>
                  <TextField size="small" type="number" label="Max legacy leads per consultant per day" value={quota.per_consultant_per_day}
                    onChange={(e) => setQuota({ ...quota, per_consultant_per_day: e.target.value })} sx={{ width: 260 }} />
                  <TextField size="small" type="number" label="Max per activation run" value={quota.per_run_limit}
                    onChange={(e) => setQuota({ ...quota, per_run_limit: e.target.value })} sx={{ width: 190 }} />
                  <Button size="small" variant="outlined" disabled={busy || note.trim().length < 3} sx={{ textTransform: "none" }}
                    onClick={() => post("settings", { ...quota, note: note.trim() }, "Quota saved")}>Save quota (uses the note above)</Button>
                </Stack>
              </Stack>
            ) : <Typography variant="caption" color="text.secondary">View only. Only the Admin can validate / approve / activate.</Typography>}
            {sum.release_mode === "off" && <Alert severity="warning" sx={{ mt: 1.5 }}>Recycling is switched OFF in the Release tab, so activation is blocked.</Alert>}
            {sum.today.length > 0 && <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>Activated today: {sum.today.map((t) => `${t.name} ${t.n}`).join(" · ")}</Typography>}
          </Paper>
        ) : <Alert severity="info">No legacy batch found.</Alert>}
      </Box>

      {result && (
        <Alert severity="success" onClose={() => setResult(null)}>
          <b>{result.title}.</b>{" "}
          {result.data.tally && Object.entries(result.data.tally).map(([k, v]) => `${(STATE[k] || [k])[0]}: ${v}`).join(" · ")}
          {result.data.considered !== undefined && `${result.data.dry ? "Would activate" : "Activated"}: ${result.data.dry ? result.data.items.filter((i) => i.to).length : result.data.activated} of ${result.data.considered}${result.data.no_consultant ? ` · no consultant: ${result.data.no_consultant}` : ""}${result.data.errors ? ` · errors: ${result.data.errors}` : ""}`}
          {result.data.items && result.data.items.length > 0 && (
            <TableContainer component={Paper} sx={{ border: GRID, maxHeight: 260, mt: 1 }}>
              <Table size="small" stickyHeader><TableHead><TableRow>{["Lead", "Team", "To", "Result"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}</TableRow></TableHead>
                <TableBody>{result.data.items.map((i) => (
                  <TableRow key={i.lead_id}><TableCell sx={cell}>{i.lead_name}</TableCell><TableCell sx={cell}>{i.team}</TableCell><TableCell sx={cell}>{i.to || "-"}</TableCell><TableCell sx={cell}>{i.result}</TableCell></TableRow>
                ))}</TableBody></Table>
            </TableContainer>
          )}
        </Alert>
      )}

      {sum.reasons.length > 0 && (
        <Box>
          <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1 }}>Validation summary (why each lead is where it is)</Typography>
          <TableContainer component={Paper} sx={{ border: GRID }}>
            <Table size="small" sx={{ borderCollapse: "collapse" }}>
              <TableHead><TableRow>{["State", "Reason", "Leads"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}</TableRow></TableHead>
              <TableBody>{sum.reasons.map((r, i) => (
                <TableRow key={i}><TableCell sx={cell}>{(STATE[r.state] || [r.state])[0]}</TableCell><TableCell sx={cell}>{r.reason}</TableCell><TableCell sx={{ ...cell, fontWeight: 700 }} align="center">{r.n}</TableCell></TableRow>
              ))}</TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      <Box>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={1} sx={{ mb: 1 }}>
          <Typography variant="subtitle1" fontWeight="bold">Legacy leads</Typography>
          {FILTERS.map((f) => (
            <Chip key={f} clickable size="small" label={f === "all" ? "All" : STATE[f][0]} onClick={() => setFilter(f)}
              sx={{ border: "1px solid #0b3471", bgcolor: filter === f ? "#0b3471" : "#fff", color: filter === f ? "#fff" : "#0b3471", "&:hover": { bgcolor: filter === f ? "#0b3471" : "#eef3fb" } }} />
          ))}
          <TextField size="small" placeholder="Search name / mobile" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Button size="small" variant="outlined" onClick={downloadReport} sx={{ textTransform: "none" }}>Download report (CSV)</Button>
        </Stack>
        <TableContainer component={Paper} sx={{ border: GRID, maxHeight: "55vh" }}>
          <Table size="small" stickyHeader sx={{ borderCollapse: "collapse", minWidth: 1100 }}>
            <TableHead><TableRow>
              {["Lead", "Mobile", "Old status (history)", "Original owner", "Current owner", "Service / team", "State", "Reason", "Batch", ...(can ? ["Action"] : [])].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>
              {rows.length === 0 && <TableRow><TableCell sx={cell} colSpan={10} align="center">No leads in this list.</TableCell></TableRow>}
              {rows.map((r, i) => {
                const s = STATE[r.migration_state] || [r.migration_state, "default"];
                const open = ["imported_pending", "exception", "reactivation_eligible", "active_retained"].includes(r.migration_state);
                return (
                  <TableRow key={r.id} hover sx={{ bgcolor: i % 2 ? "#f7f9fc" : "#fff" }}>
                    <TableCell sx={{ ...cell, fontWeight: 600 }}>{r.lead_name}</TableCell>
                    <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{r.contact_number}</TableCell>
                    <TableCell sx={cell}>{r.legacy_original_status || r.status}</TableCell>
                    <TableCell sx={cell}>{r.original_owner_name || "-"}</TableCell>
                    <TableCell sx={cell}>{r.owner || "-"}</TableCell>
                    <TableCell sx={cell}>{r.service_type || "—"}{r.team ? ` / ${r.team}` : ""}</TableCell>
                    <TableCell sx={cell}><Chip size="small" color={s[1]} label={s[0]} /></TableCell>
                    <TableCell sx={{ ...cell, minWidth: 220 }}>{r.validation_reason || "Not validated yet"}</TableCell>
                    <TableCell sx={cell}>{r.legacy_batch_id}</TableCell>
                    {can && (
                      <TableCell sx={cell}>
                        {open ? (
                          <Stack direction="row" spacing={0.5} flexWrap="wrap" rowGap={0.5}>
                            {!r.team && <Button size="small" variant="outlined" sx={{ textTransform: "none" }} onClick={() => setDlg({ action: "set_department", lead: r })}>Set team</Button>}
                            {r.migration_state !== "reactivation_eligible" && r.migration_state !== "suppressed" && <Button size="small" variant="outlined" sx={{ textTransform: "none" }} onClick={() => setDlg({ action: "make_eligible", lead: r })}>Make eligible</Button>}
                            {r.migration_state !== "active_retained" && <Button size="small" variant="outlined" sx={{ textTransform: "none" }} onClick={() => setDlg({ action: "retain", lead: r })}>Keep owner</Button>}
                            <Button size="small" variant="outlined" color="error" sx={{ textTransform: "none" }} onClick={() => setDlg({ action: "archive", lead: r })}>Archive</Button>
                          </Stack>
                        ) : "-"}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
          Audit history: open a lead’s Timeline in Exceptions &amp; Queue, or Reports. Every validate / approve / activate / manager decision is logged with your name.
        </Typography>
      </Box>
      <LegacyImportExtras canEdit={can} onImported={load} />
      <ActionDialog dlg={dlg} departments={sum.departments} busy={busy} onClose={() => setDlg(null)} onSubmit={doRowAction} />
    </Stack>
  );
}