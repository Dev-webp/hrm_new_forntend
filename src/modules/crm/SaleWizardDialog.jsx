import { useState, useEffect } from "react";
import {
  Dialog, Box, Typography, TextField, MenuItem, Button,
  IconButton, CircularProgress, Alert,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";
const TEAL = "#0f9b8e";
const PANEL = "#f5f9ff";
const PANELB = "#90caf9";

const STATES = "Andhra Pradesh,Assam,Bihar,Chhattisgarh,Delhi,Goa,Gujarat,Haryana,Himachal Pradesh,Jharkhand,Karnataka,Kerala,Madhya Pradesh,Maharashtra,Odisha,Punjab,Rajasthan,Tamil Nadu,Telangana,Uttar Pradesh,Uttarakhand,West Bengal".split(",");
const MODES = ["UPI", "Bank Transfer", "Card", "Cheque", "Cash"];
const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "CAD", "AUD"];
const APPLICANT_TYPES = ["Main Applicant", "Spouse", "Child", "Dependent", "Parent", "Other"];
const todayStr = () => new Date().toISOString().slice(0, 10);
const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });
const isUsableDiscount = (request) => (
  request.status === "Approved"
  && request.display_status !== "Expired"
  && !request.used_at
  && !request.used_invoice_id
  && !request.invoice_id
  && request.expires_at
);
const discountPax = (request, fallback = "") => {
  const travelers = Array.isArray(request?.pax) ? request.pax : [];
  const names = travelers
    .map((traveler) => String(typeof traveler === "string" ? traveler : traveler?.name || ""))
    .filter((name) => name.trim());
  return names.length ? names : fallback ? [fallback] : [];
};
const discountLines = (lines) => (Array.isArray(lines) ? lines : []).map((line) => ({
  d: line.description || "",
  a: (Number(line.amount_paise || 0) / 100).toFixed(2),
}));
const approvedServiceLines = (request) => (
  Array.isArray(request?.service_lines) && request.service_lines.length
    ? request.service_lines
    : [{
      item_id: request.item_id,
      applicant_type: "Main Applicant",
      quantity: 1,
      unit_price_paise: request.fee_paise,
    }]
);

// One field styled like the prototype's floating-label grid cell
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
    <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#1565c0", mb: 1.5 }}>
      {n} · {title}
    </Typography>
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

const RowEditor = ({ rows, onChange, placeholders, disabled = false }) => (
  <Box>
    {rows.map((r, i) => (
      <Box key={i} sx={{ display: "grid", gridTemplateColumns: "1fr 130px 34px", gap: 1, mb: 1 }}>
        <TextField size="small" placeholder={placeholders?.[0] || "Description"} value={r.d}
          onChange={(e) => onChange(rows.map((x, j) => j === i ? { ...x, d: e.target.value } : x))} disabled={disabled} />
        <TextField size="small" placeholder="Amount" value={r.a}
          onChange={(e) => onChange(rows.map((x, j) => j === i ? { ...x, a: e.target.value } : x))} disabled={disabled} />
        <IconButton size="small" onClick={() => onChange(rows.filter((_, j) => j !== i))} disabled={disabled}>×</IconButton>
      </Box>
    ))}
    {rows.length === 0 && <Typography variant="caption" color="text.secondary">No rows yet.</Typography>}
  </Box>
);

export default function SaleWizardDialog({ open, onClose, lead, approvedDiscountId = "", onSuccess }) {
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [discountRequests, setDiscountRequests] = useState([]);
  const [selectedDiscountId, setSelectedDiscountId] = useState("");
  const [discountLoadError, setDiscountLoadError] = useState("");
  const [mode, setMode] = useState("new");           // "new" | "existing"
  const [cid, setCid] = useState("");
  const [cust, setCust] = useState(() => ({
    type: "Individual", status: "Active",
    name: lead?.lead_name || "", service: lead?.service_type || "",
    phone: lead?.contact_number || "", email: lead?.email || "",
    gstin: "", city: "", address: "", state: "",
  }));
  const [inv, setInv] = useState({
    invType: "Excluding Tax", currency: "INR", date: todayStr(), stateBy: "",
    serviceId: "", fee: "", disc: "0", desc: "", payMode: "", taxType: "AUTO",
    paid: "", due: "", ref: "", proof: null,
  });
  const [primaryApplicantType, setPrimaryApplicantType] = useState("Main Applicant");
  const [primaryQuantity, setPrimaryQuantity] = useState(1);
  const [otherServiceLines, setOtherServiceLines] = useState([]);
  const [pax, setPax] = useState(() => [lead?.lead_name || ""]);
  const [extra, setExtra] = useState([]);
  const [pass, setPass] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);

  const setC = (k) => (e) => setCust((p) => ({ ...p, [k]: e.target.value }));
  const setI = (k) => (e) => setInv((p) => ({ ...p, [k]: e.target.value }));
  const changeService = (e) => {
    const serviceId = e.target.value;
    const service = services.find((s) => String(s.id) === String(serviceId));
    setInv((p) => ({ ...p, serviceId, fee: service?.price ? String(service.price) : "" }));
    setPrimaryQuantity(1);
    setPreview(null);
  };

  const applyApprovedServiceLines = (request) => {
    const lines = approvedServiceLines(request);
    const primary = lines[0];
    setPrimaryApplicantType(primary.applicant_type || "Main Applicant");
    setPrimaryQuantity(Number(primary.quantity || primary.qty || 1));
    setOtherServiceLines(lines.slice(1).map((line) => ({
      serviceId: String(line.item_id),
      applicantType: line.applicant_type || "Dependent",
      quantity: Number(line.quantity || line.qty || 1),
    })));
  };

  // Load customers + services once opened
  useEffect(() => {
    if (!open) return;
    let live = true;
    const customers = fetch(`${API}/customers?limit=500`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) throw new Error(d.message || "Could not load customers");
        return d.customers || [];
      });
    fetch(`${API}/items?limit=500`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => { if (live) setServices((d.items || []).filter((s) => s.active !== false && s.status !== "Inactive")); })
      .catch(() => {});
    const discounts = fetch(`${API}/discount-requests`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) throw new Error(d.message || "Could not load approved discounts");
        return d.requests || [];
      });
    Promise.all([customers, discounts])
      .then(([customerRows, requests]) => {
        if (!live) return;
        const existing = customerRows.find((c) => Number(c.lead_id) === Number(lead?.id))
          || customerRows.find((c) => String(c.phone || "").slice(-10) === String(lead?.contact_number || "").slice(-10));
        setCustomers(customerRows);
        if (existing) { setMode("existing"); setCid(String(existing.id)); }
        setDiscountRequests(requests);
        const preselected = approvedDiscountId
          ? requests.find((request) => String(request.id) === String(approvedDiscountId)
            && Number(request.lead_id) === Number(lead?.id) && isUsableDiscount(request))
          : null;
        setSelectedDiscountId(preselected ? String(preselected.id) : "");
        setDiscountLoadError(approvedDiscountId && !preselected
          ? "This approved discount is expired, used, or no longer available."
          : "");
        if (preselected) {
          const customer = customerRows.find((c) => Number(c.id) === Number(preselected.customer_id));
          const serviceLines = approvedServiceLines(preselected);
          setInv((p) => ({
            ...p,
            invType: preselected.price_mode === "inclusive" ? "Including Tax" : "Excluding Tax",
            serviceId: String(preselected.item_id),
            fee: (Number(serviceLines[0].unit_price_paise ?? preselected.fee_paise) / 100).toFixed(2),
            disc: "0",
            stateBy: customer?.state || p.stateBy,
          }));
          applyApprovedServiceLines(preselected);
          setPax(discountPax(preselected, lead?.lead_name || ""));
          setExtra(discountLines(preselected.additional_services));
          setPass(discountLines(preselected.pass_through_expenses));
          setPreview(null);
          if (customer) { setMode("existing"); setCid(String(customer.id)); }
        }
      })
      .catch((err) => { if (live) setDiscountLoadError(err.message || "Could not load approved discounts"); });

    return () => { live = false; };
  }, [open, lead, approvedDiscountId]);

  const availableDiscounts = discountRequests.filter((request) =>
    Number(request.lead_id) === Number(lead?.id)
    && isUsableDiscount(request)
  );
  const selectedDiscount = availableDiscounts.find(
    (request) => String(request.id) === String(selectedDiscountId)
  ) || null;

  const applyApprovedDiscount = (discountId) => {
    setSelectedDiscountId(discountId);
    const request = availableDiscounts.find((r) => String(r.id) === String(discountId));
    if (!request) return;
    const customer = customers.find((c) => Number(c.id) === Number(request.customer_id));
    const serviceLines = approvedServiceLines(request);
    setInv((p) => ({
      ...p,
      invType: request.price_mode === "inclusive" ? "Including Tax" : "Excluding Tax",
      serviceId: String(request.item_id),
      fee: (Number(serviceLines[0].unit_price_paise ?? request.fee_paise) / 100).toFixed(2),
      disc: "0",
      stateBy: customer?.state || p.stateBy,
    }));
    applyApprovedServiceLines(request);
    setPax(discountPax(request, lead?.lead_name || ""));
    setExtra(discountLines(request.additional_services));
    setPass(discountLines(request.pass_through_expenses));
    setPreview(null);
    if (customer) {
      setMode("existing");
      setCid(String(customer.id));
    }
  };

  // Keep the service pricing preview server-computed.
  useEffect(() => {
    const svc = services.find((s) => String(s.id) === String(inv.serviceId));
    if (!svc) return;
    fetch(`${API}/items/${svc.id}/price`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => { if (d.success) setPreview(d); })
      .catch(() => {});
  }, [inv.serviceId, services]);

  const activeCustomer = mode === "existing" ? customers.find((c) => String(c.id) === String(cid)) : null;
  const custState = activeCustomer?.state || cust.state;

  // ── Calculation (display only — server recomputes on save) ──
  const calc = (() => {
    const fee = Math.round((parseFloat(inv.fee) || 0) * Number(primaryQuantity || 0) * 100);
    const otherServicePaise = otherServiceLines.reduce((sum, line) => {
      const service = services.find((row) => String(row.id) === String(line.serviceId));
      return sum + Math.round(Number(service?.price || 0) * Number(line.quantity || 0) * 100);
    }, 0);
    const otherChargesPaise = extra.reduce((s, r) => s + Math.round((parseFloat(r.a) || 0) * 100), 0);
    const exT = otherServicePaise + otherChargesPaise;
    const passT = pass.reduce((s, r) => s + Math.round((parseFloat(r.a) || 0) * 100), 0);
    const gross = fee + exT;
    const disc = selectedDiscount
      ? Number(selectedDiscount.approved_paise ?? selectedDiscount.requested_paise)
      : Math.round(gross * Math.min(Math.max(parseFloat(inv.disc) || 0, 0), 100) / 100);
    const net = selectedDiscount ? fee - disc + exT : gross - disc;
    const rate = selectedDiscount
      ? Number(selectedDiscount.gst_rate_bp) / 100
      : inv.payMode === "Cash" ? 0 : 18;
    let tax, base, tot;
    if (inv.invType === "Including Tax") {
      if (selectedDiscount) {
        const primaryPayable = fee - disc;
        const primaryBase = Math.round(primaryPayable * 100 / (100 + rate));
        const additionalBase = Math.round(exT * 100 / (100 + rate));
        base = primaryBase + additionalBase;
        tax = (primaryPayable - primaryBase) + (exT - additionalBase);
      } else {
        tax = net - Math.round(net * 100 / (100 + rate));
        base = net - tax;
      }
      tot = net;
    } else {
      tax = Math.round(net * rate / 100); base = net; tot = net + tax;
    }
    const tt = inv.taxType === "CGST_SGST" || inv.taxType === "IGST"
      ? inv.taxType
      : ((custState || "").toLowerCase() === (inv.stateBy || "").toLowerCase() ? "CGST_SGST" : "IGST");
    const inter = tt === "IGST";
    const ig = inter ? tax : 0, cg = inter ? 0 : Math.floor(tax / 2), sg = inter ? 0 : tax - cg;
    const grand = tot + passT, paid = Math.round((parseFloat(inv.paid) || 0) * 100);
    return {
      fee, serviceTotal: fee + otherServicePaise, exT, passT, gross, disc, net,
      rate, base, tax, ig, cg, sg, grand, paid, bal: Math.max(grand - paid, 0), inter, tt,
    };
  })();

  const money = (p) => inr(p / 100);

  const validate = () => {
    const e = {};
    if (mode === "new") {
      if (!cust.name?.trim()) e.cName = "Customer name is required";
      if (!cust.service) e.cService = "Service type is required";
      if (!cust.phone?.trim()) e.cPhone = "Phone is required";
      if (cust.type === "Business" && !cust.gstin?.trim()) e.cGstin = "GST number is required for Business";
      if (!cust.state) e.cState = "State is required";
    } else if (!activeCustomer) e.cid = "Choose a client";
    if (selectedDiscount && Number(activeCustomer?.id) !== Number(selectedDiscount.customer_id)) {
      e.cid = "Select the customer linked to this approved discount";
    }
    if (!inv.currency) e.currency = "Currency is required";
    if (!inv.date) e.date = "Invoice date is required";
    if (!inv.serviceId) e.serviceId = "Service type is required";
    if (!Number.isInteger(Number(primaryQuantity)) || Number(primaryQuantity) < 1 || Number(primaryQuantity) > 100) {
      e.serviceLines = "Applicant quantity must be between 1 and 100";
    }
    if (otherServiceLines.some((line) => {
      const quantity = Number(line.quantity);
      return !line.serviceId || !Number.isInteger(quantity) || quantity < 1 || quantity > 100;
    })) {
      e.serviceLines = "Choose a service and a quantity from 1 to 100 for every service line";
    }
    if (!(calc.fee > 0)) e.fee = "Total amount is required";
    if (!inv.stateBy) e.stateBy = "State By is required";
    const d = parseFloat(inv.disc || 0);
    if (d < 0 || d > 100) e.disc = "Discount must be 0 to 100";
    if (!inv.payMode) e.payMode = "Payment mode is required";
    if (inv.payMode !== "Cash" && !inv.ref?.trim()) e.ref = "Reference number is required";
    if (inv.payMode !== "Cash" && !inv.proof) e.proof = "Attach the payment proof";
    if (calc.bal > 0 && !inv.due) e.due = "Due date is required while a balance remains";
    if (calc.bal > 0 && inv.due && inv.due < inv.date) e.due = "Due date cannot be before invoice date";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setBusy(true);
    try {
      let customerId = activeCustomer?.id;
      let customerName = activeCustomer?.name;
      let customerEmail = activeCustomer?.email;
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
        customerId = d.customer.id; customerName = d.customer.name; customerEmail = d.customer.email;
      }

      const fileToB64 = (file) => new Promise((res, rej) => {
        const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file);
      });
      const proofB64 = inv.proof ? await fileToB64(inv.proof) : null;

      const res = await fetch(`${API}/invoices`, {
        method: "POST", headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({
          customer_id: customerId, customer_name: customerName, customer_email: customerEmail,
          item_id: inv.serviceId || null,
          invoice_type: inv.invType, currency: inv.currency, invoice_date: inv.date,
          payment_mode: inv.payMode, reference_no: inv.ref || null,
          items: [
            {
              item_id: inv.serviceId,
              description: services.find((s) => String(s.id) === String(inv.serviceId))?.service_name || "Service",
              applicant_type: primaryApplicantType,
              quantity: Number(primaryQuantity),
              unit_price: Number(inv.fee || 0),
              amount: calc.fee / 100,
              taxable: true,
            },
            ...otherServiceLines.map((line) => {
              const service = services.find((s) => String(s.id) === String(line.serviceId));
              const unitPrice = Number(service?.price || 0);
              return {
                item_id: line.serviceId,
                description: service?.service_name || "Service",
                applicant_type: line.applicantType,
                quantity: Number(line.quantity),
                unit_price: unitPrice,
                amount: unitPrice * Number(line.quantity),
                taxable: true,
              };
            }),
            ...extra.filter((r) => r.d || r.a).map((r) => ({ description: r.d || "Additional Service", amount: Number(r.a || 0), taxable: true })),
            ...pass.filter((r) => r.d || r.a).map((r) => ({ description: r.d || "Expense", amount: Number(r.a || 0), taxable: false })),
          ],
          pax: pax.filter((name) => name && name.trim()).map((name) => ({ name: name.trim() })),
          grand_total: calc.grand / 100, balance_amount: calc.bal / 100,
          total_amount: (selectedDiscount ? calc.fee : calc.gross) / 100, discount: calc.disc / 100,
          subtotal: calc.net / 100, tax_percent: calc.rate, tax_type: calc.tt,
          tax_amount: calc.tax / 100,
          paid_amount: calc.paid / 100,
          due_date: calc.bal > 0 ? inv.due : null,
          service_type: [
            services.find((s) => String(s.id) === String(inv.serviceId))?.service_name,
            ...otherServiceLines.map((line) => services.find((s) => String(s.id) === String(line.serviceId))?.service_name),
          ].filter(Boolean).join(", ") || cust.service || null,
          state_by: inv.stateBy,
          notes: selectedDiscount
            ? [inv.desc, `Approved discount code ${selectedDiscount.discount_code}`].filter(Boolean).join("\n")
            : inv.desc,
          screenshot_base64: proofB64,
          is_discount_only: false,
          lead_id: lead?.id || null,
          discount_request_id: selectedDiscount?.id || null,
        }),
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.message || "Invoice creation failed");
      alert("✅ Invoice created and sent for chairman approval!");
      onSuccess?.();
      onClose?.();
    } catch (err) {
      alert("❌ " + err.message);
    } finally {
      setBusy(false);
    }
  };

  const sel = (label, value, opts, k, required, full, disabled = false) => (
    <F label={label} required={required} error={errors[k]} full={full}>
      <TextField select fullWidth size="small" value={value} onChange={setI(k)} disabled={disabled}
        SelectProps={{ displayEmpty: true }}>
        <MenuItem value="" disabled><em>Select</em></MenuItem>
        {opts.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
      </TextField>
    </F>
  );

  const grid = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: "14px 16px" };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth
      PaperProps={{ sx: { borderRadius: 3, maxHeight: "92vh" } }}>
      {/* Teal header like the prototype */}
      <Box sx={{ bgcolor: TEAL, color: "#fff", px: 3, py: 1.5, display: "flex", justifyContent: "space-between", alignItems: "center", borderRadius: "12px 12px 0 0" }}>
        <Typography sx={{ fontSize: 18, fontWeight: 700 }}>Create Client Invoices</Typography>
        <IconButton onClick={onClose} sx={{ color: "#fff" }}><CloseIcon /></IconButton>
      </Box>

      <Box sx={{ display: "flex", gap: 2.5, p: 3, overflowY: "auto" }}>
        {/* ── Left: 3 sections ── */}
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

            <Panel title="Customer Details — required before invoice / discount"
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
                    {services.map((s) => <MenuItem key={s.id} value={s.service_name}>{s.service_name}{s.price ? ` — ${inr(s.price)}` : ""}</MenuItem>)}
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

          <Section n="2" title="Invoice details">
            {discountLoadError && (
              <Alert severity="warning" sx={{ mb: 2 }}>{discountLoadError}</Alert>
            )}
            {availableDiscounts.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <F label="Approved discount to apply">
                  <TextField select fullWidth size="small" value={selectedDiscountId}
                    onChange={(e) => applyApprovedDiscount(e.target.value)}>
                    <MenuItem value="">No approved discount (normal sale)</MenuItem>
                    {availableDiscounts.map((request) => (
                      <MenuItem key={request.id} value={String(request.id)}>
                        {request.discount_code || `Request #${request.id}`} — approved {inr(Number(request.approved_paise || 0) / 100)}
                      </MenuItem>
                    ))}
                  </TextField>
                </F>
                {selectedDiscount && (
                  <Typography variant="caption" color="text.secondary">
                    The approved service, fee, discount, tax rate, and pricing mode are locked to this approval.
                  </Typography>
                )}
              </Box>
            )}
            <Box sx={grid}>
              {sel("Invoice Type", inv.invType, ["Excluding Tax", "Including Tax"], "invType", false, false, !!selectedDiscount)}
              {sel("Currency", inv.currency, CURRENCIES, "currency", true, false, !!selectedDiscount)}
              <F label="Invoice Date" required error={errors.date}>
                <TextField fullWidth size="small" type="date" value={inv.date} onChange={setI("date")} InputLabelProps={{ shrink: true }} />
              </F>
              <F label="State By" required error={errors.stateBy}>
                <TextField select fullWidth size="small" value={inv.stateBy} onChange={setI("stateBy")}
                  SelectProps={{ displayEmpty: true }}>
                  <MenuItem value="" disabled><em>Select</em></MenuItem>
                  {STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </TextField>
              </F>
              <F label="Primary service" required error={errors.serviceId}>
                <TextField select fullWidth size="small" value={inv.serviceId} onChange={changeService} disabled={!!selectedDiscount}
                  SelectProps={{ displayEmpty: true }}>
                  <MenuItem value="" disabled><em>Select a service</em></MenuItem>
                  {services.map((s) => <MenuItem key={s.id} value={s.id}>{s.service_name}{s.price ? ` — ${inr(s.price)}` : ""}</MenuItem>)}
                </TextField>
              </F>
              <F label="Applicant type">
                <TextField select fullWidth size="small" value={primaryApplicantType}
                  onChange={(e) => setPrimaryApplicantType(e.target.value)} disabled={!!selectedDiscount}>
                  {APPLICANT_TYPES.map((type) => <MenuItem key={type} value={type}>{type}</MenuItem>)}
                </TextField>
              </F>
              <F label="Applicants (Qty)" error={errors.serviceLines}>
                <TextField fullWidth size="small" type="number" value={primaryQuantity}
                  onChange={(e) => setPrimaryQuantity(Number(e.target.value))}
                  inputProps={{ min: 1, max: 100, step: 1 }} disabled={!!selectedDiscount} />
              </F>
              <F label="Unit fee" required error={errors.fee}
                hint={inv.serviceId ? "Filled from the catalog; adjustable for a regular invoice." : undefined}>
                <TextField fullWidth size="small" value={inv.fee} onChange={setI("fee")} placeholder="0" disabled={!!selectedDiscount} />
              </F>
              <F label="Primary service amount">
                <TextField fullWidth size="small" value={money(calc.fee)} disabled />
              </F>
              <F label={selectedDiscount ? "Approved Discount Amount" : "Discount (%)"} error={errors.disc}>
                <TextField fullWidth size="small"
                  value={selectedDiscount
                    ? inr(Number(selectedDiscount.approved_paise ?? selectedDiscount.requested_paise) / 100)
                    : inv.disc}
                  onChange={selectedDiscount ? undefined : setI("disc")}
                  placeholder="0" disabled={!!selectedDiscount} />
              </F>
              <F label="Description" full>
                <TextField fullWidth size="small" value={inv.desc} onChange={setI("desc")} placeholder="Notes shown on the invoice" />
              </F>
            </Box>

            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.8 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Additional service lines</Typography>
                <Button size="small" startIcon={<AddIcon />} disabled={!!selectedDiscount}
                  onClick={() => setOtherServiceLines((lines) => [
                    ...lines, { serviceId: "", applicantType: "Spouse", quantity: 1 },
                  ])} sx={{ textTransform: "none" }}>
                  Add Another Service
                </Button>
              </Box>
              {otherServiceLines.map((line, index) => {
                const service = services.find((row) => String(row.id) === String(line.serviceId));
                const amount = Number(service?.price || 0) * Number(line.quantity || 0);
                return (
                  <Box key={index} sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "minmax(160px, 2fr) minmax(120px, 1fr) 90px 120px 130px 40px" }, gap: 1, mb: 1, alignItems: "center" }}>
                    <TextField select size="small" label="Service" value={line.serviceId} disabled={!!selectedDiscount}
                      onChange={(e) => setOtherServiceLines((lines) => lines.map((row, i) => i === index ? { ...row, serviceId: e.target.value } : row))}>
                      <MenuItem value=""><em>Select a service</em></MenuItem>
                      {services.map((row) => (
                        <MenuItem key={row.id} value={row.id}>
                          {row.service_name}{row.price != null && Number.isFinite(Number(row.price)) ? ` — ${inr(row.price)}` : ""}
                        </MenuItem>
                      ))}
                    </TextField>
                    <TextField select size="small" label="Applicant type" value={line.applicantType} disabled={!!selectedDiscount}
                      onChange={(e) => setOtherServiceLines((lines) => lines.map((row, i) => i === index ? { ...row, applicantType: e.target.value } : row))}>
                      {APPLICANT_TYPES.map((type) => <MenuItem key={type} value={type}>{type}</MenuItem>)}
                    </TextField>
                    <TextField size="small" type="number" label="Qty" value={line.quantity} disabled={!!selectedDiscount}
                      onChange={(e) => setOtherServiceLines((lines) => lines.map((row, i) => i === index ? { ...row, quantity: e.target.value } : row))}
                      inputProps={{ min: 1, max: 100, step: 1 }} />
                    <TextField size="small" label="Unit fee" value={service?.price ? inr(service.price) : "—"} disabled />
                    <TextField size="small" label="Amount" value={amount ? inr(amount) : "—"} disabled />
                    <IconButton size="small" aria-label="Remove service" disabled={!!selectedDiscount}
                      onClick={() => setOtherServiceLines((lines) => lines.filter((_, i) => i !== index))}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Box>
                );
              })}
              {errors.serviceLines && <Typography variant="caption" color="error">{errors.serviceLines}</Typography>}
            </Box>

            {preview && (
              <Panel title={`${preview.item.service_name} — ${preview.item.price_mode === "inclusive" ? "GST Inclusive" : "GST Exclusive"} @ ${preview.item.gst_rate_bp / 100}% GST`}>
                <Typography variant="body2" color="text.secondary">
                  Fee {money(preview.fee_paise)} → Base {money(preview.base_paise)} + GST {money(preview.gst_paise)} = <strong>Payable {money(preview.payable_paise)}</strong>
                </Typography>
              </Panel>
            )}

            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Travelers (Pax)</Typography>
              <Button size="small" startIcon={<AddIcon />} disabled={!!selectedDiscount}
                onClick={() => setPax((p) => [...p, ""])} sx={{ textTransform: "none" }}>Add</Button>
            </Box>
            {pax.map((n, i) => (
              <Box key={i} sx={{ display: "grid", gridTemplateColumns: "1fr 34px", gap: 1, mb: 1 }}>
                <TextField size="small" placeholder="Traveler name" value={n}
                  onChange={(e) => setPax((p) => p.map((x, j) => j === i ? e.target.value : x))} disabled={!!selectedDiscount} />
                <IconButton size="small" onClick={() => setPax((p) => p.filter((_, j) => j !== i))} disabled={!!selectedDiscount}>×</IconButton>
              </Box>
            ))}

            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5, mt: 2 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Additional Services (taxable)</Typography>
              <Button size="small" startIcon={<AddIcon />} disabled={!!selectedDiscount}
                onClick={() => setExtra((p) => [...p, { d: "", a: "" }])} sx={{ textTransform: "none" }}>Add</Button>
            </Box>
            <RowEditor rows={extra} onChange={setExtra} disabled={!!selectedDiscount} />

            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5, mt: 2 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Pass-Through Expenses (VFS / Flight / Hotel / Insurance — No GST)</Typography>
              <Button size="small" startIcon={<AddIcon />} disabled={!!selectedDiscount}
                onClick={() => setPass((p) => [...p, { d: "", a: "" }])} sx={{ textTransform: "none" }}>Add</Button>
            </Box>
            <RowEditor rows={pass} onChange={setPass} disabled={!!selectedDiscount}
              placeholders={["VFS Fees / Flight Ticket / Hotel Booking", "Amount"]} />
          </Section>

          <Section n="3" title="Payment and totals">
            <Box sx={grid}>
              {sel("Payment Mode", inv.payMode, MODES, "payMode", true)}
              <F label="Tax Type">
                <TextField select fullWidth size="small" value={inv.taxType} onChange={setI("taxType")}>
                  <MenuItem value="AUTO">Auto (by State By)</MenuItem>
                  <MenuItem value="CGST_SGST">CGST + SGST</MenuItem>
                  <MenuItem value="IGST">IGST</MenuItem>
                </TextField>
              </F>
              <F label="Invoice Amount"><TextField fullWidth size="small" value={money(calc.net)} disabled /></F>
              <F label="TAX (%)"><TextField fullWidth size="small" value={`${calc.rate}%`} disabled /></F>
              <F label="TAX Amount"><TextField fullWidth size="small" value={money(calc.tax)} disabled /></F>
              <F label="Grand Total"><TextField fullWidth size="small" value={money(calc.grand)} disabled /></F>
              <F label="Paid Amount" error={errors.paid}>
                <TextField fullWidth size="small" value={inv.paid} onChange={setI("paid")} placeholder="0" />
              </F>
              <F label="Balance Amount"><TextField fullWidth size="small" value={money(calc.bal)} disabled /></F>
              <F label="Due Date" error={errors.due} hint="Required while a balance remains">
                <TextField fullWidth size="small" type="date" value={inv.due} onChange={setI("due")} InputLabelProps={{ shrink: true }} />
              </F>
              {inv.payMode !== "Cash" && (
                <F label="Reference / UTR Number" required error={errors.ref}>
                  <TextField fullWidth size="small" value={inv.ref} onChange={setI("ref")} />
                </F>
              )}
              {inv.payMode !== "Cash" && (
                <F label="Payment Proof" required error={errors.proof} full>
                  <Button variant="outlined" component="label" size="small" sx={{ textTransform: "none" }}>
                    {inv.proof ? inv.proof.name : "Choose file"}
                    <input hidden type="file" accept="image/*,.pdf" onChange={(e) => setInv((p) => ({ ...p, proof: e.target.files?.[0] || null }))} />
                  </Button>
                </F>
              )}
            </Box>
            <Panel>
              <Typography variant="body2" color="text.secondary">
                GST is {calc.rate}% for {inv.payMode || "selected"} payments, charged as {calc.inter ? "IGST" : "CGST and SGST"}.
              </Typography>
            </Panel>
          </Section>
        </Box>

        {/* ── Right: sticky summary ── */}
        <Box sx={{
          width: 300, flexShrink: 0, position: "sticky", top: 8,
          border: `1px solid ${PANELB}`, borderRadius: 2, p: 2, bgcolor: PANEL,
        }}>
          <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#1565c0", mb: 1 }}>Invoice summary</Typography>
          {[
            ["Lead", lead?.lead_name || "—"],
            ["Customer", activeCustomer?.name || cust.name || "Not set"],
            ["Service lines", `${1 + otherServiceLines.length}`],
            ["Service fees", money(calc.serviceTotal)],
            calc.exT ? ["Additional services", money(calc.exT)] : null,
            calc.disc ? ["Discount", `− ${money(calc.disc)}`] : null,
            ["Invoice amount", money(calc.net)],
            [calc.inter ? `IGST (${calc.rate}%)` : `CGST + SGST (${calc.rate}%)`, money(calc.tax)],
            calc.passT ? ["Pass-through (no GST)", money(calc.passT)] : null,
            ["Grand total", money(calc.grand), true],
            ["Paid", money(calc.paid)],
          ].filter(Boolean).map(([l, v, strong]) => (
            <Box key={l} sx={{ display: "flex", justifyContent: "space-between", py: 0.4, borderBottom: `1px dashed ${PANELB}` }}>
              <Typography variant="body2" color="text.secondary">{l}</Typography>
              <Typography variant="body2" fontWeight={strong ? 700 : 600}>{v}</Typography>
            </Box>
          ))}
          <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.8, mt: 0.5, bgcolor: "#e3f2fd", borderRadius: 1, px: 1 }}>
            <Typography variant="body2" fontWeight={700}>Balance</Typography>
            <Typography variant="body2" fontWeight={700} color="#0d47a1">{money(calc.bal)}</Typography>
          </Box>
        </Box>
      </Box>

      {/* Footer buttons like the prototype: red Close + teal Create */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.5, px: 3, py: 2, borderTop: "1px solid #eee" }}>
        <Button variant="contained" onClick={onClose} disabled={busy}
          sx={{ bgcolor: "#e57373", "&:hover": { bgcolor: "#ef5350" }, px: 3, textTransform: "uppercase" }}>
          Close
        </Button>
        <Button variant="contained" onClick={submit} disabled={busy}
          sx={{ bgcolor: TEAL, "&:hover": { bgcolor: "#0c8276" }, px: 3, textTransform: "uppercase" }}>
          {busy ? <CircularProgress size={18} color="inherit" /> : "Create Invoice →"}
        </Button>
      </Box>
    </Dialog>
  );
}
