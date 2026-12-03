// NEW FILE — shared helpers + dialogs used by the My Leads tab and the Lead Control tab (no circular imports).
import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, Button,
  CircularProgress, Alert, Stack, TextField, Select, FormControl, InputLabel, MenuItem, Checkbox,
  FormControlLabel, Dialog, DialogTitle, DialogContent, DialogActions, Accordion, AccordionSummary, AccordionDetails,
} from "@mui/material";

export const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000/api"
    : "https://invoice.vjcoverseas.com/api");
export const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });
export const jsonHeaders = () => ({ "Content-Type": "application/json", ...authHeader() });

export const GRID = "1px solid #d5dbe5";
export const cell = { border: GRID, py: 1, px: 1.2, fontSize: 13, verticalAlign: "middle" };
export const head = { border: "1px solid #0b3471", bgcolor: "#0b3471", color: "#fff", fontWeight: 700, fontSize: 12.5, py: 1.1, px: 1.2, whiteSpace: "nowrap" };
// All times are stored in UTC and shown in India time (Asia/Kolkata)
export const TZ = "Asia/Kolkata";
export const fmt = (v) => (v ? new Date(v).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: TZ }) : "-");
export const fmtD = (v) => (v ? new Date(v).toLocaleDateString("en-GB", { timeZone: TZ }) : "-");
export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });
export const ymd = (v) => (v ? (typeof v === "string" ? v.slice(0, 10) : new Date(v).toLocaleDateString("en-CA", { timeZone: TZ })) : "");
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
export const CHANNELS = [["call", "Call"], ["whatsapp", "WhatsApp"], ["sms", "SMS"], ["email", "Email"], ["visit", "Visit"], ["other", "Other"]];
export const OUTCOMES = [["connected", "Connected"], ["no_answer", "No answer"], ["busy", "Busy"], ["wrong_number", "Wrong number"], ["callback", "Callback requested"]];
export const label = (arr, k) => (arr.find((x) => x[0] === k) || [k, k])[1];

// ───────── In-system notifications (no WhatsApp): follow-up warnings, recycled-to-you, admin alerts ─────────
export function NotificationsPanel() {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const load = useCallback(async () => {
    try {
      const r = await fetch(`${API}/recycle/notifications`, { headers: authHeader() }).then((x) => x.json());
      if (r.success) setData({ items: r.items || [], unread: r.unread || 0 });
    } catch { /* ignore */ }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  const markRead = async (ids) => {
    try { await fetch(`${API}/recycle/notifications/read`, { method: "POST", headers: jsonHeaders(), body: JSON.stringify(ids ? { ids } : {}) }); } catch { /* ignore */ }
    load();
  };
  const unreadItems = data.items.filter((n) => !n.read_at);
  const shownItems = open ? data.items : unreadItems.slice(0, 5);
  if (data.items.length === 0) return null;
  return (
    <Alert severity={data.unread ? "warning" : "info"} sx={{ mb: 2, alignItems: "flex-start" }}
      action={
        <Stack direction="row" spacing={1}>
          {data.unread > 0 && <Button size="small" onClick={() => markRead()} sx={{ textTransform: "none" }}>Mark all read</Button>}
          <Button size="small" onClick={() => setOpen(!open)} sx={{ textTransform: "none" }}>{open ? "Show unread only" : "Show all"}</Button>
        </Stack>
      }>
      <b>Notifications{data.unread ? ` (${data.unread} new)` : ""}</b>
      {shownItems.length === 0 && <Typography variant="body2">No new notifications.</Typography>}
      {shownItems.map((n) => (
        <Typography key={n.id} variant="body2" sx={{ mt: 0.5, fontWeight: n.read_at ? 400 : 600 }}>
          • {n.message} <Typography component="span" variant="caption" color="text.secondary">({fmt(n.created_at)})</Typography>
          {!n.read_at && <Button size="small" onClick={() => markRead([n.id])} sx={{ textTransform: "none", ml: 1, py: 0 }}>Mark read</Button>}
        </Typography>
      ))}
    </Alert>
  );
}

// ───────── Lead brief: what the consultant who receives a lead sees (neutral label, customer facts, promises, restrictions) ─────────
export function LeadBriefDialog({ leadId, onClose }) {
  const [b, setB] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    fetch(`${API}/recycle/${leadId}/brief`, { headers: authHeader() }).then((r) => r.json())
      .then((d) => { if (!live) return; if (d.success) setB(d.brief); else setError(d.message || "Failed to load"); })
      .catch(() => live && setError("Request failed"));
    return () => { live = false; };
  }, [leadId]);
  const Row = ({ k, v }) => (<Typography variant="body2" sx={{ mb: 0.3 }}><b>{k}:</b> {v || "-"}</Typography>);
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{b ? b.label : "Assigned Lead"} {b && <Typography component="span" variant="body2" color="text.secondary">— {b.customer.name}</Typography>}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error">{error}</Alert>}
        {!b && !error && <Box sx={{ p: 3, textAlign: "center" }}><CircularProgress size={26} /></Box>}
        {b && (
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Customer</Typography>
              <Row k="Mobile" v={b.customer.contact} />
              {b.customer.alternate_contact && <Row k="Alternate" v={b.customer.alternate_contact} />}
              <Row k="Service" v={b.customer.service} />
              <Row k="Country" v={b.customer.countries.join(", ")} />
            </Box>
            <Alert severity="info" sx={{ py: 0 }}><b>Next action:</b> {b.next_action.text}{b.next_action.customer_confirmed ? " (customer-confirmed)" : ""}</Alert>
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Contact restrictions</Typography>
              {b.restrictions.items.length > 0
                ? <Alert severity="error" sx={{ py: 0 }}>{b.restrictions.items.map((x) => <div key={x}>• {x}</div>)}</Alert>
                : <Alert severity="success" sx={{ py: 0 }}>None recorded. Please avoid repeated or unwanted contact.</Alert>}
              {b.restrictions.permission_history.map((p, i) => (
                <Typography key={i} variant="caption" display="block" color="text.secondary">
                  {fmtD(p.at)} — {String(p.action).replace(/_/g, " ")}: {p.reason}
                </Typography>
              ))}
            </Box>
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Promised dates</Typography>
              {b.promised_dates.length === 0 ? <Typography variant="body2">None recorded.</Typography> : b.promised_dates.map((d, i) => (
                <Typography key={i} variant="body2">• {fmtD(d.date)}{d.rescheduled_from ? ` (moved from ${fmtD(d.rescheduled_from)})` : ""}</Typography>
              ))}
              <Typography variant="caption" color="text.secondary">Keep earlier promises consistent with what the customer was told.</Typography>
            </Box>
            {b.earlier_context && (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Earlier context</Typography>
                <Typography variant="body2">{b.earlier_context}</Typography>
              </Box>
            )}
            <Accordion disableGutters variant="outlined">
              <AccordionSummary expandIcon="▾"><Typography variant="subtitle2">Interaction history ({b.interaction_history.length})</Typography></AccordionSummary>
              <AccordionDetails>
                {b.interaction_history.length === 0 ? <Typography variant="body2">No earlier interactions recorded.</Typography> : b.interaction_history.map((h, i) => (
                  <Typography key={i} variant="body2" sx={{ mb: 0.7 }}>
                    <Typography component="span" variant="caption" color="text.secondary">{fmt(h.at)} · </Typography>
                    {h.kind === "attempt" ? `${h.channel}: ${h.outcome}` : "Note"}{h.note ? ` — ${h.note}` : ""}
                  </Typography>
                ))}
              </AccordionDetails>
            </Accordion>
          </Stack>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose} sx={{ textTransform: "none" }}>Close</Button></DialogActions>
    </Dialog>
  );
}

// ───────── Attempt + follow-up history (original date, every reschedule, reason, actor, time) ─────────
export function AttemptHistoryDialog({ leadId, leadName, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    fetch(`${API}/recycle/${leadId}/attempts`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => { if (!live) return; if (d.success) setData(d); else setError(d.message || "Failed to load"); })
      .catch(() => live && setError("Request failed"));
    return () => { live = false; };
  }, [leadId]);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Attempts &amp; follow-up history <Typography component="span" variant="body2" color="text.secondary">— {leadName}</Typography></DialogTitle>
      <DialogContent>
        {error && <Alert severity="error">{error}</Alert>}
        {!data && !error && <Box sx={{ p: 3, textAlign: "center" }}><CircularProgress size={26} /></Box>}
        {data && (
          <Stack spacing={2}>
            <Typography variant="subtitle2">Contact attempts (self-reported)</Typography>
            {data.attempts.length === 0 ? <Alert severity="info">No attempts logged yet.</Alert> : (
              <TableContainer component={Paper} sx={{ border: GRID }}>
                <Table size="small" sx={{ borderCollapse: "collapse" }}>
                  <TableHead><TableRow>
                    {["When", "Channel", "Outcome", "Duration", "Ref", "Next follow-up", "Logged by", "Note"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}
                  </TableRow></TableHead>
                  <TableBody>
                    {data.attempts.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{fmt(a.attempt_time)}</TableCell>
                        <TableCell sx={cell}>{label(CHANNELS, a.channel)}</TableCell>
                        <TableCell sx={cell}>{label(OUTCOMES, a.outcome)}</TableCell>
                        <TableCell sx={cell}>{a.duration_seconds != null ? `${a.duration_seconds}s` : "-"}</TableCell>
                        <TableCell sx={cell}>{a.call_ref || "-"}</TableCell>
                        <TableCell sx={cell}>{fmtD(a.next_followup_date)}{a.next_followup_date && a.customer_confirmed ? " ✓ customer-confirmed" : ""}</TableCell>
                        <TableCell sx={cell}>{a.actor_name || a.actor_id}<Typography variant="caption" display="block" color="text.secondary">{a.source === "self_reported" ? "Self-reported" : a.source}</Typography></TableCell>
                        <TableCell sx={cell}>{a.note || "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
            <Typography variant="subtitle2">Follow-up dates: original and every change</Typography>
            {data.followup_history.length === 0 ? <Alert severity="info">No follow-up dates recorded.</Alert> : (
              <TableContainer component={Paper} sx={{ border: GRID }}>
                <Table size="small" sx={{ borderCollapse: "collapse" }}>
                  <TableHead><TableRow>
                    {["Changed at", "From", "To", "Reason", "By", "Source"].map((h) => <TableCell key={h} sx={head}>{h}</TableCell>)}
                  </TableRow></TableHead>
                  <TableBody>
                    {data.followup_history.map((h, i) => (
                      <TableRow key={h.id}>
                        <TableCell sx={{ ...cell, whiteSpace: "nowrap" }}>{fmt(h.changed_at)}</TableCell>
                        <TableCell sx={cell}>{h.old_date ? fmtD(h.old_date) : (i === 0 ? "(original)" : "-")}</TableCell>
                        <TableCell sx={cell}>{fmtD(h.new_date)}</TableCell>
                        <TableCell sx={cell}>{h.reason || "-"}</TableCell>
                        <TableCell sx={cell}>{h.actor_name || h.actor_id || "-"}</TableCell>
                        <TableCell sx={cell}>{h.source === "note" ? "Follow-up note" : "Attempt log"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose} sx={{ textTransform: "none" }}>Close</Button></DialogActions>
    </Dialog>
  );
}


// Download a CSV through the API (the server logs every download)
export async function downloadCsv(path, filename) {
  try {
    const res = await fetch(`${API}${path}`, { headers: authHeader() });
    if (!res.ok) { let m = "Download failed"; try { m = (await res.json()).message || m; } catch { /* ignore */ } alert("❌ " + m); return; }
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch { alert("❌ Download failed"); }
}
