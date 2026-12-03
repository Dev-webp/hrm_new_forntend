// NEW FILE — Section 13 UI: Release control (Off / Dry-run / Live, pilot team, dry-run preview, rollout checks).
// Put in: src/pages/RecyclingRelease.jsx
import { useState, useEffect, useCallback } from "react";
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, Button,
  CircularProgress, Alert, Stack, TextField, ToggleButtonGroup, ToggleButton, FormControlLabel, Checkbox,
} from "@mui/material";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });
const jsonHeaders = () => ({ "Content-Type": "application/json", ...authHeader() });

const GRID = "1px solid #d5dbe5";
const cell = { border: GRID, py: 1, px: 1.2, fontSize: 13, verticalAlign: "middle" };
const head = { border: "1px solid #0b3471", bgcolor: "#0b3471", color: "#fff", fontWeight: 700, fontSize: 12.5, py: 1.1, px: 1.2, whiteSpace: "nowrap" };
const MODE_LABEL = { off: "OFF (rollback switch)", dry_run: "DRY-RUN (assigns nothing)", live: "LIVE" };
const MODE_COLOR = { off: "error", dry_run: "warning", live: "success" };
const fmt = (v) => (v ? new Date(v).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" }) : "-");

function Preview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true); setError("");
    try {
      const d = await fetch(`${API}/recycle/release/preview`, { headers: authHeader() }).then((r) => r.json());
      if (!d.success) throw new Error(d.message || "Failed");
      setData(d);
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <Box>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="subtitle1" fontWeight="bold">Dry-run preview: which leads would recycle, to whom, and why</Typography>
        <Button size="small" variant="outlined" disabled={busy} onClick={load} sx={{ textTransform: "none" }}>{busy ? "Loading..." : data ? "Refresh preview" : "Load preview"}</Button>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
        Read-only. Shows the consultant the round-robin would pick right now (previous owner skipped, offline / in-meeting / not-eligible / full consultants skipped). Nothing is assigned.
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}
      {data && (
        <>
          <Typography variant="body2" sx={{ mb: 1 }}>
            {data.total_eligible} lead(s) eligible now{data.shown < data.total_eligible ? ` (showing first ${data.shown})` : ""}.
            {data.business_hours_enabled && !data.business_hours_now ? " Business hours are OFF right now, so a live run would wait until working hours." : ""}
          </Typography>
          {data.items.length === 0 ? <Alert severity="info">No lead is eligible for recycling right now.</Alert> : (
            <TableContainer component={Paper} sx={{ border: GRID, maxHeight: "50vh" }}>
              <Table size="small" stickyHeader sx={{ borderCollapse: "collapse", minWidth: 900 }}>
                <TableHead><TableRow>
                  {["Lead", "Team", "Service", "Cycle", "From", "To (next in round-robin)", "Why eligible", "Result"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}
                </TableRow></TableHead>
                <TableBody>
                  {data.items.map((x, i) => (
                    <TableRow key={x.lead_id} sx={{ bgcolor: i % 2 ? "#f7f9fc" : "#fff" }}>
                      <TableCell sx={{ ...cell, fontWeight: 600 }}>{x.lead_name}</TableCell>
                      <TableCell sx={cell}>{x.team}</TableCell>
                      <TableCell sx={cell}>{x.service}</TableCell>
                      <TableCell sx={cell} align="center">{x.cycle_no} → {x.cycle_no + 1}</TableCell>
                      <TableCell sx={cell}>{x.from_consultant}</TableCell>
                      <TableCell sx={{ ...cell, fontWeight: 600 }}>{x.to_consultant || "-"}</TableCell>
                      <TableCell sx={cell}>{x.why}</TableCell>
                      <TableCell sx={cell}>{x.result}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </>
      )}
    </Box>
  );
}

function Checks() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    fetch(`${API}/recycle/release/checks`, { headers: authHeader() }).then((r) => r.json())
      .then((d) => (d.success ? setData(d) : setError(d.message || "Failed")))
      .catch(() => setError("Request failed"));
  }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <Box>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="subtitle1" fontWeight="bold">Pilot monitoring (queue age, failures, assignment anomalies)</Typography>
        <Button size="small" variant="outlined" onClick={load} sx={{ textTransform: "none" }}>Refresh</Button>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      {!data && !error && <Box sx={{ p: 2, textAlign: "center" }}><CircularProgress size={24} /></Box>}
      {data && (
        <TableContainer component={Paper} sx={{ border: GRID }}>
          <Table size="small" sx={{ borderCollapse: "collapse" }}>
            <TableHead><TableRow>{["Check", "Value", "Status", "Note"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}</TableRow></TableHead>
            <TableBody>
              {data.checks.map((c) => (
                <TableRow key={c.label}>
                  <TableCell sx={cell}>{c.label}</TableCell>
                  <TableCell sx={{ ...cell, fontWeight: 700 }} align="center">{c.value}</TableCell>
                  <TableCell sx={cell} align="center">
                    {c.ok === null ? <Chip size="small" label="INFO" /> : c.ok ? <Chip size="small" color="success" label="OK" /> : <Chip size="small" color="error" label="CHECK" />}
                  </TableCell>
                  <TableCell sx={cell}>{c.hint}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}

export default function RecyclingRelease() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("dry_run");
  const [pilot, setPilot] = useState([]);
  const [allOk, setAllOk] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const d = await fetch(`${API}/recycle/release`, { headers: authHeader() }).then((r) => r.json());
      if (!d.success) throw new Error(d.message || "Failed to load");
      setData(d); setMode(d.mode); setPilot(d.pilot_departments || []); setAllOk(false); setNote("");
    } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box>;

  const canEdit = data.can_edit;
  const togglePilot = (id) => setPilot(pilot.includes(id) ? pilot.filter((x) => x !== id) : [...pilot, id]);
  const dirty = mode !== data.mode || JSON.stringify([...pilot].sort()) !== JSON.stringify([...(data.pilot_departments || [])].sort());
  const needAll = mode === "live" && pilot.length === 0;
  let problem = "";
  if (note.trim().length < 3) problem = "Reason is mandatory";
  else if (needAll && !allOk) problem = "Select a pilot team, or tick “all teams”";

  const save = async () => {
    if (mode === "live" && !window.confirm(`Switch recycling to LIVE ${pilot.length ? "for the selected pilot team(s)" : "for ALL teams"}? Leads will be reassigned automatically.`)) return;
    setBusy(true);
    try {
      const r = await fetch(`${API}/recycle/release`, {
        method: "PUT", headers: jsonHeaders(),
        body: JSON.stringify({ mode, pilot_departments: pilot, confirm_all: allOk, note: note.trim() }),
      }).then((x) => x.json());
      if (!r.success) alert("❌ " + (r.message || "Failed")); else load();
    } catch { alert("❌ Request failed"); }
    setBusy(false);
  };

  return (
    <Stack spacing={3}>
      <Box>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }} flexWrap="wrap" rowGap={1}>
          <Typography variant="h6" fontWeight="bold">Release control</Typography>
          <Chip color={MODE_COLOR[data.mode]} label={`Current: ${MODE_LABEL[data.mode]}`} sx={{ fontWeight: 700 }} />
          <Chip variant="outlined" label={data.pilot_departments.length ? `Pilot: ${data.pilot_departments.map((id) => data.departments.find((d) => d.id === id)?.name || id).join(", ")}` : "All teams"} />
          {data.updated_at && <Typography variant="caption" color="text.secondary">Last changed {fmt(data.updated_at)} by {data.updated_by_name || "-"}</Typography>}
        </Stack>
        {!data.configured && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            No release mode has been set yet, so the system is running in <b>Dry-run</b>: it evaluates leads but <b>assigns nothing</b>. Check the preview below with the Director, then switch to Live for one pilot team.
          </Alert>
        )}
        <Alert severity="info" sx={{ mb: 2 }}>
          <b>OFF</b> = rollback switch: stops all new recycling jobs. Nothing is deleted, no earlier assignment is reverted, and queue / history stay.<br />
          <b>DRY-RUN</b> = the scheduled job evaluates only. See “who would get what” in the preview.<br />
          <b>LIVE</b> = real automatic recycling, only for the pilot team(s) selected (none selected = all teams).
          Manual Admin “Recycle now” and consultant logging keep working in every mode.
        </Alert>

        <ToggleButtonGroup exclusive size="small" value={mode} disabled={!canEdit} onChange={(_, v) => v && setMode(v)} sx={{ mb: 2 }}>
          <ToggleButton value="off" sx={{ textTransform: "none", px: 2 }}>Off</ToggleButton>
          <ToggleButton value="dry_run" sx={{ textTransform: "none", px: 2 }}>Dry-run</ToggleButton>
          <ToggleButton value="live" sx={{ textTransform: "none", px: 2 }}>Live</ToggleButton>
        </ToggleButtonGroup>

        <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>Pilot team / service (Live applies only to these; none selected = all teams)</Typography>
        <Stack direction="row" flexWrap="wrap" sx={{ mb: 1 }}>
          {data.departments.map((d) => (
            <FormControlLabel key={d.id} label={d.name}
              control={<Checkbox size="small" disabled={!canEdit} checked={pilot.includes(d.id)} onChange={() => togglePilot(d.id)} />} />
          ))}
        </Stack>
        {needAll && canEdit && (
          <FormControlLabel sx={{ mb: 1 }} label="I confirm Live for ALL teams (not a pilot)"
            control={<Checkbox size="small" checked={allOk} onChange={(e) => setAllOk(e.target.checked)} />} />
        )}
        {canEdit ? (
          <Stack direction="row" spacing={2} alignItems="flex-start">
            <TextField size="small" multiline minRows={1} label="Reason — required (recorded with your name)" value={note}
              onChange={(e) => setNote(e.target.value)} inputProps={{ maxLength: 255 }} sx={{ minWidth: 380 }} />
            <Button variant="contained" disabled={!dirty || !!problem || busy} onClick={save} sx={{ textTransform: "none" }}>
              {busy ? "Saving..." : dirty ? (problem || "Save release mode") : "No change"}
            </Button>
          </Stack>
        ) : <Typography variant="caption" color="text.secondary">View only. Only the Admin can change the release mode.</Typography>}
      </Box>
      <Preview />
      <Checks />
    </Stack>
  );
}