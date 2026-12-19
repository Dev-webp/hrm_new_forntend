// Create / edit an agreement draft. Everything is editable here; once "Create agreement" is pressed the
// agreement is locked on the server and nobody can edit it.
import { useEffect, useMemo, useState } from "react";
import {
  Alert, Box, Button, Checkbox, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Stack, TextField, Typography,
} from "@mui/material";
import { call, fetchFile } from "./agreementApi";
import { rupeesInWords, formatIndian } from "./amountWords";

const words = (v) => {
  const n = Number(v);
  if (v === "" || v === null || v === undefined || !Number.isInteger(n) || n < 0) return "";
  try { return `${rupeesInWords(n)} only`; } catch { return ""; }
};
const toNum = (v) => (v === "" || v === null || v === undefined ? NaN : Number(String(v).replace(/,/g, "")));

// Optional lines: the consultant can switch a line off if the client has no such detail.
const OPTIONAL = [
  ["father_name", "show_father_name", "S/O (father's name)"],
  ["date_of_birth", "show_date_of_birth", "Date of birth", "date"],
  ["occupation", "show_occupation", "Occupation"],
  ["email", "show_email", "Email"],
  ["passport_number", "show_passport", "Passport number"],
  ["phone", "show_phone", "Phone number"],
];

export default function AgreementDialog({ lead, invoices, services, agreementId, serviceKeyHint, invoiceIdHint, onClose, onChanged }) {
  const [step, setStep] = useState(agreementId ? "form" : "pick");
  const [invoiceId, setInvoiceId] = useState(invoiceIdHint || invoices[0]?.id || "");
  const [serviceKey, setServiceKey] = useState(serviceKeyHint || services[0]?.service_key || "");
  const [branches, setBranches] = useState([{ key: "HYD", label: "Hyderabad" }, { key: "BLR", label: "Bengaluru" }]);
  const [id, setId] = useState(agreementId || null);
  const [f, setF] = useState(null);
  const [problems, setProblems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);
  const invoiceTotal = useMemo(() => {
    const inv = invoices.find((i) => String(i.id) === String(invoiceId));
    return inv ? Math.round(Number(inv.total_amount ?? inv.grand_total ?? 0)) : null;
  }, [invoices, invoiceId]);

  const apply = (view) => {
    setF(view.agreement.fields);
    setProblems(view.problems || []);
  };

  useEffect(() => {
    if (!agreementId) return;
    setBusy(true);
    call(`/${agreementId}`).then(apply).catch((e) => setErr(e.message)).finally(() => setBusy(false));
  }, [agreementId]);

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const due = useMemo(() => {
    const t = toNum(f?.total_amount), p = toNum(f?.paid_amount);
    return Number.isFinite(t) && Number.isFinite(p) ? Math.max(t - p, 0) : 0;
  }, [f]);

  const start = async () => {
    setBusy(true); setErr("");
    try {
      const p = await call(`/prefill?invoice_id=${invoiceId}&service_key=${serviceKey}`);
      if (p.existing) {
        if (p.existing.status === "Draft") { setId(p.existing.id); const v = await call(`/${p.existing.id}`); apply(v); setStep("form"); }
        else setErr(`An agreement already exists for this invoice and service (${p.existing.agreement_no || p.existing.status}).`);
        return;
      }
      setBranches(p.branches || branches);
      setF(p.fields);
      setStep("form");
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  // Saves the draft (creates it the first time). Returns the agreement id, or null if it failed.
  const save = async () => {
    setErr("");
    try {
      const v = id
        ? await call(`/${id}`, { method: "PUT", body: { fields: f } })
        : await call("", { method: "POST", body: { invoice_id: Number(invoiceId), service_key: serviceKey, fields: f } });
      setId(v.agreement.id); apply(v); onChanged?.();
      return v.agreement.id;
    } catch (e) { setErr(e.message); setProblems(e.problems || []); return null; }
  };

  const run = (fn) => async () => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  const saveDraft = run(async () => { if (await save()) onClose(); });
  const preview = run(async () => {
    const aid = await save();
    if (!aid) return;
    try { await fetchFile(`/${aid}/preview`, { open: true }); } catch (e) { setErr(e.message); }
  });
  const create = run(async () => {
    setConfirm(false);
    const aid = await save();
    if (!aid) return;
    try {
      await call(`/${aid}/generate`, { method: "POST" });
      onChanged?.();
      await fetchFile(`/${aid}/pdf`, { name: "agreement.pdf" });
      onClose();
    } catch (e) { setErr(e.message); setProblems(e.problems || []); }
  });

  const text = (k, label, extra = {}) => (
    <TextField size="small" fullWidth label={label} value={f[k] ?? ""} onChange={(e) => set(k, e.target.value)} {...extra} />
  );
  const mismatch = invoiceTotal !== null && f && toNum(f.total_amount) !== invoiceTotal;

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        {step === "pick" ? "Create agreement" : `${services.find((s) => s.service_key === (serviceKey))?.name || "Agreement"} · ${lead.lead_name || ""}`}
      </DialogTitle>
      <DialogContent dividers>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        {problems.length > 0 && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            <b>Complete these before creating:</b>
            <ul style={{ margin: "4px 0 0 18px", padding: 0 }}>{problems.map((p) => <li key={p}>{p}</li>)}</ul>
          </Alert>
        )}

        {step === "pick" && (
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">Choose the invoice and the service this agreement is for.</Typography>
            {invoices.length > 1 && (
              <TextField select size="small" label="Invoice" value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
                {invoices.map((i) => <MenuItem key={i.id} value={i.id}>{i.invoice_number} · ₹{formatIndian(i.total_amount)}</MenuItem>)}
              </TextField>
            )}
            <TextField select size="small" label="Service" value={serviceKey} onChange={(e) => setServiceKey(e.target.value)}>
              {services.map((s) => <MenuItem key={s.service_key} value={s.service_key}>{s.name}</MenuItem>)}
            </TextField>
          </Stack>
        )}

        {step === "form" && !f && <CircularProgress size={24} />}
        {step === "form" && f && (
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
              <TextField select size="small" label="Branch" value={f.branch_key || "HYD"} onChange={(e) => set("branch_key", e.target.value)}>
                {branches.map((b) => <MenuItem key={b.key} value={b.key}>{b.label}</MenuItem>)}
              </TextField>
              {text("agreement_date", "Agreement date", { type: "date", InputLabelProps: { shrink: true } })}
              {text("client_name", "Client name")}
              {text("service_label", "Services opted")}
              {text("address", "Address (R/O)", { multiline: true, minRows: 2 })}
            </Box>

            <Box>
              <Typography fontWeight={700} sx={{ mb: 1 }}>Client details</Typography>
              <Typography variant="caption" color="text.secondary">Untick a line to leave it off the agreement.</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5, mt: 1 }}>
                {OPTIONAL.map(([k, show, label, type]) => (
                  <Stack key={k} direction="row" alignItems="center" spacing={0.5}>
                    <Checkbox size="small" checked={!!f[show]} onChange={(e) => set(show, e.target.checked)} />
                    {text(k, label, { type, disabled: !f[show], InputLabelProps: type ? { shrink: true } : undefined })}
                  </Stack>
                ))}
              </Box>
            </Box>

            <Box>
              <Typography fontWeight={700} sx={{ mb: 1 }}>Amount</Typography>
              {mismatch && (
                <Alert severity="info" sx={{ mb: 1.5 }}>
                  This total (₹{formatIndian(toNum(f.total_amount) || 0)}) is different from the invoice (₹{formatIndian(invoiceTotal)}). That is fine if you gave a discount.
                </Alert>
              )}
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                <Box>
                  {text("total_amount", "Total amount (₹)", { inputMode: "numeric" })}
                  <Typography variant="caption" color="text.secondary">{words(f.total_amount)}</Typography>
                </Box>
                <Box />
                <Box>
                  {text("paid_amount", "Paid amount (₹)", { inputMode: "numeric" })}
                  <Typography variant="caption" color="text.secondary">{words(f.paid_amount)}</Typography>
                </Box>
                {text("paid_date", "Paid date", { type: "date", InputLabelProps: { shrink: true } })}
                <Box>
                  <TextField size="small" fullWidth label="Due amount (₹)" value={due} disabled />
                  <Typography variant="caption" color="text.secondary">{due > 0 ? words(due) : "Nothing due: the due line is left off"}</Typography>
                </Box>
                {text("due_date", "Due date", { type: "date", InputLabelProps: { shrink: true }, disabled: due === 0 })}
              </Box>
            </Box>

            <Box>
              <Typography fontWeight={700} sx={{ mb: 1 }}>Values that change from time to time</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                {text("blocked_account_text", "Blocked account amount (page 4)")}
                {text("refund_days_text", "Refund clearing time (page 4)")}
              </Box>
            </Box>
            <Alert severity="info">The rest of the agreement text is fixed and cannot be changed here. After you press <b>Create agreement</b>, nothing can be edited.</Alert>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5, flexWrap: "wrap", gap: 1 }}>
        <Button onClick={onClose} disabled={busy} sx={{ textTransform: "none" }}>Close</Button>
        {step === "pick" && (
          <Button variant="contained" onClick={start} disabled={busy || !invoiceId || !serviceKey} sx={{ textTransform: "none" }}>
            {busy ? <CircularProgress size={18} /> : "Continue"}
          </Button>
        )}
        {step === "form" && f && (
          <>
            <Button onClick={saveDraft} disabled={busy} sx={{ textTransform: "none" }}>Save draft</Button>
            <Button onClick={preview} disabled={busy} sx={{ textTransform: "none" }}>Preview PDF</Button>
            <Button variant="contained" onClick={() => setConfirm(true)} disabled={busy} sx={{ textTransform: "none" }}>Create agreement</Button>
          </>
        )}
      </DialogActions>

      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>Create this agreement?</DialogTitle>
        <DialogContent>
          <Typography>
            The agreement will be locked. After this nobody can change the details or the amount. If something is wrong later, only the chairman can cancel it and start a new one.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)} sx={{ textTransform: "none" }}>Go back</Button>
          <Button variant="contained" onClick={create} sx={{ textTransform: "none" }}>Yes, create it</Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
}
