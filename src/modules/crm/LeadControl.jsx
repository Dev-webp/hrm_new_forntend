// NEW FILE (v8) — Lead Control tab: Control cards, Exceptions & Queue, Reports, Rules, Analytics, Health (already wired into Leads.jsx)
import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, Button, CircularProgress, Alert, Stack, Checkbox, TextField,
  Select, FormControl, InputLabel, MenuItem, ToggleButtonGroup, ToggleButton,
  Dialog, DialogTitle, DialogContent, DialogActions, Switch, FormControlLabel,
} from "@mui/material";

import { AttemptHistoryDialog, NotificationsPanel, downloadCsv } from "./CrmCommon";
import RecyclingUAT from "./RecyclingUAT";
import RecyclingRelease from "./RecyclingRelease";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });
const jsonHeaders = () => ({ "Content-Type": "application/json", ...authHeader() });

const STATE_STYLE = {
  eligible:  { bg: "#e6f4ea", fg: "#1b6e35", border: "#9fd3ae", label: "ELIGIBLE" },
  hold:      { bg: "#fff4e0", fg: "#9a5b00", border: "#f2c880", label: "HOLD" },
  cooling:   { bg: "#e8f0fe", fg: "#1a4fa3", border: "#a9c3f2", label: "COOLING" },
  exception: { bg: "#fdecea", fg: "#b3261e", border: "#f3a9a3", label: "EXCEPTION" },
  reminder:  { bg: "#f3e8fd", fg: "#6a1b9a", border: "#d3b0ee", label: "REMINDER" },
};
const STATUS_STYLE = {
  Warm: { bg: "#f6d9a7", fg: "#6b4300" },
  Cold: { bg: "#dbeafe", fg: "#1e3a8a" },
  Dead: { bg: "#d9d9d9", fg: "#333333" },
};
const OWNER_STYLE = {
  "Auto-Recycle Pending": "#1b6e35",
  "Manual Exception Review": "#b3261e",
  "Cooling Period": "#1a4fa3",
  "Recycled/Reassigned": "#6a1b9a",
  Closed: "#555555",
  Assigned: "#0b3471",
};
const SUPPRESS_REASONS = [
  ["converted", "Converted"],
  ["disqualified", "Disqualified"],
  ["do_not_contact", "Do Not Contact"],
  ["invalid_contact", "Invalid Contact"],
  ["duplicate", "Duplicate"],
  ["legal_consent", "Legal / Consent Restriction"],
];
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
  not_reachable: "Eligible only after the minimum attempts on distinct days + cooldown.",
  no_response: "Eligible after minimum attempts + cooldown. If the client asked for a date, enter it — it waits until it passes.",
  budget: "Held until the customer-confirmed future date. Date is required.",
  timing: "Held until the customer-confirmed future date. Date is required.",
  not_interested: "Customer clearly refused — suppressed automatically (Admin can switch this rule off). Never auto-recycled.",
  wrong_number: "Suppressed immediately and flagged for data correction. No dial / recycle.",
  duplicate: "Suppressed and linked to the original (canonical) lead.",
  not_eligible: "Goes to Exception — disqualify or manager decision. No blind recycle.",
  do_not_contact: "Permanent suppression until documented re-consent / authorized correction.",
};

const GRID = "1px solid #d5dbe5";
const cell = { border: GRID, py: 1, px: 1.2, fontSize: 13, verticalAlign: "middle" };
const head = {
  border: "1px solid #0b3471", bgcolor: "#0b3471", color: "#fff", fontWeight: 700,
  fontSize: 12.5, py: 1.1, px: 1.2, whiteSpace: "nowrap",
};
const fmtDate = (v) => (v ? new Date(v).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" }) : "-");

// ───────────────────────── Rules (trigger matrix) ─────────────────────────
export function RulesPanel({ canEdit }) {
  const [data, setData] = useState(null);
  const [scope, setScope] = useState("global");
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetch(`${API}/recycle/rules`, { headers: authHeader() }).then((x) => x.json());
      if (!r.success) throw new Error(r.message || "Failed to load rules");
      setData(r);
      setEdits({});
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const depId = scope === "global" ? null : Number(scope);
  const find = (dep, key) => data?.rules.find((x) => (x.department_id || null) === dep && x.trigger_key === key);
  const effective = (key) => {
    const tdef = data.triggers.find((x) => x.key === key) || {};
    const own = depId && !tdef.globalOnly ? find(depId, key) : null;
    const glob = find(null, key);
    const src = own || glob || data.defaults[key];
    return { enabled: src.enabled, value: src.value, overridden: depId && !tdef.globalOnly ? !!own : !!glob };
  };

  const save = async (key) => {
    const cur = effective(key);
    const e = edits[key] || {};
    setSaving(key);
    try {
      const res = await fetch(`${API}/recycle/rules`, {
        method: "PUT",
        headers: jsonHeaders(),
        body: JSON.stringify({
          department_id: depId,
          trigger_key: key,
          enabled: e.enabled ?? cur.enabled,
          value: e.value ?? cur.value,
        }),
      }).then((x) => x.json());
      if (!res.success) alert("❌ " + (res.message || "Failed"));
    } catch { alert("❌ Request failed"); }
    setSaving("");
    load();
  };
  const reset = async (key) => {
    if (!window.confirm("Remove this override and go back to the inherited / default value?")) return;
    setSaving(key);
    try {
      await fetch(`${API}/recycle/rules/reset`, {
        method: "POST", headers: jsonHeaders(), body: JSON.stringify({ department_id: depId, trigger_key: key }),
      });
    } catch { alert("❌ Request failed"); }
    setSaving("");
    load();
  };

  if (loading) return <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box>;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <Alert severity="info" sx={{ mb: 2 }}>
        All timeframes are <b>calendar days</b> and are suggested defaults, not approved policy. Set them globally or per department
        (service/team) and switch each trigger on / off. Business-hours timing applies only to the first-action SLA (existing).
        Reminder triggers are <b>OFF</b> by default.
      </Alert>
      <FormControl size="small" sx={{ minWidth: 260, mb: 2 }}>
        <InputLabel>Apply to</InputLabel>
        <Select label="Apply to" value={scope} onChange={(e) => { setScope(e.target.value); setEdits({}); }}>
          <MenuItem value="global">All departments (global default)</MenuItem>
          {data.departments.map((d) => <MenuItem key={d.id} value={String(d.id)}>{d.name} (override)</MenuItem>)}
        </Select>
      </FormControl>
      <TableContainer component={Paper} sx={{ border: GRID, borderRadius: 1 }}>
        <Table size="small" sx={{ borderCollapse: "collapse", minWidth: 860 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={head}>Trigger</TableCell>
              <TableCell sx={head} align="center">On</TableCell>
              <TableCell sx={head} align="center">Value</TableCell>
              <TableCell sx={head}>Unit</TableCell>
              <TableCell sx={head}>Source</TableCell>
              {canEdit && <TableCell sx={head} align="center">Action</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {data.triggers.map((t, i) => {
              const cur = effective(t.key);
              const e = edits[t.key] || {};
              const enabled = e.enabled ?? cur.enabled;
              const value = e.value ?? cur.value;
              const dirty = e.enabled !== undefined || e.value !== undefined;
              const noValue = !!t.noValue;
              const locked = !canEdit || (t.globalOnly && !!depId);
              return (
                <TableRow key={t.key} sx={{ bgcolor: i % 2 ? "#f7f9fc" : "#fff" }}>
                  <TableCell sx={{ ...cell, fontWeight: 600 }}>{t.label}</TableCell>
                  <TableCell sx={cell} align="center">
                    <Checkbox size="small" checked={!!enabled} disabled={locked || !!t.alwaysOn}
                      onChange={(ev) => setEdits({ ...edits, [t.key]: { ...e, enabled: ev.target.checked } })} />
                  </TableCell>
                  <TableCell sx={cell} align="center">
                    {noValue ? "—" : (
                      <TextField size="small" type="number" value={value} disabled={locked}
                        inputProps={{ min: 0, max: 3650, style: { width: 70, textAlign: "center" } }}
                        onChange={(ev) => setEdits({ ...edits, [t.key]: { ...e, value: ev.target.value } })} />
                    )}
                  </TableCell>
                  <TableCell sx={cell}>{t.unit}</TableCell>
                  <TableCell sx={cell}>
                    {t.globalOnly && depId ? "Global only" : cur.overridden ? <b>{depId ? "Department override" : "Global (custom)"}</b> : depId ? "Inherited" : "Built-in default"}
                  </TableCell>
                  {canEdit && (
                    <TableCell sx={cell} align="center">
                      <Stack direction="row" spacing={1} justifyContent="center">
                        <Button size="small" variant="contained" disabled={!dirty || saving === t.key || locked}
                          onClick={() => save(t.key)} sx={{ textTransform: "none" }}>Save</Button>
                        {cur.overridden && !locked && (
                          <Button size="small" variant="outlined" disabled={saving === t.key}
                            onClick={() => reset(t.key)} sx={{ textTransform: "none" }}>Reset</Button>
                        )}
                      </Stack>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {scope === "global"
        ? <BusinessHoursPanel data={data} canEdit={canEdit} reload={load} />
        : (<><StaffEligibilityPanel data={data} depId={depId} canEdit={canEdit} reload={load} /><ManagersPanel data={data} depId={depId} canEdit={canEdit} reload={load} /></>)}
      {!canEdit && <Typography variant="caption" color="text.secondary">View only. Only the chairman can change rules.</Typography>}
    </Box>
  );
}

// ───────────────────────── Lead Control: six cards (Director) ─────────────────────────
const QUEUE_ROWS = [
  ["overdue", "Overdue", "Open lead list"],
  ["stagnant", "Stagnant Warm/Cold", "Apply existing aging rules"],
  ["auto_recycle_pending", "Auto-recycle pending", "Show eligibility and next run"],
  ["recycled_period", "Recycled", "Show assignment history"],
  ["exceptions", "Exceptions", "Manager decision with reason"],
];
function ControlPanel({ onOpenQueue }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [list, setList] = useState(null);
  useEffect(() => {
    let live = true;
    setData(null);
    fetch(`${API}/recycle/control?days=${days}`, { headers: authHeader() }).then((r) => r.json())
      .then((d) => { if (!live) return; if (d.success) setData(d); else setError(d.message || "Failed to load"); })
      .catch(() => live && setError("Request failed"));
    return () => { live = false; };
  }, [days]);
  const open = async (key, label) => {
    if (key === "auto_recycle_pending") return onOpenQueue("eligible");
    if (key === "exceptions") return onOpenQueue("exception");
    setList({ label, items: null });
    try {
      const r = await fetch(`${API}/recycle/control/${key}?days=${days}`, { headers: authHeader() }).then((x) => x.json());
      setList({ label, items: r.success ? r.items : [] });
    } catch { setList({ label, items: [] }); }
    return null;
  };
  if (error) return <Alert severity="error">{error}</Alert>;
  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: { xs: "stretch", md: "center" }, gap: 2, flexWrap: "wrap", mb: 2 }}>
        <Box>
          <Typography variant="subtitle1" fontWeight={700} sx={{ color: "#172b4d" }}>Lead Control Centre</Typography>
          <Typography variant="body2" color="text.secondary">Management only. Open a queue to see its leads.</Typography>
        </Box>
        <FormControl size="small" sx={{ minWidth: 170, bgcolor: "#fff" }}>
          <InputLabel>Period</InputLabel>
          <Select label="Period" value={days} onChange={(e) => setDays(e.target.value)}>
            {[7, 30, 90].map((d) => <MenuItem key={d} value={d}>Last {d} days</MenuItem>)}
          </Select>
        </FormControl>
      </Box>
      {!data ? <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box> : (
        <>
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2, borderColor: "#DCE4EC" }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: "#EDF2F7" }}>
                  {["Queue", "Displayed count", "Required action", ""].map((h, k) => (
                    <TableCell key={k} sx={{ fontWeight: 700, color: "#4F5F73", fontSize: 12 }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {QUEUE_ROWS.map(([key, label, action]) => (
                  <TableRow key={key} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{label}</TableCell>
                    <TableCell>{data.cards[key] ?? 0}</TableCell>
                    <TableCell>{action}</TableCell>
                    <TableCell align="right">
                      <Button size="small" onClick={() => open(key, label)} sx={{ textTransform: "none" }}>Open queue</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2, lineHeight: 1.6 }}>
            Use the existing round-robin engine, with separate legacy queue and cycle tracking. Old statuses stay historical.
            Validated active leads keep their owner; eligible inactive leads begin a new cycle. Respect contact restrictions and avoid duplicate records.
          </Typography>
        </>
      )}
      {list && (
        <Dialog open onClose={() => setList(null)} fullWidth maxWidth="lg">
          <DialogTitle>{list.label}</DialogTitle>
          <DialogContent>
            {!list.items ? <Box sx={{ p: 3, textAlign: "center" }}><CircularProgress size={26} /></Box> : list.items.length === 0 ? <Alert severity="info">No leads.</Alert> : (
              <TableContainer component={Paper} sx={{ maxHeight: "60vh", border: GRID }}>
                <Table size="small" stickyHeader sx={{ borderCollapse: "collapse" }}>
                  <TableHead><TableRow>{["#", "Lead", "Mobile", "Status", "Consultant", "Age (d)", "Detail"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}</TableRow></TableHead>
                  <TableBody>{list.items.map((r, i) => (
                    <TableRow key={`${r.id}-${i}`} sx={{ bgcolor: i % 2 ? "#f7f9fc" : "#fff" }}>
                      <TableCell sx={cell}>{i + 1}</TableCell><TableCell sx={{ ...cell, fontWeight: 600 }}>{r.lead_name}</TableCell>
                      <TableCell sx={cell}>{r.contact_number}</TableCell><TableCell sx={cell}>{r.status}</TableCell>
                      <TableCell sx={cell}>{r.consultant_name}</TableCell><TableCell sx={cell}>{r.age_days}</TableCell><TableCell sx={cell}>{r.detail}</TableCell>
                    </TableRow>))}</TableBody>
                </Table>
              </TableContainer>
            )}
          </DialogContent>
          <DialogActions><Button onClick={() => setList(null)} sx={{ textTransform: "none" }}>Close</Button></DialogActions>
        </Dialog>
      )}
    </Box>
  );
}

// ───────────────────────── Reports: by consultant / team / service / source (downloads are logged) ─────────────────────────
function ReportsPanel() {
  const [group, setGroup] = useState("consultant");
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    setData(null); setError("");
    fetch(`${API}/recycle/reports?group=${group}&days=${days}`, { headers: authHeader() }).then((r) => r.json())
      .then((d) => { if (!live) return; if (d.success) setData(d); else setError(d.message || "Failed to load"); })
      .catch(() => live && setError("Request failed"));
    return () => { live = false; };
  }, [group, days]);
  const pct = (v) => (v === null || v === undefined ? "-" : `${v}%`);
  const num = (v) => (v === null || v === undefined ? "-" : v);
  const label = (k) => (DEAD_REASONS.find((x) => x[0] === k) || [k, k])[1];
  return (
    <Box>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }} flexWrap="wrap" rowGap={1}>
        <FormControl size="small" sx={{ minWidth: 170 }}><InputLabel>Group by</InputLabel>
          <Select label="Group by" value={group} onChange={(e) => setGroup(e.target.value)}>
            <MenuItem value="consultant">Consultant</MenuItem><MenuItem value="team">Team</MenuItem>
            <MenuItem value="service">Service</MenuItem><MenuItem value="source">Source</MenuItem>
          </Select></FormControl>
        <FormControl size="small" sx={{ minWidth: 150 }}><InputLabel>Period</InputLabel>
          <Select label="Period" value={days} onChange={(e) => setDays(e.target.value)}>{[7, 30, 90, 180].map((d) => <MenuItem key={d} value={d}>Last {d} days</MenuItem>)}</Select></FormControl>
        <Button size="small" variant="outlined" sx={{ textTransform: "none" }} onClick={() => downloadCsv(`/recycle/reports/export?group=${group}&days=${days}`, `crm-report-${group}-${days}d.csv`)}>Download CSV (logged)</Button>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      {!data && !error && <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box>}
      {data && (
        <>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
            Leads assigned in the period. First action = first note / logged attempt by the assigned consultant after assignment. Connected rate uses logged attempts only.
            Sales = status {data.converted_statuses.join(" / ")} or marked Converted. Aging = current Warm/Cold leads.
          </Typography>
          <TableContainer component={Paper} sx={{ maxHeight: "64vh", border: GRID }}>
            <Table size="small" stickyHeader sx={{ borderCollapse: "collapse", minWidth: 1500 }}>
              <TableHead><TableRow>
                {[group[0].toUpperCase() + group.slice(1), "Leads", "Avg age (d)", "First action (min)", "Within SLA", "Attempts", "Connected", "Warm/Cold", "Avg idle (d)", "Stagnant", "Dead (reasons)", "Recycled", "Cycle-2 conv.", "Sales", "Open exceptions"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}
              </TableRow></TableHead>
              <TableBody>
                {data.rows.length === 0 && <TableRow><TableCell sx={cell} colSpan={15}>No data.</TableCell></TableRow>}
                {data.rows.map((r, i) => (
                  <TableRow key={r.key} hover sx={{ bgcolor: i % 2 ? "#f7f9fc" : "#fff" }}>
                    <TableCell sx={{ ...cell, fontWeight: 600 }}>{r.key}</TableCell>
                    <TableCell sx={cell} align="center">{r.leads_in_period}</TableCell><TableCell sx={cell} align="center">{num(r.avg_lead_age_days)}</TableCell>
                    <TableCell sx={cell} align="center">{num(r.first_action_avg_min)}</TableCell><TableCell sx={cell} align="center">{pct(r.first_action_within_sla_pct)}</TableCell>
                    <TableCell sx={cell} align="center">{r.attempts}</TableCell><TableCell sx={cell} align="center">{r.connected} ({pct(r.connected_rate_pct)})</TableCell>
                    <TableCell sx={cell} align="center">{r.warm_cold}</TableCell><TableCell sx={cell} align="center">{num(r.warm_cold_avg_idle_days)}</TableCell>
                    <TableCell sx={cell} align="center">{r.stagnant}</TableCell>
                    <TableCell sx={cell}>{r.dead_total}{r.dead_total ? ` — ${Object.entries(r.dead_by_reason).map(([k, v]) => `${label(k)}: ${v}`).join(", ")}` : ""}</TableCell>
                    <TableCell sx={cell} align="center">{r.recycled}</TableCell>
                    <TableCell sx={cell} align="center">{r.cycle2_converted}/{r.cycle2_leads} ({pct(r.cycle2_conversion_pct)})</TableCell>
                    <TableCell sx={cell} align="center">{r.sales}</TableCell><TableCell sx={cell} align="center">{r.unresolved_exceptions}</TableCell>
                  </TableRow>))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}
    </Box>
  );
}

// ───────────────────────── Admin: business hours / staff eligibility / team managers ─────────────────────────
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
async function putJson(path, body) {
  try {
    const r = await fetch(`${API}${path}`, { method: "PUT", headers: jsonHeaders(), body: JSON.stringify(body) }).then((x) => x.json());
    if (!r.success) { alert("❌ " + (r.message || "Failed")); return false; }
    return true;
  } catch { alert("❌ Request failed"); return false; }
}
function BusinessHoursPanel({ data, canEdit, reload }) {
  const [f, setF] = useState(data.business_hours);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setF(data.business_hours); }, [data]);
  const toggleDay = (d) => setF({ ...f, days: f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d].sort() });
  return (
    <Paper variant="outlined" sx={{ p: 2, mt: 3 }}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>Business hours (India time)</Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
        When ON, automatic recycling runs only inside these hours and the first-action SLA of a recycled lead is counted in business minutes. OFF = 24x7 (default).
      </Typography>
      <FormControlLabel control={<Switch checked={!!f.enabled} disabled={!canEdit} onChange={(e) => setF({ ...f, enabled: e.target.checked })} />} label={f.enabled ? "Business hours ON" : "Business hours OFF (24x7)"} />
      <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ my: 1 }}>
        {DAY_NAMES.map((n, d) => <Chip key={n} label={n} clickable={canEdit} onClick={() => canEdit && toggleDay(d)} color={f.days.includes(d) ? "primary" : "default"} variant={f.days.includes(d) ? "filled" : "outlined"} />)}
      </Stack>
      <Stack direction="row" spacing={2} alignItems="center">
        <TextField size="small" type="time" label="Start" InputLabelProps={{ shrink: true }} value={f.start} disabled={!canEdit} onChange={(e) => setF({ ...f, start: e.target.value })} />
        <TextField size="small" type="time" label="End" InputLabelProps={{ shrink: true }} value={f.end} disabled={!canEdit} onChange={(e) => setF({ ...f, end: e.target.value })} />
        {canEdit && <Button variant="contained" size="small" disabled={busy} sx={{ textTransform: "none" }}
          onClick={async () => { setBusy(true); if (await putJson("/recycle/settings/business-hours", f)) reload(); setBusy(false); }}>Save</Button>}
      </Stack>
    </Paper>
  );
}
function StaffEligibilityPanel({ data, depId, canEdit, reload }) {
  const staff = data.staff.filter((s) => Number(s.department_id) === depId);
  const eligible = (uid) => !data.eligibility.some((e) => Number(e.department_id) === depId && Number(e.user_id) === Number(uid) && e.eligible === false);
  return (
    <Paper variant="outlined" sx={{ p: 2, mt: 3 }}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>Staff eligibility — who can receive recycled leads in this team</Typography>
      {staff.length === 0 ? <Typography variant="body2">No consultants are linked to this team.</Typography> : staff.map((s) => (
        <FormControlLabel key={s.user_id} sx={{ display: "block" }} label={s.name}
          control={<Switch size="small" checked={eligible(s.user_id)} disabled={!canEdit}
            onChange={async (e) => { if (await putJson("/recycle/eligibility", { department_id: depId, user_id: s.user_id, eligible: e.target.checked })) reload(); }} />} />
      ))}
      <Typography variant="caption" color="text.secondary">Online status, meeting mode and red flags are still checked at assignment time. Nobody is hard-coded.</Typography>
    </Paper>
  );
}
function ManagersPanel({ data, depId, canEdit, reload }) {
  const [uid, setUid] = useState("");
  const mine = data.managers.filter((m) => Number(m.department_id) === depId);
  const name = (id) => (data.users.find((u) => Number(u.id) === Number(id)) || {}).name || `user #${id}`;
  return (
    <Paper variant="outlined" sx={{ p: 2, mt: 3 }}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>Team managers — see this team’s Exceptions, Lead Control and Reports (inside My Leads)</Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" rowGap={1} sx={{ mb: 1 }}>
        {mine.length === 0 ? <Typography variant="body2">No manager set — alerts for this team go to the Admin.</Typography> : mine.map((m) => (
          <Chip key={m.user_id} label={name(m.user_id)} onDelete={canEdit ? async () => { if (await putJson("/recycle/managers", { user_id: m.user_id, department_id: depId, on: false })) reload(); } : undefined} />
        ))}
      </Stack>
      {canEdit && (
        <Stack direction="row" spacing={1}>
          <FormControl size="small" sx={{ minWidth: 220 }}><InputLabel>Add manager</InputLabel>
            <Select label="Add manager" value={uid} onChange={(e) => setUid(e.target.value)}>{data.users.map((u) => <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>)}</Select></FormControl>
          <Button size="small" variant="contained" disabled={!uid} sx={{ textTransform: "none" }}
            onClick={async () => { if (await putJson("/recycle/managers", { user_id: uid, department_id: depId, on: true })) { setUid(""); reload(); } }}>Add</Button>
        </Stack>
      )}
    </Paper>
  );
}

// ───────────────────────── Timeline (Director/Admin: full event history of a lead) ─────────────────────────
const TYPE_COLOR = { created: "default", assignment: "primary", recycle: "secondary", status: "info", override: "warning", attempt: "success", followup: "default" };
export function TimelineDialog({ lead, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    fetch(`${API}/recycle/${lead.id}/timeline`, { headers: authHeader() }).then((r) => r.json())
      .then((d) => { if (!live) return; if (d.success) setData(d); else setError(d.message || "Failed to load"); })
      .catch(() => live && setError("Request failed"));
    return () => { live = false; };
  }, [lead.id]);
  const S = data?.summary;
  const [hidden, setHidden] = useState([]);
  const typesIn = data ? [...new Set(data.events.map((e) => e.type))] : [];
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle>Timeline <Typography component="span" variant="body2" color="text.secondary">— {lead.lead_name}</Typography></DialogTitle>
      <DialogContent>
        {error && <Alert severity="error">{error}</Alert>}
        {!data && !error && <Box sx={{ p: 3, textAlign: "center" }}><CircularProgress size={26} /></Box>}
        {data && (
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} flexWrap="wrap" rowGap={1}>
              <Chip label={`Current owner: ${S.current_owner || "-"}`} />
              <Chip label={`Prior owners: ${S.prior_owners.length ? S.prior_owners.join(", ") : "none"}`} />
              <Chip label={`Cycle: ${S.cycles}`} />
              <Chip label={`Attempts logged: ${S.attempts_logged}`} />
              <Chip label={`Notes: ${S.notes_total}`} />
              <Chip label={`Status changes: ${S.status_changes}`} />
              <Chip label={`Admin overrides: ${S.overrides}`} />
              {S.dead_reason && <Chip color="warning" label={`Dead reason: ${S.dead_reason}${S.dead_outcome ? ` — ${S.dead_outcome}` : ""}`} />}
              {S.suppressed && <Chip color="error" label={`Suppressed: ${S.suppressed}`} />}
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Status changes are recorded from the day tracking was installed; earlier status history and who changed a status are not available in the existing system.
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" rowGap={1} alignItems="center">
              <Typography variant="caption" color="text.secondary">Filter:</Typography>
              {typesIn.map((t) => (
                <Chip key={t} size="small" label={t} clickable color={hidden.includes(t) ? "default" : (TYPE_COLOR[t] || "default")} variant={hidden.includes(t) ? "outlined" : "filled"}
                  onClick={() => setHidden(hidden.includes(t) ? hidden.filter((x) => x !== t) : [...hidden, t])} />
              ))}
            </Stack>
            <TableContainer component={Paper} sx={{ maxHeight: "55vh", border: GRID }}>
              <Table size="small" stickyHeader sx={{ borderCollapse: "collapse" }}>
                <TableHead><TableRow>{["When", "Cycle", "Type", "Event", "Detail", "By"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}</TableRow></TableHead>
                <TableBody>
                  {data.events.filter((e) => !hidden.includes(e.type)).map((e, i) => (
                    <TableRow key={i} sx={{ bgcolor: i % 2 ? "#f7f9fc" : "#fff" }}>
                      <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{new Date(e.at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Kolkata" })}</TableCell>
                      <TableCell sx={cell} align="center">{e.cycle || "-"}</TableCell>
                      <TableCell sx={cell}><Chip size="small" color={TYPE_COLOR[e.type] || "default"} label={e.type} /></TableCell>
                      <TableCell sx={{ ...cell, fontWeight: 600 }}>{e.title}</TableCell>
                      <TableCell sx={cell}>{e.detail || "-"}</TableCell>
                      <TableCell sx={cell}>{e.actor || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => downloadCsv(`/recycle/${lead.id}/timeline/export`, `lead-${lead.id}-timeline.csv`)} sx={{ textTransform: "none" }}>Export CSV (logged)</Button>
        <Button onClick={onClose} sx={{ textTransform: "none" }}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

// ───────────────────────── Health (queue / scheduled-run monitoring) ─────────────────────────
export function HealthPanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    fetch(`${API}/recycle/health`, { headers: authHeader() }).then((r) => r.json())
      .then((d) => (d.success ? setData(d) : setError(d.message || "Failed to load")))
      .catch(() => setError("Request failed"));
  }, []);
  useEffect(() => { load(); }, [load]);
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box>;
  return (
    <Stack spacing={2}>
      {data.stale
        ? <Alert severity="warning">The scheduled recycling job has not run{data.hours_since_last_run === null ? " yet" : ` for ${data.hours_since_last_run} hours`} (alert after {data.staleHours}h). Check the cron entry for /api/recycle/run.</Alert>
        : <Alert severity="success">Scheduled job last ran {data.hours_since_last_run} hours ago.</Alert>}
      {data.errors_7d > 0 && <Alert severity="error">{data.errors_7d} recycling error(s) in the last 7 days — see below.</Alert>}
      {data.blocked > 0 && <Alert severity="warning">{data.blocked} lead(s) are waiting because no other eligible consultant is available.</Alert>}
      <Stack direction="row" spacing={1} flexWrap="wrap" rowGap={1}>
        {data.queue_by_state.length === 0 ? <Chip label="Queue is empty (fills when the scheduled job runs)" /> : data.queue_by_state.map((q) => <Chip key={q.state} label={`${q.state}: ${q.c}`} />)}
        <Button size="small" variant="outlined" onClick={load} sx={{ textTransform: "none" }}>Refresh</Button>
      </Stack>
      <Typography variant="subtitle2">Recent errors</Typography>
      {data.recent_errors.length === 0 ? <Alert severity="info">No errors.</Alert> : (
        <TableContainer component={Paper} sx={{ border: GRID }}>
          <Table size="small" sx={{ borderCollapse: "collapse" }}>
            <TableHead><TableRow>{["When", "Lead", "Stage", "Message"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}</TableRow></TableHead>
            <TableBody>{data.recent_errors.map((e) => (
              <TableRow key={e.id}>
                <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{new Date(e.created_at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Kolkata" })}</TableCell>
                <TableCell sx={cell}>{e.lead_name || "-"}</TableCell><TableCell sx={cell}>{e.stage}</TableCell><TableCell sx={cell}>{e.message}</TableCell>
              </TableRow>))}</TableBody>
          </Table>
        </TableContainer>
      )}
      <Typography variant="subtitle2">Recent runs</Typography>
      <TableContainer component={Paper} sx={{ border: GRID }}>
        <Table size="small" sx={{ borderCollapse: "collapse" }}>
          <TableHead><TableRow>{["Started", "Type", "Checked", "Eligible", "Recycled", "Blocked", "Errors", "Result"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}</TableRow></TableHead>
          <TableBody>
            {data.runs.length === 0 && <TableRow><TableCell sx={cell} colSpan={8}>No runs recorded yet.</TableCell></TableRow>}
            {data.runs.map((r) => (
              <TableRow key={r.id}>
                <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{new Date(r.started_at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Kolkata" })}</TableCell>
                <TableCell sx={cell}>{r.dry ? "Dry run" : "Live"}</TableCell>
                <TableCell sx={cell}>{r.summary?.checked ?? "-"}</TableCell><TableCell sx={cell}>{r.summary?.eligible ?? "-"}</TableCell>
                <TableCell sx={cell}>{r.summary?.recycled ?? "-"}</TableCell><TableCell sx={cell}>{r.summary?.no_consultant ?? "-"}</TableCell>
                <TableCell sx={cell}>{r.summary?.errors ?? "-"}</TableCell>
                <TableCell sx={cell}>{r.error ? <b style={{ color: "#b3261e" }}>Failed: {r.error}</b> : r.finished_at ? "OK" : "Running / interrupted"}</TableCell>
              </TableRow>))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}

// ───────────────────────── Analytics (manager flags — patterns only, never an accusation) ─────────────────────────
function AnalyticsPanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch(`${API}/recycle/analytics`, { headers: authHeader() }).then((r) => r.json())
      .then((d) => (d.success ? setData(d) : setError(d.message || "Failed to load")))
      .catch(() => setError("Request failed"));
  }, []);
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box>;
  return (
    <Box>
      <Alert severity="info" sx={{ mb: 2 }}>
        These are <b>patterns for manager review only</b> — not a conclusion about any consultant. Early-Dead uses status-change tracking, so it covers
        leads marked Dead since tracking started.
      </Alert>
      <TableContainer component={Paper} sx={{ border: GRID, borderRadius: 1 }}>
        <Table size="small" sx={{ borderCollapse: "collapse", minWidth: 900 }}>
          <TableHead><TableRow>
            {["Consultant", "Leads", "Dead", `Dead within ${data.thresholds.flagEarlyDeadDays}d of assignment`, `Leads postponed ${data.thresholds.flagPostponeCount}+ times`, "Total reschedules", "Review flag"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}
          </TableRow></TableHead>
          <TableBody>
            {data.consultants.map((c, i) => (
              <TableRow key={c.id} sx={{ bgcolor: i % 2 ? "#f7f9fc" : "#fff" }}>
                <TableCell sx={{ ...cell, fontWeight: 600 }}>{c.name}</TableCell>
                <TableCell sx={cell} align="center">{c.assigned_total}</TableCell>
                <TableCell sx={cell} align="center">{c.dead_total}</TableCell>
                <TableCell sx={cell} align="center">{c.early_dead}</TableCell>
                <TableCell sx={cell} align="center">{c.repeat_postponed_leads}</TableCell>
                <TableCell sx={cell} align="center">{c.reschedules_total}</TableCell>
                <TableCell sx={cell}>
                  {c.flags.length === 0 ? "—" : c.flags.map((f) => (
                    <Chip key={f} size="small" color="warning" variant="outlined" label={`Review suggested: ${f}`} sx={{ mr: 0.5, mb: 0.5 }} />
                  ))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

// ───────────────────────── Admin action dialog (mandatory reason, actor is logged) ─────────────────────────
const EMPTY_FORM = { note: "", reason: "", outcome: "", date: "", duplicateOf: "", deptId: "", holdMode: "7", holdDate: "", evidence: "", expiry: "" };

function ActionDialog({ dlg, departments, busy, onClose, onSubmit }) {
  const [f, setF] = useState(EMPTY_FORM);
  useEffect(() => { setF(EMPTY_FORM); }, [dlg?.type, dlg?.lead?.id]);
  if (!dlg) return null;
  const { type, lead } = dlg;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const titles = {
    recycle: "Recycle now (admin override)",
    unhold: "Release hold",
    hold: "Hold lead",
    suppress: "Suppress lead",
    release: "Release suppression",
    dead: "Dead reason",
    dept: "Set department",
  };
  const noteLabel = {
    release: "Reason (documented re-consent / authorized correction) — required",
    dead: "Notes — required",
  }[type] || "Reason — required";

  const dateNeeded = type === "dead" && ["budget", "timing"].includes(f.reason);
  const dateShown = type === "dead" && ["budget", "timing", "no_response"].includes(f.reason);
  const dupShown = (type === "dead" || type === "suppress") && f.reason === "duplicate";

  let problem = "";
  if (String(f.note).trim().length < 3) problem = "Reason / notes are mandatory";
  else if (type === "dead" && !f.reason) problem = "Select a reason";
  else if (type === "dead" && String(f.outcome).trim().length < 2) problem = "Outcome is mandatory";
  else if (dateNeeded && !f.date) problem = "Customer-confirmed date is required";
  else if (dupShown && !String(f.duplicateOf).trim()) problem = "Enter the canonical (original) lead ID";
  else if (type === "suppress" && !f.reason) problem = "Select a reason";
  else if (type === "dept" && !f.deptId) problem = "Select a department";
  else if (type === "hold" && f.holdMode === "date" && !f.holdDate) problem = "Select the date";

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>
        {titles[type]} <Typography component="span" variant="body2" color="text.secondary">— {lead.lead_name}</Typography>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {type === "dead" && (
            <Alert severity="info" sx={{ py: 0 }}>
              Latest attempt: <b>{fmtDate(lead.last_attempt_at)}</b> · Attempts: <b>{lead.contact_attempts}</b> on <b>{lead.attempt_days}</b> distinct day(s)
            </Alert>
          )}
          {(type === "dead" || type === "suppress") && (
            <FormControl size="small" fullWidth>
              <InputLabel>Reason</InputLabel>
              <Select label="Reason" value={f.reason} onChange={set("reason")}>
                {(type === "dead" ? DEAD_REASONS : SUPPRESS_REASONS).map(([k, l]) => <MenuItem key={k} value={k}>{l}</MenuItem>)}
              </Select>
            </FormControl>
          )}
          {type === "dead" && f.reason && <Typography variant="caption" color="text.secondary">{DEAD_HINT[f.reason]}</Typography>}
          {type === "dead" && (
            <TextField size="small" label="Outcome (e.g. phone switched off, customer refused) — required"
              value={f.outcome} onChange={set("outcome")} inputProps={{ maxLength: 120 }} />
          )}
          {dateShown && (
            <TextField size="small" type="date" label={dateNeeded ? "Customer-confirmed next contact date — required" : "Date requested by client (optional)"}
              InputLabelProps={{ shrink: true }} value={f.date} onChange={set("date")} />
          )}
          {dupShown && (
            <TextField size="small" type="number" label="Canonical (original) lead ID — required"
              value={f.duplicateOf} onChange={set("duplicateOf")} />
          )}
          {type === "suppress" && (
            <TextField size="small" type="date" label="Restriction valid until (optional — leave empty if permanent)"
              InputLabelProps={{ shrink: true }} value={f.expiry} onChange={set("expiry")} />
          )}
          {type === "dept" && (
            <FormControl size="small" fullWidth>
              <InputLabel>Department</InputLabel>
              <Select label="Department" value={f.deptId} onChange={set("deptId")}>
                {departments.map((d) => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
              </Select>
            </FormControl>
          )}
          {type === "hold" && (
            <>
              <FormControl size="small" fullWidth>
                <InputLabel>Hold</InputLabel>
                <Select label="Hold" value={f.holdMode} onChange={set("holdMode")}>
                  <MenuItem value="7">7 days</MenuItem>
                  <MenuItem value="30">30 days</MenuItem>
                  <MenuItem value="date">Until a date (intake, visa window, customer date)</MenuItem>
                </Select>
              </FormControl>
              {f.holdMode === "date" && (
                <TextField size="small" type="date" label="Hold until (end of this date)" InputLabelProps={{ shrink: true }}
                  value={f.holdDate} onChange={set("holdDate")} />
              )}
              <TextField size="small" label="Evidence reference (optional) — e.g. email / message / document ref"
                value={f.evidence} onChange={set("evidence")} inputProps={{ maxLength: 120 }} />
            </>
          )}
          <TextField size="small" multiline minRows={2} label={noteLabel} value={f.note} onChange={set("note")} inputProps={{ maxLength: 255 }} />
          <Typography variant="caption" color="text.secondary">Your name is recorded against this action.</Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} sx={{ textTransform: "none" }}>Cancel</Button>
        <Button variant="contained" disabled={!!problem || busy} onClick={() => onSubmit(type, lead, f)} sx={{ textTransform: "none" }}>
          {problem || "Confirm"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ───────────────────────── Queue ─────────────────────────
export default function RecyclingQueueTab({ canAct: canActProp, mode, daily }) {
  const [view, setView] = useState(mode === "manager" ? "queue" : "control");
  const [level, setLevel] = useState(null);
  const [items, setItems] = useState([]);
  const [suppressed, setSuppressed] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [cfg, setCfg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [dlg, setDlg] = useState(null);
  const [hist, setHist] = useState(null);
  const [tl, setTl] = useState(null);
  // who am I (Admin / MIS read-only / manager of some teams) — the server enforces the same rules
  useEffect(() => { fetch(`${API}/recycle/me`, { headers: authHeader() }).then((r) => r.json()).then((d) => d.success && setLevel(d.level)).catch(() => {}); }, []);
  const canAct = level ? level === "admin" || level === "manager" : !!canActProp;
  const canRelease = level ? level === "admin" : !!canActProp;
  const isManager = level === "manager" || mode === "manager";
  useEffect(() => { if (isManager) setFilter("exception"); }, [isManager]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [q, s] = await Promise.all([
        fetch(`${API}/recycle/queue`, { headers: authHeader() }).then((r) => r.json()),
        fetch(`${API}/recycle/suppressed`, { headers: authHeader() }).then((r) => r.json()),
      ]);
      if (!q.success) throw new Error(q.message || "Failed to load queue");
      setItems(q.items || []);
      setCfg(q.config || null);
      setDepartments(q.departments || []);
      setSuppressed(s.success ? s.items || [] : []);
    } catch (e) {
      setError(e.message || "Failed to load recycling queue");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c = { all: items.length, eligible: 0, hold: 0, cooling: 0, exception: 0, reminder: 0, suppressed: suppressed.length };
    items.forEach((i) => { if (c[i.state] !== undefined) c[i.state] += 1; });
    return c;
  }, [items, suppressed]);

  const shown = filter === "all" ? items : items.filter((i) => i.state === filter);

  const submit = async (type, lead, f) => {
    const note = f.note.trim();
    let url; let method = "PUT"; let body;
    if (type === "recycle") { url = "recycle"; method = "POST"; body = { note }; }
    else if (type === "unhold") { url = "hold"; body = { days: 0, note }; }
    else if (type === "hold") {
      url = "hold";
      body = f.holdMode === "date" ? { until: f.holdDate, note } : { days: Number(f.holdMode), note };
      if (f.evidence.trim()) body.evidence_ref = f.evidence.trim();
    }
    else if (type === "suppress") { url = "suppress"; body = { reason: f.reason, duplicate_of: f.duplicateOf || undefined, expiry_date: f.expiry || undefined, note }; }
    else if (type === "release") { url = "release"; body = { note }; }
    else if (type === "dept") { url = "department"; body = { department_id: Number(f.deptId), note }; }
    else if (type === "dead") {
      url = "dead-reason";
      body = { reason: f.reason, outcome: f.outcome.trim(), date: f.date || undefined, duplicate_of: f.duplicateOf || undefined, note };
    }
    setBusy(true);
    try {
      const res = await fetch(`${API}/recycle/${lead.id}/${url}`, { method, headers: jsonHeaders(), body: JSON.stringify(body) });
      const data = await res.json();
      if (!data.success) alert("❌ " + (data.message || "Failed"));
      else setDlg(null);
    } catch {
      alert("❌ Request failed");
    }
    setBusy(false);
    load();
  };

  const FilterChip = ({ k, label }) => (
    <Chip
      clickable
      onClick={() => setFilter(k)}
      label={`${label} (${counts[k] ?? 0})`}
      sx={{
        fontWeight: 600, border: "1px solid #0b3471",
        bgcolor: filter === k ? "#0b3471" : "#fff",
        color: filter === k ? "#fff" : "#0b3471",
        "&:hover": { bgcolor: filter === k ? "#0b3471" : "#eef3fb" },
      }}
    />
  );

  const showingSuppressed = filter === "suppressed";
  const btn = { textTransform: "none" };

  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }} flexWrap="wrap" rowGap={1.25}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
          {mode !== "manager" && <Typography variant="h6" fontWeight={700} sx={{ color: "#172b4d", whiteSpace: "nowrap" }}>Lead Control</Typography>}
          <Box sx={{ minWidth: 0, maxWidth: "100%", overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 1.5, bgcolor: "#fff" }}>
          <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)}>
            <ToggleButton value="control" sx={{ textTransform: "none", px: 1.6, py: 0.9, border: 0, borderRadius: "6px !important", fontWeight: 600, whiteSpace: "nowrap", "&.Mui-selected": { bgcolor: "#e8f6f4", color: "#087f75" }, "&.Mui-selected:hover": { bgcolor: "#dff1ee" } }}>Control</ToggleButton>
            <ToggleButton value="queue" sx={{ textTransform: "none", px: 1.6, py: 0.9, border: 0, borderRadius: "6px !important", fontWeight: 600, whiteSpace: "nowrap", "&.Mui-selected": { bgcolor: "#e8f6f4", color: "#087f75" }, "&.Mui-selected:hover": { bgcolor: "#dff1ee" } }}>{isManager ? "Exceptions" : "Exceptions & Queue"}</ToggleButton>
            <ToggleButton value="reports" sx={{ textTransform: "none", px: 1.6, py: 0.9, border: 0, borderRadius: "6px !important", fontWeight: 600, whiteSpace: "nowrap", "&.Mui-selected": { bgcolor: "#e8f6f4", color: "#087f75" }, "&.Mui-selected:hover": { bgcolor: "#dff1ee" } }}>Reports</ToggleButton>
            {!isManager && !daily && <ToggleButton value="rules" sx={{ textTransform: "none", px: 1.6, py: 0.9, border: 0, borderRadius: "6px !important", fontWeight: 600, whiteSpace: "nowrap", "&.Mui-selected": { bgcolor: "#e8f6f4", color: "#087f75" }, "&.Mui-selected:hover": { bgcolor: "#dff1ee" } }}>CRM Rules</ToggleButton>}
            {!isManager && <ToggleButton value="analytics" sx={{ textTransform: "none", px: 1.6, py: 0.9, border: 0, borderRadius: "6px !important", fontWeight: 600, whiteSpace: "nowrap", "&.Mui-selected": { bgcolor: "#e8f6f4", color: "#087f75" }, "&.Mui-selected:hover": { bgcolor: "#dff1ee" } }}>Analytics</ToggleButton>}
            {!isManager && !daily && <ToggleButton value="health" sx={{ textTransform: "none", px: 1.6, py: 0.9, border: 0, borderRadius: "6px !important", fontWeight: 600, whiteSpace: "nowrap", "&.Mui-selected": { bgcolor: "#e8f6f4", color: "#087f75" }, "&.Mui-selected:hover": { bgcolor: "#dff1ee" } }}>Health</ToggleButton>}
            {!isManager && !daily && <ToggleButton value="uat" sx={{ textTransform: "none", px: 1.6, py: 0.9, border: 0, borderRadius: "6px !important", fontWeight: 600, whiteSpace: "nowrap", "&.Mui-selected": { bgcolor: "#e8f6f4", color: "#087f75" }, "&.Mui-selected:hover": { bgcolor: "#dff1ee" } }}>Acceptance</ToggleButton>}
            {!isManager && !daily && <ToggleButton value="release" sx={{ textTransform: "none", px: 1.6, py: 0.9, border: 0, borderRadius: "6px !important", fontWeight: 600, whiteSpace: "nowrap", "&.Mui-selected": { bgcolor: "#e8f6f4", color: "#087f75" }, "&.Mui-selected:hover": { bgcolor: "#dff1ee" } }}>Release</ToggleButton>}
          </ToggleButtonGroup>
          </Box>
        </Stack>
        {view === "queue" && <Button size="small" variant="outlined" onClick={load} sx={{ ...btn, minHeight: 36, borderColor: "#d7dee8", color: "#334155", bgcolor: "#fff" }}>Refresh</Button>}
      </Stack>

      {view === "control" ? (
        <ControlPanel onOpenQueue={(f) => { setFilter(f); setView("queue"); }} />
      ) : view === "reports" ? (
        <ReportsPanel />
      ) : view === "rules" ? (
        <RulesPanel canEdit={level === "admin" || (!level && !!canActProp)} />
      ) : view === "analytics" ? (
        <AnalyticsPanel />
      ) : view === "health" ? (
                <HealthPanel />
      ) : view === "uat" ? (
                <RecyclingUAT />
      ) : view === "release" ? (
        <RecyclingRelease />
      ) : (
        <>
          <NotificationsPanel />
          {cfg && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
              Timeframes, cooldown, first-action SLA, max cycles per service and routing capacity are in the Rules tab. All times are shown in India time (Asia/Kolkata).
              Next consultant = round-robin cursor of the lead’s own team/service; the previous owner is skipped.
              Every admin action needs a reason and is logged with your name. The next consultant is always chosen by round-robin.
            </Typography>
          )}
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
            Total age = since lead created · No-activity = since last note / follow-up / assignment (status edits don’t count) ·
            In status = since status last changed · Since assigned = with current consultant · Attempts = notes (distinct days).
            Suppressed leads (Converted, Disqualified, Do Not Contact, Invalid, Duplicate, Legal) are never recycled.
          </Typography>

          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap", rowGap: 1 }}>
            <FilterChip k="all" label="All" />
            <FilterChip k="eligible" label="Eligible" />
            <FilterChip k="reminder" label="Reminder" />
            <FilterChip k="hold" label="Hold" />
            <FilterChip k="cooling" label="Cooling" />
            <FilterChip k="exception" label="Exception" />
            <FilterChip k="suppressed" label="Suppressed" />
          </Stack>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          {loading ? (
            <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box>
          ) : showingSuppressed ? (
            suppressed.length === 0 ? (
              <Alert severity="info">No suppressed leads.</Alert>
            ) : (
              <TableContainer component={Paper} sx={{ maxHeight: "68vh", border: GRID, borderRadius: 1 }}>
                <Table size="small" stickyHeader sx={{ borderCollapse: "collapse", minWidth: 950 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ ...head, width: 48 }} align="center">#</TableCell>
                      <TableCell sx={head}>Lead</TableCell>
                      <TableCell sx={head}>Mobile</TableCell>
                      <TableCell sx={head} align="center">Status</TableCell>
                      <TableCell sx={head}>Consultant</TableCell>
                      <TableCell sx={head}>Suppressed as</TableCell>
                      <TableCell sx={head}>Note</TableCell>
                      {canRelease && <TableCell sx={head} align="center">Action</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {suppressed.map((l, idx) => (
                      <TableRow key={l.id} hover sx={{ bgcolor: idx % 2 ? "#f7f9fc" : "#fff" }}>
                        <TableCell sx={cell} align="center">{idx + 1}</TableCell>
                        <TableCell sx={{ ...cell, fontWeight: 600 }}>{l.lead_name}</TableCell>
                        <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{l.contact_number}</TableCell>
                        <TableCell sx={cell} align="center">{l.status}</TableCell>
                        <TableCell sx={cell}>{l.consultant_name || "-"}</TableCell>
                        <TableCell sx={cell}>
                          <b>{l.lifecycle_status}</b>
                          {l.duplicate_of && (
                            <Typography variant="caption" display="block" color="text.secondary">
                              Duplicate of #{l.duplicate_of}{l.duplicate_of_name ? ` (${l.duplicate_of_name})` : ""}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={cell}>{l.suppress_note || "-"}</TableCell>
                        {canRelease && (
                          <TableCell sx={cell} align="center">
                            <Button size="small" variant="outlined" onClick={() => setDlg({ type: "release", lead: l })} sx={btn}>Release</Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )
          ) : shown.length === 0 ? (
            <Alert severity="info">No leads in this list right now.</Alert>
          ) : (
            <TableContainer component={Paper} sx={{ maxHeight: "68vh", border: GRID, borderRadius: 1 }}>
              <Table size="small" stickyHeader sx={{ borderCollapse: "collapse", minWidth: 1700 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...head, width: 44 }} align="center">#</TableCell>
                    <TableCell sx={head}>Lead</TableCell>
                    <TableCell sx={head}>Mobile</TableCell>
                    <TableCell sx={head} align="center">Status</TableCell>
                    <TableCell sx={head}>Ownership state</TableCell>
                    <TableCell sx={head}>Consultant</TableCell>
                    <TableCell sx={head} align="center">Cycle</TableCell>
                    <TableCell sx={head} align="center">Total age (d)</TableCell>
                    <TableCell sx={head} align="center">No activity (d)</TableCell>
                    <TableCell sx={head} align="center">In status (d)</TableCell>
                    <TableCell sx={head} align="center">Since assigned (d)</TableCell>
                    <TableCell sx={head} align="center">Attempts (days)</TableCell>
                    <TableCell sx={head} align="center">Last attempt</TableCell>
                    <TableCell sx={head} align="center">Reminders sent</TableCell>
                    <TableCell sx={head}>Rule result</TableCell>
                    {canAct && <TableCell sx={head} align="center">Action</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {shown.map((l, idx) => {
                    const st = STATE_STYLE[l.state] || { bg: "#eee", fg: "#333", border: "#ccc", label: l.state };
                    const ls = STATUS_STYLE[l.status] || { bg: "#eee", fg: "#333" };
                    const holdOn = l.hold_until && new Date(l.hold_until) > new Date();
                    const noDept = l.state === "exception" && String(l.reason).startsWith("no department");
                    return (
                      <TableRow key={l.id} hover sx={{ bgcolor: idx % 2 ? "#f7f9fc" : "#fff" }}>
                        <TableCell sx={cell} align="center">{idx + 1}</TableCell>
                        <TableCell sx={{ ...cell, fontWeight: 600 }}>{l.lead_name}</TableCell>
                        <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{l.contact_number}</TableCell>
                        <TableCell sx={cell} align="center">
                          <Chip size="small" label={l.lifecycle_status} sx={{ bgcolor: ls.bg, color: ls.fg, fontWeight: 600 }} />
                          {l.status === "Dead" && (
                            <Typography variant="caption" display="block" color="text.secondary">
                              {l.dead_reason_label ? `Reason: ${l.dead_reason_label}` : "Reason: not set"}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ ...cell, fontWeight: 600, color: OWNER_STYLE[l.ownership_state] || "#333", whiteSpace: "nowrap" }}>
                          {l.ownership_state}
                        </TableCell>
                        <TableCell sx={cell}>{l.consultant_name || "-"}</TableCell>
                        <TableCell sx={cell} align="center">{l.cycle_no}</TableCell>
                        <TableCell sx={cell} align="center">{l.total_age_days}</TableCell>
                        <TableCell sx={cell} align="center">{l.idle_days}</TableCell>
                        <TableCell sx={cell} align="center">{l.days_in_status}</TableCell>
                        <TableCell sx={cell} align="center">{l.days_since_assignment}</TableCell>
                        <TableCell sx={cell} align="center">{l.contact_attempts} ({l.attempt_days})</TableCell>
                        <TableCell sx={{ ...cell, whiteSpace: "nowrap" }} align="center">{fmtDate(l.last_attempt_at)}</TableCell>
                        <TableCell sx={cell} align="center">{l.reminders_sent}</TableCell>
                        <TableCell sx={{ ...cell, minWidth: 220 }}>
                          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.5 }}>
                            <Box sx={{
                              px: 1.2, py: 0.2, borderRadius: 1, fontSize: 11.5, fontWeight: 700,
                              bgcolor: st.bg, color: st.fg, border: `1px solid ${st.border}`,
                            }}>{st.label}</Box>
                            <Typography variant="caption" color="text.secondary">{l.reason}</Typography>
                            {l.blocked_reason && <Typography variant="caption" sx={{ color: "#b3261e", fontWeight: 600 }}>⚠ {l.blocked_reason}</Typography>}
                            {l.queued_at && <Typography variant="caption" color="text.secondary">Queued since {fmtDate(l.queued_at)}</Typography>}
                            {l.recheck_at && <Typography variant="caption" color="text.secondary">Recheck on {fmtDate(l.recheck_at)}</Typography>}
                          </Box>
                        </TableCell>
                        {canAct && (
                          <TableCell sx={cell} align="center">
                            <Stack direction="row" spacing={1} justifyContent="center" flexWrap="wrap" rowGap={1}>
                              <Button size="small" variant="outlined" onClick={() => setTl(l)} sx={btn}>Timeline</Button>
                              <Button size="small" variant="outlined" onClick={() => setHist(l)} sx={btn}>Attempts</Button>
                              {l.state === "eligible" && (
                                <Button size="small" variant="contained" onClick={() => setDlg({ type: "recycle", lead: l })} sx={btn}>Recycle now</Button>
                              )}
                              {noDept && (
                                <Button size="small" variant="contained" color="warning" onClick={() => setDlg({ type: "dept", lead: l })} sx={btn}>Set department</Button>
                              )}
                              {l.status === "Dead" && (
                                <Button size="small" variant="outlined" onClick={() => setDlg({ type: "dead", lead: l })} sx={btn}>Dead reason</Button>
                              )}
                              {holdOn ? (
                                <Button size="small" variant="outlined" onClick={() => setDlg({ type: "unhold", lead: l })} sx={btn}>Release hold</Button>
                              ) : (
                                <Button size="small" variant="outlined" onClick={() => setDlg({ type: "hold", lead: l })} sx={btn}>Hold</Button>
                              )}
                              <Button size="small" variant="outlined" color="error" onClick={() => setDlg({ type: "suppress", lead: l })} sx={btn}>Suppress</Button>
                            </Stack>
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          <ActionDialog dlg={dlg} departments={departments} busy={busy} onClose={() => setDlg(null)} onSubmit={submit} />
          {tl && <TimelineDialog lead={tl} onClose={() => setTl(null)} />}
          {hist && <AttemptHistoryDialog leadId={hist.id} leadName={hist.lead_name} onClose={() => setHist(null)} />}
        </>
      )}
    </Box>
  );
}
