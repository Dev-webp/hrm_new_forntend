// "Agreement" card in the lead drawer. Shows only once the lead has an approved invoice.
import { useCallback, useEffect, useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, Radio, RadioGroup, Stack, TextField, Typography,
} from "@mui/material";
import { UI } from "./ui";
import AgreementDialog from "./AgreementDialog";
import { call, fetchFile, roleFromToken } from "./agreementApi";

const COLORS = { Draft: "default", Generated: "warning", Signed: "success", Cancelled: "error" };
const fmt = (v) => (v ? new Date(v).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" }) : "");
const MAX = 15 * 1024 * 1024;

function UploadDialog({ agreement, onClose, onDone }) {
  const [method, setMethod] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = (e) => {
    const f = e.target.files?.[0];
    if (f && f.size > MAX) { setErr("The file is larger than 15 MB"); e.target.value = ""; return; }
    setErr(""); setFile(f || null);
  };
  const submit = async () => {
    setBusy(true); setErr("");
    try {
      const form = new FormData();
      form.append("method", method);
      form.append("file", file);
      await call(`/${agreement.id}/signed`, { method: "POST", form });
      onDone();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Upload signed agreement</DialogTitle>
      <DialogContent>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <Typography variant="body2" sx={{ mb: 1 }}>How was it signed?</Typography>
        <RadioGroup value={method} onChange={(e) => setMethod(e.target.value)}>
          <FormControlLabel value="Physical" control={<Radio />} label="Signed on paper (client came to the office, or signed the printed copy)" />
          <FormControlLabel value="Uploaded" control={<Radio />} label="Client signed and sent it back (scan or photo)" />
        </RadioGroup>
        <Box sx={{ mt: 2 }}>
          <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={pick} />
          <Typography variant="caption" color="text.secondary" display="block">PDF, JPG or PNG, up to 15 MB. Make sure every page and both signatures are visible.</Typography>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy} sx={{ textTransform: "none" }}>Cancel</Button>
        <Button variant="contained" onClick={submit} disabled={busy || !method || !file} sx={{ textTransform: "none" }}>
          {busy ? <CircularProgress size={18} /> : "Save signed copy"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function CancelDialog({ agreement, onClose, onDone }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async () => {
    setBusy(true); setErr("");
    try { await call(`/${agreement.id}/cancel`, { method: "POST", body: { reason } }); onDone(); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Cancel {agreement.agreement_no}</DialogTitle>
      <DialogContent>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <Typography variant="body2" sx={{ mb: 1.5 }}>
          A cancelled agreement stays in the record and cannot be used. You can then create a new one.
        </Typography>
        <TextField fullWidth multiline minRows={2} label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy} sx={{ textTransform: "none" }}>Keep it</Button>
        <Button color="error" variant="contained" onClick={submit} disabled={busy || reason.trim().length < 5} sx={{ textTransform: "none" }}>Cancel agreement</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AgreementCard({ lead }) {
  const leadId = lead?.id;
  const [data, setData] = useState({ invoices: [], agreements: [] });
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [dlg, setDlg] = useState(null); // { type: 'form'|'upload'|'cancel', agreement? }
  const isChairman = roleFromToken() === "chairman";

  const load = useCallback(async () => {
    try {
      const [e, s] = await Promise.all([call(`/eligible?lead_id=${leadId}`), call("/services")]);
      setData(e); setServices(s.services || []); setErr("");
    } catch (x) { setErr(x.message); }
    setLoading(false);
  }, [leadId]);
  useEffect(() => { if (leadId) load(); }, [leadId, load]);

  const act = async (fn) => { try { setErr(""); await fn(); } catch (e) { setErr(e.message); } };
  const recreate = (a) => act(async () => { const v = await call(`/${a.id}/recreate`, { method: "POST" }); await load(); setDlg({ type: "form", agreement: v.agreement }); });

  // The button appears only after an invoice is approved.
  if (loading) return null;
  if (!data.invoices.length && !data.agreements.length) return null;

  const svcName = (k) => services.find((s) => s.service_key === k)?.name || k;
  const btn = { textTransform: "none" };
  return (
    <Box sx={{ bgcolor: "#fff", border: `1px solid ${UI.border}`, borderRadius: "10px", p: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap spacing={1} sx={{ mb: 1 }}>
        <Typography fontWeight={700}>Service agreement</Typography>
        {data.invoices.length > 0 && services.length > 0 && (
          <Button variant="contained" size="small" onClick={() => setDlg({ type: "form" })} sx={{ ...btn, bgcolor: UI.teal, "&:hover": { bgcolor: "#095a54" } }}>
            Create Agreement
          </Button>
        )}
      </Stack>
      {err && <Alert severity="error" sx={{ mb: 1 }}>{err}</Alert>}
      {data.agreements.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          The invoice is approved. Create the agreement, print it, get it signed, then upload the signed copy.
        </Typography>
      )}
      {data.agreements.map((a) => (
        <Box key={a.id} sx={{ py: 1.25, borderTop: `1px solid ${UI.border}` }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography sx={{ fontWeight: 600 }}>{a.agreement_no || "Draft"}</Typography>
            <Chip size="small" label={a.status} color={COLORS[a.status] || "default"} />
            <Typography variant="body2" color="text.secondary">{svcName(a.service_key)}</Typography>
            {a.signed_at && <Typography variant="caption" color="text.secondary">signed {fmt(a.signed_at)} ({a.sign_method})</Typography>}
            {a.status === "Cancelled" && <Typography variant="caption" color="text.secondary">{a.cancel_reason}</Typography>}
          </Stack>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
            {a.status === "Draft" && <Button size="small" variant="outlined" sx={btn} onClick={() => setDlg({ type: "form", agreement: a })}>Continue editing</Button>}
            {a.status !== "Draft" && a.status !== "Cancelled" && (
              <Button size="small" variant="outlined" sx={btn} onClick={() => act(() => fetchFile(`/${a.id}/pdf`, { name: `${a.agreement_no}.pdf` }))}>Download to print</Button>
            )}
            {a.status === "Generated" && <Button size="small" variant="contained" sx={btn} onClick={() => setDlg({ type: "upload", agreement: a })}>Upload signed copy</Button>}
            {a.status === "Signed" && (
              <Button size="small" variant="outlined" sx={btn} onClick={() => act(() => fetchFile(`/${a.id}/signed-file`, { name: a.signed_file_name || "signed.pdf" }))}>Download signed copy</Button>
            )}
            {isChairman && (a.status === "Generated" || a.status === "Signed") && (
              <Button size="small" color="error" sx={btn} onClick={() => setDlg({ type: "cancel", agreement: a })}>Cancel</Button>
            )}
            {a.status === "Cancelled" && <Button size="small" variant="outlined" sx={btn} onClick={() => recreate(a)}>Create new from this</Button>}
          </Stack>
        </Box>
      ))}
      {data.agreements.some((a) => a.status === "Generated") && (
        <Alert severity="warning" sx={{ mt: 1 }}>Not signed yet. A case officer can be assigned only after the signed copy is uploaded.</Alert>
      )}

      {dlg?.type === "form" && (
        <AgreementDialog
          lead={lead}
          invoices={data.invoices}
          services={services}
          agreementId={dlg.agreement?.id}
          serviceKeyHint={dlg.agreement?.service_key}
          invoiceIdHint={dlg.agreement?.invoice_id}
          onClose={() => setDlg(null)}
          onChanged={load}
        />
      )}
      {dlg?.type === "upload" && <UploadDialog agreement={dlg.agreement} onClose={() => setDlg(null)} onDone={() => { setDlg(null); load(); }} />}
      {dlg?.type === "cancel" && <CancelDialog agreement={dlg.agreement} onClose={() => setDlg(null)} onDone={() => { setDlg(null); load(); }} />}
    </Box>
  );
}
