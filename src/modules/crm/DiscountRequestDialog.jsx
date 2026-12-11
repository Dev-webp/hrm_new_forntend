import { useState, useEffect } from "react";
import {
  Dialog, Box, Typography, TextField, MenuItem, Button,
  IconButton, CircularProgress,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";
const TEAL = "#0f9b8e";
const PANEL = "#f5f9ff";
const PANELB = "#90caf9";

const STATES = "Andhra Pradesh,Assam,Bihar,Chhattisgarh,Delhi,Goa,Gujarat,Haryana,Himachal Pradesh,Jharkhand,Karnataka,Kerala,Madhya Pradesh,Maharashtra,Odisha,Punjab,Rajasthan,Tamil Nadu,Telangana,Uttar Pradesh,Uttarakhand,West Bengal".split(",");
const VALIDITIES = [6, 12, 24, 48, 72];
const APPLICANT_TYPES = ["Main Applicant", "Spouse", "Child", "Dependent", "Parent", "Other"];
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const money = (paise) => inr((paise || 0) / 100);
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });

const F = ({ label, required, error, hint, children, full }) => (
  <Box sx={{ gridColumn: full ? "1 / -1" : "auto" }}>
    <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#555", mb: 0.4 }}>
      {label}{required && <span style={{ color: "#d32f2f" }}> *</span>}
    </Typography>
    {children}
    {hint && <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.3 }}>{hint}</Typography>}
    {error && <Typography variant="caption" color="error" display="block" sx={{ mt: 0.3 }}>{error}</Typography>}
  </Box>
);

const Section = ({ n, title, children }) => (
  <Box sx={{ mb: 3 }}>
    <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#1565c0", mb: 1.5 }}>{n} · {title}</Typography>
    {children}
  </Box>
);

const Panel = ({ title, sub, children }) => (
  <Box sx={{ border: `1px solid ${PANELB}`, borderRadius: 2, p: 2, bgcolor: PANEL, mb: 2 }}>
    {title && <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#1565c0", mb: 0.3 }}>{title}</Typography>}
    {sub && <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>{sub}</Typography>}
    {children}
  </Box>
);

const grid = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: "14px 16px" };

export default function DiscountRequestDialog({ open, onClose, lead, onSuccess }) {
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [mode, setMode] = useState("new");
  const [cid, setCid] = useState("");
  const [cust, setCust] = useState({ type: "Individual", status: "Active", name: "", service: "", phone: "", email: "", gstin: "", city: "", address: "", state: "" });
  const [itemId, setItemId] = useState("");
  const [primaryApplicantType, setPrimaryApplicantType] = useState("Main Applicant");
  const [primaryQuantity, setPrimaryQuantity] = useState(1);
  const [otherServiceLines, setOtherServiceLines] = useState([]);
  const [discountPct, setDiscountPct] = useState("0");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [reason, setReason] = useState("");
  const [validity, setValidity] = useState(24);
  const [preview, setPreview] = useState(null);
  const [pax, setPax] = useState([{ name: lead?.lead_name || "" }]);
  const [additionalServices, setAdditionalServices] = useState([]);
  const [passThroughExpenses, setPassThroughExpenses] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const setC = (k) => (e) => setCust((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    if (!open) return;
    fetch(`${API}/customers?limit=500`, { headers: authHeader() })
      .then((r) => r.json()).then((d) => setCustomers(d.customers || [])).catch(() => {});
    fetch(`${API}/items?limit=500`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => setServices((d.items || []).filter((s) =>
        s.active !== false && s.status !== "Inactive" && s.service_name
      )))
      .catch(() => {});
    setCust({
      type: "Individual", status: "Active",
      name: lead?.lead_name || "", service: lead?.service_type || "",
      phone: lead?.contact_number || "", email: lead?.email || "",
      gstin: "", city: "", address: "", state: "",
    });
    setItemId(""); setPrimaryApplicantType("Main Applicant"); setPrimaryQuantity(1); setOtherServiceLines([]);
    setDiscountPct("0"); setDiscountAmount("0"); setReason(""); setValidity(24);
    setPax([{ name: lead?.lead_name || "" }]);
    setAdditionalServices([]);
    setPassThroughExpenses([]);
    setErrors({}); setMode("new"); setCid(""); setPreview(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Auto-pick existing customer linked to this lead / same phone
  useEffect(() => {
    if (!open || !customers.length) return;
    const ex = customers.find((c) => Number(c.lead_id) === Number(lead?.id))
      || customers.find((c) => String(c.phone || "").slice(-10) === String(lead?.contact_number || "").slice(-10));
    if (ex) { setMode("existing"); setCid(ex.id); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customers, open]);

  // Server-side price preview whenever the service or either discount input changes
  useEffect(() => {
    if (!itemId || primaryQuantity !== 1) return;
    const t = setTimeout(() => {
      fetch(`${API}/items/${itemId}/price?discount_amount=${encodeURIComponent(discountAmount || 0)}`, { headers: authHeader() })
        .then((r) => r.json())
        .then((d) => setPreview(d.success ? d : null))
        .catch(() => setPreview(null));
    }, 250);
    return () => clearTimeout(t);
  }, [itemId, discountAmount, primaryQuantity]);

  const activeCustomer = mode === "existing" ? customers.find((c) => String(c.id) === String(cid)) : null;
  const selService = services.find((s) => String(s.id) === String(itemId));
  const primaryFee = Number(selService?.price || 0) * primaryQuantity;
  const serviceLinesTotalPaise = otherServiceLines.reduce((sum, line) => {
    const service = services.find((row) => String(row.id) === String(line.itemId));
    return sum + Math.round((Number(service?.price || 0) * Number(line.quantity || 0)) * 100);
  }, 0);

  const updateDiscountPercent = (value) => {
    setDiscountPct(value);
    const pct = parseFloat(value);
    const fee = primaryFee;
    if (Number.isFinite(pct) && fee > 0) {
      setDiscountAmount((fee * pct / 100).toFixed(2));
    } else {
      setDiscountAmount("0");
    }
  };

  const updateDiscountAmount = (value) => {
    setDiscountAmount(value);
    const amount = parseFloat(value);
    const fee = primaryFee;
    if (Number.isFinite(amount) && fee > 0) {
      setDiscountPct(((amount / fee) * 100).toFixed(2));
    } else {
      setDiscountPct("0");
    }
  };

  // Local fallback totals when the price-preview endpoint is unavailable.
  // Server preview (preview.*) always wins when present.
  const local = (() => {
    const fee = primaryFee;
    const pct = Math.min(Math.max(parseFloat(discountPct) || 0, 0), 100);
    const rate = (preview?.item?.gst_rate_bp ?? selService?.gst_rate_bp ?? 1800) / 100;
    const mode = preview?.item?.price_mode || selService?.price_mode || "exclusive";
    const enteredAmount = parseFloat(discountAmount || 0);
    const disc = Number.isFinite(enteredAmount) ? Math.min(Math.max(enteredAmount, 0), fee) : 0;
    let base, gst, payable;
    if (mode === "inclusive") {
      const gross = fee - disc;
      base = gross / (1 + rate / 100); gst = gross - base; payable = gross;
    } else {
      base = fee - disc; gst = base * rate / 100; payable = base + gst;
    }
    return { fee, pct, rate, mode, disc, base, gst, payable };
  })();
  const additionalPaise = additionalServices.reduce((sum, line) => (
    sum + Math.round((Number(line.amount) || 0) * 100)
  ), 0);
  const taxableAdditionalPaise = additionalPaise + serviceLinesTotalPaise;
  const passThroughPaise = passThroughExpenses.reduce((sum, line) => (
    sum + Math.round((Number(line.amount) || 0) * 100)
  ), 0);
  const pricingMode = preview?.item?.price_mode || selService?.price_mode || "exclusive";
  const rateBp = Number(preview?.item?.gst_rate_bp ?? selService?.gst_rate_bp ?? 1800);
  const coreBasePaise = Number(preview?.base_paise ?? Math.round(local.base * 100));
  const coreGstPaise = Number(preview?.gst_paise ?? Math.round(local.gst * 100));
  const corePayablePaise = Number(preview?.payable_paise ?? Math.round(local.payable * 100));
  const additionalBasePaise = pricingMode === "inclusive"
    ? Math.round((taxableAdditionalPaise * 10000) / (10000 + rateBp))
    : taxableAdditionalPaise;
  const additionalGstPaise = taxableAdditionalPaise - additionalBasePaise;
  const invoiceBasePaise = coreBasePaise + additionalBasePaise;
  const invoiceGstPaise = pricingMode === "inclusive"
    ? coreGstPaise + additionalGstPaise
    : Math.round((invoiceBasePaise * rateBp) / 10000);
  const invoicePayablePaise = (
    (pricingMode === "inclusive" ? corePayablePaise + taxableAdditionalPaise : invoiceBasePaise + invoiceGstPaise)
    + passThroughPaise
  );

  const validate = () => {
    const e = {};
    if (mode === "new") {
      if (!cust.name?.trim()) e.cName = "Customer name is required";
      if (!cust.service) e.cService = "Service type is required";
      if (!cust.phone?.trim()) e.cPhone = "Phone is required";
      if (cust.type === "Business" && !cust.gstin?.trim()) e.cGstin = "GST number is required for Business";
      if (!cust.state) e.cState = "State is required";
    } else if (!activeCustomer) e.cid = "Choose a client";
    if (!itemId) e.itemId = "Service type is required";
    if (!Number.isInteger(Number(primaryQuantity)) || Number(primaryQuantity) < 1 || Number(primaryQuantity) > 100) {
      e.serviceLines = "Applicant quantity must be between 1 and 100";
    }
    if (otherServiceLines.some((line) => {
      const quantity = Number(line.quantity);
      return !line.itemId || !Number.isInteger(quantity) || quantity < 1 || quantity > 100;
    })) {
      e.serviceLines = "Choose a service and a quantity from 1 to 100 for every service line";
    }
    const p = parseFloat(discountPct || 0);
    const a = parseFloat(discountAmount || 0);
    if (!Number.isFinite(p) || p < 0 || p > 100) e.disc = "Discount must be 0 to 100";
    if (!Number.isFinite(a) || a < 0) e.disc = "Discount amount must be zero or more";
    if (p <= 0 && a <= 0) e.disc = "Enter a discount percentage or amount";
    if (a > primaryFee) e.disc = "Discount amount cannot exceed the primary service total";
    if (!reason?.trim()) e.reason = "Reason is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setBusy(true);
    try {
      let customerId = activeCustomer?.id;
      if (mode === "new") {
        const res = await fetch(`${API}/customers`, {
          method: "POST", headers: { "Content-Type": "application/json", ...authHeader() },
          body: JSON.stringify({
            name: cust.name.trim(), phone: cust.phone.trim(), email: cust.email?.trim() || null,
            type: cust.type, status: cust.status, service_type: cust.service || null,
            gstin: cust.gstin?.trim() || null, address: cust.address?.trim() || null,
            city: cust.city?.trim() || null, state: cust.state || null, lead_id: lead?.id || null,
          }),
        });
        const d = await res.json();
        if (!d.success) throw new Error(d.message || "Could not save customer");
        customerId = d.customer.id;
      }

      // requested_discount is in RUPEES on the backend
      const discountRupees = Number(discountAmount || 0);

      const res = await fetch(`${API}/discount-requests`, {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({
          lead_id: lead?.id || null,
          item_id: itemId,
          service_lines: [
            { item_id: itemId, applicant_type: primaryApplicantType, quantity: Number(primaryQuantity) },
            ...otherServiceLines.map((line) => ({
              item_id: line.itemId,
              applicant_type: line.applicantType,
              quantity: Number(line.quantity),
            })),
          ],
          customer_id: customerId,
          requested_discount: discountRupees,
          reason: reason.trim(),
          validity_hours: Number(validity),
          pax: pax.map((traveler) => ({ name: traveler.name })),
          additional_services: additionalServices
            .filter((line) => line.description || line.amount)
            .map((line) => ({ description: line.description, amount: Number(line.amount || 0) })),
          pass_through_expenses: passThroughExpenses
            .filter((line) => line.description || line.amount)
            .map((line) => ({ description: line.description, amount: Number(line.amount || 0) })),
        }),
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.message || "Discount request failed");
      alert("✅ Discount request submitted for approval.");
      onSuccess?.();
      onClose?.();
    } catch (err) {
      alert("❌ " + err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth
      PaperProps={{ sx: { borderRadius: 3, maxHeight: "92vh" } }}>
      <Box sx={{ bgcolor: TEAL, color: "#fff", px: 3, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", borderRadius: "12px 12px 0 0" }}>
        <Typography sx={{ fontSize: 18, fontWeight: 700 }}>Request Discount Approval</Typography>
        <IconButton onClick={onClose} sx={{ color: "#fff" }}><CloseIcon /></IconButton>
      </Box>

      <Box sx={{ display: "flex", gap: 2.5, p: 3, overflowY: "auto" }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>

          <Section n="1" title="Client and customer details">
            <F label="Client Name" required error={errors.cid}>
              <TextField select fullWidth size="small" value={mode === "existing" ? cid : "__new"}
                onChange={(e) => {
                  if (e.target.value === "__new") { setMode("new"); setCid(""); }
                  else { setMode("existing"); setCid(e.target.value); }
                }}
                SelectProps={{ displayEmpty: true }}>
                <MenuItem value="__new">＋ New customer</MenuItem>
                {customers.map((c) => (
                  <MenuItem key={c.id} value={c.id}>{c.customer_id} · {c.name}</MenuItem>
                ))}
              </TextField>
            </F>

            <Panel title="Customer Details — required before discount approval"
              sub={mode === "existing" ? "This customer is already saved, so the details are locked." : undefined}>
              <Box sx={grid}>
                <F label="Customer Type">
                  <TextField select fullWidth size="small" value={cust.type} onChange={setC("type")} disabled={mode === "existing"}>
                    <MenuItem value="Individual">Individual</MenuItem>
                    <MenuItem value="Business">Business</MenuItem>
                  </TextField>
                </F>
                <F label="Status">
                  <TextField select fullWidth size="small" value={cust.status} onChange={setC("status")} disabled={mode === "existing"}>
                    <MenuItem value="Active">Active</MenuItem>
                    <MenuItem value="Inactive">Inactive</MenuItem>
                  </TextField>
                </F>
                <F label="Customer Name" required error={errors.cName}>
                  <TextField fullWidth size="small" value={cust.name} onChange={setC("name")} disabled={mode === "existing"} />
                </F>
                <F label="Service Type" required error={errors.cService}>
                  <TextField select fullWidth size="small" value={cust.service} onChange={setC("service")} disabled={mode === "existing"}
                    SelectProps={{ displayEmpty: true }}>
                    <MenuItem value="" disabled><em>Select service</em></MenuItem>
                    {services.map((s) => <MenuItem key={s.id} value={s.service_name}>{s.service_name}</MenuItem>)}
                  </TextField>
                </F>
                <F label="Phone" required error={errors.cPhone}>
                  <TextField fullWidth size="small" value={cust.phone} onChange={setC("phone")} disabled={mode === "existing"} placeholder="10-digit mobile" />
                </F>
                <F label="Email">
                  <TextField fullWidth size="small" value={cust.email} onChange={setC("email")} disabled={mode === "existing"} />
                </F>
                <F label="GST Number" required={cust.type === "Business"} error={errors.cGstin}
                  hint={cust.type === "Business" ? "Mandatory for Business customers" : "Optional for Individual customers"}>
                  <TextField fullWidth size="small" value={cust.gstin} onChange={setC("gstin")} disabled={mode === "existing"} />
                </F>
                <F label="City">
                  <TextField fullWidth size="small" value={cust.city} onChange={setC("city")} disabled={mode === "existing"} />
                </F>
                <F label="Address" full>
                  <TextField fullWidth size="small" value={cust.address} onChange={setC("address")} disabled={mode === "existing"} />
                </F>
                <F label="State" required error={errors.cState}>
                  <TextField select fullWidth size="small" value={cust.state} onChange={setC("state")} disabled={mode === "existing"}
                    SelectProps={{ displayEmpty: true }}>
                    <MenuItem value="" disabled><em>Select</em></MenuItem>
                    {STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                  </TextField>
                </F>
              </Box>
            </Panel>
          </Section>

          <Section n="2" title="Discount request">
            <Panel title="Services for applicants" sub="The requested discount applies only to the primary service. Other selected services are included at their full catalog price.">
            <Box sx={grid}>
              <F label="Primary service" required error={errors.itemId}>
                <TextField select fullWidth size="small" value={itemId}
                  onChange={(e) => {
                    setItemId(e.target.value);
                    setDiscountPct("0");
                    setDiscountAmount("0");
                    setPreview(null);
                  }}
                  SelectProps={{ displayEmpty: true }}>
                  <MenuItem value="" disabled><em>Select a service</em></MenuItem>
                  {services.map((s) => (
                    <MenuItem key={s.id} value={s.id}>{s.service_name}{s.price ? ` — ${inr(s.price)}` : ""}</MenuItem>
                  ))}
                </TextField>
              </F>
              <F label="Applicant type">
                <TextField select fullWidth size="small" value={primaryApplicantType}
                  onChange={(e) => setPrimaryApplicantType(e.target.value)}>
                  {APPLICANT_TYPES.map((type) => <MenuItem key={type} value={type}>{type}</MenuItem>)}
                </TextField>
              </F>
              <F label="Applicants (Qty)">
                <TextField fullWidth size="small" type="number" value={primaryQuantity}
                  onChange={(e) => {
                    const quantity = Number(e.target.value);
                    setPrimaryQuantity(quantity);
                    setPreview(null);
                    const amount = parseFloat(discountAmount || 0);
                    const fee = Number(selService?.price || 0) * quantity;
                    setDiscountPct(Number.isFinite(amount) && fee > 0 ? ((amount / fee) * 100).toFixed(2) : "0");
                  }}
                  inputProps={{ min: 1, max: 100, step: 1 }} />
              </F>
              <F label="Unit fee">
                <TextField fullWidth size="small" value={selService?.price ? inr(selService.price) : "—"} disabled />
              </F>
              <F label="Primary service total">
                <TextField fullWidth size="small" value={primaryFee ? inr(primaryFee) : "—"} disabled />
              </F>
              <F label="Discount (%)" required error={errors.disc}>
                <TextField fullWidth size="small" type="number" value={discountPct}
                  onChange={(e) => updateDiscountPercent(e.target.value)}
                  placeholder="0" inputProps={{ min: 0, max: 100, step: 0.5 }} />
              </F>
              <F label="Discount Amount (₹)" required error={errors.disc}>
                <TextField fullWidth size="small" type="number" value={discountAmount}
                  onChange={(e) => updateDiscountAmount(e.target.value)}
                  placeholder="0" inputProps={{ min: 0, step: 0.01 }} />
              </F>
              <F label="Discount Validity" required>
                <TextField select fullWidth size="small" value={validity} onChange={(e) => setValidity(e.target.value)}>
                  {VALIDITIES.map((h) => <MenuItem key={h} value={h}>{h} hours</MenuItem>)}
                </TextField>
              </F>
              <F label="Reason for discount" required error={errors.reason} full>
                <TextField fullWidth size="small" multiline minRows={2} value={reason} onChange={(e) => setReason(e.target.value)}
                  placeholder="Why is this discount being requested?" />
              </F>
            </Box>
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.8 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Additional service lines</Typography>
                <Button size="small" onClick={() => setOtherServiceLines((rows) => [
                  ...rows, { itemId: "", applicantType: "Spouse", quantity: 1 },
                ])}>+ Add Another Service</Button>
              </Box>
              {otherServiceLines.map((line, index) => {
                const service = services.find((row) => String(row.id) === String(line.itemId));
                const amount = Number(service?.price || 0) * Number(line.quantity || 0);
                return (
                  <Box key={index} sx={{ display: "grid", gridTemplateColumns: "minmax(160px, 2fr) minmax(120px, 1fr) 100px 120px 120px 40px", gap: 1, mb: 1, alignItems: "center" }}>
                    <TextField select size="small" label="Service" value={line.itemId}
                      onChange={(e) => setOtherServiceLines((rows) => rows.map((row, i) => i === index ? { ...row, itemId: e.target.value } : row))}>
                      <MenuItem value=""><em>Select a service</em></MenuItem>
                      {services.map((row) => <MenuItem key={row.id} value={row.id}>{row.service_name}</MenuItem>)}
                    </TextField>
                    <TextField select size="small" label="Applicant type" value={line.applicantType}
                      onChange={(e) => setOtherServiceLines((rows) => rows.map((row, i) => i === index ? { ...row, applicantType: e.target.value } : row))}>
                      {APPLICANT_TYPES.map((type) => <MenuItem key={type} value={type}>{type}</MenuItem>)}
                    </TextField>
                    <TextField size="small" type="number" label="Qty" value={line.quantity}
                      onChange={(e) => setOtherServiceLines((rows) => rows.map((row, i) => i === index ? { ...row, quantity: e.target.value } : row))}
                      inputProps={{ min: 1, max: 100, step: 1 }} />
                    <TextField size="small" label="Unit fee" value={service?.price ? inr(service.price) : "—"} disabled />
                    <TextField size="small" label="Amount" value={amount ? inr(amount) : "—"} disabled />
                    <IconButton size="small" aria-label="Remove service"
                      onClick={() => setOtherServiceLines((rows) => rows.filter((_, i) => i !== index))}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Box>
                );
              })}
              {errors.serviceLines && <Typography variant="caption" color="error">{errors.serviceLines}</Typography>}
            </Box>
            </Panel>

          </Section>

          <Section n="3" title="Travelers and invoice charges">
            <Box sx={{ mb: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.8 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Travelers (Pax)</Typography>
                <Button size="small" onClick={() => setPax((rows) => [...rows, { name: "" }])}>+ Add Traveler</Button>
              </Box>
              {pax.map((traveler, index) => (
                <Box key={index} sx={{ display: "grid", gridTemplateColumns: "1fr 40px", gap: 1, mb: 1 }}>
                  <TextField size="small" placeholder={`Traveler ${index + 1} name`} value={traveler.name}
                    onChange={(e) => setPax((rows) => rows.map((row, i) => i === index ? { ...row, name: e.target.value } : row))} />
                  <IconButton size="small" onClick={() => setPax((rows) => rows.filter((_, i) => i !== index))}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Box>
              ))}
            </Box>

            <Box sx={{ mb: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.8 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Additional Services (taxable)</Typography>
                <Button size="small" onClick={() => setAdditionalServices((rows) => [...rows, { description: "", amount: "" }])}>
                  + Add Service
                </Button>
              </Box>
              {additionalServices.length === 0 && <Typography variant="caption" color="text.secondary">No rows yet.</Typography>}
              {additionalServices.map((line, index) => (
                <Box key={index} sx={{ display: "grid", gridTemplateColumns: "1fr 150px 40px", gap: 1, mb: 1 }}>
                  <TextField size="small" placeholder="Service description" value={line.description}
                    onChange={(e) => setAdditionalServices((rows) => rows.map((row, i) => i === index ? { ...row, description: e.target.value } : row))} />
                  <TextField size="small" type="number" placeholder="Amount" value={line.amount}
                    onChange={(e) => setAdditionalServices((rows) => rows.map((row, i) => i === index ? { ...row, amount: e.target.value } : row))} />
                  <IconButton size="small" onClick={() => setAdditionalServices((rows) => rows.filter((_, i) => i !== index))}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Box>
              ))}
            </Box>

            <Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.8 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                  Pass-Through Expenses (VFS / Flight / Hotel / Insurance — No GST)
                </Typography>
                <Button size="small" onClick={() => setPassThroughExpenses((rows) => [...rows, { description: "", amount: "" }])}>
                  + Add Expense
                </Button>
              </Box>
              {passThroughExpenses.length === 0 && <Typography variant="caption" color="text.secondary">No rows yet.</Typography>}
              {passThroughExpenses.map((line, index) => (
                <Box key={index} sx={{ display: "grid", gridTemplateColumns: "1fr 150px 40px", gap: 1, mb: 1 }}>
                  <TextField size="small" placeholder="VFS / Flight / Hotel / Insurance" value={line.description}
                    onChange={(e) => setPassThroughExpenses((rows) => rows.map((row, i) => i === index ? { ...row, description: e.target.value } : row))} />
                  <TextField size="small" type="number" placeholder="Amount" value={line.amount}
                    onChange={(e) => setPassThroughExpenses((rows) => rows.map((row, i) => i === index ? { ...row, amount: e.target.value } : row))} />
                  <IconButton size="small" onClick={() => setPassThroughExpenses((rows) => rows.filter((_, i) => i !== index))}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Box>
              ))}
            </Box>
          </Section>

          <Section n="4" title="Amount after discount">
            <Box sx={grid}>
              <F label="Standard Fee"><TextField fullWidth size="small" value={preview ? preview.fee : inr(local.fee)} disabled /></F>
              <F label={`Discount Amount (${local.pct}%)`}><TextField fullWidth size="small" value={preview ? `− ${preview.discount}` : `− ${inr(local.disc)}`} disabled /></F>
              <F label="Taxable Value"><TextField fullWidth size="small" value={money(invoiceBasePaise)} disabled /></F>
              <F label="GST Rate"><TextField fullWidth size="small" value={preview ? `${preview.item.gst_rate_bp / 100}%` : `${local.rate}%`} disabled /></F>
              <F label="GST Amount"><TextField fullWidth size="small" value={money(invoiceGstPaise)} disabled /></F>
              <F label="Additional catalog services"><TextField fullWidth size="small" value={money(serviceLinesTotalPaise)} disabled /></F>
              <F label="Other taxable services"><TextField fullWidth size="small" value={money(additionalPaise)} disabled /></F>
              <F label="Pass-Through (No GST)"><TextField fullWidth size="small" value={money(passThroughPaise)} disabled /></F>
              <F label="Grand Total"><TextField fullWidth size="small" value={money(invoicePayablePaise)} disabled /></F>
              <F label="Paid Amount"><TextField fullWidth size="small" value="₹0" disabled /></F>
              <F label="Balance Amount"><TextField fullWidth size="small" value={money(invoicePayablePaise)} disabled /></F>
            </Box>
            <Panel>
              <Typography variant="body2" color="text.secondary">
                Pricing mode: {local.mode === "inclusive" ? "GST Inclusive (tax included in fee)" : "GST Exclusive (tax added on top)"}.
                GST is applied at the primary service rate across all selected services. The discount applies only to the primary service; taxable add-ons and no-GST pass-through expenses are added separately.
              </Typography>
            </Panel>
          </Section>
        </Box>

        {/* Right: live preview summary */}
        <Box sx={{
          width: 300, flexShrink: 0, position: "sticky", top: 8,
          border: `1px solid ${PANELB}`, borderRadius: 2, p: 2, bgcolor: PANEL,
        }}>
          <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#1565c0", mb: 1 }}>Discount preview</Typography>
          {[
            ["Lead", lead?.lead_name || "—"],
            ["Customer", activeCustomer?.name || cust.name || "Not set"],
            ["Service", selService?.service_name || "Not set"],
            ["Primary service total", inr(primaryFee)],
            ["All service lines", money(primaryFee * 100 + serviceLinesTotalPaise)],
            ["Discount (" + (discountPct || 0) + "%)", preview ? `− ${preview.discount}` : `− ${inr(local.disc)}`],
            ["Travelers", `${pax.filter((traveler) => traveler.name.trim()).length}`],
            ["Additional taxable services", money(additionalPaise)],
            ["Pass-through (no GST)", money(passThroughPaise)],
            ["Net base", money(invoiceBasePaise)],
            [pricingMode === "inclusive" ? "GST (incl.)" : `GST (${local.rate}%)`, money(invoiceGstPaise)],
            ["Customer pays", money(invoicePayablePaise), true],
            ["Validity after approval", `${validity} hours`],
          ].map(([l, v, strong]) => (
            <Box key={l} sx={{ display: "flex", justifyContent: "space-between", py: 0.4, borderBottom: `1px dashed ${PANELB}` }}>
              <Typography variant="body2" color="text.secondary">{l}</Typography>
              <Typography variant="body2" fontWeight={strong ? 700 : 600}>{v}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.5, px: 3, py: 2, borderTop: "1px solid #eee" }}>
        <Button variant="contained" onClick={onClose} disabled={busy}
          sx={{ bgcolor: "#e57373", "&:hover": { bgcolor: "#ef5350" }, px: 3, textTransform: "uppercase" }}>
          Close
        </Button>
        <Button variant="contained" onClick={submit} disabled={busy}
          sx={{ bgcolor: TEAL, "&:hover": { bgcolor: "#0c8276" }, px: 3, textTransform: "uppercase" }}>
          {busy ? <CircularProgress size={18} color="inherit" /> : "Send for Approval →"}
        </Button>
      </Box>
    </Dialog>
  );
}
