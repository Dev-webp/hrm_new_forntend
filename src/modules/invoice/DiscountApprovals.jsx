import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions,
  DialogContent, DialogTitle, Divider, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Typography,
} from "@mui/material";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });
const money = (paise) => `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const isChairman = (() => {
  try { return JSON.parse(localStorage.getItem("vjc_invoice_user") || "{}").role === "chairman"; }
  catch { return false; }
})();
const canViewDiscountReports = (() => {
  try {
    return ["chairman", "mis-executive"].includes(
      JSON.parse(localStorage.getItem("vjc_invoice_user") || "{}").role
    );
  } catch {
    return false;
  }
})();
const rupees = (value) => value == null
  ? "—"
  : `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dateTime = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString("en-IN");
};
const displayValue = (value) => value == null || value === "" ? "—" : value;
const previewForDiscount = (request, discountAmount) => {
  const feePaise = Number(request.fee_paise);
  const discountPaise = Math.round(Number(discountAmount) * 100);
  const rateBp = Number(request.gst_rate_bp);
  if (!Number.isFinite(feePaise) || !Number.isFinite(discountPaise)
    || !Number.isFinite(rateBp) || discountPaise < 0 || discountPaise > feePaise) return null;

  const additionalServices = Array.isArray(request.additional_services) ? request.additional_services : [];
  const passThroughExpenses = Array.isArray(request.pass_through_expenses) ? request.pass_through_expenses : [];
  const serviceLines = Array.isArray(request.service_lines) ? request.service_lines : [];
  const additionalPaise = additionalServices.reduce((sum, line) => sum + Number(line.amount_paise || 0), 0);
  const otherServiceLinesPaise = serviceLines.slice(1)
    .reduce((sum, line) => sum + Number(line.amount_paise || 0), 0);
  const taxableAdditionalPaise = additionalPaise + otherServiceLinesPaise;
  const passThroughPaise = passThroughExpenses.reduce((sum, line) => sum + Number(line.amount_paise || 0), 0);

  if (request.price_mode === "inclusive") {
    const corePayable = feePaise - discountPaise;
    const coreBase = Math.round((corePayable * 10000) / (10000 + rateBp));
    const additionalBase = Math.round((taxableAdditionalPaise * 10000) / (10000 + rateBp));
    return {
      fee_paise: feePaise,
      discount_paise: discountPaise,
      base_paise: coreBase + additionalBase,
      gst_paise: corePayable - coreBase + taxableAdditionalPaise - additionalBase,
      additional_services_paise: additionalPaise,
      other_service_lines_paise: otherServiceLinesPaise,
      pass_through_paise: passThroughPaise,
      payable_paise: corePayable + taxableAdditionalPaise + passThroughPaise,
    };
  }

  const base = feePaise - discountPaise + taxableAdditionalPaise;
  const gst = Math.round((base * rateBp) / 10000);
  return {
    fee_paise: feePaise,
    discount_paise: discountPaise,
    base_paise: base,
    gst_paise: gst,
    additional_services_paise: additionalPaise,
    other_service_lines_paise: otherServiceLinesPaise,
    pass_through_paise: passThroughPaise,
    payable_paise: base + gst + passThroughPaise,
  };
};

function DetailField({ label, value }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" sx={{ overflowWrap: "anywhere", fontWeight: 500 }}>
        {displayValue(value)}
      </Typography>
    </Box>
  );
}

export default function DiscountApprovals({ onViewDiscountReports }) {
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.replace(/\/invoice\/discount-approvals.*$/, "");
  const viewDiscountReports = onViewDiscountReports
    || (() => navigate(`${basePath}/invoice/reports?report=discountAnalytics`));
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [action, setAction] = useState(null);
  const [reason, setReason] = useState("");
  const [approvedAmount, setApprovedAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [creatingInvoiceId, setCreatingInvoiceId] = useState(null);
  const [refreshingLinks, setRefreshingLinks] = useState(false);
  const [detailsRow, setDetailsRow] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/discount-requests`, { headers: authHeader() });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Failed to load discount requests");
      setRows(data.requests || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch(`${API}/discount-requests`, { headers: authHeader() })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) throw new Error(data.message || "Failed to load discount requests");
        if (active) setRows(data.requests || []);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const openAction = (row, kind) => {
    setAction({ row, kind });
    setReason("");
    setApprovedAmount(row.requested_paise ? (Number(row.requested_paise) / 100).toFixed(2) : "");
  };

  const openDetails = async (row, approvedAmountOverride) => {
    setDetailsRow(row);
    setDetailsLoading(true);
    setDetailsError("");
    try {
      const res = await fetch(`${API}/discount-requests/${row.id}`, { headers: authHeader() });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Could not load request details");
      const currentPreview = approvedAmountOverride === undefined
        ? null
        : previewForDiscount(data.request, approvedAmountOverride);
      setDetailsRow({
        ...data.request,
        ...(currentPreview ? {
          invoice_preview: currentPreview,
          invoice_preview_note: "Estimate based on the approved amount currently entered in the approval form.",
        } : {}),
      });
    } catch (err) {
      setDetailsError(err.message || "Could not load request details");
    } finally {
      setDetailsLoading(false);
    }
  };

  const submitAction = async () => {
    if (!reason.trim()) return;
    setBusy(true);
    try {
      const body = action.kind === "approve"
        ? { reason: reason.trim(), approved_amount: Number(approvedAmount) }
        : { reason: reason.trim() };
      const res = await fetch(`${API}/discount-requests/${action.row.id}/${action.kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Action failed");
      setAction(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const createInvoice = async (row) => {
    setCreatingInvoiceId(row.id);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`${API}/discount-requests/${row.id}/create-invoice`, {
        method: "POST",
        headers: authHeader(),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Invoice creation failed");
      await load();
      setSuccess(`Invoice ${data.invoice.invoice_number} created and sent for approval.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingInvoiceId(null);
    }
  };

  const resendMissingLinks = async () => {
    setRefreshingLinks(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`${API}/discount-requests/resend-missing-emails`, {
        method: "POST",
        headers: authHeader(),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Could not refresh approval emails");
      setSuccess(`${data.resent || 0} pending request email(s) sent with approval links.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshingLinks(false);
    }
  };

  if (loading) return <CircularProgress />;

  const statusColor = (status) => ({
    Pending: "warning", Approved: "success", Used: "info",
    Rejected: "error", Expired: "default",
  }[status] || "default");

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3, gap: 2 }}>
        <Typography variant="h4" fontWeight="bold">Discount Approvals</Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 1 }}>
          {canViewDiscountReports && (
            <Button variant="contained" onClick={viewDiscountReports}>
              View Discount Reports
            </Button>
          )}
          {isChairman && (
            <Button
              variant="outlined"
              disabled={refreshingLinks}
              onClick={resendMissingLinks}
            >
              {refreshingLinks ? <CircularProgress size={18} /> : "Send Missing Approval Links"}
            </Button>
          )}
        </Box>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>{success}</Alert>}
      <TableContainer component={Paper}>
        <Table>
          <TableHead sx={{ bgcolor: "#f5f7fa" }}>
            <TableRow>
              <TableCell><b>Request</b></TableCell>
              <TableCell><b>Lead / Customer</b></TableCell>
              <TableCell><b>Requested</b></TableCell>
              <TableCell><b>Approved / Code</b></TableCell>
              <TableCell><b>Status</b></TableCell>
              <TableCell><b>Validity</b></TableCell>
              <TableCell><b>Actions</b></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>#{row.id}</TableCell>
                <TableCell>
                  {row.customer_id ? `Customer #${row.customer_id}` : `Lead #${row.lead_id}`}
                </TableCell>
                <TableCell>{money(row.requested_paise)}</TableCell>
                <TableCell>
                  {row.approved_paise != null ? money(row.approved_paise) : "—"}
                  {row.discount_code && <Typography variant="caption" display="block">{row.discount_code}</Typography>}
                </TableCell>
                <TableCell><Chip size="small" label={row.display_status || row.status} color={statusColor(row.display_status || row.status)} /></TableCell>
                <TableCell>{row.expires_at ? new Date(row.expires_at).toLocaleString("en-IN") : `${row.validity_hours} hours`}</TableCell>
                <TableCell>
                  <Button size="small" variant="text" sx={{ mr: 1 }}
                    disabled={detailsLoading}
                    onClick={() => openDetails(row)}>View Details</Button>
                  {row.status === "Pending" && (
                    <>
                      <Button size="small" variant="contained" color="success" sx={{ mr: 1 }}
                        onClick={() => openAction(row, "approve")}>Approve</Button>
                      <Button size="small" variant="outlined" color="error"
                        onClick={() => openAction(row, "reject")}>Reject</Button>
                    </>
                  )}
                  {isChairman && row.status === "Approved" && row.display_status !== "Expired"
                    && !row.used_at && !row.used_invoice_id && !row.invoice_id && (
                    <Button size="small" variant="contained" color="primary"
                      disabled={creatingInvoiceId === row.id}
                      onClick={() => createInvoice(row)}>
                      {creatingInvoiceId === row.id ? <CircularProgress size={16} color="inherit" /> : "Create Invoice"}
                    </Button>
                  )}
                  {row.invoice_number && <Typography variant="caption" display="block">Invoice {row.invoice_number}</Typography>}
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}>No discount requests.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={!!action} onClose={() => !busy && setAction(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{action?.kind === "approve" ? "Approve Discount" : "Reject Discount"}</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {action && (
            <Button size="small" sx={{ mb: 2, display: "block" }} disabled={detailsLoading}
              onClick={() => openDetails(action.row, approvedAmount)}>
              View Customer &amp; Invoice Details
            </Button>
          )}
          {action?.kind === "approve" && (
            <TextField fullWidth label="Approved Amount (₹)" type="number" size="small" sx={{ mb: 2 }}
              value={approvedAmount} onChange={(e) => setApprovedAmount(e.target.value)} />
          )}
          <TextField fullWidth required multiline minRows={2} label="Reason"
            value={reason} onChange={(e) => setReason(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAction(null)} disabled={busy}>Cancel</Button>
          <Button variant="contained" onClick={submitAction} disabled={busy || !reason.trim()}
            color={action?.kind === "approve" ? "success" : "error"}>
            {busy ? <CircularProgress size={18} /> : action?.kind === "approve" ? "Approve" : "Reject"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!detailsRow} onClose={() => setDetailsRow(null)} maxWidth="md" fullWidth>
        <DialogTitle>
          Discount Request #{detailsRow?.id} — Full Details
          {detailsRow?.customer_name && (
            <Typography component="div" variant="subtitle2" color="text.secondary">{detailsRow.customer_name}</Typography>
          )}
        </DialogTitle>
        <DialogContent dividers>
          {detailsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}><CircularProgress /></Box>
          ) : detailsError ? (
            <Alert severity="error">{detailsError}</Alert>
          ) : detailsRow && (
            <>
              <Typography variant="h6" sx={{ mb: 1 }}>Customer Details</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5, mb: 2 }}>
                <DetailField label="Customer" value={detailsRow.customer_name} />
                <DetailField label="Email" value={detailsRow.customer_email} />
                <DetailField label="Phone" value={detailsRow.customer_phone} />
                <DetailField label="Alternate Phone" value={detailsRow.customer_alternate_phone} />
                <DetailField label="Company" value={detailsRow.customer_company} />
                <DetailField label="GSTIN" value={detailsRow.customer_gstin} />
                <DetailField
                  label="Address"
                  value={[
                    detailsRow.customer_address,
                    detailsRow.customer_city,
                    detailsRow.customer_state,
                    detailsRow.customer_pincode,
                  ].filter(Boolean).join(", ")}
                />
                <DetailField label="Lead ID" value={detailsRow.lead_id} />
              </Box>

              <Divider sx={{ my: 2 }} />
              <Typography variant="h6" sx={{ mb: 1 }}>Service &amp; Discount Request</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5, mb: 2 }}>
                <DetailField label="Service" value={detailsRow.service_name || detailsRow.service_type} />
                <DetailField label="Category / Country" value={[detailsRow.service_category, detailsRow.service_country].filter(Boolean).join(" / ")} />
                <DetailField label="Service Description" value={detailsRow.service_description} />
                <DetailField label="Price Mode" value={detailsRow.price_mode} />
                <DetailField label="Original Fee" value={money(detailsRow.fee_paise)} />
                <DetailField label="GST Rate" value={`${(Number(detailsRow.gst_rate_bp || 0) / 100).toFixed(2)}%`} />
                <DetailField label="Requested Discount" value={money(detailsRow.requested_paise)} />
                <DetailField label="Approved Discount" value={detailsRow.approved_paise == null ? "Pending decision" : money(detailsRow.approved_paise)} />
                <DetailField label="Status" value={detailsRow.display_status || detailsRow.status} />
                <DetailField label="Discount Code" value={detailsRow.discount_code} />
                <DetailField label="Request Reason" value={detailsRow.requested_reason} />
                <DetailField label="Decision Reason" value={detailsRow.decision_reason} />
                <DetailField label="Requested At" value={dateTime(detailsRow.created_at)} />
                <DetailField label="Valid Until" value={dateTime(detailsRow.expires_at)} />
              </Box>

              {(Array.isArray(detailsRow.pax) && detailsRow.pax.length > 0) && (
                <>
                  <Typography variant="subtitle1" sx={{ mb: 0.5 }}>Travelers (Pax)</Typography>
                  <Typography variant="body2" sx={{ mb: 2 }}>
                    {detailsRow.pax.map((traveler) => traveler.name).filter(Boolean).join(", ")}
                  </Typography>
                </>
              )}
              {Array.isArray(detailsRow.service_lines) && detailsRow.service_lines.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ mb: 0.5 }}>Services for Applicants</Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><b>Service</b></TableCell>
                        <TableCell><b>Applicant Type</b></TableCell>
                        <TableCell align="right"><b>Qty</b></TableCell>
                        <TableCell align="right"><b>Unit Fee</b></TableCell>
                        <TableCell align="right"><b>Amount</b></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {detailsRow.service_lines.map((line, index) => (
                        <TableRow key={`${line.item_id}-${index}`}>
                          <TableCell>{line.service_name || "Service"}</TableCell>
                          <TableCell>{line.applicant_type || "Applicant"}</TableCell>
                          <TableCell align="right">{line.quantity || 1}</TableCell>
                          <TableCell align="right">{money(line.unit_price_paise)}</TableCell>
                          <TableCell align="right">{money(line.amount_paise)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <Typography variant="caption" color="text.secondary">
                    The requested discount applies to the primary service only.
                  </Typography>
                </Box>
              )}
              {[
                { label: "Additional Services (taxable)", rows: detailsRow.additional_services },
                { label: "Pass-Through Expenses (no GST)", rows: detailsRow.pass_through_expenses },
              ].map(({ label, rows }) => Array.isArray(rows) && rows.length > 0 && (
                <Box key={label} sx={{ mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ mb: 0.5 }}>{label}</Typography>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><b>Description</b></TableCell>
                        <TableCell align="right"><b>Amount</b></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {rows.map((line, index) => (
                        <TableRow key={`${line.description}-${index}`}>
                          <TableCell>{line.description}</TableCell>
                          <TableCell align="right">{money(line.amount_paise)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              ))}

              <Divider sx={{ my: 2 }} />
              {detailsRow.invoice_id ? (
                <>
                  <Typography variant="h6" sx={{ mb: 1 }}>Created Invoice</Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5, mb: 2 }}>
                    <DetailField label="Invoice Number" value={detailsRow.invoice_number} />
                    <DetailField label="Invoice Status" value={detailsRow.invoice_status} />
                    <DetailField label="Invoice Date" value={dateTime(detailsRow.invoice_date)} />
                    <DetailField label="Invoice Type / Tax Type" value={[detailsRow.invoice_type, detailsRow.invoice_tax_type].filter(Boolean).join(" / ")} />
                    <DetailField label="Subtotal" value={rupees(detailsRow.invoice_subtotal)} />
                    <DetailField label="Discount" value={rupees(detailsRow.invoice_discount)} />
                    <DetailField label="Tax" value={rupees(detailsRow.invoice_tax_amount)} />
                    <DetailField label="Grand Total" value={rupees(detailsRow.invoice_grand_total ?? detailsRow.invoice_total_amount)} />
                    <DetailField label="Paid" value={rupees(detailsRow.invoice_paid_amount)} />
                    <DetailField label="Balance" value={rupees(detailsRow.invoice_balance_amount)} />
                    <DetailField label="Due Date" value={dateTime(detailsRow.invoice_due_date)} />
                    <DetailField label="Payment Mode" value={detailsRow.invoice_payment_mode} />
                    <DetailField label="Payment Reference" value={detailsRow.invoice_reference_no} />
                  </Box>
                  {Array.isArray(detailsRow.invoice_items) && detailsRow.invoice_items.length > 0 && (
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell><b>Service</b></TableCell>
                          <TableCell><b>Applicant Type</b></TableCell>
                          <TableCell align="right"><b>Qty</b></TableCell>
                          <TableCell align="right"><b>Unit Fee</b></TableCell>
                          <TableCell align="right"><b>Amount</b></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {detailsRow.invoice_items.map((item, index) => (
                          <TableRow key={`${item.description || item.service || "item"}-${index}`}>
                            <TableCell>{item.description || item.service || "Service"}</TableCell>
                            <TableCell>{item.applicant_type || "—"}</TableCell>
                            <TableCell align="right">{item.quantity || "—"}</TableCell>
                            <TableCell align="right">{item.unit_price == null ? "—" : rupees(item.unit_price)}</TableCell>
                            <TableCell align="right">{rupees(item.amount ?? item.rate)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </>
              ) : (
                <>
                  <Typography variant="h6" sx={{ mb: 0.5 }}>Estimated Invoice Details</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    {detailsRow.invoice_preview_note || "No invoice has been created yet. This estimate uses the approved discount, or the requested discount while approval is pending."}
                  </Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}>
                    <DetailField label="Service Fee" value={money(detailsRow.invoice_preview?.fee_paise ?? detailsRow.fee_paise)} />
                    <DetailField label="Discount" value={money(detailsRow.invoice_preview?.discount_paise ?? detailsRow.requested_paise)} />
                    <DetailField label="Other Catalog Services" value={money(detailsRow.invoice_preview?.other_service_lines_paise)} />
                    <DetailField label="Net Base" value={money(detailsRow.invoice_preview?.base_paise)} />
                    <DetailField label="GST" value={money(detailsRow.invoice_preview?.gst_paise)} />
                    <DetailField label="Additional Services" value={money(detailsRow.invoice_preview?.additional_services_paise)} />
                    <DetailField label="Pass-Through (No GST)" value={money(detailsRow.invoice_preview?.pass_through_paise)} />
                    <DetailField label="Estimated Payable" value={money(detailsRow.invoice_preview?.payable_paise)} />
                    <DetailField label="Tax Rate" value={`${(Number(detailsRow.gst_rate_bp || 0) / 100).toFixed(2)}%`} />
                  </Box>
                </>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setDetailsRow(null); setDetailsError(""); }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
