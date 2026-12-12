import { useState, useEffect } from "react";
import {
  Box, Typography, Grid, Card, CardContent, Button, TextField,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  MenuItem, Menu, Chip, Avatar, Tabs, Tab, Divider,
  Stack, CircularProgress, Alert, IconButton, InputAdornment, Pagination
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";

const statusColor = (s) => s === "Active" ? "success" : s === "Inactive" ? "default" : "warning";
const typeColor = (t) => t === "Business" ? "primary" : "secondary";
const fmt = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const STATES = [
  "Andhra Pradesh","Telangana","Karnataka","Tamil Nadu","Maharashtra",
  "Gujarat","Rajasthan","Uttar Pradesh","Delhi","West Bengal","Kerala",
  "Punjab","Haryana","Madhya Pradesh","Bihar","Odisha","Others",
];



const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AUD", "CAD"];
const INVOICE_TYPES = ["Including Tax", "Excluding Tax"];
const PAYMENT_MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card"];

const EMPTY_FORM = {
  type: "Business",
  status: "Active",
  name: "",
  service_type: "",
  service_id: "",   // NEW
  phone: "",
  email: "",
  gstin: "",
  address: "",
  city: "",
  state: "",
  notes: "",
};

function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 2 }}>{children}</Box> : null;
}

// ── Profile Dialog ─────────────────────────────────────────────────────────
function CustomerProfile({ customer, open, onClose, onCreateInvoice, onRecordPayment }) {
  const [tab, setTab] = useState(0);
  if (!customer) return null;
  const initials = customer.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ pb: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Avatar sx={{ bgcolor: "#1976d2", width: 48, height: 48, fontSize: 18, fontWeight: 700 }}>
            {initials}
          </Avatar>
          <Box>
            <Typography variant="h6" fontWeight={700}>{customer.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {customer.display_customer_id || customer.customer_id} · {customer.service_type || "—"}
            </Typography>
          </Box>
          <Box sx={{ ml: "auto", display: "flex", gap: 1 }}>
            <Chip label={customer.status} color={statusColor(customer.status)} size="small" />
            <Chip label={customer.type} color={typeColor(customer.type)} size="small" variant="outlined" />
          </Box>
        </Box>
<Box sx={{ display: "flex", gap: 1, mt: 2 }}>
  <Button
    size="small"
    variant="contained"
    onClick={() => { onCreateInvoice(customer); onClose(); }}
  >
    + Create Invoice
  </Button>
</Box>
        <Box sx={{ display: "flex", gap: 3, mt: 2, flexWrap: "wrap" }}>
          {[
            { label: "Outstanding", value: fmt(customer.outstanding), color: customer.outstanding > 0 ? "error.main" : "success.main" },
            { label: "Total Payments", value: fmt(customer.total_payments) },
            { label: "Last Transaction", value: customer.last_transaction ? new Date(customer.last_transaction).toLocaleDateString('en-IN') : "—" },
          ].map((stat) => (
            <Box key={stat.label} sx={{ minWidth: 120 }}>
              <Typography variant="caption" color="text.secondary">{stat.label}</Typography>
              <Typography variant="body2" fontWeight={700} color={stat.color}>{stat.value}</Typography>
            </Box>
          ))}
        </Box>
      </DialogTitle>
      <Divider sx={{ mt: 2 }} />
      <DialogContent sx={{ pt: 1 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 1 }}>
          <Tab label="Details" />
        </Tabs>
        <TabPanel value={tab} index={0}>
          <Grid container spacing={2}>
            {[
              ["Phone", customer.phone],
              ["Email", customer.email],
              ["Service Type", customer.service_type || "—"],
              ["GST Number", customer.gstin || "—"],
              ["City", customer.city],
              ["State", customer.state],
              ["Address", customer.address],
              ["Notes", customer.notes || "—"],
            ].map(([label, val]) => (
              <Grid item xs={12} sm={6} key={label}>
                <Typography variant="caption" color="text.secondary">{label}</Typography>
                <Typography variant="body2" fontWeight={500}>{val}</Typography>
              </Grid>
            ))}
          </Grid>
        </TabPanel>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

// ── Customer Form Dialog ───────────────────────────────────────────────────
function CustomerFormDialog({ open, onClose, onSave, initial, title }) {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [services, setServices] = useState([]);
  useEffect(() => { setForm(initial || EMPTY_FORM); }, [initial, open]);
  useEffect(() => {
  if (!open) return;

  fetch(`${API}/items?limit=500`,  {
  headers: { Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` }
})
    .then((res) => res.json())
    .then((data) => {
      if (data.success) {
        setServices((data.items || []).filter((s) => s.active !== false && s.status !== "Inactive"));
      }
    })
    .catch((err) => console.log("Services load error", err));
}, [open]);
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const validateForm = () => {
  const newErrors = {};

  if (!form.type) newErrors.type = "Customer Type is required";
  if (!form.status) newErrors.status = "Status is required";
  if (!form.name?.trim()) newErrors.name = "Customer Name is required";
  if (!form.service_type) newErrors.service_type = "Service Type is required";
  if (!form.phone?.trim()) newErrors.phone = "Phone is required";
  if (!form.email?.trim()) newErrors.email = "Email is required";
  if (form.type === "Business" && !form.gstin?.trim()) newErrors.gstin = "GST Number is required";
  if (!form.address?.trim()) newErrors.address = "Address is required";
  if (!form.city?.trim()) newErrors.city = "City is required";
  if (!form.state?.trim()) newErrors.state = "State is required";

  setErrors(newErrors);

  return Object.keys(newErrors).length === 0;
};

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <TextField select fullWidth margin="normal" label="Customer Type" value={form.type} onChange={set("type")}>
          <MenuItem value="Business">Business</MenuItem>
          <MenuItem value="Individual">Individual</MenuItem>
        </TextField>
        <TextField select fullWidth margin="normal" label="Status" value={form.status} onChange={set("status")}>
          <MenuItem value="Active">Active</MenuItem>
          <MenuItem value="Inactive">Inactive</MenuItem>
        </TextField>
<TextField
  fullWidth
  margin="normal"
  label="Customer Name *"
  value={form.name}
  onChange={set("name")}
  error={!!errors.name}
  helperText={errors.name}
/>       <TextField
  select
  fullWidth
  margin="normal"
  label="Service Type"
  value={form.service_id || ""}
  onChange={(e) => {
    const selected = services.find(
      (s) => String(s.id) === String(e.target.value)
    );

    setForm({
      ...form,
      service_id: e.target.value,
      service_type: selected?.service_name || "",
    });
  }}
  error={!!errors.service_type}
  helperText={errors.service_type}
>
  {services.map((s) => (
    <MenuItem key={s.id} value={s.id}>
      {s.service_name}
    </MenuItem>
  ))}
</TextField>
<TextField fullWidth margin="normal" label="Phone" value={form.phone} onChange={set("phone")} error={!!errors.phone} helperText={errors.phone} />
<TextField fullWidth margin="normal" label="Email" value={form.email} onChange={set("email")} error={!!errors.email} helperText={errors.email} />
<TextField
  fullWidth
  margin="normal"
  label={form.type === "Business" ? "GST Number *" : "GST Number"}
  value={form.gstin}
  onChange={set("gstin")}
  error={!!errors.gstin}
  helperText={errors.gstin}
/>        <TextField fullWidth margin="normal" label="Address" multiline rows={2} value={form.address} onChange={set("address")} error={!!errors.address} helperText={errors.address} />

        <Grid container spacing={1}>
          <Grid item xs={6}>
<TextField fullWidth margin="normal" label="City" value={form.city} onChange={set("city")} error={!!errors.city} helperText={errors.city} />
          </Grid>
          <Grid item xs={6}>
            <TextField select fullWidth margin="normal" label="State" value={form.state} onChange={set("state")} error={!!errors.state} helperText={errors.state}>

              {STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
            </TextField>
          </Grid>
        </Grid>
        <TextField fullWidth margin="normal" label="Notes" multiline rows={2} value={form.notes} onChange={set("notes")} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
<Button
  variant="contained"
  onClick={() => {
    if (validateForm()) {
      onSave(form);
      onClose();
    }
  }}
>          {title.startsWith("Edit") ? "Update Customer" : "Save Customer"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ── Invoice Dialog (matches "Create Client Invoices" template) ─────────────
const FieldRow = ({ label, required, children }) => (
  <Box sx={{
    display: "flex",
    alignItems: "center",
    py: 1.2,
    borderBottom: "1px solid #f0f0f0",
  }}>
    <Typography sx={{
      width: 155,
      minWidth: 155,
      fontWeight: 700,
      fontSize: 13.5,
      color: "#222",
    }}>
      {label}{required && <span style={{ color: "#d32f2f" }}> *</span>}
    </Typography>
    <Box sx={{ flex: 1 }}>{children}</Box>
  </Box>
);
const todayStr = () => new Date().toISOString().split("T")[0];

const EMPTY_INVOICE_FORM = {
  invoiceType: "Including Tax",
  currency: "INR",
  invoiceDate: todayStr(),
  paymentMode: "",
  totalAmount: "",
  discount: "0",
  dueDate: "",
  serviceType: "",
  stateBy: "",
  taxType: "AUTO",          
  description: "",
  paidAmount: "",
  referenceNo: "",
  original_invoice_id: null,
};
const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export function InvoiceDialog({ open, onClose, customer, onSuccess, lead, forceDiscountOnly }) {
const [form, setForm] = useState(EMPTY_INVOICE_FORM);
const [loading, setLoading] = useState(false);
const [invoiceErrors, setInvoiceErrors] = useState({});
const [discountOnly, setDiscountOnly] = useState(false);

const [services, setServices] = useState([]);
  const [paxList, setPaxList] = useState([]);           // ✅ NEW
  const [extraServices, setExtraServices] = useState([]); // ✅ NEW
    const [passThroughExpenses, setPassThroughExpenses] = useState([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerOptions, setCustomerOptions] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  // Lead → sale: quick customer capture (saved as a real customer linked to the lead)
  const [custForm, setCustForm] = useState({ type: "Business", status: "Active", name: "", service_id: "", service_type: "", phone: "", email: "", gstin: "", address: "", city: "", state: "", notes: "" });
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [custErrors, setCustErrors] = useState({});
  // Service master pricing preview (server-computed; never trust client math)
  const [selectedService, setSelectedService] = useState(null);
  const [pricePreview, setPricePreview] = useState(null);

  useEffect(() => {
  if (!open) return;

  if (customer) {
    const remaining = Number(customer.outstanding || 0);

    setForm({
      ...EMPTY_INVOICE_FORM,
      totalAmount: remaining > 0 ? String(remaining) : "",
      serviceType: customer.service_type || "",
      original_invoice_id: customer.last_invoice_id || null,
    });

    setSelectedCustomer(customer);

    setCustomerSearch(
      `[${customer.customer_id}] ${customer.name}`
    );
    setPaxList([{ name: customer.name }]);      // ✅ NEW — default pax = customer himself
    setExtraServices([]);  
     setPassThroughExpenses([]);                       // ✅ NEW
  } else if (lead) {
    // NEW — opened from a lead's "Convert to Sale" / "Discount Request" button.
    // No customer record is linked yet, so just prefill the search box with
    // the lead's mobile number; staff still picks (or creates) the matching
    // customer below.
    setForm({
      ...EMPTY_INVOICE_FORM,
      serviceType: lead.service_type || "",
    });
    setSelectedCustomer(null);
    setCustomerSearch(lead.contact_number || "");
    setPaxList([{ name: lead.lead_name || "" }]);
    setExtraServices([]);
    setPassThroughExpenses([]);
    // Prefill the customer capture form from whatever the lead already has.
    setCustForm({
      type: "Business",
      status: "Active",
      name: lead.lead_name || "",
      service_id: "",
      service_type: lead.service_type || "",
      phone: lead.contact_number || "",
      email: lead.email || "",
      gstin: "",
      address: "",
      city: "",
      state: "",
      notes: "",
    });
    setSelectedService(null);
    setPricePreview(null);
  } else {
    setForm({ ...EMPTY_INVOICE_FORM });
    setCustomerSearch("");
    setSelectedCustomer(null);
    setPaxList([]);          // ✅ NEW
    setExtraServices([]);    // ✅ NEW
     setPassThroughExpenses([]);
  }

    setDiscountOnly(!!forceDiscountOnly);
  setSearchOpen(false);
}, [open, customer, lead, forceDiscountOnly]);

useEffect(() => {
  if (!open) return;

  const token = localStorage.getItem("vjc_invoice_auth");
fetch(`${API}/customers`, {
  headers: { Authorization: `Bearer ${token}` },
})
    .then((r) => r.json())
    .then((d) => {
  console.log("CUSTOMERS API RESPONSE =", d);
  console.log("FULL JSON =", JSON.stringify(d, null, 2));

  console.log("FULL RESPONSE =", d);
setCustomerOptions(d.customers || []);
})
    .catch((err) => {
      console.log("CUSTOMER API ERROR =", err);
    });
}, [open]);
useEffect(() => {
  if (!open) return;

  const token = localStorage.getItem("vjc_invoice_auth");

  fetch(`${API}/items?limit=500`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.success) {
        setServices((data.items || []).filter((s) => s.active !== false && s.status !== "Inactive"));
      }
    })
    .catch((err) => {
      console.log("Services Load Error", err);
    });
}, [open]);

  // Save the lead's customer details as a real customer record (linked via lead_id).
  const saveLeadCustomer = async () => {
    const errs = {};
    if (!custForm.name?.trim()) errs.name = "Customer Name is required";
    if (!custForm.service_type) errs.service_type = "Service Type is required";
    if (!custForm.phone?.trim()) errs.phone = "Phone is required";
    if (custForm.type === "Business" && !custForm.gstin?.trim()) errs.gstin = "GST Number is required for Business";
    if (Object.keys(errs).length) { setCustErrors(errs); return null; }
    setCustErrors({});
    setSavingCustomer(true);
    try {
      const token = localStorage.getItem("vjc_invoice_auth");
      const res = await fetch(`${API}/customers`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: custForm.name.trim(),
          phone: custForm.phone.trim(),
          email: custForm.email?.trim() || null,
          type: custForm.type,
          status: custForm.status,
          service_type: custForm.service_type || lead?.service_type || form.serviceType || null,
          gstin: custForm.gstin?.trim() || null,
          address: custForm.address?.trim() || null,
          city: custForm.city?.trim() || null,
          state: custForm.state?.trim() || null,
          notes: custForm.notes?.trim() || null,
          lead_id: lead?.id || null,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Could not save customer");
      const customer = data.customer;
      setSelectedCustomer(customer);
      setCustomerSearch(`[${customer.customer_id}] ${customer.name}`);
      return customer;
    } catch (err) {
      alert("❌ " + err.message);
      return null;
    } finally {
      setSavingCustomer(false);
    }
  };

  // When a service is picked, fetch the server-computed price and prefill the fee.
  const handleServiceChange = async (serviceName) => {
    set("serviceType")({ target: { value: serviceName } });
    const svc = services.find((s) => s.service_name === serviceName) || null;
    setSelectedService(svc);
    setPricePreview(null);
    if (!svc) return;
    // Always prefill the fee from the service master, even if the price preview fails.
    if (svc.price !== undefined && svc.price !== null && svc.price !== "") {
      setForm((prev) => ({ ...prev, totalAmount: String(svc.price) }));
    }
    try {
      const token = localStorage.getItem("vjc_invoice_auth");
      const res = await fetch(`${API}/items/${svc.id}/price`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setPricePreview(data);
        setForm((prev) => ({ ...prev, totalAmount: String(data.fee_paise / 100) }));
      }
    } catch { /* preview is best-effort; fee already prefilled above */ }
  };

  const activeCustomer = selectedCustomer || customer;

const taxType =
  form.taxType === "AUTO"
    ? (activeCustomer?.state === form.stateBy ? "CGST_SGST" : "IGST")
    : form.taxType;

const taxPercent = form.paymentMode === "Cash" ? 0 : 18;  const extraServicesTotal = extraServices.reduce((s, x) => s + Number(x.amount || 0), 0);
  const passThroughTotal = passThroughExpenses.reduce((s, x) => s + Number(x.amount || 0), 0); // NEW
  const totalAmountNum = Number(form.totalAmount || 0) + extraServicesTotal;
  // passThroughTotal ఇక్కడ కలవదు — GST calculation తర్వాత, direct గా Grand Total లో కలుస్తుంది
  const discountPercent = Number(form.discount || 0);
  const discountNum = (totalAmountNum * discountPercent) / 100;
  const paidAmountNum = Number(form.paidAmount || 0);
  const invoiceAmount = Math.max(totalAmountNum - discountNum, 0);

  let taxAmount = 0;
  let grandTotal = 0;
  if (form.invoiceType === "Including Tax") {
    taxAmount = invoiceAmount - invoiceAmount / (1 + taxPercent / 100);
    grandTotal = invoiceAmount;
  } else {
    taxAmount = (invoiceAmount * taxPercent) / 100;
    grandTotal = invoiceAmount + taxAmount;
  }
const grandTotalWithPassThrough = grandTotal + passThroughTotal; // NEW
  const balanceAmount = Math.max(grandTotalWithPassThrough - paidAmountNum, 0);

  // Show attachment field once paid amount has at least 1 digit
  const showAttachment = form.paidAmount && form.paidAmount.length > 0;

const set = (field) => (e) =>
  setForm((prev) => ({
    ...prev,
    [field]: e.target.value,
  }));
  const handleSubmit = async () => {
        const errs = {};
    // Lead flow allows creating the customer inline, so it needs name+phone in custForm instead.
    if (!activeCustomer && !(lead && custForm.name?.trim() && custForm.phone?.trim())) {
      errs.clientName = "Client is required";
    }
    if (!form.totalAmount) errs.totalAmount = "Total Amount is required";
    if (!discountOnly) {
      if (!form.paymentMode) errs.paymentMode = "Payment Mode is required";
if (needsRef && !form.referenceNo?.trim()) errs.referenceNo = `${refLabel} is required`;
      if (balanceAmount > 0 && !form.dueDate) errs.dueDate = "Due Date is required";
      if (form.paymentMode && form.paymentMode !== "Cash" && !form.attachment) {
        errs.attachment = "Payment screenshot/attachment is required for this payment mode";
      }
    }
    if (!form.serviceType) errs.serviceType = "Service Type is required";
    if (!form.stateBy) errs.stateBy = "State By is required";
    if (Object.keys(errs).length > 0) { setInvoiceErrors(errs); return; }
    setInvoiceErrors({});

    setLoading(true);
    try {
      // Lead flow: the customer must be saved first (server enforces this too).
      let resolvedCustomer = activeCustomer;
      if (lead && !resolvedCustomer) {
        resolvedCustomer = await saveLeadCustomer();
        if (!resolvedCustomer) { setLoading(false); return; }
      }
      if (!resolvedCustomer) { setLoading(false); return; }

      let screenshotBase64 = null;
      if (form.attachment) {
        try {
          screenshotBase64 = await fileToBase64(form.attachment);
        } catch (e) {
          console.log("Screenshot convert error", e);
        }
      }

const token = localStorage.getItem("vjc_invoice_auth");
const res = await fetch(`${API}/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          customer_id: resolvedCustomer.id,
          customer_name: resolvedCustomer.name,
          customer_email: resolvedCustomer.email,
          item_id: selectedService?.id || null,
          original_invoice_id: form.original_invoice_id,
          invoice_type: form.invoiceType,
          currency: form.currency,
          invoice_date: form.invoiceDate,
          payment_mode: form.paymentMode,
          reference_no: form.referenceNo || null,
items: [
            { description: form.description, amount: Number(form.totalAmount || 0) - discountNum, taxable: true },
            ...extraServices
              .filter((s) => s.description || s.amount)
              .map((s) => ({ description: s.description || "Additional Service", amount: Number(s.amount || 0), taxable: true })),
            ...passThroughExpenses   // NEW
              .filter((s) => s.description || s.amount)
              .map((s) => ({ description: s.description || "Expense", amount: Number(s.amount || 0), taxable: false })),
          ],
          pax: paxList.filter((p) => p.name && p.name.trim() !== ""),
          grand_total: grandTotalWithPassThrough,   // CHANGED (grandTotal బదులు)
          balance_amount: balanceAmount,
          total_amount: totalAmountNum,
          discount: discountNum,
          subtotal: invoiceAmount,
          tax_percent: taxPercent,
          tax_type: taxType, 
          tax_amount: taxAmount,
          grand_total: grandTotal,
          paid_amount: paidAmountNum,
          balance_amount: balanceAmount,
          due_date: balanceAmount > 0 ? form.dueDate : null,
          service_type: form.serviceType,
          state_by: form.stateBy,
          notes: form.description,
          screenshot_base64: screenshotBase64,
          is_discount_only: discountOnly,
          lead_id: lead?.id || null,
        }),
      });
      const result = await res.json();
      if (result.success) {
        alert("✅ Invoice created! Email sent to Chairman successfully!");
        setForm({ ...EMPTY_INVOICE_FORM });
        onSuccess && onSuccess(resolvedCustomer.id);
        onClose();
      } else {
        alert("❌ Error: " + result.message);
      }
    } catch (err) {
      alert("❌ Failed to create invoice");
    } finally {
      setLoading(false);
    }
  };

  const readOnlyStyle = {
    "& .MuiInputBase-root": { bgcolor: "#f0f1f3" },
    "& .MuiInputBase-input": { color: "#888" },
  };

  

  // Filter by name, customer_id, email, phone
  console.log("CUSTOMER OPTIONS =", customerOptions);
  const filteredCustomers =
  customerSearch.length >= 1
    ? customerOptions.filter((c) => {
        const q = customerSearch.toLowerCase();

        return (
          c.name?.toLowerCase().includes(q) ||
          c.customer_id?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.phone?.toString().includes(q)
        );
      })
    : [];

  const needsRef = ["UPI", "Bank Transfer", "Cheque"].includes(form.paymentMode);
  const refLabel = form.paymentMode === "UPI"
    ? "UTR / Reference No"
    : form.paymentMode === "Cheque"
    ? "Cheque No"
    : "Reference No";

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth
      PaperProps={{ sx: { borderRadius: 2 } }}>

      {/* Teal header */}
      <Box sx={{
        bgcolor: "#0f9b8e", color: "#fff", px: 3, py: 2,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        borderRadius: "8px 8px 0 0",
      }}>
        <Typography variant="h6" fontWeight={700} fontSize={18}>
          Create Client Invoices
        </Typography>
        <IconButton size="small" onClick={onClose} sx={{ color: "#fff" }}>
          <CloseIcon />
        </IconButton>
      </Box>

            <DialogContent sx={{ px: 3, pt: 2, pb: 1 }}>
        <Box sx={{ display: "flex", gap: 2.5, alignItems: "flex-start" }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>

        <Box sx={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          bgcolor: "#fff8e1", border: "1px solid #ffe082", borderRadius: 1,
          px: 2, py: 1, mb: 2,
        }}>
          <Typography sx={{ fontSize: 13, fontWeight: 600, color: "#856404" }}>
            Request discount approval only (payment not collected yet)
          </Typography>
          <Button
            size="small"
            variant={discountOnly ? "contained" : "outlined"}
            color="warning"
            onClick={() => setDiscountOnly((v) => !v)}
            sx={{ textTransform: "none" }}
          >
            {discountOnly ? "ON" : "OFF"}
          </Button>
        </Box>

        {/* ── Section 1: Client & customer details ── */}
        <Typography sx={{ fontSize: 14, fontWeight: 700, color: "#1565c0", mb: 1 }}>
          1 · Client &amp; Customer Details
        </Typography>

        {/* Top row */}
        <Box sx={{ display: "flex", alignItems: "flex-end", gap: 2, mb: 1 }}>

          {/* Client Name — searchable, image-3 style */}
          <Box sx={{ flex: 2, position: "relative" }}>
            <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#555", mb: 0.5 }}>
              Client Name <span style={{ color: "#d32f2f" }}>*</span>
            </Typography>
            <TextField
              fullWidth size="small"
placeholder="Type customer name..."
value={customerSearch}
              onChange={(e) => {
                setCustomerSearch(e.target.value);
                setSelectedCustomer(null);
                setSearchOpen(true);
              }}
onFocus={() => {
  if (customerSearch.length >= 1) {
    setSearchOpen(true);
  }
}}
               error={!!invoiceErrors.clientName}
              helperText={invoiceErrors.clientName}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    {selectedCustomer ? (
                      <IconButton size="small" onClick={() => {
                        setSelectedCustomer(null);
                        setCustomerSearch("");
                        setSearchOpen(false);
                      }}>
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    ) : (
                      // dropdown arrow icon
                      <Box sx={{ color: "#aaa", fontSize: 18, pr: 0.5, pointerEvents: "none" }}>▾</Box>
                    )}
                  </InputAdornment>
                ),
              }}
            />

            {/* Dropdown list — image 3 style */}
            {searchOpen && !selectedCustomer && (
              <Paper sx={{
                position: "absolute", top: "100%", left: 0, right: 0,
                zIndex: 9999, maxHeight: 220, overflowY: "auto",
                border: "1px solid #ddd", boxShadow: 4,
              }}>
                {filteredCustomers.length === 0 ? (
                  <Box sx={{ px: 2, py: 1.5 }}>
                    <Typography variant="caption" color="text.secondary">
                      {customerSearch.length === 0
                        ? "Please enter 1 or more characters"
                        : "No customers found"}
                    </Typography>
                  </Box>
                ) : (
                  filteredCustomers.map((c, idx) => (
                    <Box
                      key={c.id}
                      onClick={() => {
setSelectedCustomer(c);

setCustomerSearch(
  `[${c.customer_id}] ${c.name}` +
  (c.email ? ` | ${c.email}` : "") +
  (c.phone ? ` | ${c.phone}` : "")
);

setSearchOpen(false);
                      }}
                      sx={{
                        px: 2, py: 1.1, cursor: "pointer",
                        bgcolor: idx === 0 ? "#1565c0" : "#fff",
                        color: idx === 0 ? "#fff" : "#222",
                        "&:hover": {
                          bgcolor: idx === 0 ? "#1565c0" : "#f0f7ff",
                        },
                        borderBottom: "1px solid #f0f0f0",
                      }}
                    >
                      <Typography variant="body2" fontWeight={500} fontSize={13}>
                       [{c.customer_id}] {c.name}
{c.email ? ` | ${c.email}` : ""}
{c.phone ? ` | ${c.phone}` : ""}
                     
                      </Typography>
                    </Box>
                  ))
                )}
              </Paper>
            )}
          </Box>

          {/* Customer details — same fields as Add Customer, prefilled from the lead */}
          {lead && !selectedCustomer && (
            <Box sx={{ flex: 3, border: "1px solid #90caf9", borderRadius: 2, p: 2, bgcolor: "#f5f9ff" }}>
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#1565c0", mb: 1.5 }}>
                Customer Details — required before invoice / discount
              </Typography>
              <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
                <TextField select size="small" label="Customer Type" value={custForm.type}
                  onChange={(e) => setCustForm((p) => ({ ...p, type: e.target.value }))}
                  sx={{ flex: "1 1 140px" }}>
                  <MenuItem value="Business">Business</MenuItem>
                  <MenuItem value="Individual">Individual</MenuItem>
                </TextField>
                <TextField select size="small" label="Status" value={custForm.status}
                  onChange={(e) => setCustForm((p) => ({ ...p, status: e.target.value }))}
                  sx={{ flex: "1 1 120px" }}>
                  <MenuItem value="Active">Active</MenuItem>
                  <MenuItem value="Inactive">Inactive</MenuItem>
                </TextField>
                <TextField size="small" label="Customer Name" required value={custForm.name}
                  onChange={(e) => setCustForm((p) => ({ ...p, name: e.target.value }))}
                  error={!!custErrors.name} helperText={custErrors.name}
                  sx={{ flex: "2 1 200px" }} />
                <TextField select size="small" label="Service Type" required value={custForm.service_type}
                  onChange={(e) => setCustForm((p) => ({ ...p, service_type: e.target.value }))}
                  error={!!custErrors.service_type} helperText={custErrors.service_type}
                  sx={{ flex: "2 1 200px" }} SelectProps={{ displayEmpty: true }}>
                  <MenuItem value="" disabled><em>Select service</em></MenuItem>
                  {services.map((s) => <MenuItem key={s.id} value={s.service_name}>{s.service_name}</MenuItem>)}
                </TextField>
                <TextField size="small" label="Phone" required value={custForm.phone}
                  onChange={(e) => setCustForm((p) => ({ ...p, phone: e.target.value }))}
                  error={!!custErrors.phone} helperText={custErrors.phone}
                  sx={{ flex: "1 1 140px" }} />
                <TextField size="small" label="Email" value={custForm.email}
                  onChange={(e) => setCustForm((p) => ({ ...p, email: e.target.value }))}
                  sx={{ flex: "2 1 200px" }} />
                <TextField size="small" label="GST Number"
                  required={custForm.type === "Business"} value={custForm.gstin}
                  onChange={(e) => setCustForm((p) => ({ ...p, gstin: e.target.value }))}
                  error={!!custErrors.gstin} helperText={custErrors.gstin}
                  sx={{ flex: "1 1 160px" }} />
                <TextField size="small" label="Address" value={custForm.address}
                  onChange={(e) => setCustForm((p) => ({ ...p, address: e.target.value }))}
                  sx={{ flex: "2 1 220px" }} />
                <TextField size="small" label="City" value={custForm.city}
                  onChange={(e) => setCustForm((p) => ({ ...p, city: e.target.value }))}
                  sx={{ flex: "1 1 130px" }} />
                <TextField select size="small" label="State" value={custForm.state}
                  onChange={(e) => setCustForm((p) => ({ ...p, state: e.target.value }))}
                  sx={{ flex: "1 1 140px" }} SelectProps={{ displayEmpty: true }}>
                  <MenuItem value="" disabled><em>Select</em></MenuItem>
                  {STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </TextField>
                <Button size="small" variant="contained" onClick={saveLeadCustomer}
                  disabled={savingCustomer}
                  sx={{ alignSelf: "center", textTransform: "none", whiteSpace: "nowrap" }}>
                  {savingCustomer ? "Saving…" : "Save Customer"}
                </Button>
              </Box>
            </Box>
          )}

          {/* Service price preview — server-computed from the service master */}
          {pricePreview && (
            <Box sx={{ flex: 3, border: "1px solid #c8e6c9", borderRadius: 2, p: 1.5, bgcolor: "#f6fff6" }}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#2e7d32", mb: 0.5 }}>
                {pricePreview.item.service_name} — {pricePreview.item.price_mode === "inclusive" ? "GST Inclusive" : "GST Exclusive"} @ {pricePreview.item.gst_rate_bp / 100}% GST
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Fee ₹{pricePreview.fee_paise / 100} → Base ₹{pricePreview.base_paise / 100} + GST ₹{pricePreview.gst_paise / 100} = <strong>Payable ₹{pricePreview.payable_paise / 100}</strong>
              </Typography>
            </Box>
          )}

          {/* Gap */}
          <Box sx={{ flex: 1 }} />

          {/* ── Section 2: Invoice details ── */}
          <Typography sx={{ fontSize: 14, fontWeight: 700, color: "#1565c0", mt: 2, mb: 1 }}>
            2 · Invoice Details
          </Typography>

          {/* Invoice Type */}
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#555", mb: 0.5 }}>
              Invoice Type
            </Typography>
            <TextField select fullWidth size="small" value={form.invoiceType} onChange={set("invoiceType")}>
              {INVOICE_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </TextField>
          </Box>

          {/* Currency */}
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#555", mb: 0.5 }}>
              Currency <span style={{ color: "#d32f2f" }}>*</span>
            </Typography>
            <TextField
              select fullWidth size="small" value={form.currency} onChange={set("currency")}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end" sx={{ mr: 1 }}>
                    <CheckCircleIcon fontSize="small" sx={{ color: "#2e7d32" }} />
                  </InputAdornment>
                ),
              }}
              sx={{ "& .MuiOutlinedInput-notchedOutline": { borderColor: "#2e7d32", borderStyle: "dashed" } }}
            >
              {CURRENCIES.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
            </TextField>
          </Box>

          {/* Invoice Date */}
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#555", mb: 0.5 }}>
              Invoice Date <span style={{ color: "#d32f2f" }}>*</span>
            </Typography>
            <TextField
              fullWidth size="small" type="date"
              InputLabelProps={{ shrink: true }}
              value={form.invoiceDate}
              onChange={set("invoiceDate")}
            />
          </Box>
        </Box>

        {/* ✅ NEW: Travelers (Pax) — additive only, doesn't touch anything above */}
        <Box sx={{ mt: 2 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#555", mb: 0.5 }}>
            Travelers (Pax)
          </Typography>
          <Stack spacing={1}>
            {paxList.map((p, idx) => (
              <Box key={idx} sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                <TextField
                  size="small" fullWidth placeholder={`Passenger ${idx + 1} name`}
                  value={p.name || ""}
                  onChange={(e) => {
                    const next = [...paxList];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setPaxList(next);
                  }}
                />
                <IconButton size="small" onClick={() => setPaxList(paxList.filter((_, i) => i !== idx))}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
            <Button size="small" onClick={() => setPaxList([...paxList, { name: "" }])}>
              + Add Passenger
            </Button>
          </Stack>
        </Box>

        {/* ✅ NEW: Additional Services — additive only */}
        <Box sx={{ mt: 2 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#555", mb: 0.5 }}>
            Additional Services
          </Typography>
          <Stack spacing={1}>
            {extraServices.map((s, idx) => (
              <Box key={idx} sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                <TextField
                  size="small" placeholder="Service description" sx={{ flex: 2 }}
                  value={s.description || ""}
                  onChange={(e) => {
                    const next = [...extraServices];
                    next[idx] = { ...next[idx], description: e.target.value };
                    setExtraServices(next);
                  }}
                />
                <TextField
                  size="small" placeholder="Amount" sx={{ flex: 1 }}
                  value={s.amount || ""}
                  onChange={(e) => {
                    const next = [...extraServices];
                    next[idx] = { ...next[idx], amount: e.target.value.replace(/[^0-9.]/g, "") };
                    setExtraServices(next);
                  }}
                />
                <IconButton size="small" onClick={() => setExtraServices(extraServices.filter((_, i) => i !== idx))}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
            <Button size="small" onClick={() => setExtraServices([...extraServices, { description: "", amount: "" }])}>
              + Add Service
            </Button>
          </Stack>
        </Box>

        {/* NEW: Pass-Through Expenses — GST లేకుండా */}
        <Box sx={{ mt: 2 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#555", mb: 0.5 }}>
            Pass-Through Expenses (VFS / Flight / Hotel / Insurance — No GST)
          </Typography>
          <Stack spacing={1}>
            {passThroughExpenses.map((s, idx) => (
              <Box key={idx} sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                <TextField
                  size="small" placeholder="e.g. VFS Fee" sx={{ flex: 2 }}
                  value={s.description || ""}
                  onChange={(e) => {
                    const next = [...passThroughExpenses];
                    next[idx] = { ...next[idx], description: e.target.value };
                    setPassThroughExpenses(next);
                  }}
                />
                <TextField
                  size="small" placeholder="Amount" sx={{ flex: 1 }}
                  value={s.amount || ""}
                  onChange={(e) => {
                    const next = [...passThroughExpenses];
                    next[idx] = { ...next[idx], amount: e.target.value.replace(/[^0-9.]/g, "") };
                    setPassThroughExpenses(next);
                  }}
                />
                <IconButton size="small" onClick={() => setPassThroughExpenses(passThroughExpenses.filter((_, i) => i !== idx))}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
            <Button size="small" onClick={() => setPassThroughExpenses([...passThroughExpenses, { description: "", amount: "" }])}>
              + Add Pass-Through Expense
            </Button>
          </Stack>
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* Two-column body */}
        <Box sx={{ display: "flex", gap: 6 }}>

          {/* LEFT */}
          <Box sx={{ flex: 1 }}>
            {/* ── Section 3: Payment & totals ── */}
            <Typography sx={{ fontSize: 14, fontWeight: 700, color: "#1565c0", mt: 2, mb: 1 }}>
              3 · Payment &amp; Totals
            </Typography>

            <FieldRow label="Payment Mode" required>
<TextField
                select fullWidth size="small" value={form.paymentMode}
                onChange={(e) =>
  setForm((prev) => ({
    ...prev,
    paymentMode: e.target.value,
    referenceNo: "",
  }))
}
                error={!!invoiceErrors.paymentMode}
                helperText={invoiceErrors.paymentMode}
                SelectProps={{ displayEmpty: true }}
              >
                <MenuItem value="" disabled><em>Select Option</em></MenuItem>
                {PAYMENT_MODES.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
              </TextField>
            </FieldRow>

            {needsRef && (
              <FieldRow label={refLabel} required>
                <TextField
  fullWidth
  size="small"
  placeholder={`Enter ${refLabel}`}
  value={form.referenceNo || ""}
  onChange={(e) =>
    setForm((prev) => ({
      ...prev,
      referenceNo: e.target.value,
    }))
  }
  error={!!invoiceErrors.referenceNo}
  helperText={invoiceErrors.referenceNo}
/>
              </FieldRow>
            )}

            {/* Total Amount — plain text, no type=number, no focus jump */}
            <FieldRow label="Total Amount" required>
  <TextField
    fullWidth
    size="small"
    placeholder="Total Amount"
    value={form.totalAmount}
    onChange={(e) =>
      setForm(prev => ({
        ...prev,
        totalAmount: e.target.value
      }))
    }
    onBlur={(e) =>
      setForm(prev => ({
        ...prev,
        totalAmount: e.target.value.replace(/[^0-9.]/g, "")
      }))
    }
    inputProps={{ inputMode: "decimal" }}
    error={!!invoiceErrors.totalAmount}
    helperText={invoiceErrors.totalAmount}
  />
</FieldRow>

                        <FieldRow label="Discount (%)">
              <TextField
                fullWidth size="small"
                value={form.discount}
                // AFTER
onChange={(e) => setForm(prev => ({ ...prev, discount: e.target.value }))}
onBlur={(e) => setForm(prev => ({ ...prev, discount: e.target.value.replace(/[^0-9.]/g, "") }))}
                inputProps={{ inputMode: "decimal" }}
              />
            </FieldRow>

            <FieldRow label="Invoice Amount">
              <TextField
                fullWidth size="small"
                value={invoiceAmount ? invoiceAmount.toLocaleString("en-IN") : ""}
                placeholder="Invoice Amount"
                InputProps={{ readOnly: true }}
                sx={readOnlyStyle}
              />
            </FieldRow>
            <FieldRow label="Tax Type">
  <TextField
    select
    fullWidth
    size="small"
    value={form.taxType}
    onChange={set("taxType")}
  >
    <MenuItem value="AUTO">Auto</MenuItem>
    <MenuItem value="CGST_SGST">CGST + SGST (18%)</MenuItem>
    <MenuItem value="IGST">IGST (18%)</MenuItem>
  </TextField>
</FieldRow>

            <FieldRow label="TAX (%)">
              <TextField
                fullWidth size="small"
                value={taxPercent}
                InputProps={{ readOnly: true }}
                sx={readOnlyStyle}
              />
            </FieldRow>

            <FieldRow label="TAX Amount">
              <TextField
                fullWidth size="small"
                value={taxAmount ? taxAmount.toFixed(2) : "0.0"}
                InputProps={{ readOnly: true }}
                sx={readOnlyStyle}
              />
            </FieldRow>
          </Box>

          {/* RIGHT */}
          <Box sx={{ flex: 1 }}>
            <FieldRow label="Grand Total">
              <TextField
                fullWidth size="small"
                value={grandTotal ? grandTotal.toLocaleString("en-IN") : ""}
                placeholder="Grand Total"
                InputProps={{ readOnly: true }}
                sx={readOnlyStyle}
              />
            </FieldRow>

            {/* Paid Amount — plain text, Full Pay button */}
            <FieldRow label="Paid Amount">
              <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
                <TextField
  fullWidth
  size="small"
  placeholder="Paid Amount"
  value={form.paidAmount || ""}
  onChange={(e) => setForm(prev => ({ ...prev, paidAmount: e.target.value }))}
  onBlur={(e) => setForm(prev => ({ ...prev, paidAmount: e.target.value.replace(/[^0-9.]/g, "") }))}
  inputProps={{ inputMode: "decimal" }}
                  InputProps={{
                    endAdornment: form.paidAmount && Number(form.paidAmount) === grandTotal && grandTotal > 0 ? (
                      <InputAdornment position="end">
                        <CheckCircleIcon fontSize="small" sx={{ color: "#2e7d32" }} />
                      </InputAdornment>
                    ) : null,
                  }}
                />
                {grandTotal > 0 && Number(form.paidAmount) !== grandTotal && (
                  <Button
                    size="small" variant="outlined" color="success"
                   onClick={() =>
  setForm((prev) => ({
    ...prev,
    paidAmount: String(grandTotal),
  }))
}
                    sx={{ whiteSpace: "nowrap", fontSize: 11, px: 1.5, minWidth: "auto" }}
                  >
                    Full Pay
                  </Button>
                )}
              </Box>
            </FieldRow>

            <FieldRow label="Balance Amount">
              <TextField
                fullWidth size="small"
                value={form.totalAmount ? balanceAmount.toLocaleString("en-IN") : ""}
                placeholder="Balance Amount"
                InputProps={{ readOnly: true }}
                sx={readOnlyStyle}
              />
            </FieldRow>

{balanceAmount > 0 && (
  <FieldRow label="Due Date" required>
     <TextField
      fullWidth
      size="small"
      type="date"
      InputLabelProps={{ shrink: true }}
      value={form.dueDate}
      onChange={set("dueDate")}
      error={!!invoiceErrors.dueDate}
      helperText={invoiceErrors.dueDate}
    />

  </FieldRow>
)}

            {/* Attachment — mandatory for all payment modes except Cash */}
            {form.paymentMode && form.paymentMode !== "Cash" && (
              <FieldRow label="Attachment" required>
                <Box>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    style={{ fontSize: 13 }}
                    onChange={(e) => setForm({ ...form, attachment: e.target.files[0] || null })}
                  />
                  {invoiceErrors.attachment && (
                    <Typography variant="caption" color="error" sx={{ display: "block", mt: 0.5 }}>
                      {invoiceErrors.attachment}
                    </Typography>
                  )}
                </Box>
              </FieldRow>
            )}

            <FieldRow label="Service Type" required>
              <TextField
                select fullWidth size="small" value={form.serviceType}
                onChange={(e) => handleServiceChange(e.target.value)}
                error={!!invoiceErrors.serviceType}
                helperText={invoiceErrors.serviceType}
                SelectProps={{ displayEmpty: true }}
              >
                <MenuItem value="" disabled>
  <em>Select Option</em>
</MenuItem>

{services.map((service) => (
  <MenuItem
  key={service.id}
  value={service.service_name}
>
  {service.service_name}
</MenuItem>
))}
              </TextField>
            </FieldRow>

            <FieldRow label="State By" required>
              <TextField
                select fullWidth size="small" value={form.stateBy}
                onChange={set("stateBy")}
                error={!!invoiceErrors.stateBy}
                helperText={invoiceErrors.stateBy}
                SelectProps={{ displayEmpty: true }}
              >
                <MenuItem value="" disabled><em>Select Option</em></MenuItem>
                {STATES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </FieldRow>

            <FieldRow label="Description">
              <TextField
                fullWidth size="small"
                placeholder="Description"
                value={form.description}
                onChange={set("description")}
              />
            </FieldRow>
          </Box>
        </Box>
        </Box>{/* end left column */}

        {/* Right: live invoice summary (sticky, like the sales-desk prototype) */}
        <Box sx={{
          width: 300, flexShrink: 0, position: "sticky", top: 8,
          border: "1px solid #90caf9", borderRadius: 2, p: 2, bgcolor: "#f5f9ff",
        }}>
          <Typography sx={{ fontSize: 14, fontWeight: 700, color: "#1565c0", mb: 1 }}>
            Invoice Summary
          </Typography>
          {[
            ["Lead", lead?.lead_name || "—"],
            ["Customer", activeCustomer?.name || custForm.name || "Not set"],
            ["Service", selectedService?.service_name || form.serviceType || "Not set"],
            ["Total amount", `₹${Number(totalAmountNum || 0).toLocaleString("en-IN")}`],
            discountNum > 0 ? ["Discount", `− ₹${Number(discountNum).toLocaleString("en-IN")}`] : null,
            ["Invoice amount", `₹${Number(invoiceAmount || 0).toLocaleString("en-IN")}`],
            [taxType === "IGST" ? `IGST (${taxPercent}%)` : `CGST + SGST (${taxPercent}%)`, `₹${Number(taxAmount || 0).toLocaleString("en-IN")}`],
            ["Grand total", `₹${Number(grandTotalWithPassThrough || 0).toLocaleString("en-IN")}`, true],
            ["Paid", `₹${Number(paidAmountNum || 0).toLocaleString("en-IN")}`],
          ].filter(Boolean).map(([label, value, strong]) => (
            <Box key={label} sx={{ display: "flex", justifyContent: "space-between", py: 0.4, borderBottom: "1px dashed #90caf9" }}>
              <Typography variant="body2" color="text.secondary">{label}</Typography>
              <Typography variant="body2" fontWeight={strong ? 700 : 600}>{value}</Typography>
            </Box>
          ))}
          <Box sx={{ display: "flex", justifyContent: "space-between", py: 0.8, mt: 0.5, bgcolor: "#e3f2fd", borderRadius: 1, px: 1 }}>
            <Typography variant="body2" fontWeight={700}>Balance</Typography>
            <Typography variant="body2" fontWeight={700} color="#0d47a1">
              ₹{Number(balanceAmount || 0).toLocaleString("en-IN")}
            </Typography>
          </Box>
        </Box>
        </Box>{/* end flex row */}
      </DialogContent>

      <Divider sx={{ mt: 2 }} />
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button
          variant="contained" onClick={onClose}
          sx={{ bgcolor: "#e57373", "&:hover": { bgcolor: "#ef5350" }, px: 3, textTransform: "uppercase" }}
        >
          Close
        </Button>
        <Button
          variant="contained" onClick={handleSubmit} disabled={loading}
          sx={{ bgcolor: "#0f9b8e", "&:hover": { bgcolor: "#0c8276" }, px: 3 }}
        >
          {loading ? "Sending..." : "Create Invoice →"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
// ── Payment Dialog ─────────────────────────────────────────────────────────
function PaymentDialog({ open, onClose, customer, onSuccess }) {
  const [form, setForm] = useState({ amount: "", payment_mode: "Cash", payment_date: "", notes: "" });
  const [loading, setLoading] = useState(false);
  if (!customer) return null;

  const MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card"];

  const handleSubmit = async () => {
    if (!form.amount) return alert("Amount enter చేయి!");
    if (Number(form.amount) > Number(customer.outstanding)) {
      return alert(`❌ Payment amount cannot be greater than the outstanding balance. Outstanding: ${fmt(customer.outstanding)}`);
    }
    setLoading(true);
    try {
      const res = await fetch(`${API}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customer.id,
          amount: Number(form.amount),
          payment_mode: form.payment_mode,
          payment_date: form.payment_date || new Date().toISOString().split("T")[0],
          notes: form.notes,
        }),
      });
      const result = await res.json();
      if (result.success) {
        alert(`✅ Payment ${fmt(form.amount)} recorded successfully!`);
        setForm({ amount: "", payment_mode: "Cash", payment_date: "", notes: "" });
        onSuccess();
        onClose();
      } else {
        alert("❌ Error: " + result.message);
      }
    } catch (err) {
      alert("❌ Failed to record payment");
    } finally {
      setLoading(false);
    }
  };

  const remaining = Number(customer.outstanding) - Number(form.amount || 0);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Record Payment</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Customer: <strong>{customer.name}</strong>
        </Typography>
        <Box sx={{ p: 1.5, bgcolor: "#fff3e0", borderRadius: 1, mb: 2 }}>
          <Typography variant="body2" color="error" fontWeight={700}>
            Outstanding: {fmt(customer.outstanding)}
          </Typography>
        </Box>
        <TextField
          fullWidth margin="normal" label="Payment Amount (₹)" type="number"
          value={form.amount}
          onChange={(e) => setForm({ ...form, amount: e.target.value })}
        />
        {form.amount && Number(form.amount) > 0 && (
          <Box sx={{ px: 1, mb: 1 }}>
            <Typography variant="caption" color={remaining < 0 ? "error" : "success.main"}>
              {remaining <= 0 ? "✅ Full payment — Outstanding: ₹0" : `Remaining outstanding: ${fmt(remaining)}`}
            </Typography>
          </Box>
        )}
        <TextField
          select fullWidth margin="normal" label="Payment Mode"
          value={form.payment_mode}
          onChange={(e) => setForm({ ...form, payment_mode: e.target.value })}>
          {MODES.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
        </TextField>
        <TextField
          fullWidth margin="normal" label="Payment Date" type="date"
          InputLabelProps={{ shrink: true }}
          value={form.payment_date}
          onChange={(e) => setForm({ ...form, payment_date: e.target.value })}
        />
        <TextField
          fullWidth margin="normal" label="Notes"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" color="success" onClick={handleSubmit} disabled={loading}>
          {loading ? "Saving..." : "Record Payment"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ── Sticky (frozen) column helpers ─────────────────────────────────────────
const STICKY_SHADOW = "2px 0 4px -2px rgba(0,0,0,0.25)";
const STICKY_BORDER = "1px solid #e5e7eb";

const stickyBase = (left, width) => ({
  position: "sticky",
  left,
  width,
  minWidth: width,
  maxWidth: width,
  boxSizing: "border-box",
  overflow: "hidden",              // text leak ("iding") aapadaniki
  borderRight: STICKY_BORDER,      // column line sticky tho paatu undali
  backgroundClip: "padding-box",   // border background tho kappabadakunda
});

const stickyHead = (left, width, last = false) => ({
  ...stickyBase(left, width),
  zIndex: 3,
  backgroundColor: "#f5f5f5",
  ...(last ? { boxShadow: STICKY_SHADOW } : {}),
});

const stickyBody = (left, width, last = false) => ({
  ...stickyBase(left, width),
  zIndex: 2,
  backgroundColor: "#fff",
  ...(last ? { boxShadow: STICKY_SHADOW } : {}),
});

// ── Main Component ─────────────────────────────────────────────────────────
function Customers() {
  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);


  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  // Tracks customer ids that already have an invoice created in this session,
  // as a safety net on top of whatever the backend reports (invoice_created /
  // has_invoice / invoice_count / last_invoice_id on the customer record).
    const [invoicedIds, setInvoicedIds] = useState(() => {
    try {
      const raw = window.localStorage?.getItem("vjc_invoiced_customer_ids");
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  });

  // NEW — PDFs dropdown (Invoice PDF / Agreement PDF)
  const [pdfMenuAnchor, setPdfMenuAnchor] = useState({ el: null, customerId: null });

  // NEW — Send to Ops confirm dialog
  const [sendToOpsDialog, setSendToOpsDialog] = useState({ open: false, customer: null });
  const [sendToOpsLoading, setSendToOpsLoading] = useState(false);

  const persistInvoicedIds = (nextSet) => {
    try {
      window.localStorage?.setItem("vjc_invoiced_customer_ids", JSON.stringify([...nextSet]));
    } catch {
      // ignore storage errors (e.g. private browsing)
    }
  };

  // Determine, using whatever signal is available, whether a customer
  // already has an invoice created for them.
const hasExistingInvoice = (customer) => {
  if (!customer) return false;

  // Partial paid unte — allow second invoice
  if (Number(customer.outstanding || 0) > 0) return false;

  // Full paid unte — block
// if (invoicedIds.has(customer.id)) return true;
  if (customer.invoice_created) return true;
  if (customer.has_invoice) return true;
  if (Number(customer.invoice_count || 0) > 0) return true;
  if (customer.last_invoice_id) return true;
  return false;
};

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (filterStatus !== "All") params.append("status", filterStatus);
      if (filterType !== "All") params.append("type", filterType);
      params.append("page", page);
      params.append("limit", 25);
      const token = localStorage.getItem("vjc_invoice_auth");
const res = await fetch(`${API}/customers?${params}`, {
  headers: { Authorization: `Bearer ${token}` },
});
      const data = await res.json();
      if (data.success) { setCustomers(data.customers); setStats(data.stats); setTotalPages(data.totalPages || 1); }
    } catch (err) {
      setError("Unable to connect to backend server!");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
     fetchCustomers();
     }, [search, filterStatus, filterType, page]);

  useEffect(() => {
    setPage(1);
  }, [search, filterStatus, filterType]);
    
  const handleAdd = async (form) => {
    try {
      const token = localStorage.getItem("vjc_invoice_auth");
const res = await fetch(`${API}/customers`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify(form),
});
      const data = await res.json();
      if (data.success) fetchCustomers();
      else alert(data.message);
    } catch { alert("Failed to add customer"); }
  };

  const handleEdit = async (form) => {
    try {
const token = localStorage.getItem("vjc_invoice_auth");
const res = await fetch(`${API}/customers/${selected.id}`, {
  method: "PUT",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify(form),
});
      const data = await res.json();
      if (data.success) fetchCustomers();
      else alert(data.message);
    } catch { alert("Failed to update customer"); }
  };

  const handleInvoiceButtonClick = (customer) => {
    if (hasExistingInvoice(customer)) {
      alert("❌ Already invoice created");
      return;
    }
    setSelected(customer);
    setInvoiceOpen(true);
  };

  const handleInvoiceSuccess = (customerId) => {
    const next = new Set(invoicedIds);
    next.add(customerId);
    setInvoicedIds(next);
    persistInvoicedIds(next);
    fetchCustomers();
  };
    const handleDownloadPdf = async (invoiceId, customerName) => {
    if (!invoiceId) {
      alert("❌ Invoice ID not found for this customer");
      return;
    }
    try {
      const token = localStorage.getItem("vjc_invoice_auth");
      const res = await fetch(`${API}/invoices/${invoiceId}/download-pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        alert("❌ Failed to download PDF");
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Invoice-${customerName || "invoice"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("❌ Failed to download PDF");
    }
  };

  // NEW — Agreement PDF download (backend endpoint pending, see note below)
  const handleDownloadAgreementPdf = async (invoiceId, customerName) => {
    if (!invoiceId) {
      alert("❌ Invoice ID not found for this customer");
      return;
    }
    try {    } catch (err) {
      alert("❌ Failed to download Agreement PDF");
    }
  };

  // ▼▼▼ NEW — paste this whole function here ▼▼▼
  const handleAgreementLink = async (invoiceId) => {
    if (!invoiceId) {
      alert("❌ Invoice ID not found for this customer");
      return;
    }
    try {
      const token = localStorage.getItem("vjc_invoice_auth");
      const res = await fetch(`${API}/invoices/${invoiceId}/agreement-link`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(`❌ ${data.message || "Agreement link not available yet"}`);
        return;
      }
      const statusLine = data.signed
        ? "✅ This agreement is already signed."
        : "📝 Not signed yet — share this link with the client to sign.";
      try {
        await navigator.clipboard.writeText(data.link);
        alert(`${statusLine}\n\nLink copied to clipboard:\n${data.link}`);
      } catch {
        window.prompt(`${statusLine}\nCopy this agreement link:`, data.link);
      }
    } catch (err) {
      alert("❌ Failed to fetch agreement link");
    }
  };
  // ▲▲▲ NEW function ends here ▲▲▲

  // NEW — Send to Ops: opens confirm dialog first
  const openSendToOpsDialog = (customer) => {
    setSendToOpsDialog({ open: true, customer });
  };

  const confirmSendToOps = async () => {
    const customer = sendToOpsDialog.customer;
    if (!customer?.last_invoice_id) return;
    setSendToOpsLoading(true);
    try {
      const token = localStorage.getItem("vjc_invoice_auth");
      const res = await fetch(`${API}/invoices/${customer.last_invoice_id}/send-to-ops`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(`❌ ${data.message || "Failed to send to Ops"}`);
      } else {
        alert("✅ Sent to Ops — the counselor can now review and add this lead.");
        fetchCustomers();
      }
    } catch (err) {
      alert("❌ Failed to send to Ops");
    } finally {
      setSendToOpsLoading(false);
      setSendToOpsDialog({ open: false, customer: null });
    }
  };
  const sortedCustomers = [...customers];
const displayCustomers = sortedCustomers.filter((customer) => {
  if (filterStatus === "Paid") {
    return Number(customer.outstanding || 0) === 0;
  }

  if (filterStatus === "Pending") {
    return Number(customer.outstanding || 0) > 0;
  }

  return true;
});



  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">Customers</Typography>
        <Button variant="contained" size="large" onClick={() => setAddOpen(true)}>
          + ADD CUSTOMER
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: "Total Customers", value: stats.total_customers || 0, color: "#1976d2" },
          { label: "Active Customers", value: stats.active_customers || 0, color: "#2e7d32" },
          { label: "Outstanding", value: fmt(stats.total_outstanding || 0), color: "#d32f2f" },
          { label: "Total Payments", value: fmt(stats.total_payments || 0), color: "#7b1fa2" },
        ].map((stat) => (
          <Grid item xs={12} sm={6} md={3} key={stat.label}>
            <Card sx={{ borderLeft: `4px solid ${stat.color}` }}>
              <CardContent sx={{ py: 2 }}>
                <Typography variant="body2" color="text.secondary">{stat.label}</Typography>
                <Typography variant="h5" fontWeight={700} color={stat.color}>{stat.value}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap", alignItems: "center" }}>
        <TextField label="Search Customer" size="small" value={search}
          onChange={(e) => setSearch(e.target.value)} sx={{ width: 280 }} />
<TextField
  select
  label="Payment"
  size="small"
  value={filterStatus}
  onChange={(e) => setFilterStatus(e.target.value)}
  sx={{ width: 130 }}
>
  {["All", "Paid", "Pending"].map((s) => (
    <MenuItem key={s} value={s}>
      {s}
    </MenuItem>
  ))}
</TextField>
        <TextField select label="Type" size="small" value={filterType}
          onChange={(e) => setFilterType(e.target.value)} sx={{ width: 130 }}>
          {["All", "Business", "Individual"].map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
        </TextField>
        <Typography variant="body2" color="text.secondary" sx={{ ml: "auto" }}>
          Showing {customers.length} of {stats.total_customers || 0}
        </Typography>
      </Box>

{loading ? (
  <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
    <CircularProgress />
  </Box>
) : ( 
   <>
<TableContainer component={Paper} sx={{ borderRadius: 2 }}>
<Table
  sx={{
    borderCollapse: "separate",
    borderSpacing: 0,
    "& th, & td": {
      borderRight: "1px solid #e5e7eb",
    },
    "& th:last-child, & td:last-child": {
      borderRight: "none",
    },
  }}
>
            <TableHead sx={{ bgcolor: "#f5f5f5" }}>
                            <TableRow>
<TableCell sx={{ fontWeight: 700, ...stickyHead(0, 110) }}>Customer ID</TableCell>
<TableCell sx={{ fontWeight: 700, ...stickyHead(110, 260) }}>Customer Name</TableCell>
<TableCell sx={{ fontWeight: 700, ...stickyHead(370, 220, true) }}>Service Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Payment </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Outstanding</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Last Transaction</TableCell>
                               <TableCell sx={{ fontWeight: 700, minWidth: 230 }}>Actions</TableCell>
                               <TableCell sx={{ fontWeight: 700 }}>PDFs</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Ops</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Discount Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {customers.length === 0 && (
                <TableRow>
                                                                                                                                             <TableCell colSpan={13} align="center" sx={{ py: 4, color: "text.secondary" }}>
                    No customers found. Click "+ ADD CUSTOMER" to create a customer.
                  </TableCell>
                </TableRow>
              )}
{displayCustomers.map((customer) => (
  
<TableRow
  key={customer.id}
  hover
  sx={{ "&:hover > .stickyCol": { backgroundColor: "#f5f5f5" } }}
><TableCell className="stickyCol" sx={stickyBody(0, 110)}>
  <Typography variant="body2" fontWeight={600} color="primary">
    {customer.display_customer_id || customer.customer_id}
  </Typography>
</TableCell>
                  <TableCell className="stickyCol" sx={stickyBody(110, 260)}>
  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
    <Avatar sx={{ width: 32, height: 32, fontSize: 12, bgcolor: "#1976d2" }}>
                        {customer.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>{customer.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{customer.email}</Typography>
                      </Box>
                    </Box>
                  </TableCell>
<TableCell className="stickyCol" sx={stickyBody(370, 220, true)}>
  <Chip
    label={customer.service_type || customer.company || "—"}
    size="small" variant="outlined" color="info"
  />
</TableCell>
                  <TableCell>{customer.phone}</TableCell>
                  <TableCell>
                    <Chip label={customer.type} color={typeColor(customer.type)} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell>
  {customer.invoice_status === "Approved" && (
    <Chip
      label={
        Number(customer.outstanding || 0) === 0
          ? "Paid"
          : "Partial Paid"
      }
      color={
        Number(customer.outstanding || 0) === 0
          ? "success"
          : "warning"
      }
      size="small"
    />
  )}
</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}
                      color={customer.outstanding > 0 ? "error" : "success.main"}>
                      {fmt(customer.outstanding)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {customer.last_transaction
                        ? new Date(customer.last_transaction).toLocaleDateString('en-IN')
                        : "—"}
                    </Typography>
                  </TableCell>
                                    <TableCell sx={{ minWidth: 230 }}>
                    <Stack direction="row" spacing={0.5} sx={{ flexWrap: "nowrap" }}>
                      <Button size="small"
                        onClick={() => { setSelected(customer); setViewOpen(true); }}>
                        View
                      </Button>
                      <Button size="small"
                        onClick={() => { setSelected(customer); setEditOpen(true); }}>
                        Edit
                      </Button>
                     <Button
  size="small"
  color="success"
  sx={{ whiteSpace: "nowrap", minWidth: 120 }}
  onClick={() => handleInvoiceButtonClick(customer)}
>
  {Number(customer.outstanding || 0) > 0
    ? "Remaining Invoice"
    : "Invoice"}
</Button>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    {customer.last_invoice_id && (
                      <>
                        <Button
                          size="small"
                          color="primary"
                          onClick={(e) => setPdfMenuAnchor({ el: e.currentTarget, customerId: customer.id })}
                        >
                          Download PDF ▾
                        </Button>
                        <Menu
                          anchorEl={pdfMenuAnchor.customerId === customer.id ? pdfMenuAnchor.el : null}
                          open={pdfMenuAnchor.customerId === customer.id}
                          onClose={() => setPdfMenuAnchor({ el: null, customerId: null })}
                        >
                          <MenuItem onClick={() => {
                            handleDownloadPdf(customer.last_invoice_id, customer.name);
                            setPdfMenuAnchor({ el: null, customerId: null });
                          }}>
                            Invoice PDF
                          </MenuItem>
                                                   <MenuItem onClick={() => {
                            handleDownloadAgreementPdf(customer.last_invoice_id, customer.name);
                            setPdfMenuAnchor({ el: null, customerId: null });
                          }}>
                            Agreement PDF
                          </MenuItem>
                          <MenuItem onClick={() => {
                            handleAgreementLink(customer.last_invoice_id);
                            setPdfMenuAnchor({ el: null, customerId: null });
                          }}>
                            Agreement Link
                          </MenuItem>
                        </Menu>
                      </>
                    )}
                  </TableCell>
                                   <TableCell>
                    {customer.invoice_status === "Approved" && (
                      <Stack spacing={0.5} alignItems="flex-start">
                        {customer.agreement_generated && (
                          <Chip
                            label={customer.agreement_signed ? "Agreement Signed" : "Agreement Pending"}
                            color={customer.agreement_signed ? "success" : "warning"}
                            size="small"
                            variant="outlined"
                          />
                        )}
                        {customer.sent_to_ops ? (
                          <Chip label="Sent ✓" color="success" size="small" variant="outlined" />
                        ) : (
                          <Button
                            size="small"
                            variant="outlined"
                            color="secondary"
                            disabled={!customer.agreement_signed}
                            title={!customer.agreement_signed ? "Client must sign the agreement first" : ""}
                            onClick={() => openSendToOpsDialog(customer)}
                          >
                            Send to Ops
                          </Button>
                        )}
                      </Stack>
                    )}
                  </TableCell>
                                   <TableCell>
                    {customer.discount_status ? (
                      <Chip
                        label={
                          customer.discount_status === "Pending"
                            ? "Discount: Pending"
                            : customer.discount_status === "Approved"
                            ? "Discount: Approved"
                            : "Discount: Rejected"
                        }
                        color={
                          customer.discount_status === "Approved"
                            ? "success"
                            : customer.discount_status === "Rejected"
                            ? "error"
                            : "warning"
                        }
                        size="small"
                      />
                    ) : (
                      <Typography variant="caption" color="text.secondary">—</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
  label={customer.invoice_status || "Pending"}
  color={
    customer.invoice_status === "Approved"
      ? "success"
      : customer.invoice_status === "Rejected"
      ? "warning"
      : "error"
  }
  size="small"
/>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(e, value) => setPage(value)}
            color="primary"
          />
        </Box>

      </>
      )}

      <CustomerFormDialog open={addOpen} onClose={() => setAddOpen(false)}
        onSave={handleAdd} initial={EMPTY_FORM} title="Add Customer" />

      <CustomerFormDialog open={editOpen} onClose={() => setEditOpen(false)}
        onSave={handleEdit} title="Edit Customer"
        initial={selected ? {
          type: selected.type, status: selected.status, name: selected.name,
          service_type: selected.service_type || selected.company || "",
          phone: selected.phone || "", email: selected.email || "",
          gstin: selected.gstin || "", address: selected.address || "",
          city: selected.city || "", state: selected.state || "",
          notes: selected.notes || "",
        } : EMPTY_FORM} />

      <CustomerProfile
        customer={selected} open={viewOpen}
        onClose={() => setViewOpen(false)}
        onCreateInvoice={(c) => handleInvoiceButtonClick(c)}
        onRecordPayment={(c) => { setSelected(c); setPaymentOpen(true); }}
      />

      <InvoiceDialog
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        customer={selected}
        onSuccess={handleInvoiceSuccess}
      />

      <PaymentDialog
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        customer={selected}
        onSuccess={fetchCustomers}
      />

      {/* NEW — Send to Ops confirmation dialog */}
      <Dialog
        open={sendToOpsDialog.open}
        onClose={() => (!sendToOpsLoading && setSendToOpsDialog({ open: false, customer: null }))}
        maxWidth="sm" fullWidth
      >
        <DialogTitle>
          Send to Ops — Review before sending
        </DialogTitle>
        <DialogContent dividers>
          {sendToOpsDialog.customer && (
            <Table size="small">
              <TableBody>
                <TableRow><TableCell sx={{ fontWeight: 600 }}>Student Name</TableCell><TableCell>{sendToOpsDialog.customer.name}</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 600 }}>Phone</TableCell><TableCell>{sendToOpsDialog.customer.phone}</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 600 }}>Email</TableCell><TableCell>{sendToOpsDialog.customer.email}</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 600 }}>Service Type</TableCell><TableCell>{sendToOpsDialog.customer.service_type || sendToOpsDialog.customer.company || "—"}</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 600 }}>Invoice No</TableCell><TableCell>{sendToOpsDialog.customer.last_invoice_id ? `#${sendToOpsDialog.customer.last_invoice_id}` : "—"}</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 600 }}>Total Amount</TableCell><TableCell>{fmt(sendToOpsDialog.customer.last_invoice_total)}</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 600 }}>Paid Amount</TableCell><TableCell>{fmt(sendToOpsDialog.customer.total_payments)}</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 600 }}>Outstanding</TableCell><TableCell>{fmt(sendToOpsDialog.customer.outstanding)}</TableCell></TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Payment Status</TableCell>
                  <TableCell>{Number(sendToOpsDialog.customer.outstanding || 0) === 0 ? "Paid" : "Partial"}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
          <Alert severity="info" sx={{ mt: 2 }}>
            Once sent, this student will appear in the Ops Portal for the counselor to review and add as a lead. This cannot be undone from here.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSendToOpsDialog({ open: false, customer: null })} disabled={sendToOpsLoading}>
            Cancel
          </Button>
          <Button variant="contained" color="secondary" onClick={confirmSendToOps} disabled={sendToOpsLoading}>
            {sendToOpsLoading ? "Sending..." : "Confirm & Send to Ops"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Customers;
