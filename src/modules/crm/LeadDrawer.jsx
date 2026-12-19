// Right-hand lead panel: actions, customer info, next follow-up, feedback and history.
import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import CallIcon from "@mui/icons-material/Call";
import { SideDrawer, StatusChip, UI, WhatsAppIconButton, WhatsAppLink } from "./ui";
import { LogDialog } from "./ContactAttemptTab";
import { TimelineDialog } from "./RecyclingQueueTab";
import SaleWizardDialog from "./SaleWizardDialog";
import DiscountRequestDialog from "./DiscountRequestDialog";
import AgreementCard from "./AgreementCard";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL ||
  (["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? "http://localhost:5000/api"
    : "https://invoice.vjcoverseas.com/api");
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });
const jsonHeaders = () => ({ "Content-Type": "application/json", ...authHeader() });
const IST = { timeZone: "Asia/Kolkata" };
const fmtDate = (v) => (v ? new Date(v).toLocaleDateString("en-GB", IST) : "—");
const fmtDateTime = (v) => (v ? new Date(v).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", ...IST }) : "—");
const loadApprovedDiscounts = async (leadId) => {
  const response = await fetch(`${API}/discount-requests`, { headers: authHeader() });
  const data = await response.json();
  if (!data.success) throw new Error(data.message || "Could not load approved discounts");
  return (data.requests || []).filter((request) =>
    Number(request.lead_id) === Number(leadId)
    && request.status === "Approved"
    && request.display_status !== "Expired"
    && !request.used_at
    && !request.used_invoice_id
    && !request.invoice_id
    && request.expires_at
    && new Date(request.expires_at).getTime() > Date.now()
  );
};

function Field({ label, children }) {
  return (
    <Box>
      <Typography variant="caption" sx={{ color: UI.muted }}>{label}</Typography>
      <Typography sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{children || "—"}</Typography>
    </Box>
  );
}

export default function LeadDrawer({ lead, onClose, onFollowup, onNotes, onChanged }) {
  const [dlg, setDlg] = useState(null); // "attempt" | "timeline" | "discount" | "sale"
  const [busy, setBusy] = useState(false);
  const [hist, setHist] = useState({ loading: true, items: [], error: "" });
  const [approvedDiscounts, setApprovedDiscounts] = useState([]);
  const [discountLoadError, setDiscountLoadError] = useState("");
  const [approvedDiscountId, setApprovedDiscountId] = useState("");
  const leadId = lead?.id;

  useEffect(() => {
    if (!leadId) return undefined;
    let live = true;
    Promise.all([
      fetch(`${API}/leads/${leadId}/notes`, { headers: authHeader() }).then((r) => r.json()).catch((e) => { console.error('Notes fetch error:', e); return { success: false, error: e.message }; }),
      fetch(`${API}/leads/${leadId}/followups`, { headers: authHeader() }).then((r) => r.json()).catch((e) => { console.error('Followups fetch error:', e); return { success: false, error: e.message }; }),
    ])
      .then(([n, f]) => {
        if (!live) return;
        if (!n.success && !f.success) throw new Error(`load failed - notes: ${n.message || n.error}, followups: ${f.message || f.error}`);
        const notes = (n.notes || []).map((x) => ({
          kind: "Feedback", when: x.created_at, by: x.commented_by_name, text: x.remark,
        }));
        const reminders = (f.followups || []).map((x) => ({
          kind: x.done ? "Reminder (done)" : "Reminder",
          when: x.created_at,
          by: x.commented_by_name,
          text: [
            x.remark,
            x.reminder_date ? `Remind on ${fmtDate(x.reminder_date)}` : "",
            x.reminder_time || "",
          ].filter(Boolean).join(" · "),
        }));
        const items = [...notes, ...reminders].sort((a, b) => new Date(b.when) - new Date(a.when));
        setHist({ loading: false, items, error: "" });
      })
      .catch((e) => { if (live) setHist({ loading: false, items: [], error: e.message || "Could not load feedback and history." }); });
    return () => { live = false; };
  }, [leadId]);

  useEffect(() => {
    if (!leadId) return undefined;
    let live = true;
    loadApprovedDiscounts(leadId)
      .then((requests) => {
        if (live) {
          setApprovedDiscounts(requests);
          setDiscountLoadError("");
        }
      })
      .catch((error) => { if (live) setDiscountLoadError(error.message); });
    return () => { live = false; };
  }, [leadId]);

  if (!lead) return null;

  const submitAttempt = async (l, body) => {
    setBusy(true);
    try {
      const r = await fetch(`${API}/recycle/${l.id}/attempt`, { method: "POST", headers: jsonHeaders(), body: JSON.stringify(body) }).then((x) => x.json());
      if (!r.success) alert("Could not save: " + (r.message || "failed"));
      else { setDlg(null); onChanged?.(); }
    } catch { alert("Could not save: request failed"); }
    setBusy(false);
  };

  const btn = { textTransform: "none", minHeight: 44 };
  const card = { bgcolor: "#fff", border: `1px solid ${UI.border}`, borderRadius: "10px", p: 2 };
  return (
    <SideDrawer open onClose={onClose} title={lead.lead_name || "Lead"}>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
        <StatusChip status={lead.status} />
        <Typography variant="body2" sx={{ color: UI.muted }}>
          {[(lead.interested_countries || []).join(", "), lead.service_type].filter(Boolean).join(" · ")}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
        <Button variant="contained" startIcon={<CallIcon />} component="a" href={`tel:${lead.contact_number}`} sx={{ ...btn, bgcolor: UI.teal, "&:hover": { bgcolor: "#095a54" } }}>Call</Button>
        <WhatsAppIconButton number={lead.contact_number} />
        <Button variant="outlined" onClick={() => setDlg("attempt")} sx={btn}>Log Attempt</Button>
        <Button variant="outlined" onClick={() => onFollowup?.(lead)} sx={btn}>Set Follow-up</Button>
        <Button variant="outlined" onClick={() => onNotes?.(lead)} sx={btn}>Notes ({lead.notes_count || 0})</Button>
        <Button variant="outlined" onClick={() => setDlg("timeline")} sx={btn}>Timeline</Button>
        <Button variant="outlined" onClick={() => setDlg("discount")} sx={{ ...btn, borderColor: "#E3A648", color: "#7A4000" }}>Discount Request</Button>
        <Button variant="contained" onClick={() => { setApprovedDiscountId(""); setDlg("sale"); }} sx={{ ...btn, bgcolor: UI.teal, "&:hover": { bgcolor: "#095a54" } }}>Convert to Sale</Button>
      </Stack>
      {discountLoadError && <Alert severity="error">{discountLoadError}</Alert>}
      {approvedDiscounts.map((request) => (
        <Button
          key={request.id}
          variant="contained"
          onClick={() => { setApprovedDiscountId(String(request.id)); setDlg("sale"); }}
          sx={{ ...btn, mt: 1, bgcolor: UI.teal, "&:hover": { bgcolor: "#095a54" } }}
        >
          Create Invoice for Approved Discount #{request.id}
        </Button>
      ))}
      <Typography variant="caption" sx={{ color: UI.muted }}>
        Log Attempt is self-reported and saved with your name and server time. Change the status from the Status column in the list.
        Discount Request and Convert to Sale follow the existing approval rules.
      </Typography>

      <AgreementCard lead={lead} />

      <Box sx={card}>
        <Typography fontWeight={700} sx={{ mb: 1.5 }}>Customer information</Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 2 }}>
          <Field label="Mobile"><WhatsAppLink number={lead.contact_number} /></Field>
          <Field label="Alternate mobile">{lead.alternate_contact_number}</Field>
          <Field label="Email">{lead.email}</Field>
          <Field label="Source">{lead.source}</Field>
          <Field label="Service">{lead.service_type}</Field>
          <Field label="Destination">{(lead.interested_countries || []).join(", ")}</Field>
          <Field label="Branch">{lead.branch}</Field>
          <Field label="Assigned to">{lead.assigned_to_name || "Not assigned"}</Field>
          <Field label="Assigned by">{lead.assigned_by_name}</Field>
          <Field label="Created">{fmtDateTime(lead.created_at)}</Field>
          <Field label="Last updated">{fmtDateTime(lead.latest_activity_at || lead.updated_at)}</Field>
          <Field label="SLA deadline">{fmtDateTime(lead.sla_deadline)}</Field>
        </Box>
      </Box>

      <Box sx={card}>
        <Typography fontWeight={700} sx={{ mb: 0.5 }}>Last remark</Typography>
        <Typography>{lead.last_remark || "—"}</Typography>
      </Box>

      <Box sx={card}>
        <Typography fontWeight={700} sx={{ mb: 1.5, flexShrink: 0 }}>Feedback &amp; history</Typography>
        <Box sx={{ maxHeight: "60vh", minHeight: "200px", overflowY: "auto", pr: 0.5 }}>
          {hist.loading && <CircularProgress size={22} />}
          {!hist.loading && hist.error && <Typography color="error">{hist.error}</Typography>}
          {!hist.loading && !hist.error && hist.items.length === 0 && (
            <Typography color="text.secondary">No feedback or history yet.</Typography>
          )}
          {!hist.loading && !hist.error && hist.items.map((h, i) => (
            <Box key={i} sx={{ py: 1.5, borderBottom: `1px solid ${UI.border}`, "&:last-child": { borderBottom: "none" } }}>
              <Stack direction="row" spacing={1} alignItems="baseline" flexWrap="wrap" useFlexGap sx={{ mb: 0.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: UI.teal }}>{h.kind}</Typography>
                <Typography variant="caption" sx={{ color: UI.muted }}>{fmtDateTime(h.when)}</Typography>
                {h.by && <Typography variant="caption" sx={{ color: UI.muted }}>· {h.by}</Typography>}
              </Stack>
              <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.6 }}>{h.text}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {dlg === "attempt" && <LogDialog lead={lead} preset={{}} busy={busy} onClose={() => setDlg(null)} onSubmit={submitAttempt} />}
      {dlg === "timeline" && <TimelineDialog lead={lead} onClose={() => setDlg(null)} />}
      {dlg === "discount" && (
        <DiscountRequestDialog
          open
          lead={lead}
          onClose={() => setDlg(null)}
          onSuccess={() => { setDlg(null); onChanged?.(); }}
        />
      )}
      {dlg === "sale" && (
        <SaleWizardDialog
          open
          lead={lead}
          approvedDiscountId={approvedDiscountId}
          onClose={() => setDlg(null)}
          onSuccess={async () => {
            setDlg(null);
            setApprovedDiscountId("");
            try {
              setApprovedDiscounts(await loadApprovedDiscounts(leadId));
              setDiscountLoadError("");
            } catch (error) {
              setDiscountLoadError(error.message);
            }
            onChanged?.();
          }}
        />
      )}
    </SideDrawer>
  );
}
