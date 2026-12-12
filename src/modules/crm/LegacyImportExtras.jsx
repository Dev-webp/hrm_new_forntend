// NEW FILE — Legacy Import add-on: CSV upload (mapping preview -> import preview -> import) + Audit history.
// Put in: src/pages/LegacyImportExtras.jsx   (used by RecyclingLegacy.jsx with 1 import + 1 line)
import { useState, useEffect, useCallback } from "react";
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, Button,
  Alert, Stack, MenuItem, TextField,
} from "@mui/material";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });
const jsonHeaders = () => ({ "Content-Type": "application/json", ...authHeader() });
const GRID = "1px solid #d5dbe5";
const cell = { border: GRID, py: 1, px: 1.2, fontSize: 13, verticalAlign: "middle" };
const head = { border: "1px solid #0b3471", bgcolor: "#0b3471", color: "#fff", fontWeight: 700, fontSize: 12.5, py: 1.1, px: 1.2, whiteSpace: "nowrap" };
const fmt = (v) => (v ? new Date(v).toLocaleString("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" }) : "-");

const FIELDS = [
  { key: "name", label: "Name", required: true, alias: ["name", "lead_name", "lead name", "customer", "customer name", "lead"] },
  { key: "phone", label: "Phone", required: true, alias: ["phone", "mobile", "contact", "contact_number", "contact number", "mobile number", "number"] },
  { key: "email", label: "Email", alias: ["email", "email id", "mail"] },
  { key: "service", label: "Service", alias: ["service", "service_type", "service type", "department", "team"] },
  { key: "status", label: "Old status", alias: ["status", "old status", "legacy status", "lead status"] },
  { key: "owner", label: "Original owner (name or email)", alias: ["owner", "consultant", "assigned_to", "assigned to", "original owner", "owner email"] },
  { key: "remarks", label: "Remarks", alias: ["remarks", "notes", "comments", "last remark", "remark"] },
  { key: "created_at", label: "Created date", alias: ["created", "created_at", "created date", "date"] },
  { key: "source_id", label: "Old CRM lead ID", alias: ["id", "lead id", "source_id", "legacy id", "lead_id"] },
];

const parseCSV = (text) => {
  const s = text.replace(/^\uFEFF/, "");
  const rows = []; let row = []; let cur = ""; let q = false;
  const push = () => { row.push(cur); cur = ""; if (row.some((c) => c.trim() !== "")) rows.push(row); row = []; };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && s[i + 1] === "\n") i++; push(); }
    else cur += ch;
  }
  if (cur !== "" || row.length) push();
  return rows;
};

export default function LegacyImportExtras({ onImported, canEdit }) {
  const [fileName, setFileName] = useState("");
  const [table, setTable] = useState([]);       // [header, ...rows]
  const [map, setMap] = useState({});           // field key -> column index (-1 = none)
  const [pv, setPv] = useState(null);           // dry-run result
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);         // { severity, text }
  const [audit, setAudit] = useState([]);
  const [auditErr, setAuditErr] = useState("");

  const loadAudit = useCallback(async () => {
    setAuditErr("");
    try {
      const r = await fetch(`${API}/recycle/legacy/audit?limit=100`, { headers: authHeader() }).then((x) => x.json());
      if (!r.success) throw new Error(r.message || "Failed to load audit history");
      setAudit(r.items || []);
    } catch (e) { setAuditErr(e.message); }
  }, []);
  useEffect(() => { loadAudit(); }, [loadAudit]);

  const onFile = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    setPv(null); setMsg(null);
    const t = parseCSV(await f.text());
    if (t.length < 2) { setMsg({ severity: "error", text: "The file has no data rows." }); setTable([]); return; }
    const header = t[0].map((h) => h.trim().toLowerCase());
    const m = {}; FIELDS.forEach((fl) => { m[fl.key] = header.findIndex((h) => fl.alias.includes(h)); });
    setFileName(f.name); setTable(t); setMap(m);
    e.target.value = "";
  };

  const buildRows = () => table.slice(1).map((r) => {
    const o = {}; FIELDS.forEach((fl) => { o[fl.key] = map[fl.key] >= 0 ? r[map[fl.key]] : ""; }); return o;
  });
  const missingRequired = FIELDS.filter((fl) => fl.required && !(map[fl.key] >= 0));

  const send = async (dry) => {
    setBusy(true); setMsg(null);
    try {
      const r = await fetch(`${API}/recycle/legacy/import`, { method: "POST", headers: jsonHeaders(), body: JSON.stringify({ file_name: fileName, rows: buildRows(), dry }) }).then((x) => x.json());
      if (!r.success) { setMsg({ severity: "error", text: r.message || "Failed" }); return; }
      if (dry) setPv(r);
      else {
        setMsg({ severity: "success", text: `Imported ${r.imported} lead(s) as batch ${r.summary.batch_id}. They are “Pending validation” — nothing was assigned or contacted.` });
        setPv(null); setTable([]); setFileName(""); loadAudit(); if (onImported) onImported();
      }
    } catch { setMsg({ severity: "error", text: "Request failed" }); } finally { setBusy(false); }
  };

  const s = pv?.summary;
  return (
    <Stack spacing={2} sx={{ mt: 2 }}>
      {canEdit && (
        <Box sx={{ border: GRID, borderRadius: 1, p: 2, bgcolor: "#fff" }}>
          <Typography variant="subtitle1" fontWeight="bold">Upload CSV (new legacy batch)</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
            Step 1 choose file → Step 2 check column mapping → Step 3 Preview → Step 4 Import. Import only adds leads as “Pending validation”; nothing is assigned or contacted. The same file cannot be imported twice.
          </Typography>
          <Button component="label" variant="outlined" size="small" sx={{ textTransform: "none" }}>
            Choose CSV file<input hidden type="file" accept=".csv,text/csv" onChange={onFile} />
          </Button>
          {fileName && <Typography variant="body2" component="span" sx={{ ml: 1.5 }}>{fileName} · {table.length - 1} row(s)</Typography>}

          {table.length > 1 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" fontWeight="bold" sx={{ mb: 1 }}>Column mapping (fix any wrong one)</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 1.5 }}>
                {FIELDS.map((fl) => (
                  <TextField key={fl.key} select size="small" label={fl.label + (fl.required ? " *" : "")} value={map[fl.key] ?? -1}
                    onChange={(e) => { setMap({ ...map, [fl.key]: Number(e.target.value) }); setPv(null); }}>
                    <MenuItem value={-1}><em>— not in file —</em></MenuItem>
                    {table[0].map((h, i) => <MenuItem key={i} value={i}>{h || `(column ${i + 1})`}</MenuItem>)}
                  </TextField>
                ))}
              </Box>
              {missingRequired.length > 0 && <Alert severity="warning" sx={{ mt: 1 }}>Map required column(s): {missingRequired.map((x) => x.label).join(", ")}</Alert>}
              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                <Button variant="outlined" size="small" disabled={busy || missingRequired.length > 0} sx={{ textTransform: "none" }} onClick={() => send(true)}>3 · Preview import</Button>
                <Button variant="contained" size="small" disabled={busy || !pv || s?.already_imported} sx={{ textTransform: "none" }}
                  onClick={() => { if (window.confirm(`Import ${s.usable_rows} lead(s) as a new legacy batch? They will NOT be assigned or contacted.`)) send(false); }}>4 · Import batch</Button>
              </Stack>
            </Box>
          )}

          {s && (
            <Box sx={{ mt: 2 }}>
              {s.already_imported && <Alert severity="error" sx={{ mb: 1 }}>This exact file was already imported as batch {s.batch_id}. Import is blocked.</Alert>}
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <Chip label={`Total rows: ${s.total_rows}`} />
                <Chip color="primary" label={`Will import: ${s.usable_rows}`} />
                <Chip color="warning" variant="outlined" label={`No name (skipped): ${s.skipped_no_name}`} />
                <Chip color="error" variant="outlined" label={`Bad / missing phone: ${s.invalid_or_missing_phone}`} />
                <Chip variant="outlined" label={`Duplicate in file: ${s.duplicate_in_file}`} />
                <Chip variant="outlined" label={`Already in CRM: ${s.already_in_crm}`} />
                <Chip variant="outlined" label={`Owner not matched: ${s.owner_not_matched}`} />
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                Bad phones, duplicates and existing customers are imported but flagged as Exception / Active retained at validation — nothing is silently dropped.
              </Typography>
            </Box>
          )}
          {msg && <Alert severity={msg.severity} sx={{ mt: 1.5 }}>{msg.text}</Alert>}
        </Box>
      )}

      <Box>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
          <Typography variant="subtitle1" fontWeight="bold">Audit history</Typography>
          <Button size="small" variant="outlined" onClick={loadAudit} sx={{ textTransform: "none" }}>Refresh</Button>
        </Stack>
        {auditErr && <Alert severity="error">{auditErr}</Alert>}
        <TableContainer component={Paper} sx={{ maxHeight: 360, border: GRID }}>
          <Table size="small" stickyHeader>
            <TableHead><TableRow>
              {["When", "Action", "Lead", "Batch", "From → To", "By", "Reason"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>
              {audit.length === 0 && <TableRow><TableCell sx={cell} colSpan={7} align="center">No legacy activity yet.</TableCell></TableRow>}
              {audit.map((a) => (
                <TableRow key={a.event_id} hover>
                  <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{fmt(a.occurred_at_utc)}</TableCell>
                  <TableCell sx={cell}>{String(a.event_type).replace(/^legacy_/, "").replace(/_/g, " ")}</TableCell>
                  <TableCell sx={{ ...cell, fontWeight: 600 }}>{a.lead_name}</TableCell>
                  <TableCell sx={cell}>{a.legacy_batch_id || "-"}</TableCell>
                  <TableCell sx={cell}>{a.from_status || "-"} → {a.to_status || "-"}</TableCell>
                  <TableCell sx={cell}>{a.actor_name || "system"}</TableCell>
                  <TableCell sx={{ ...cell, minWidth: 220 }}>{a.reason || "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Stack>
  );
}