// NEW FILE (v8) — "My Leads" tab (Section 10). Wired in Leads.jsx as before: 1 import + 1 Tab + 1 render line.
// Consultant: Assigned / Follow-up Due / Overdue, quick Log Call / Update Status / Schedule Follow-up / Mark Dead, lead age.
// Managers (configured by Admin) also get a "Team Exceptions" switch here — no extra sidebar tab.
import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, Button,
  CircularProgress, Alert, Stack, TextField, Select, FormControl, InputLabel, MenuItem, Checkbox,
  FormControlLabel, Dialog, DialogTitle, DialogContent, DialogActions, Accordion, AccordionSummary, AccordionDetails,
  ToggleButtonGroup, ToggleButton,
} from "@mui/material";
import {
  API, authHeader, jsonHeaders, GRID, cell, head, fmt, fmtD, todayIST, ymd, CHANNELS, OUTCOMES,
  NotificationsPanel, LeadBriefDialog, AttemptHistoryDialog,
} from "./CrmCommon";
import RecyclingQueueTab from "./RecyclingQueueTab";

const STATUS_CHOICES = ["Warm", "Cold", "Prospect", "HOLD", "Pending Agreement", "Closed"];
const DEAD_REASONS = [
  ["not_reachable", "Not Reachable"],
  ["no_response", "No Response / Follow-up Missed"],
  ["budget", "Budget / Not Now"],
  ["timing", "Timing"],
  ["not_interested", "Not Interested"],
  ["wrong_number", "Wrong Number / Invalid"],
  ["duplicate", "Duplicate"],
  ["not_eligible", "Not Eligible / Service Not Offered"],
  ["do_not_contact", "Do Not Contact / Opt-out"],
];
const DEAD_HINT = {
  not_reachable: "Needs the minimum attempts on distinct days, then a cooldown, before the system reassigns the lead.",
  no_response: "Needs the minimum attempts and cooldown. If the customer asked for a date, enter it — the lead waits until it passes.",
  budget: "The lead is held until the customer-confirmed date. The date is required.",
  timing: "The lead is held until the customer-confirmed date. The date is required.",
  not_interested: "The customer clearly refused — the contact is suppressed. No automated reassignment.",
  wrong_number: "Contact is suppressed and sent for data correction. No dialling or reassignment.",
  duplicate: "Enter the original lead ID. The duplicate is suppressed.",
  not_eligible: "A manager decides (disqualify or keep). No automatic reassignment.",
  do_not_contact: "Permanent suppression until documented re-consent.",
};
const OUTCOME_COLOR = { "Pending Automatic Validation": "info", "On Hold": "warning", Recycled: "success" };

const statusRowColor = (status) => {
  switch (status) {
    case "New": return "#E2F4F0";
    case "Warm": return "#f6d9a7";
    case "Cold": return "#E3EEFB";
    case "Prospect": return "#a9d6d1";
    case "HOLD": return "#e3a6a1";
    case "Pending Agreement": return "#E3EEFB";
    case "Closed": return "#e8f5e9";
    case "Dead": return "#d9d9d9";
    default: return "#ffffff";
  }
};

// ───────── Log call / Schedule follow-up dialog ─────────
export function LogDialog({ lead, preset, busy, onClose, onSubmit }) {
  const nowLocal = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  const [f, setF] = useState({ channel: preset.channel || "call", outcome: preset.outcome || "", attempt_time: nowLocal(), duration: "", call_ref: "", note: "", date: "", confirmed: false, reason: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const prev = ymd(lead.next_followup_date);
  const isReschedule = !!(prev && f.date && f.date !== prev);
  let problem = "";
  if (!f.outcome) problem = "Select the outcome";
  else if (f.outcome === "callback" && !f.date) problem = "Enter the next follow-up date";
  else if (isReschedule && f.reason.trim().length < 3) problem = "Reason for changing the follow-up is required";
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{preset.title || "Log contact attempt"} <Typography component="span" variant="body2" color="text.secondary">— {lead.lead_name}</Typography></DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Alert severity="info" sx={{ py: 0 }}>Source: <b>Self-reported</b> (no telephony integration). Editing a note, status or follow-up date is not counted as contact.</Alert>
          <Stack direction="row" spacing={2}>
            <FormControl size="small" fullWidth><InputLabel>Channel</InputLabel>
              <Select label="Channel" value={f.channel} onChange={set("channel")}>{CHANNELS.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}</Select>
            </FormControl>
            <FormControl size="small" fullWidth><InputLabel>Outcome</InputLabel>
              <Select label="Outcome" value={f.outcome} onChange={set("outcome")}>{OUTCOMES.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}</Select>
            </FormControl>
          </Stack>
          <TextField size="small" type="datetime-local" label="Attempt time" InputLabelProps={{ shrink: true }} value={f.attempt_time} onChange={set("attempt_time")} />
          <Stack direction="row" spacing={2}>
            <TextField size="small" type="number" label="Duration (seconds, optional)" value={f.duration} onChange={set("duration")} fullWidth />
            <TextField size="small" label="Call reference (optional)" value={f.call_ref} onChange={set("call_ref")} inputProps={{ maxLength: 60 }} fullWidth />
          </Stack>
          <TextField size="small" type="date" label={f.outcome === "callback" ? "Next follow-up date — required" : "Next follow-up date (optional)"}
            InputLabelProps={{ shrink: true }} value={f.date} onChange={set("date")} inputProps={{ min: todayIST() }} />
          {f.date && (
            <FormControlLabel control={<Checkbox checked={f.confirmed} onChange={(e) => setF({ ...f, confirmed: e.target.checked })} />}
              label="The customer confirmed this date (documented customer-approved follow-up)" />
          )}
          {prev && <Typography variant="caption" color="text.secondary">Current follow-up: {fmtD(prev)}. The original date and every change are kept.</Typography>}
          {isReschedule && <TextField size="small" label="Reason for changing the follow-up date — required" value={f.reason} onChange={set("reason")} inputProps={{ maxLength: 255 }} />}
          <TextField size="small" multiline minRows={2} label="Note (optional)" value={f.note} onChange={set("note")} inputProps={{ maxLength: 255 }} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} sx={{ textTransform: "none" }}>Cancel</Button>
        <Button variant="contained" disabled={!!problem || busy} sx={{ textTransform: "none" }}
          onClick={() => onSubmit(lead, {
            channel: f.channel, outcome: f.outcome, attempt_time: new Date(f.attempt_time).toISOString(),
            duration_seconds: f.duration === "" ? null : Number(f.duration), call_ref: f.call_ref || undefined,
            note: f.note || undefined, next_followup_date: f.date || undefined, customer_confirmed: !!f.date && f.confirmed,
            reschedule_reason: isReschedule ? f.reason.trim() : undefined,
          })}>{problem || "Save"}</Button>
      </DialogActions>
    </Dialog>
  );
}

// ───────── Update status (uses the EXISTING status API; Dead has its own form) ─────────
function StatusDialog({ lead, busy, onClose, onSubmit }) {
  const [status, setStatus] = useState("");
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Update status <Typography component="span" variant="body2" color="text.secondary">— {lead.lead_name}</Typography></DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>Current status: <b>{lead.status}</b>. To close a lead as Dead use <b>Mark Dead</b> (reason, notes and attempt summary are required).</Typography>
        <FormControl size="small" fullWidth><InputLabel>New status</InputLabel>
          <Select label="New status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_CHOICES.filter((s) => s !== lead.status).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </Select>
        </FormControl>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} sx={{ textTransform: "none" }}>Cancel</Button>
        <Button variant="contained" disabled={!status || busy} onClick={() => onSubmit(lead, status)} sx={{ textTransform: "none" }}>Update</Button>
      </DialogActions>
    </Dialog>
  );
}

// ───────── Dead form: reason + mandatory notes + attempt summary; shows the system outcome ─────────
function DeadFormDialog({ lead, onClose, onDone }) {
  const [pv, setPv] = useState(null);
  const [error, setError] = useState("");
  const [f, setF] = useState({ reason: "", outcome: "", notes: "", date: "", duplicateOf: "" });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => {
    let live = true;
    fetch(`${API}/recycle/${lead.id}/dead-preview`, { headers: authHeader() }).then((r) => r.json())
      .then((d) => { if (!live) return; if (d.success) setPv(d); else setError(d.message || "Failed to load"); })
      .catch(() => live && setError("Request failed"));
    return () => { live = false; };
  }, [lead.id]);

  const needsDate = ["budget", "timing"].includes(f.reason);
  const dateShown = needsDate || f.reason === "no_response";
  let problem = "";
  if (!f.reason) problem = "Select a reason";
  else if (f.outcome.trim().length < 2) problem = "Outcome is required";
  else if (f.notes.trim().length < 3) problem = "Notes are required";
  else if (needsDate && !f.date) problem = "Customer-confirmed date is required";
  else if (f.reason === "duplicate" && !f.duplicateOf) problem = "Enter the original lead ID";
  const few = pv && ["not_reachable", "no_response"].includes(f.reason) && pv.summary.min_attempts && pv.summary.distinct_days < pv.summary.min_attempts;

  const submit = async () => {
    setBusy(true); setError("");
    try {
      const r = await fetch(`${API}/recycle/${lead.id}/mark-dead`, {
        method: "POST", headers: jsonHeaders(),
        body: JSON.stringify({ reason: f.reason, outcome: f.outcome.trim(), notes: f.notes.trim(), date: f.date || undefined, duplicate_of: f.duplicateOf || undefined }),
      }).then((x) => x.json());
      if (!r.success) setError(r.message || "Not accepted"); else setResult(r);
    } catch { setError("Request failed"); }
    setBusy(false);
  };

  return (
    <Dialog open onClose={result ? onDone : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Mark Dead <Typography component="span" variant="body2" color="text.secondary">— {lead.lead_name}</Typography></DialogTitle>
      <DialogContent>
        {!pv && !error && <Box sx={{ p: 3, textAlign: "center" }}><CircularProgress size={26} /></Box>}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {result && (
          <Stack spacing={1.5} sx={{ mt: 1 }}>
            <Typography variant="subtitle2">System outcome</Typography>
            <Chip color={OUTCOME_COLOR[result.system_outcome] || "default"} label={result.system_outcome} sx={{ alignSelf: "flex-start", fontWeight: 700 }} />
            <Typography variant="body2">{result.detail}</Typography>
            <Typography variant="caption" color="text.secondary">
              Attempts recorded: {result.attempt_summary.attempts} on {result.attempt_summary.distinct_days} distinct day(s). The system validates attempts, cooldown and contact permission — you do not choose the next consultant.
            </Typography>
          </Stack>
        )}
        {pv && !result && (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Alert severity="info" sx={{ py: 0 }}>
              Attempt summary: <b>{pv.summary.attempts}</b> attempt(s) on <b>{pv.summary.distinct_days}</b> distinct day(s); last attempt <b>{fmt(pv.summary.last_attempt_at)}</b>.
              {pv.summary.min_attempts ? ` Minimum for Not Reachable / No Response: ${pv.summary.min_attempts} distinct day(s).` : ""}
            </Alert>
            <FormControl size="small" fullWidth><InputLabel>Reason</InputLabel>
              <Select label="Reason" value={f.reason} onChange={set("reason")}>{DEAD_REASONS.map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}</Select>
            </FormControl>
            {f.reason && <Typography variant="caption" color="text.secondary">{DEAD_HINT[f.reason]}</Typography>}
            {few && <Alert severity="warning" sx={{ py: 0 }}>Fewer attempts than required — the lead will go On Hold until enough attempts are logged.</Alert>}
            <TextField size="small" label="Outcome of the last contact (e.g. phone switched off, customer refused) — required"
              value={f.outcome} onChange={set("outcome")} inputProps={{ maxLength: 120 }} />
            <TextField size="small" multiline minRows={2} label="Notes — required" value={f.notes} onChange={set("notes")} inputProps={{ maxLength: 255 }} />
            {dateShown && (
              <TextField size="small" type="date" label={needsDate ? "Customer-confirmed next contact date — required" : "Date requested by the customer (optional)"}
                InputLabelProps={{ shrink: true }} value={f.date} onChange={set("date")} inputProps={{ min: todayIST() }} />
            )}
            {f.reason === "duplicate" && <TextField size="small" type="number" label="Original (canonical) lead ID — required" value={f.duplicateOf} onChange={set("duplicateOf")} />}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        {result ? <Button variant="contained" onClick={onDone} sx={{ textTransform: "none" }}>Done</Button> : (
          <>
            <Button onClick={onClose} sx={{ textTransform: "none" }}>Cancel</Button>
            <Button variant="contained" color="error" disabled={!pv || !!problem || busy} onClick={submit} sx={{ textTransform: "none" }}>{problem || "Submit"}</Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

function DeadSubmissions({ refreshKey }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    fetch(`${API}/recycle/dead-submissions`, { headers: authHeader() }).then((r) => r.json()).then((d) => d.success && setItems(d.items || [])).catch(() => {});
  }, [refreshKey]);
  if (!items.length) return null;
  return (
    <Accordion disableGutters variant="outlined" sx={{ mb: 2 }}>
      <AccordionSummary expandIcon="▾"><Typography variant="subtitle2">My Dead submissions and system outcome ({items.length})</Typography></AccordionSummary>
      <AccordionDetails>
        <TableContainer component={Paper} sx={{ border: GRID }}>
          <Table size="small" sx={{ borderCollapse: "collapse" }}>
            <TableHead><TableRow>{["Lead", "Submitted", "System outcome", "Detail"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}</TableRow></TableHead>
            <TableBody>{items.map((s) => (
              <TableRow key={s.lead_id}>
                <TableCell sx={{ ...cell, fontWeight: 600 }}>{s.lead_name}</TableCell>
                <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{fmt(s.submitted_at)}</TableCell>
                <TableCell sx={cell}><Chip size="small" color={OUTCOME_COLOR[s.system_outcome] || "default"} label={s.system_outcome} /></TableCell>
                <TableCell sx={cell}>{s.detail}</TableCell>
              </TableRow>))}</TableBody>
          </Table>
        </TableContainer>
      </AccordionDetails>
    </Accordion>
  );
}

// ───────── Tab ─────────
export default function MyLeadsTab() {
  const [me, setMe] = useState(null);
  const [mode, setMode] = useState("mine");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [dlg, setDlg] = useState(null);           // { type, lead, preset }
  const [histFor, setHistFor] = useState(null);
  const [briefFor, setBriefFor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deadKey, setDeadKey] = useState(0);

  useEffect(() => { fetch(`${API}/recycle/me`, { headers: authHeader() }).then((r) => r.json()).then((d) => d.success && setMe(d)).catch(() => {}); }, []);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const r = await fetch(`${API}/recycle/my-leads`, { headers: authHeader() }).then((x) => x.json());
      if (!r.success) throw new Error(r.message || "Failed to load your leads");
      setItems(r.items || []);
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const today = todayIST();
  const stateOf = (l) => (!l.followup_date ? "" : l.followup_date.slice(0, 10) < today ? "overdue" : l.followup_date.slice(0, 10) === today ? "due" : "");
  const counts = useMemo(() => ({
    all: items.length, due: items.filter((l) => stateOf(l) === "due").length, overdue: items.filter((l) => stateOf(l) === "overdue").length,
  }), [items, today]);   // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => {
    const s = search.trim().toLowerCase();
    return items.filter((l) => (filter === "all" || stateOf(l) === filter) && (!s || `${l.lead_name} ${l.contact_number}`.toLowerCase().includes(s)));
  }, [items, search, filter, today]);   // eslint-disable-line react-hooks/exhaustive-deps

  const submitAttempt = async (lead, body) => {
    setBusy(true);
    try {
      const r = await fetch(`${API}/recycle/${lead.id}/attempt`, { method: "POST", headers: jsonHeaders(), body: JSON.stringify(body) }).then((x) => x.json());
      if (!r.success) alert("❌ " + (r.message || "Failed")); else setDlg(null);
    } catch { alert("❌ Request failed"); }
    setBusy(false); load();
  };
  const submitStatus = async (lead, status) => {
    setBusy(true);
    try {
      const res = await fetch(`${API}/leads/${lead.id}/status`, { method: "PUT", headers: jsonHeaders(), body: JSON.stringify({ status }) });
      const r = await res.json().catch(() => ({}));
      if (!res.ok || r.success === false) alert("❌ " + (r.message || "Failed")); else setDlg(null);
    } catch { alert("❌ Request failed"); }
    setBusy(false); load();
  };

  const Chipf = ({ k, label }) => (
    <Chip clickable onClick={() => setFilter(k)} label={`${label} (${counts[k]})`}
      sx={{ fontWeight: 600, border: "1px solid #0b3471", bgcolor: filter === k ? "#0b3471" : "#fff", color: filter === k ? "#fff" : "#0b3471", "&:hover": { bgcolor: filter === k ? "#0b3471" : "#eef3fb" } }} />
  );
  const btn = { textTransform: "none", minWidth: 0 };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }} flexWrap="wrap" rowGap={1}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Typography variant="h6" fontWeight="bold">My Leads</Typography>
          {me && me.level === "manager" && (
            <ToggleButtonGroup size="small" exclusive value={mode} onChange={(_, v) => v && setMode(v)}>
              <ToggleButton value="mine" sx={{ textTransform: "none", px: 2 }}>My Leads</ToggleButton>
              <ToggleButton value="team" sx={{ textTransform: "none", px: 2 }}>Team Exceptions</ToggleButton>
            </ToggleButtonGroup>
          )}
        </Stack>
        {mode === "mine" && (
          <Stack direction="row" spacing={1}>
            <TextField size="small" placeholder="Search name / mobile" value={search} onChange={(e) => setSearch(e.target.value)} />
            <Button size="small" variant="outlined" onClick={load} sx={{ textTransform: "none" }}>Refresh</Button>
          </Stack>
        )}
      </Stack>

      {mode === "team" ? <RecyclingQueueTab canAct mode="manager" /> : (
        <>
          <NotificationsPanel />
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
            Record every genuine customer contact with its outcome — only logged attempts count as meaningful activity. Entries are self-reported and stored with your name and time (India time).
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" rowGap={1}>
            <Chipf k="all" label="Assigned" />
            <Chipf k="due" label="Follow-up Due" />
            <Chipf k="overdue" label="Overdue" />
          </Stack>
          <DeadSubmissions refreshKey={deadKey} />
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {loading ? <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box> : shown.length === 0 ? <Alert severity="info">No leads in this list.</Alert> : (
            <TableContainer component={Paper} sx={{ maxHeight: "66vh", border: GRID, borderRadius: 1 }}>
              <Table size="small" stickyHeader sx={{ borderCollapse: "collapse", minWidth: 1100, "& .MuiTableCell-root": { bgcolor: "transparent" } }}>
                <TableHead><TableRow>
                  {["#", "Lead", "Mobile", "Status", "Age (d)", "Attempts", "Last attempt", "Follow-up", "Action"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}
                </TableRow></TableHead>
                <TableBody>
                  {shown.map((l, i) => {
                    const st = stateOf(l);
                    return (
                      <TableRow key={l.id} hover sx={{ bgcolor: statusRowColor(l.status), "&:hover": { filter: "brightness(0.95)" } }}>
                        <TableCell sx={cell}>{i + 1}</TableCell>
                        <TableCell sx={{ ...cell, fontWeight: 600 }}>{l.lead_name}</TableCell>
                        <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{l.contact_number}</TableCell>
                        <TableCell sx={cell}>{l.status}</TableCell>
                        <TableCell sx={cell} align="center">{l.lead_age_days}</TableCell>
                        <TableCell sx={cell} align="center">{l.attempts}</TableCell>
                        <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{fmt(l.last_attempt_at)}</TableCell>
                        <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>
                          {l.followup_date ? <>{fmtD(l.followup_date)} {st === "overdue" && <Chip size="small" color="error" label="Overdue" />}{st === "due" && <Chip size="small" color="warning" label="Due today" />}
                            {l.customer_confirmed && <Chip size="small" color="success" variant="outlined" label="customer-confirmed" sx={{ ml: 0.5 }} />}</> : "-"}
                        </TableCell>
                        <TableCell sx={cell}>
                          <Stack direction="row" spacing={0.8} flexWrap="wrap" rowGap={0.8}>
                            <Button size="small" variant="contained" sx={btn} onClick={() => setDlg({ type: "log", lead: l, preset: { channel: "call", title: "Log call" } })}>Log call</Button>
                            <Button size="small" variant="outlined" sx={btn} onClick={() => setDlg({ type: "log", lead: l, preset: { channel: "call", outcome: "callback", title: "Schedule follow-up" } })}>Follow-up</Button>
                            <Button size="small" variant="outlined" sx={btn} onClick={() => setDlg({ type: "status", lead: l })}>Status</Button>
                            <Button size="small" variant="outlined" color="error" sx={btn} onClick={() => setDlg({ type: "dead", lead: l })}>Mark Dead</Button>
                            <Button size="small" variant="text" sx={btn} onClick={() => setBriefFor(l)}>Brief</Button>
                            <Button size="small" variant="text" sx={btn} onClick={() => setHistFor(l)}>History</Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
          {dlg?.type === "log" && <LogDialog lead={dlg.lead} preset={dlg.preset} busy={busy} onClose={() => setDlg(null)} onSubmit={submitAttempt} />}
          {dlg?.type === "status" && <StatusDialog lead={dlg.lead} busy={busy} onClose={() => setDlg(null)} onSubmit={submitStatus} />}
          {dlg?.type === "dead" && <DeadFormDialog lead={dlg.lead} onClose={() => setDlg(null)} onDone={() => { setDlg(null); setDeadKey((k) => k + 1); load(); }} />}
          {briefFor && <LeadBriefDialog leadId={briefFor.id} onClose={() => setBriefFor(null)} />}
          {histFor && <AttemptHistoryDialog leadId={histFor.id} leadName={histFor.lead_name} onClose={() => setHistFor(null)} />}
        </>
      )}
    </Box>
  );
}