import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Alert, Box, Button, Chip, CircularProgress, Divider, FormControlLabel,
  Paper, Radio, RadioGroup, TextField, Typography,
} from "@mui/material";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";
const money = (paise) => `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})}`;
const displayDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("en-IN");
};
const estimatePayable = (request, discountAmount) => {
  const feePaise = Number(request.fee_paise);
  const discountPaise = Math.round(Number(discountAmount) * 100);
  const rateBp = Number(request.gst_rate_bp);
  if (!Number.isFinite(feePaise) || !Number.isFinite(discountPaise)
    || !Number.isFinite(rateBp) || discountPaise < 0 || discountPaise > feePaise) return null;

  const additionalPaise = (request.additional_services || [])
    .reduce((sum, line) => sum + Number(line.amount_paise || 0), 0);
  const otherServiceLinesPaise = (request.service_lines || []).slice(1)
    .reduce((sum, line) => sum + Number(line.amount_paise || 0), 0);
  const passThroughPaise = (request.pass_through_expenses || [])
    .reduce((sum, line) => sum + Number(line.amount_paise || 0), 0);

  if (request.price_mode === "inclusive") {
    return feePaise - discountPaise + otherServiceLinesPaise + additionalPaise + passThroughPaise;
  }

  const taxableBase = feePaise - discountPaise + otherServiceLinesPaise + additionalPaise;
  return taxableBase + Math.round((taxableBase * rateBp) / 10000) + passThroughPaise;
};

function Detail({ label, value, emphasis = false }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" sx={{ color: "#63748a", display: "block", mb: 0.25 }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          color: emphasis ? "#1d5ba7" : "#1d2c40",
          fontWeight: emphasis ? 750 : 600,
          overflowWrap: "anywhere",
        }}
      >
        {value || "—"}
      </Typography>
    </Box>
  );
}

export default function DiscountEmailAction() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [request, setRequest] = useState(null);
  const [action, setAction] = useState(searchParams.get("action") === "reject" ? "reject" : "approve");
  const [reason, setReason] = useState("");
  const [approvedAmount, setApprovedAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${API}/discount-requests/email-action/${encodeURIComponent(token)}`, {
      cache: "no-store",
      referrerPolicy: "no-referrer",
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) throw new Error(data.message || "This approval link is unavailable");
        if (active) {
          setRequest(data.request);
          setApprovedAmount((Number(data.request.requested_paise) / 100).toFixed(2));
        }
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  const submitDecision = async () => {
    setBusy(true);
    setError("");
    try {
      const decision = action === "reject" ? "reject" : "approve";
      const res = await fetch(`${API}/discount-requests/email-action/${encodeURIComponent(token)}`, {
        method: "POST",
        referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: decision,
          reason: reason.trim(),
          ...(decision === "approve" ? { approved_amount: Number(approvedAmount) } : {}),
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "The decision could not be saved");
      setSuccess(`Discount request #${data.request.id} ${decision === "approve" ? "approved" : "rejected"}.`);
      setRequest(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const applicantCount = request?.service_lines?.length
    ? request.service_lines.reduce((sum, line) => sum + Number(line.quantity || 1), 0)
    : request?.pax?.length || 0;
  const serviceName = request?.service_name || "Service";
  const serviceLabel = request?.service_country
    && !serviceName.toLowerCase().includes(String(request.service_country).toLowerCase())
    ? `${request.service_country} ${serviceName}`
    : serviceName;
  const selectedDiscount = action === "modify"
    ? approvedAmount
    : Number(request?.requested_paise || 0) / 100;
  const proposedPayable = request ? estimatePayable(request, selectedDiscount) : null;
  const discountPercent = request?.fee_paise
    ? ((Number(request.requested_paise) / Number(request.fee_paise)) * 100).toFixed(2)
    : "0.00";

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f1f5f9", px: { xs: 1.5, sm: 3 }, py: { xs: 2, sm: 5 } }}>
      <Paper
        elevation={0}
        sx={{
          maxWidth: 760,
          mx: "auto",
          overflow: "hidden",
          border: "1px solid #dce5ef",
          borderRadius: 3,
          boxShadow: "0 12px 36px rgba(27, 55, 91, 0.10)",
        }}
      >
        <Box sx={{
          px: { xs: 2, sm: 3 },
          py: 2,
          bgcolor: "#123d70",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}>
          <Box>
            <Typography variant="overline" sx={{ color: "#cfe1f8", fontWeight: 700, letterSpacing: 1.1 }}>
              VJC OVERSEAS · DIRECTOR
            </Typography>
            <Typography variant="h5" fontWeight={750} sx={{ lineHeight: 1.25 }}>
              Discount Approval
            </Typography>
          </Box>
          <Chip
            label={request ? `Pending Request #${request.id}` : "Pending Request"}
            size="small"
            sx={{ bgcolor: "#eaf3ff", color: "#174a80", fontWeight: 700 }}
          />
        </Box>

        <Box sx={{ p: { xs: 2, sm: 3 } }}>
          {loading && <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>}
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {success && <Alert severity="success">{success}</Alert>}
          {!loading && request && (
            <>
              <Box sx={{
                p: { xs: 1.75, sm: 2.25 },
                mb: 2.5,
                border: "1px solid #d8e8f7",
                borderRadius: 2,
                bgcolor: "#f2f8ff",
              }}>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" }, gap: 1.5 }}>
                  <Detail label="Customer" value={request.lead_name} />
                  <Detail label="Requested by" value={request.requested_by} />
                  <Detail label="Requested on" value={displayDate(request.requested_on)} />
                </Box>

                <Divider sx={{ my: 1.75, borderColor: "#dce8f4" }} />
                <Detail
                  label="Service(s)"
                  value={`${serviceLabel}${applicantCount ? ` (${applicantCount} ${applicantCount === 1 ? "Applicant" : "Applicants"})` : ""}`}
                />
                {request.service_lines?.length > 0 && (
                  <Box sx={{ mt: 1.25, overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, color: "#1d2c40" }}>
                      <thead>
                        <tr style={{ textAlign: "left", background: "#e7f1fb" }}>
                          {["Service", "Applicant Type", "Qty", "Unit Fee", "Amount"].map((heading) => (
                            <th key={heading} style={{ padding: "7px 8px" }}>{heading}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {request.service_lines.map((line, index) => (
                          <tr key={`${line.item_id}-${index}`} style={{ borderTop: "1px solid #dce8f4" }}>
                            <td style={{ padding: "7px 8px" }}>{line.service_name || "Service"}</td>
                            <td style={{ padding: "7px 8px" }}>{line.applicant_type || "Applicant"}</td>
                            <td style={{ padding: "7px 8px" }}>{line.quantity || 1}</td>
                            <td style={{ padding: "7px 8px" }}>{money(line.unit_price_paise)}</td>
                            <td style={{ padding: "7px 8px" }}>{money(line.amount_paise)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <Typography variant="caption" sx={{ color: "#63748a" }}>
                      The discount applies to the primary service only.
                    </Typography>
                  </Box>
                )}
                {(request.additional_services?.length > 0 || request.pass_through_expenses?.length > 0) && (
                  <Box sx={{ mt: 1.25, display: "grid", gap: 0.75 }}>
                    {request.additional_services?.map((line, index) => (
                      <Detail key={`taxable-${index}`} label="Additional service (taxable)" value={`${line.description} · ${money(line.amount_paise)}`} />
                    ))}
                    {request.pass_through_expenses?.map((line, index) => (
                      <Detail key={`pass-through-${index}`} label="Pass-through expense (no GST)" value={`${line.description} · ${money(line.amount_paise)}`} />
                    ))}
                  </Box>
                )}

                <Divider sx={{ my: 1.75, borderColor: "#dce8f4" }} />
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1.5 }}>
                  <Detail label="Primary service total" value={money(request.fee_paise)} />
                  <Detail label="Requested discount" value={`${money(request.requested_paise)} (${discountPercent}%)`} />
                  <Detail label="Proposed payable" value={proposedPayable == null ? "—" : money(proposedPayable)} emphasis />
                  <Detail label="Requested validity" value={`${request.validity_hours} hours`} />
                </Box>
                <Divider sx={{ my: 1.75, borderColor: "#dce8f4" }} />
                <Detail label="Reason" value={request.requested_reason} />
              </Box>

              <Typography variant="subtitle1" fontWeight={750} sx={{ color: "#25364c", mb: 1 }}>
                Approval Action
              </Typography>
              <RadioGroup
                row
                value={action}
                onChange={(event) => setAction(event.target.value)}
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "1fr 1.5fr 0.7fr" },
                  gap: 1,
                  mb: action === "modify" ? 1.5 : 2,
                }}
              >
                {[
                  { value: "approve", label: `Approve (${money(request.requested_paise)})`, color: "#168447" },
                  { value: "modify", label: "Approve with Modification", color: "#315f9d" },
                  { value: "reject", label: "Reject", color: "#ba3b3b" },
                ].map((option) => (
                  <FormControlLabel
                    key={option.value}
                    value={option.value}
                    control={<Radio size="small" sx={{ color: option.color, "&.Mui-checked": { color: option.color } }} />}
                    label={<Typography variant="body2" fontWeight={650}>{option.label}</Typography>}
                    sx={{
                      m: 0,
                      px: 1,
                      border: "1px solid",
                      borderColor: action === option.value ? option.color : "#dce3eb",
                      borderRadius: 1.5,
                      bgcolor: action === option.value ? `${option.color}0d` : "#fff",
                    }}
                  />
                ))}
              </RadioGroup>

              {action === "modify" && (
                <TextField
                  fullWidth
                  required
                  size="small"
                  type="number"
                  label="Approved discount amount (₹)"
                  value={approvedAmount}
                  onChange={(event) => setApprovedAmount(event.target.value)}
                  slotProps={{ htmlInput: { min: 0, max: Number(request.fee_paise) / 100, step: 0.01 } }}
                  sx={{ mb: 2 }}
                />
              )}
              <TextField
                fullWidth
                required
                multiline
                minRows={2}
                label="Approval Remarks"
                placeholder="Add the reason for your decision"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                sx={{ mb: 2 }}
              />
              <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.25, flexWrap: "wrap" }}>
                <Button variant="outlined" color="inherit" disabled={busy} onClick={() => navigate(-1)}>
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  color={action === "reject" ? "error" : "success"}
                  disabled={busy || !reason.trim() || (action !== "reject" && (!approvedAmount.trim() || proposedPayable == null))}
                  onClick={submitDecision}
                >
                  {busy
                    ? <CircularProgress size={20} color="inherit" />
                    : action === "reject" ? "Reject Request" : "Approve & Generate Code"}
                </Button>
              </Box>
            </>
          )}
        </Box>
      </Paper>
    </Box>
  );
}
