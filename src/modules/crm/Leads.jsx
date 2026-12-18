import { useState, useEffect, useCallback } from "react";
import {
  Box, Typography, Grid, Card, CardContent, Button, TextField,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TablePagination,
  Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  MenuItem, Chip, Checkbox, Stack, CircularProgress, Alert,
  FormGroup, FormControlLabel, Select, InputLabel, FormControl,
Tabs, Tab, InputAdornment, Divider, IconButton, Badge, Popover,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import CallIcon from "@mui/icons-material/Call";
import BusinessIcon from "@mui/icons-material/Business";
import CloseIcon from "@mui/icons-material/Close";
import HistoryIcon from "@mui/icons-material/History";
import StickyNote2Icon from "@mui/icons-material/StickyNote2";
import PhoneAndroidIcon from "@mui/icons-material/PhoneAndroid";
import EmailIcon from "@mui/icons-material/Email";
import WcIcon from "@mui/icons-material/Wc";
import CampaignIcon from "@mui/icons-material/Campaign";
import SchoolIcon from "@mui/icons-material/School";
import WorkHistoryIcon from "@mui/icons-material/WorkHistory";
import DescriptionIcon from "@mui/icons-material/Description";
import PublicIcon from "@mui/icons-material/Public";
import CategoryIcon from "@mui/icons-material/Category";
import BadgeIcon from "@mui/icons-material/Badge";
import SearchIcon from "@mui/icons-material/Search";
import GroupsIcon from "@mui/icons-material/Groups";
import AddIcon from "@mui/icons-material/Add";
import NotificationsIcon from "@mui/icons-material/Notifications";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import ListAltIcon from "@mui/icons-material/ListAlt";
import ShareIcon from "@mui/icons-material/Share";   // NEW
import EventIcon from "@mui/icons-material/Event";   // NEW
import FlagIcon from "@mui/icons-material/Flag";   // NEW
import AccessTimeIcon from "@mui/icons-material/AccessTime";   // NEW
import CheckIcon from "@mui/icons-material/Check";   // NEW — Followup "mark done" button
import DownloadIcon from "@mui/icons-material/Download";
import FilterListIcon from "@mui/icons-material/FilterList";
import VisibilityIcon from "@mui/icons-material/Visibility";
import Switch from "@mui/material/Switch";   // NEW — Client Meeting Mode toggle
import TeamMonitorTab from "./TeamMonitorTab";   // NEW — Team Monitor tab
import RecyclingQueueTab from "./LeadControl";
import RecyclingLegacy from "./RecyclingLegacy";
import ContactAttemptTab from "./ContactAttemptTab";
import WalkInDesk from "./WalkInDesk";
import Overview from "./Overview";      // NEW — redesigned Overview tab
import LeadDrawer from "./LeadDrawer";  // NEW — right-hand lead panel
import AdminSettings from "./AdminSettings";
const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000/api"
    : "https://invoice.vjcoverseas.com/api");
// Lead history route is nested under the portal prefix (/admin, /manager, /employee, /subadmin).
const leadHistoryUrl = (id) => {
  const p = window.location.pathname;
  const base = p.startsWith("/manager") ? "/manager"
    : p.startsWith("/employee") ? "/employee"
    : p.startsWith("/subadmin") ? "/subadmin" : "/admin";
  return `${base}/crm/lead-history/${id}`;
};

// ── Assumption: after login you store the logged-in user's basic info here.
// If your Login.jsx stores it under a different key / shape, just change
// this one line below (getCurrentUser) — nothing else needs to change.
const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("vjc_invoice_user")) || {};
  } catch {
    return {};
  }
};

const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}`,
});

const formatExportDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  }).format(date).replace(",", "");
};

const SOURCES = [
  "Direct Call", "Facebook", "Instagram", "LinkedIn",
  "Reference", "Walk-in", "Google Ad", "WhatsApp",
];

const DEPARTMENTS = [
  { label: "Study Visas", subOptions: ["UK", "USA", "Canada", "Australia", "Europe"] },
  { label: "Immigration / PR", subOptions: ["Canada PR", "Australia PR", "Germany Opportunity Card"] },
  { label: "Visitor Visas / Tourism Packages", subOptions: [] },
  { label: "Air Tickets Enquiries", subOptions: [] },
  { label: "Forex Enquiries", subOptions: [] },
];

export const COUNTRIES = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Cape Verde",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini",
  "Ethiopia",
  "Fiji",
  "Finland",
  "France",
  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",
  "Haiti",
  "Honduras",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kuwait",
  "Kyrgyzstan",
  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",
  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Marshall Islands",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Micronesia",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar",
  "Namibia",
  "Nauru",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Korea",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Palau",
  "Palestine",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Rwanda",
  "Saint Kitts and Nevis",
  "Saint Lucia",
  "Saint Vincent and the Grenadines",
  "Samoa",
  "San Marino",
  "Sao Tome and Principe",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Seychelles",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Solomon Islands",
  "Somalia",
  "South Africa",
  "South Korea",
  "South Sudan",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",
  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Timor-Leste",
  "Togo",
  "Tonga",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Tuvalu",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Vanuatu",
  "Vatican City",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe",
];

const STATUS_OPTIONS = ["New", "Warm", "Cold", "Prospect", "HOLD", "Pending Agreement", "Closed", "Dead"];
const displayLatestFeedback = (value) => {
  const text = String(value || "").trim();
  const legacyFollowup = text.match(
    /^Follow-up \d{4}-\d{2}-\d{2} \d{2}:\d{2}\s+—\s+([\s\S]+?)\s+—\s+(?:Pending|Rescheduled|Completed(?::[\s\S]*)?)$/
  );
  return legacyFollowup ? legacyFollowup[1].trim() : text;
};
const STATUS_COLORS = {
  New: "#0B5E56", Warm: "#7A4000", Cold: "#174A85",
  Prospect: "#0B5E56", HOLD: "#7A4000", "Pending Agreement": "#174A85",
  Closed: "#3D4A5C", Dead: "#3D4A5C",
};
function StatusSelect({ value, onChange, disabled = false }) {
  const fg = STATUS_COLORS[value] || "#3D4A5C";

  return (
    <Box
      component="select"
      value={value}
      onChange={onChange}
      disabled={disabled}
      sx={{
        display: "block",
        boxSizing: "border-box",
        minWidth: 110,
        width: "100%",
        maxWidth: 156,
        height: 34,
        px: 1,
        pr: 3,
        border: "1px solid #cbd5e1 !important",
        borderLeft: `3px solid ${fg} !important`,
        borderRadius: "8px",
        bgcolor: "#fff !important",
        color: `${fg} !important`,
        fontSize: 12.5,
        fontWeight: 650,
        lineHeight: "normal",
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "border-color .18s ease, box-shadow .18s ease",
        "&:hover:not(:disabled)": { borderColor: "#94a3b8 !important" },
        "&:focus": {
          outline: "none",
          borderColor: "#0f766e !important",
          boxShadow: "0 0 0 3px rgba(15, 118, 110, 0.12) !important",
        },
        "&:disabled": {
          bgcolor: "#f8fafc !important",
          color: "#64748b !important",
          opacity: 0.72,
          cursor: "not-allowed",
        },
      }}
    >
      {STATUS_OPTIONS.map((status) => (
        <Box component="option" key={status} value={status}>
          {status}
        </Box>
      ))}
    </Box>
  );
}
const BRANCH_OPTIONS = ["Hyderabad", "Bangalore"];

// Country codes with flags for contact number
const COUNTRY_CODES = [
  { code: "+91", country: "India", flag: "in" },
  { code: "+1", country: "USA/Canada", flag: "us" },
  { code: "+44", country: "UK", flag: "gb" },
  { code: "+61", country: "Australia", flag: "au" },
  { code: "+49", country: "Germany", flag: "de" },
  { code: "+33", country: "France", flag: "fr" },
  { code: "+39", country: "Italy", flag: "it" },
  { code: "+34", country: "Spain", flag: "es" },
  { code: "+31", country: "Netherlands", flag: "nl" },
  { code: "+41", country: "Switzerland", flag: "ch" },
  { code: "+46", country: "Sweden", flag: "se" },
  { code: "+47", country: "Norway", flag: "no" },
  { code: "+45", country: "Denmark", flag: "dk" },
  { code: "+358", country: "Finland", flag: "fi" },
  { code: "+48", country: "Poland", flag: "pl" },
  { code: "+420", country: "Czech Republic", flag: "cz" },
  { code: "+36", country: "Hungary", flag: "hu" },
  { code: "+40", country: "Romania", flag: "ro" },
  { code: "+359", country: "Bulgaria", flag: "bg" },
  { code: "+30", country: "Greece", flag: "gr" },
  { code: "+90", country: "Turkey", flag: "tr" },
  { code: "+971", country: "UAE", flag: "ae" },
  { code: "+966", country: "Saudi Arabia", flag: "sa" },
  { code: "+974", country: "Qatar", flag: "qa" },
  { code: "+965", country: "Kuwait", flag: "kw" },
  { code: "+968", country: "Oman", flag: "om" },
  { code: "+973", country: "Bahrain", flag: "bh" },
  { code: "+962", country: "Jordan", flag: "jo" },
  { code: "+961", country: "Lebanon", flag: "lb" },
  { code: "+964", country: "Iraq", flag: "iq" },
  { code: "+98", country: "Iran", flag: "ir" },
  { code: "+994", country: "Azerbaijan", flag: "az" },
  { code: "+995", country: "Georgia", flag: "ge" },
  { code: "+374", country: "Armenia", flag: "am" },
  { code: "+375", country: "Belarus", flag: "by" },
  { code: "+380", country: "Ukraine", flag: "ua" },
  { code: "+7", country: "Russia/Kazakhstan", flag: "ru" },
  { code: "+86", country: "China", flag: "cn" },
  { code: "+81", country: "Japan", flag: "jp" },
  { code: "+82", country: "South Korea", flag: "kr" },
  { code: "+852", country: "Hong Kong", flag: "hk" },
  { code: "+886", country: "Taiwan", flag: "tw" },
  { code: "+65", country: "Singapore", flag: "sg" },
  { code: "+60", country: "Malaysia", flag: "my" },
  { code: "+66", country: "Thailand", flag: "th" },
  { code: "+84", country: "Vietnam", flag: "vn" },
  { code: "+62", country: "Indonesia", flag: "id" },
  { code: "+63", country: "Philippines", flag: "ph" },
  { code: "+880", country: "Bangladesh", flag: "bd" },
  { code: "+94", country: "Sri Lanka", flag: "lk" },
  { code: "+977", country: "Nepal", flag: "np" },
  { code: "+92", country: "Pakistan", flag: "pk" },
  { code: "+93", country: "Afghanistan", flag: "af" },
  { code: "+95", country: "Myanmar", flag: "mm" },
  { code: "+855", country: "Cambodia", flag: "kh" },
  { code: "+856", country: "Laos", flag: "la" },
  { code: "+975", country: "Bhutan", flag: "bt" },
  { code: "+960", country: "Maldives", flag: "mv" },
  { code: "+670", country: "Timor-Leste", flag: "tl" },
  { code: "+673", country: "Brunei", flag: "bn" },
  { code: "+678", country: "Vanuatu", flag: "vu" },
  { code: "+679", country: "Fiji", flag: "fj" },
  { code: "+685", country: "Samoa", flag: "ws" },
  { code: "+686", country: "Kiribati", flag: "ki" },
  { code: "+687", country: "New Caledonia", flag: "nc" },
  { code: "+689", country: "French Polynesia", flag: "pf" },
  { code: "+690", country: "Tokelau", flag: "tk" },
  { code: "+691", country: "Micronesia", flag: "fm" },
  { code: "+692", country: "Marshall Islands", flag: "mh" },
  { code: "+850", country: "North Korea", flag: "kp" },
  { code: "+852", country: "Hong Kong", flag: "hk" },
  { code: "+853", country: "Macau", flag: "mo" },
  { code: "+855", country: "Cambodia", flag: "kh" },
  { code: "+856", country: "Laos", flag: "la" },
  { code: "+880", country: "Bangladesh", flag: "bd" },
  { code: "+886", country: "Taiwan", flag: "tw" },
  { code: "+960", country: "Maldives", flag: "mv" },
  { code: "+961", country: "Lebanon", flag: "lb" },
  { code: "+962", country: "Jordan", flag: "jo" },
  { code: "+963", country: "Syria", flag: "sy" },
  { code: "+964", country: "Iraq", flag: "iq" },
  { code: "+965", country: "Kuwait", flag: "kw" },
  { code: "+966", country: "Saudi Arabia", flag: "sa" },
  { code: "+967", country: "Yemen", flag: "ye" },
  { code: "+968", country: "Oman", flag: "om" },
  { code: "+970", country: "Palestine", flag: "ps" },
  { code: "+971", country: "UAE", flag: "ae" },
  { code: "+972", country: "Israel", flag: "il" },
  { code: "+973", country: "Bahrain", flag: "bh" },
  { code: "+974", country: "Qatar", flag: "qa" },
  { code: "+975", country: "Bhutan", flag: "bt" },
  { code: "+976", country: "Mongolia", flag: "mn" },
  { code: "+977", country: "Nepal", flag: "np" },
  { code: "+992", country: "Tajikistan", flag: "tj" },
  { code: "+993", country: "Turkmenistan", flag: "tm" },
  { code: "+994", country: "Azerbaijan", flag: "az" },
  { code: "+995", country: "Georgia", flag: "ge" },
  { code: "+996", country: "Kyrgyzstan", flag: "kg" },
  { code: "+998", country: "Uzbekistan", flag: "uz" },
];
// Sticky-column layout for the View Enquiry table — Checkbox / Created-Updated /
// Name / Mobile stay pinned on the left while the remaining columns scroll.
const STICKY_COL = {
  checkbox: { width: 56, left: 0 },
  action: { width: 80, left: 56 },       // NEW
  created: { width: 190, left: 136 },    // was 56
  name: { width: 200, left: 326 },       // was 246
  mobile: { width: 130, left: 526 },     // was 446
};

// All Leads: columns the user can show/hide. "customer" is always shown.
const LIST_COLUMNS = [
  { key: "customer", label: "Customer", required: true },
  { key: "mobile", label: "Mobile" },
  { key: "email", label: "Email" },
  { key: "country", label: "Country" },
  { key: "service", label: "Service" },
  { key: "source", label: "Source" },
  { key: "owner", label: "Owner" },
  { key: "assigned_by", label: "Assigned by" },
  { key: "branch", label: "Branch" },
  { key: "status", label: "Status" },
  { key: "followup", label: "Next follow-up" },
  { key: "feedback", label: "Feedback" },
  { key: "sla", label: "SLA Timer" },
  { key: "created", label: "Created" },
  { key: "updated", label: "Updated" },
];
const DEFAULT_LIST_COLS = ["customer", "country", "service", "owner", "status", "followup"];
const statusRowColor = (status) => {
  const s = (status || "").toLowerCase();
  switch (s) {
    case "new": return "#E2F4F0";
    case "warm": return "#f6d9a7";
    case "cold": return "#E3EEFB";
    case "prospect": return "#a9d6d1";
    case "hold": return "#e3a6a1";
    case "pending agreement": return "#E3EEFB";
    case "closed": return "#e8f5e9";
    case "dead": return "#d9d9d9";
    default: return "#ffffff";
  }
};

const chipColor = (status) => {
  switch (status) {
    case "Warm": return "warning";
    case "Cold": return "info";
    case "Prospect": return "success";
    case "HOLD": return "error";
    case "Dead": return "default";
    default: return "default";
  }
};

// AFTER
const EMPTY_LEAD_FORM = {
  lead_name: "",
  contact_number: "",
  contact_country_code: "+91", // NEW — default to India
  alternate_contact_number: "",
  alternate_contact_country_code: "+91", // NEW — default to India
  email: "",
  gender: "",
  source: "",
  education_qualification: "",
  work_experience: "",
  work_description: "",
  interested_countries: [],
  service_type: "",
  direct_assign_staff_id: "",   // NEW — optional, skips round-robin if set
};

// Small reusable section header — light teal bar, matches reference screenshot
function SectionHeader({ icon, label }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        bgcolor: "#e6f3f2",
        borderLeft: "4px solid #0f9b8e",
        px: 2,
        py: 1,
        borderRadius: "6px 6px 0 0",
        mb: 2.5,
      }}
    >
      {icon}
      <Typography variant="subtitle1" fontWeight={700} color="#0f6f65">
        {label}
      </Typography>
    </Box>
  );
}

// ── Boxed field wrapper — matches reference screenshot 2 exactly ───────────
// Label sits as PLAIN STATIC TEXT above the box (never moves).
// Inside the box: icon + input showing a placeholder (not a floating label),
// so nothing jumps or overlaps the border while typing.
function BoxedField({ icon, label, required, error, helperText, children }) {
  return (
    <Box>
      <Typography
        variant="caption"
        sx={{ fontWeight: 600, color: "#555", mb: 0.5, display: "block" }}
      >
        {label}
        {required && <span style={{ color: "#d32f2f" }}> *</span>}
      </Typography>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.25,
          border: "1px solid",
          borderColor: error ? "#d32f2f" : "#d9dee3",
          borderRadius: 2,
          px: 1.5,
          py: 0.25,
          bgcolor: "#fff",
          "&:hover": { borderColor: "#0f9b8e" },
          "&:focus-within": { borderColor: "#0f9b8e", boxShadow: "0 0 0 2px rgba(15,155,142,0.15)" },
        }}
      >
        <Box sx={{ color: "#7b8794", display: "flex", flexShrink: 0 }}>{icon}</Box>
        <Box sx={{ flex: 1, minWidth: 0, width: "100%" }}>{children}</Box>
      </Box>
      {error && helperText && (
        <Typography variant="caption" color="error" sx={{ ml: 0.5 }}>
          {helperText}
        </Typography>
      )}
    </Box>
  );
}

// Underlying input, styled to sit borderless inside BoxedField's own box.
// No label-related CSS needed anymore — we only ever show a placeholder now.
// ── Department picker — replaces the old Service Type dropdown + the
// separate Interested Country dropdown. Selecting a department shows its
// country/program chips inline, so one field now captures both values.
function DepartmentPicker({ value, subValue, onSelect, error, departments, onAddOption }) {
  const selectedDept = departments.find((d) => d.label === value);
  const [addingOption, setAddingOption] = useState(false);
  const [newOption, setNewOption] = useState("");
  return (
    <Box>
      <Typography variant="caption" sx={{ fontWeight: 600, color: "#555", mb: 0.5, display: "block" }}>
        Service Type <span style={{ color: "#d32f2f" }}> *</span>
      </Typography>
      <Grid container spacing={1.5}>
        {DEPARTMENTS.map((d) => (
          <Grid item xs={6} sm={4} md={2.4} key={d.label}>
            <Box
              onClick={() => onSelect(d.label, "")}
              sx={{
                cursor: "pointer",
                border: "1px solid",
                borderColor: value === d.label ? "#0f9b8e" : "#d9dee3",
                borderWidth: value === d.label ? 2 : 1,
                borderRadius: 2,
                px: 1.5,
                py: 1.25,
                textAlign: "center",
                bgcolor: value === d.label ? "#e6f3f2" : "#fff",
                "&:hover": { borderColor: "#0f9b8e" },
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 600 }}>{d.label}</Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
      {error && (
        <Typography variant="caption" color="error" sx={{ display: "block", mt: 0.5 }}>
          {error}
        </Typography>
      )}
      {selectedDept && (
        <Box sx={{ mt: 1.5, display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
          {selectedDept.subOptions.map((opt) => (
            <Chip
              key={opt}
              label={opt}
              clickable
              onClick={() => onSelect(value, opt)}
              color={subValue === opt ? "primary" : "default"}
              variant={subValue === opt ? "filled" : "outlined"}
              size="small"
            />
          ))}

          {!addingOption && (
            <Chip
              label="+ Add"
              size="small"
              variant="outlined"
              onClick={() => setAddingOption(true)}
              sx={{ borderStyle: "dashed", color: "#0f9b8e", borderColor: "#0f9b8e" }}
            />
          )}

          {addingOption && (
            <Box sx={{ display: "flex", gap: 0.5, alignItems: "center" }}>
              <TextField
                size="small"
                autoFocus
                placeholder="e.g. Ireland"
                value={newOption}
                onChange={(e) => setNewOption(e.target.value)}
                sx={{ width: 130 }}
              />
              <Button
                size="small"
                variant="contained"
                sx={{ minWidth: 32, px: 1 }}
                onClick={() => {
                  if (!newOption.trim()) return;
                  onAddOption(value, newOption.trim());
                  onSelect(value, newOption.trim());
                  setNewOption("");
                  setAddingOption(false);
                }}
              >
                ✓
              </Button>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
const boxedFieldSx = {
  width: "100%",

  "& .MuiInput-root": {
    fontSize: 14,
    width: "100%",
  },

  "& .MuiInput-root:before, & .MuiInput-root:after": {
    display: "none",
  },

  "& .MuiSelect-select": {
    padding: "8px 32px 8px 4px !important",
    display: "flex",
    alignItems: "center",
  },

  "& .MuiSelect-icon": {
    right: "4px",
    top: "50%",
    transform: "translateY(-50%)",
  },
};

// ── Add Enquiry Form — inline (lives inside the "Add Enquiry" tab, not a popup) ──
// AFTER
function AddEnquiryForm({ onSaved, isChairman }) {
  const [form, setForm] = useState(EMPTY_LEAD_FORM);
  const [departments, setDepartments] = useState(DEPARTMENTS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [staffList, setStaffList] = useState([]);   // NEW — for direct-assign dropdown
  const [dup, setDup] = useState([]);   // NEW — existing leads that match the typed number
  const [choice, setChoice] = useState("");   // NEW — "new" = user chose "Create new enquiry (same customer)"
  const [reopening, setReopening] = useState(false);   // NEW
  // NEW — only chairman/mis-executive can fetch the employee list
  useEffect(() => {
    if (!isChairman) return;
    fetch(`${API}/auth/employees`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => { if (d.success) setStaffList(d.employees || []); })
      .catch(() => {});
  }, [isChairman]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  // NEW — duplicate check: when a number has 10+ digits, look it up (waits 0.5 s after typing stops)
  useEffect(() => {
    const digits = (v) => String(v || "").replace(/\D/g, "");
    const n1 = digits(form.contact_number);
    const n2 = digits(form.alternate_contact_number);
    if (n1.length < 10 && n2.length < 10) { setDup([]); return; }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const q = new URLSearchParams();
        if (n1.length >= 10) q.set("number", n1);
        if (n2.length >= 10) q.set("alt", n2);
        const res = await fetch(`${API}/leads/check-duplicate?${q.toString()}`, { headers: authHeader() });
        const data = await res.json();
        if (!cancelled) setDup(data.success ? (data.duplicates || []) : []);
      } catch {
        if (!cancelled) setDup([]);
      }
    }, 500);
    return () => { cancelled = true; clearTimeout(t); };
  }, [form.contact_number, form.alternate_contact_number]);
  

    // NEW — a changed number resets the "create new enquiry" choice
  useEffect(() => { setChoice(""); }, [form.contact_number, form.alternate_contact_number]);

  // NEW — repeat-enquiry rules:
  //  • ACTIVE enquiry, SAME service      -> blocked (existing details are shown)
  //  • ACTIVE enquiry, DIFFERENT service -> allowed (separate enquiry, history kept)
  //  • Closed / Dead enquiry             -> choose: Reopen it, or create a new enquiry (same customer)
  const norm = (v) => String(v || "").trim().toLowerCase();
  const isInactiveLead = (d) => d.status === "Closed" || d.status === "Dead";
  const blocking = dup.filter(
    (d) => !isInactiveLead(d) && (!norm(d.service_type) || (form.service_type && norm(d.service_type) === norm(form.service_type)))
  );
  const inactiveMatches = dup.filter(isInactiveLead);
  const needsChoice = blocking.length === 0 && inactiveMatches.length > 0 && choice !== "new";

  const handleReopen = async (leadId) => {
    if (!window.confirm("Reopen this enquiry? Old follow-ups, notes and history stay as they are.")) return;
    setReopening(true);
    try {
      const res = await fetch(`${API}/leads/${leadId}/reopen`, { method: "PUT", headers: authHeader() });
      const data = await res.json();
      if (data.success) {
        if (data.assigned === false) {
          alert("Enquiry reopened, but no consultant was available. It is now in Pending Assignment.");
        }
        setForm(EMPTY_LEAD_FORM);
        setErrors({});
        onSaved(); // refreshes the list + switches to "View Enquiry" tab
      } else {
        alert("❌ " + (data.message || "Failed to reopen enquiry"));
      }
    } catch {
      alert("❌ Failed to reopen enquiry");
    } finally {
      setReopening(false);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.lead_name.trim()) e.lead_name = "Lead Name is required";
    if (!form.contact_number.trim()) e.contact_number = "Contact Number is required";
    if (!form.source) e.source = "Source is required";
    if (!form.service_type) e.service_type = "Service Type is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
        if (blocking.length > 0 || needsChoice) return;   // NEW — only an active same-service enquiry (or an unanswered choice) stops saving   // NEW — number already exists, do not create a duplicate
    setSaving(true);
    try {
      const currentUser = getCurrentUser();
      const userId = currentUser.id || currentUser.userId || currentUser._id;
      // If not chairman, assign lead directly to the creator (skip round-robin)
      const directAssignStaffId = !isChairman ? userId : (form.direct_assign_staff_id || undefined);
      const res = await fetch(`${API}/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
               body: JSON.stringify({ ...form, confirm_new_enquiry: choice === "new", direct_assign_staff_id: directAssignStaffId }),
      });
      const data = await res.json();
      if (data.success) {
        setForm(EMPTY_LEAD_FORM);
        setErrors({});
               onSaved(); // refreshes the list + switches to "View Enquiry" tab
      } else if (data.duplicate) {
        setDup(data.duplicates || []);   // NEW — server says this number already exists
      } else {
        alert("❌ " + (data.message || "Failed to save enquiry"));
      }
    } catch (err) {
      alert("❌ Failed to save enquiry");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card sx={{ width: "100%", borderRadius: 2, boxShadow: 3 }}>
      {/* Breadcrumb-style header bar, matches reference screenshot */}
      <Box sx={{ bgcolor: "#0f9b8e", color: "#fff", px: 3, py: 1.5, borderRadius: "8px 8px 0 0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="subtitle2" sx={{ opacity: 0.9 }}>
          Lead &raquo; Add Enquiry
        </Typography>
      </Box>

      <CardContent sx={{ p: 3 }}>
                       {/* NEW — existing enquiries for this number (repeat-enquiry rules) */}
        {dup.length > 0 && (
          <Alert severity={blocking.length > 0 ? "error" : "warning"} sx={{ mb: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
              {blocking.length > 0
                ? "An active enquiry already exists for this customer and service, so a duplicate cannot be created."
                : "This customer already exists in the system. Earlier enquiry details are kept."}
            </Typography>

            {dup.map((d) => (
              <Box key={d.id} sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", py: 0.25 }}>
                <Typography variant="body2">
                  {d.lead_name} · {d.contact_number} · {d.service_type || "Service not set"} · Status: {d.status || "New"} · Consultant: {d.assigned_to_name || "Not assigned"} · Created {fmtDateTime(d.created_at)}
                </Typography>
                <Button size="small" onClick={() => window.open(leadHistoryUrl(d.id), "_blank")} sx={{ textTransform: "none" }}>
                  View details
                </Button>
                {isInactiveLead(d) && (
                  <Button size="small" variant="outlined" color="inherit" disabled={reopening} onClick={() => handleReopen(d.id)} sx={{ textTransform: "none" }}>
                    {reopening ? "Reopening..." : "Reopen enquiry"}
                  </Button>
                )}
              </Box>
            ))}

            {blocking.length === 0 && inactiveMatches.length > 0 && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2" sx={{ mb: 0.5 }}>
                  {choice === "new"
                    ? "A new enquiry will be created under this customer. Fill the details and save."
                    : "Choose Reopen enquiry, or create a new enquiry for this customer, to continue."}
                </Typography>
                <Button size="small" variant="contained" disabled={choice === "new"} onClick={() => setChoice("new")} sx={{ textTransform: "none" }}>
                  Create new enquiry (same customer)
                </Button>
              </Box>
            )}

            {blocking.length === 0 && inactiveMatches.length === 0 && (
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                This customer has an active enquiry for another service. You can save a separate enquiry; the earlier history stays.
              </Typography>
            )}
          </Alert>
        )}

        {/* ── SECTION 1: Personal Details — 3 fields per row, side by side ── */}
        <SectionHeader icon={<PersonIcon sx={{ color: "#0f9b8e" }} />} label="Personal Details" />
        <Grid container spacing={2.5} sx={{ mb: 1 }}>
          <Grid item xs={12} sm={6} md={4}>
            <BoxedField
              icon={<PersonIcon fontSize="small" />}
              label="Lead Name"
              required
              error={!!errors.lead_name}
              helperText={errors.lead_name}
            >
              <TextField
                variant="standard" fullWidth placeholder="Lead Name" sx={boxedFieldSx}
                value={form.lead_name} onChange={set("lead_name")}
                InputProps={{ disableUnderline: true }}
              />
            </BoxedField>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <BoxedField
              icon={<CallIcon fontSize="small" />}
                           label="Contact Number"
              required
                            error={!!errors.contact_number || blocking.length > 0}
              helperText={errors.contact_number || "An active enquiry for this service already exists"}
            >
              <Stack direction="row" spacing={1}>
                <TextField
                  select
                  variant="standard"
                  sx={{ minWidth: 80, ...boxedFieldSx }}
                  value={form.contact_country_code}
                  onChange={set("contact_country_code")}
                  SelectProps={{ 
                    displayEmpty: true,
                    renderValue: (value) => {
                      const country = COUNTRY_CODES.find(c => c.code === value);
                      return country ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <img
                            src={`https://flagcdn.com/w40/${country.flag}.png`}
                            alt={country.country}
                            style={{ width: 20, height: 14, borderRadius: 1, objectFit: "cover" }}
                          />
                          <span>{value}</span>
                        </Box>
                      ) : value;
                    }
                  }}
                  InputProps={{ disableUnderline: true }}
                >
                  {COUNTRY_CODES.map((c) => (
                    <MenuItem key={c.code} value={c.code}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <img
                          src={`https://flagcdn.com/w40/${c.flag}.png`}
                          alt={c.country}
                          style={{ width: 24, height: 16, borderRadius: 2, objectFit: "cover" }}
                        />
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>{c.country}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1 }}>{c.code}</Typography>
                        </Box>
                      </Box>
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  variant="standard" fullWidth placeholder="Contact Number" sx={boxedFieldSx}
                  value={form.contact_number} onChange={set("contact_number")}
                  InputProps={{ disableUnderline: true }}
                />
              </Stack>
            </BoxedField>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <BoxedField icon={<PhoneAndroidIcon fontSize="small" />} label="Alternate Contact Number">
              <Stack direction="row" spacing={1}>
                <TextField
                  select
                  variant="standard"
                  sx={{ minWidth: 80, ...boxedFieldSx }}
                  value={form.alternate_contact_country_code}
                  onChange={set("alternate_contact_country_code")}
                  SelectProps={{ 
                    displayEmpty: true,
                    renderValue: (value) => {
                      const country = COUNTRY_CODES.find(c => c.code === value);
                      return country ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <img
                            src={`https://flagcdn.com/w40/${country.flag}.png`}
                            alt={country.country}
                            style={{ width: 20, height: 14, borderRadius: 1, objectFit: "cover" }}
                          />
                          <span>{value}</span>
                        </Box>
                      ) : value;
                    }
                  }}
                  InputProps={{ disableUnderline: true }}
                >
                  {COUNTRY_CODES.map((c) => (
                    <MenuItem key={c.code} value={c.code}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <img
                          src={`https://flagcdn.com/w40/${c.flag}.png`}
                          alt={c.country}
                          style={{ width: 24, height: 16, borderRadius: 2, objectFit: "cover" }}
                        />
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>{c.country}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1 }}>{c.code}</Typography>
                        </Box>
                      </Box>
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  variant="standard" fullWidth placeholder="Alternate Contact Number" sx={boxedFieldSx}
                  value={form.alternate_contact_number} onChange={set("alternate_contact_number")}
                  InputProps={{ disableUnderline: true }}
                />
              </Stack>
            </BoxedField>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <BoxedField icon={<EmailIcon fontSize="small" />} label="Email Id">
              <TextField
                variant="standard" fullWidth placeholder="Email Id" sx={boxedFieldSx}
                value={form.email} onChange={set("email")}
                InputProps={{ disableUnderline: true }}
              />
            </BoxedField>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <BoxedField icon={<WcIcon fontSize="small" />} label="Gender">
              <TextField
                select
                variant="standard"
                fullWidth
                sx={boxedFieldSx}
                value={form.gender}
                onChange={set("gender")}
                SelectProps={{ displayEmpty: true }}
                InputProps={{ disableUnderline: true }}
              >
                <MenuItem value="" disabled><em>Select Gender</em></MenuItem>
                <MenuItem value="Male">Male</MenuItem>
                <MenuItem value="Female">Female</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
              </TextField>
            </BoxedField>
          </Grid>

                   <Grid item xs={12} sm={6} md={4}>
            <BoxedField
              icon={<CampaignIcon fontSize="small" />}
              label="Source"
              required
              error={!!errors.source}
              helperText={errors.source}
            >
              <TextField
                select
                variant="standard"
                fullWidth
                sx={boxedFieldSx}
                value={form.source}
                onChange={set("source")}
                SelectProps={{ displayEmpty: true }}
                InputProps={{ disableUnderline: true }}
              >
                <MenuItem value="" disabled><em>Select Source</em></MenuItem>
                {SOURCES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </BoxedField>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <BoxedField icon={<PublicIcon fontSize="small" />} label="Interested Country">
              <TextField
                select
                variant="standard"
                fullWidth
                sx={boxedFieldSx}
                value={form.interested_countries[0] || ""}
                onChange={(e) =>
                  setForm({ ...form, interested_countries: e.target.value ? [e.target.value] : [] })
                }
                SelectProps={{ displayEmpty: true }}
                InputProps={{ disableUnderline: true }}
              >
                <MenuItem value=""><em>Select Country</em></MenuItem>
                {COUNTRIES.map((c) => (
                  <MenuItem key={c} value={c}>{c}</MenuItem>
                ))}
              </TextField>
            </BoxedField>
          </Grid>

          {/* NEW — Direct Assign, chairman/mis-executive only. Leave blank
              for normal round-robin behaviour (unchanged for everyone else). */}
          {isChairman && (
            <Grid item xs={12} sm={6} md={4}>
              <BoxedField icon={<PersonIcon fontSize="small" />} label="Assign Directly To (Optional)">
                <TextField
                  select
                  variant="standard"
                  fullWidth
                  sx={boxedFieldSx}
                  value={form.direct_assign_staff_id}
                  onChange={set("direct_assign_staff_id")}
                  SelectProps={{ displayEmpty: true }}
                  InputProps={{ disableUnderline: true }}
                >
                  <MenuItem value=""><em>Auto (Round Robin)</em></MenuItem>
                  {staffList.map((s) => (
                    <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
                  ))}
                </TextField>
              </BoxedField>
            </Grid>
          )}
        </Grid>

        {/* ── SECTION 2: Other Details — 3 fields per row, side by side ── */}
        <SectionHeader icon={<BadgeIcon sx={{ color: "#0f9b8e" }} />} label="Other Details" />
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6} md={4}>
            <BoxedField icon={<SchoolIcon fontSize="small" />} label="Education Qualification">
              <TextField
                variant="standard" fullWidth placeholder="Education Qualification" sx={boxedFieldSx}
                value={form.education_qualification} onChange={set("education_qualification")}
                InputProps={{ disableUnderline: true }}
              />
            </BoxedField>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <BoxedField icon={<WorkHistoryIcon fontSize="small" />} label="Work Experience (In Years)">
              <TextField
                variant="standard" fullWidth placeholder="Work Experience (In Years)" sx={boxedFieldSx}
                value={form.work_experience} onChange={set("work_experience")}
                InputProps={{ disableUnderline: true }}
              />
            </BoxedField>
          </Grid>

          <Grid item xs={12}>
            <DepartmentPicker
              value={form.service_type}
              subValue={form.interested_countries[0] || ""}
              error={errors.service_type}
              departments={departments}
              onAddOption={(deptLabel, newOpt) =>
                setDepartments((prev) =>
                  prev.map((d) =>
                    d.label === deptLabel
                      ? { ...d, subOptions: [...d.subOptions, newOpt] }
                      : d
                  )
                )
              }
              onSelect={(dept, subOpt) =>
                setForm({
                  ...form,
                  service_type: dept,
                  interested_countries: subOpt ? [subOpt] : form.interested_countries,
                })
              }
            />
          </Grid>
          {/* Work Description — wider box, own row */}
          <Grid item xs={12} md={8}>
            <BoxedField icon={<DescriptionIcon fontSize="small" sx={{ mt: 1 }} />} label="Work Description">
              <TextField
                variant="standard" fullWidth multiline rows={2} placeholder="Work Description" sx={boxedFieldSx}
                value={form.work_description} onChange={set("work_description")}
                InputProps={{ disableUnderline: true }}
              />
            </BoxedField>
          </Grid>

        </Grid>

        <Divider sx={{ my: 3 }} />

        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Button
            variant="contained"
            size="large"
            sx={{ bgcolor: "#0f9b8e", "&:hover": { bgcolor: "#0c7d72" } }}
                       onClick={handleSave}
            disabled={saving || blocking.length > 0 || needsChoice}
          >
            {saving ? "Saving..." : "Save Enquiry"}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}

// ── Assign Enquiry Modal (Branch + Staff) ───────────────────────────────
function AssignEnquiryDialog({ open, onClose, selectedIds, onAssigned }) {
  const [branch, setBranch] = useState("");
  const [staffId, setStaffId] = useState("");
  const [staffList, setStaffList] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBranch(""); setStaffId(""); setStaffList([]);
    // Confirmed from auth.js: GET /api/auth/employees (chairman/mis-executive only)
    // returns { success, employees: [{id, name, location, ...}] } — field is "location", not "branch"
    fetch(`${API}/auth/employees`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => { if (d.success) setStaffList(d.employees || []); })
      .catch(() => {});
  }, [open]);

  const isInactive = (s) => String(s.status || "active").toLowerCase() !== "active";
  const staffForBranch = staffList
    .slice()
    .sort((a, b) =>
      Number(isInactive(a)) - Number(isInactive(b)) ||
      Number(!!b.is_online) - Number(!!a.is_online) ||
      Number(String(b.location || "") === String(branch || "")) - Number(String(a.location || "") === String(branch || "")) ||
      String(a.name || "").localeCompare(String(b.name || ""))
    );

  const doAssign = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/leads/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ ids: selectedIds, branch, staff_id: staffId }),
      });
      const data = await res.json();
      if (data.success) {
        onAssigned();
        onClose();
      } else {
        alert("❌ " + (data.message || "Failed to assign"));
      }
    } catch {
      alert("❌ Failed to assign enquiry");
    } finally {
      setSaving(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
        <Box
          sx={{
            bgcolor: "#1a2472",
            color: "#fff",
            px: 3,
            py: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Typography variant="h6" fontWeight={600}>Assign Enquiry</Typography>
          <IconButton onClick={onClose} sx={{ color: "#fff" }}>
            <CloseIcon />
          </IconButton>
        </Box>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={6}>
              <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                Branch <span style={{ color: "#d32f2f" }}>*</span>
              </Typography>
              <FormControl fullWidth size="small">
                <Select
                  displayEmpty
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  startAdornment={
                    <InputAdornment position="start">
                      <BusinessIcon fontSize="small" sx={{ color: "#7b8794" }} />
                    </InputAdornment>
                  }
                  renderValue={(v) => v || <em style={{ color: "#9aa4ae" }}>Select Branch</em>}
                >
                  {BRANCH_OPTIONS.map((b) => <MenuItem key={b} value={b}>{b}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6}>
              <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                Staff <span style={{ color: "#d32f2f" }}>*</span>
              </Typography>
              <FormControl fullWidth size="small">
                <Select
                  displayEmpty
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
                  startAdornment={
                    <InputAdornment position="start">
                      <PersonIcon fontSize="small" sx={{ color: "#7b8794" }} />
                    </InputAdornment>
                  }
                  renderValue={(v) =>
                    staffForBranch.find((s) => s.id === v)?.name || <em style={{ color: "#9aa4ae" }}>Select Option</em>
                  }
                >
                  {staffForBranch.map((s) => (
                    <MenuItem key={s.id} value={s.id} disabled={isInactive(s)}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, width: "100%" }}>
                        <Box
                          title={isInactive(s) ? "Inactive" : s.is_online ? "Online" : "Offline"}
                          sx={{
                            width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                            bgcolor: isInactive(s) ? "#e2e8f0" : s.is_online ? "#16a34a" : "#cbd5e1",
                          }}
                        />
                        <span>{s.name}</span>
                        {isInactive(s) && (
                          <Typography variant="caption" sx={{ ml: "auto", color: "#94a3b8" }}>Inactive</Typography>
                        )}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="contained" color="error" onClick={onClose}>Close</Button>
          <Button
            variant="contained"
            sx={{ bgcolor: "#1a2472", "&:hover": { bgcolor: "#141c5c" } }}
            disabled={!branch || !staffId}
            onClick={() => setConfirmOpen(true)}
          >
            Assign Enquiry
          </Button>
        </DialogActions>
      </Dialog>
      {/* "Are you sure" confirm popup — matches screenshot 5 */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="xs" fullWidth>
        <DialogContent sx={{ textAlign: "center", py: 4 }}>
          <Typography variant="h6" fontWeight={700}>Are you sure</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            You want to assign this enquiry?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", pb: 3, gap: 2 }}>
          <Button variant="contained" color="primary" onClick={doAssign} disabled={saving}>
            {saving ? "Assigning..." : "Yes, Assign it!"}
          </Button>
          <Button variant="contained" color="error" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
// ── Add Notes Dialog — matches reference screenshot 3 exactly ─────────────
function NotesDialog({ open, onClose, lead, onSaved }) {
  const [remark, setRemark] = useState("");
  const [addToReminder, setAddToReminder] = useState(true);
  const [reminderDate, setReminderDate] = useState("");
  const [reminderTime, setReminderTime] = useState("");
  const [notes, setNotes] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !lead) return;
    setRemark(""); setAddToReminder(true); setReminderDate(""); setReminderTime("");
    fetch(`${API}/leads/${lead.id}/notes`, { headers: authHeader() })
      .then((r) => r.json())
      .then((d) => { if (d.success) setNotes(d.notes || []); })
      .catch(() => {});
  }, [open, lead]);

  const handleSave = async () => {
    if (!remark.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`${API}/leads/${lead.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({
          remark,
          add_to_reminder: addToReminder,
          reminder_date: addToReminder ? reminderDate : null,
          reminder_time: addToReminder ? reminderTime : null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onSaved();
        onClose();
      } else {
        alert("❌ " + (data.message || "Failed to save note"));
      }
    } catch {
      alert("❌ Failed to save note");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <Box
        sx={{
          bgcolor: "#0f9b8e",
          color: "#fff",
          px: 3,
          py: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography variant="h6" fontWeight={600}>Add Notes</Typography>
        <IconButton onClick={onClose} sx={{ color: "#fff" }}>
          <CloseIcon />
        </IconButton>
      </Box>
      <DialogContent sx={{ pt: 3 }}>
        <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
          Remark <span style={{ color: "#d32f2f" }}>*</span>
        </Typography>
        <TextField
          fullWidth
          multiline
          rows={2}
          placeholder="Enter Remark"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          sx={{ mb: 2 }}
        />

        <FormControlLabel
          control={
            <Checkbox
              checked={addToReminder}
              onChange={(e) => setAddToReminder(e.target.checked)}
            />
          }
          label="Add to Reminder"
          sx={{ mb: 1 }}
        />

        {addToReminder && (
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={6}>
              <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                Reminder Date
              </Typography>
              <TextField
                fullWidth
                type="date"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
              />
            </Grid>
            <Grid item xs={6}>
              <Typography variant="body2" sx={{ fontWeight: 500, mb: 1 }}>
                Reminder Time
              </Typography>
              <TextField
                fullWidth
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
              />
            </Grid>
          </Grid>
        )}

        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                <TableCell sx={{ fontWeight: 700, width: 60 }}>#</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Remark</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Reminder</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Commented By</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {notes.map((n, i) => (
                <TableRow key={n.id || i}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{n.remark}</TableCell>
                  <TableCell>
                    <Chip label={n.stage || "Enquiry"} size="small" color="info" variant="outlined" />
                  </TableCell>
                  <TableCell>{n.reminder || "—"}</TableCell>
                  <TableCell>{n.commented_by || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>
      <Divider />
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="contained" color="error" onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          sx={{ bgcolor: "#0f9b8e", "&:hover": { bgcolor: "#0c7d72" } }}
          onClick={handleSave}
          disabled={saving || !remark.trim()}
        >
          {saving ? "Saving..." : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
// ── Departments tab — chairman assigns staff to each of the 5 departments ──
export function DepartmentsTab() {
  const [deptList, setDeptList] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingFor, setAddingFor] = useState(null);
  const [pickedStaff, setPickedStaff] = useState("");

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/departments`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) setDeptList(data.departments);
    } catch {
      // silent — page still usable
    } finally {
      setLoading(false);
    }
  };

  const fetchStaff = async () => {
    try {
      const res = await fetch(`${API}/auth/employees`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) setStaffList(data.employees || []);
    } catch {
      // silent
    }
  };

  useEffect(() => { fetchDepartments(); fetchStaff(); }, []);

  const addStaff = async (departmentId) => {
    if (!pickedStaff) return;
    await fetch(`${API}/departments/${departmentId}/staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify({ staff_id: pickedStaff }),
    });
    setAddingFor(null);
    setPickedStaff("");
    fetchDepartments();
  };

  const removeStaff = async (departmentId, staffId) => {
    await fetch(`${API}/departments/${departmentId}/staff/${staffId}`, {
      method: "DELETE",
      headers: authHeader(),
    });
    fetchDepartments();
  };

  if (loading) {
    return <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>;
  }

  return (
    <Grid container spacing={2.5}>
      {deptList.map((dept) => {
        const assignedIds = (dept.staff || []).map((s) => s.staff_id);
        const availableStaff = staffList.filter((s) => !assignedIds.includes(s.id));
        return (
          <Grid item xs={12} md={6} key={dept.id}>
            <Card sx={{ borderRadius: 2, boxShadow: 2 }}>
              <Box sx={{ bgcolor: "#0f9b8e", color: "#fff", px: 2.5, py: 1.5, display: "flex", alignItems: "center", gap: 1 }}>
                <GroupsIcon fontSize="small" />
                <Typography variant="subtitle1" fontWeight={700}>{dept.name}</Typography>
              </Box>
              <CardContent>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                  {(dept.staff || []).length === 0 && (
                    <Typography variant="body2" color="text.secondary">No staff assigned yet.</Typography>
                  )}
                  {(dept.staff || []).map((s) => (
                    <Chip
                      key={s.staff_id}
                      label={s.name || `Staff #${s.staff_id}`}
                      onDelete={() => removeStaff(dept.id, s.staff_id)}
                      sx={{ mb: 1 }}
                    />
                  ))}
                </Stack>

                {addingFor === dept.id ? (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <TextField
                      select
                      size="small"
                      value={pickedStaff}
                      onChange={(e) => setPickedStaff(e.target.value)}
                      sx={{ minWidth: 180 }}
                      SelectProps={{ displayEmpty: true }}
                    >
                      <MenuItem value="" disabled><em>Select staff</em></MenuItem>
                      {availableStaff.map((s) => (
                        <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
                      ))}
                    </TextField>
                    <Button size="small" variant="contained" sx={{ bgcolor: "#0f9b8e" }} onClick={() => addStaff(dept.id)}>Add</Button>
                    <Button size="small" onClick={() => { setAddingFor(null); setPickedStaff(""); }}>Cancel</Button>
                  </Stack>
                ) : (
                  <Button size="small" startIcon={<AddIcon />} onClick={() => setAddingFor(dept.id)} sx={{ textTransform: "none" }}>
                    Add Staff
                  </Button>
                )}
              </CardContent>
            </Card>
          </Grid>
        );
      })}
    </Grid>
  );
}
// ── Pending Assignment tab — leads nobody was online to receive (chairman only) ──
function PendingAssignmentTab() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesLead, setNotesLead] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);   // NEW
  const [assignOpen, setAssignOpen] = useState(false);  // NEW
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [colsAnchor, setColsAnchor] = useState(null);
  const [listCols, setListCols] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem("vjc_pending_columns"));
      return Array.isArray(v) ? v : DEFAULT_LIST_COLS;
    } catch { return DEFAULT_LIST_COLS; }
  });
  const [followupOpen, setFollowupOpen] = useState(false);
  const [followupLead, setFollowupLead] = useState(null);
  const [drawerLead, setDrawerLead] = useState(null);

  const fetchPending = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/leads/pending-assignment`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) setLeads(data.leads || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
    const interval = setInterval(fetchPending, 30000);
    return () => clearInterval(interval);
  }, []);

  // NEW — checkbox select helpers (same pattern as View Enquiry tab)
  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };
  const toggleSelectAll = () => {
    const pageIds = leads.slice(page * rowsPerPage, (page + 1) * rowsPerPage).map((lead) => lead.id);
    setSelectedIds((previous) =>
      pageIds.every((id) => previous.includes(id))
        ? previous.filter((id) => !pageIds.includes(id))
        : [...new Set([...previous, ...pageIds])]
    );
  };

  const openHistory = (lead) => {
    window.open(leadHistoryUrl(lead.id), "_blank");
  };

  const toggleListCol = (key) => setListCols((cur) => {
    const next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
    try { localStorage.setItem("vjc_pending_columns", JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  });

  const resetListCols = () => {
    setListCols(DEFAULT_LIST_COLS);
    try { localStorage.removeItem("vjc_pending_columns"); } catch { /* ignore */ }
  };

  const handleStatusChange = async (leadId, newStatus) => {
    // optimistic update
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l)));
    try {
      await fetch(`${API}/leads/${leadId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch {
      alert("❌ Failed to update status");
      fetchPending();
    }
  };

  const visibleCols = LIST_COLUMNS.filter((c) => c.required || listCols.includes(c.key));
  const visibleLeads = leads.slice(page * rowsPerPage, (page + 1) * rowsPerPage);

  const cellFor = (key, lead) => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const due = lead.next_followup_date ? String(lead.next_followup_date).slice(0, 10) : "";
    const fmtD = (v) => new Date(v).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" });
    switch (key) {
      case "customer": return (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <IconButton
            size="small"
            title="Followup / Appointment"
            onClick={(e) => { e.stopPropagation(); setFollowupLead(lead); setFollowupOpen(true); }}
            sx={{ bgcolor: "#28a745", color: "#fff", borderRadius: 1, "&:hover": { bgcolor: "#1e7e34" }, width: 28, height: 28 }}
          >
            <ShareIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <Box sx={{ fontWeight: 600, color: "#174A85" }}>{lead.lead_name}</Box>
        </Box>
      );
      case "mobile": return lead.contact_number || "—";
      case "email": return lead.email || "—";
      case "country": return (lead.interested_countries || []).join(", ") || "—";
      case "service": return lead.service_type || "—";
      case "source": return lead.source || "—";
      case "owner": return lead.assigned_to_name || "Not assigned";
      case "assigned_by": return lead.assigned_by_name || "—";
      case "branch": return lead.branch || "—";
      case "status": return (
        <StatusSelect value={lead.status || ""} onChange={(e) => handleStatusChange(lead.id, e.target.value)} />
      );
      case "followup": return (
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <span>{due ? fmtD(due) : "—"}</span>
          {due && due < today && <Chip size="small" label="! Overdue" sx={{ bgcolor: "#FDE8E7", color: "#9A1F18", fontWeight: 600 }} />}
        </Stack>
      );
      case "feedback": return (
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, maxWidth: 320 }}>
          <Typography sx={{ flex: 1, minWidth: 0, whiteSpace: "normal", overflowWrap: "anywhere" }}>
            {displayLatestFeedback(lead.latest_feedback) || "—"}
          </Typography>
          {lead.latest_feedback && (
            <IconButton
              size="small"
              title="View lead feedback and history"
              onClick={(e) => { e.stopPropagation(); setDrawerLead(lead); }}
              sx={{ flexShrink: 0 }}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      );
      case "sla": return <SlaCountdown deadline={lead.sla_deadline} status={lead.status} />;
      case "created": return lead.created_at ? fmtD(lead.created_at) : "—";
      case "updated": {
        const updatedAt = lead.latest_activity_at || lead.updated_at;
        return updatedAt ? fmtD(updatedAt) : "—";
      }
      default: return "—";
    }
  };

  if (loading) {
    return <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>;
  }

  return (
    <>
      <Box sx={{
        display: "flex",
        gap: 1.5,
        mb: 2,
        px: { xs: 1.5, md: 2 },
        py: 1.5,
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        bgcolor: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 2,
      }}>
        <Box>
          <Typography variant="subtitle1" fontWeight={700} sx={{ color: "#172b4d" }}>Pending assignment</Typography>
          <Typography variant="body2" color="text.secondary">
            Enquiries nobody was online to receive. They are assigned when a consultant comes online.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center">
          <Button
            variant="contained"
            disabled={selectedIds.length === 0}
            onClick={() => setAssignOpen(true)}
            sx={{ textTransform: "none", bgcolor: "#174A85", "&:hover": { bgcolor: "#123a6a" } }}
          >
            Assign enquiry{selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}
          </Button>
          <Button
            variant="outlined"
            size="small"
            aria-haspopup="true"
            onClick={(e) => setColsAnchor(e.currentTarget)}
            sx={{ minHeight: 40, px: 1.75, textTransform: "none", borderColor: "#cbd5e1", color: "#334155", bgcolor: "#fff" }}
          >
            Columns ({visibleCols.length})
          </Button>
          <Popover
            open={!!colsAnchor}
            anchorEl={colsAnchor}
            onClose={() => setColsAnchor(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
          >
            <Box sx={{ p: 2, display: "flex", flexDirection: "column", minWidth: 220 }}>
              <Typography fontWeight={700} sx={{ mb: 0.5 }}>Show columns</Typography>
              {LIST_COLUMNS.filter((c) => !c.required).map((c) => (
                <FormControlLabel
                  key={c.key}
                  control={<Checkbox size="small" checked={listCols.includes(c.key)} onChange={() => toggleListCol(c.key)} />}
                  label={c.label}
                />
              ))}
              <Button size="small" onClick={resetListCols} sx={{ mt: 1, textTransform: "none", alignSelf: "flex-start" }}>Reset to default</Button>
            </Box>
          </Popover>
        </Stack>
      </Box>

      {leads.length === 0 ? (
        <Box sx={{ border: "1px dashed #9FB0C3", borderRadius: "10px", p: 3, textAlign: "center", bgcolor: "#fff" }}>
          <Typography fontWeight={700}>No leads are waiting for assignment.</Typography>
          <Typography variant="body2" sx={{ color: "#4F5F73" }}>
            New enquiries appear here only when nobody is online to receive them.
          </Typography>
        </Box>
      ) : (
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 2, border: "1px solid #DCE4EC", overflowX: "auto", bgcolor: "transparent", "& .MuiPaper-root": { bgcolor: "transparent !important" } }}>
          <Table size="small" sx={{
            "& .MuiTableCell-root": { borderBottom: "1px solid #E3EAF1", py: 1.25, px: 1.5, fontSize: 13.5, verticalAlign: "middle", bgcolor: "transparent !important" },
            "& .MuiTableHead-root .MuiTableCell-root": { bgcolor: "#EDF2F7 !important", color: "#4F5F73", fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" },
            "& .MuiTableBody-root .MuiTableRow-root": { transition: "none" },
            "& .MuiTableBody-root .MuiTableRow-root:hover": { bgcolor: "transparent !important" },
            "& .MuiTableBody-root .MuiTableRow-root:hover .MuiTableCell-root": { bgcolor: "transparent !important" },
          }}>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={leads.length > 0 && selectedIds.length === leads.length}
                    indeterminate={selectedIds.length > 0 && selectedIds.length < leads.length}
                    onChange={toggleSelectAll}
                    inputProps={{ "aria-label": "Select all leads" }}
                  />
                </TableCell>
                {visibleCols.map((c) => <TableCell key={c.key}>{c.label}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleLeads.length === 0 && (
                <TableRow>
                  <TableCell colSpan={visibleCols.length + 1} align="center" sx={{ py: 4, color: "text.secondary" }}>
                    No pending leads — everything got assigned.
                  </TableCell>
                </TableRow>
              )}
              {visibleLeads.map((lead) => (
                <TableRow
                  key={lead.id}
                  onClick={() => setDrawerLead(lead)}
                  sx={{
                    cursor: "pointer",
                    bgcolor: `${statusRowColor(lead.status)} !important`,
                  }}
                >
                  <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()} sx={{ bgcolor: "transparent !important" }}>
                    <Checkbox
                      checked={selectedIds.includes(lead.id)}
                      onChange={() => toggleSelect(lead.id)}
                      inputProps={{ "aria-label": `Select ${lead.lead_name}` }}
                    />
                  </TableCell>
                  {visibleCols.map((c) => (
                    <TableCell key={c.key} onClick={c.key === "status" ? (e) => e.stopPropagation() : undefined} sx={{ bgcolor: "transparent !important" }}>
                      {cellFor(c.key, lead)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {!loading && leads.length > 0 && (
        <TablePagination
          component="div"
          count={leads.length}
          page={page}
          onPageChange={(_, nextPage) => setPage(nextPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(Number(event.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[25, 50, 100]}
          sx={{ mt: 1.25, border: "1px solid #e2e8f0", borderRadius: 2, bgcolor: "#fff", "& .MuiTablePagination-toolbar": { minHeight: 48, px: 1.5 }, "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": { color: "#64748b", fontSize: 13 } }}
        />
      )}

      <NotesDialog
        open={notesOpen}
        onClose={() => setNotesOpen(false)}
        lead={notesLead}
        onSaved={fetchPending}
      />

      {/* NEW — manual assignment, moves lead out of Pending once assigned */}
      <AssignEnquiryDialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        selectedIds={selectedIds}
        onAssigned={() => { setSelectedIds([]); fetchPending(); }}
      />

      <FollowupDialog
        open={followupOpen}
        onClose={() => setFollowupOpen(false)}
        lead={followupLead}
        onChanged={fetchPending}
      />

      <LeadDrawer
        key={drawerLead?.id}
        lead={drawerLead}
        onClose={() => setDrawerLead(null)}
        onFollowup={(l) => { setFollowupLead(l); setFollowupOpen(true); }}
        onNotes={(l) => { setNotesLead(l); setNotesOpen(true); }}
        onChanged={fetchPending}
      />
    </>
  );
}

// ── Live SLA Countdown badge — updates every second ─────────────────────
function SlaCountdown({ deadline, status }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!deadline || status !== "New") return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [deadline, status]);

  if (!deadline) {
    return <Typography variant="body2" color="text.secondary">—</Typography>;
  }

  // Agent already acted (status changed away from "New") — timer no longer matters
  if (status && status !== "New") {
    return <Chip label="✅ Responded" size="small" color="success" variant="outlined" />;
  }

  const diffMs = new Date(deadline).getTime() - now;

  if (diffMs <= 0) {
    return <Chip label="Overdue" size="small" color="error" />;
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const display = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  const color = minutes < 5 ? "error" : minutes < 15 ? "warning" : "success";

  return <Chip label={display} size="small" color={color} variant="outlined" sx={{ fontFamily: "monospace" }} />;
}
// ── Follow-up Reminder Bell — polls every 45s for due reminders ──────────
function ReminderBell() {
  const [reminders, setReminders] = useState([]);
  const [open, setOpen] = useState(false);

  const fetchDue = async () => {
    try {
      const res = await fetch(`${API}/leads/reminders/due`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) setReminders(data.reminders || []);
    } catch {
      // silent — don't disrupt the page if this fails
    }
  };

  useEffect(() => {
    fetchDue();
    const interval = setInterval(fetchDue, 45000);
    return () => clearInterval(interval);
  }, []);

  const dismiss = async (noteId) => {
    try {
      await fetch(`${API}/leads/reminders/${noteId}/dismiss`, {
        method: "PUT",
        headers: authHeader(),
      });
      setReminders((prev) => prev.filter((r) => r.note_id !== noteId));
    } catch {
      alert("❌ Failed to dismiss reminder");
    }
  };

  return (
    <Box sx={{ position: "relative" }}>
<IconButton onClick={() => setOpen(!open)}>
        <Badge badgeContent={reminders.length} color="error">
          <NotificationsIcon />
        </Badge>
      </IconButton>

      {open && (
        <Paper
          elevation={4}
          sx={{
            position: "absolute", right: 0, top: 44, width: 320, zIndex: 10,
            maxHeight: 360, overflowY: "auto", borderRadius: 2,
          }}
        >
          <Box sx={{ px: 2, py: 1.5, borderBottom: "1px solid #eee" }}>
            <Typography variant="subtitle2" fontWeight={700}>Follow-up Reminders</Typography>
          </Box>
          {reminders.length === 0 && (
            <Box sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary">No due reminders.</Typography>
            </Box>
          )}
          {reminders.map((r) => (
            <Box key={r.note_id} sx={{ px: 2, py: 1.5, borderBottom: "1px solid #f0f0f0" }}>
              <Typography variant="body2" fontWeight={600}>{r.lead_name}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>{r.remark}</Typography>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="caption" color="text.secondary">
                  Due {r.reminder_date ? new Date(r.reminder_date).toLocaleDateString("en-GB") : ""} {r.reminder_time || ""}
                </Typography>
                <Button size="small" onClick={() => dismiss(r.note_id)}>Dismiss</Button>
              </Stack>
            </Box>
          ))}
        </Paper>
      )}
    </Box>
  );
}

// ── Desktop Notification — pops up when a lead gets assigned to YOU,
// whether via round-robin auto-assign or manual "Assign Enquiry" ──────────
function AssignmentDesktopNotifier() {
  useEffect(() => {
    // Ask for browser permission once (no-op if already granted/denied)
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const checkNew = async () => {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      try {
        const res = await fetch(`${API}/leads/assignments/new`, { headers: authHeader() });
        const data = await res.json();
        if (!data.success) return;

        for (const a of data.assignments || []) {
          new Notification("New Lead Assigned", {
            body: `${a.lead_name} has been assigned to you (${a.reason === "manual" ? "manual" : "auto"})`,
            icon: "/vjc-overseas-logo.png",
          });
          // mark as notified so it doesn't pop up again on next poll
          fetch(`${API}/leads/assignments/${a.history_id}/notified`, {
            method: "PUT",
            headers: authHeader(),
          }).catch(() => {});
        }
      } catch {
        // silent — don't disrupt the page if this fails
      }
    };

    checkNew();
    const interval = setInterval(checkNew, 20000);
    return () => clearInterval(interval);
  }, []);

  return null; // no visible UI — purely a background notifier
}

// ── Chairman-only: Today's Assignments feed (no popup, silent poll) ──────
function ChairmanAssignmentFeed() {
  const [assignments, setAssignments] = useState([]);
  const [open, setOpen] = useState(false);

  const fetchAll = async () => {
    try {
      const res = await fetch(`${API}/leads/assignments/today`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) setAssignments(data.assignments || []);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Box sx={{ position: "relative" }}>
      <IconButton onClick={() => setOpen(!open)}>
        <Badge badgeContent={assignments.length} color="secondary">
          <ListAltIcon />
        </Badge>
      </IconButton>

      {open && (
        <Paper
          elevation={4}
          sx={{
            position: "absolute", right: 0, top: 44, width: 340, zIndex: 10,
            maxHeight: 400, overflowY: "auto", borderRadius: 2,
          }}
        >
          <Box sx={{ px: 2, py: 1.5, borderBottom: "1px solid #eee" }}>
            <Typography variant="subtitle2" fontWeight={700}>Today's Assignments</Typography>
          </Box>
          {assignments.length === 0 && (
            <Box sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary">No assignments today yet.</Typography>
            </Box>
          )}
          {assignments.map((a) => (
            <Box key={a.history_id} sx={{ px: 2, py: 1.5, borderBottom: "1px solid #f0f0f0" }}>
              <Typography variant="body2" fontWeight={600}>{a.lead_name}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                → {a.assigned_to_name || "Unassigned"} ({a.reason || "manual"})
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {a.assigned_date ? new Date(a.assigned_date).toLocaleTimeString("en-GB") : ""}
              </Typography>
            </Box>
          ))}
        </Paper>
      )}
    </Box>
  );
}
// ── Client Meeting Mode toggle ───────────────────────────────────────────
// ON  = this person is skipped by round-robin (no new leads while in a client meeting)
// OFF = back in the round-robin. Hidden for people who are not in any department.
function ClientMeetingToggle({ onModeChange }) {
  const [isStaff, setIsStaff] = useState(false);
  const [inMeeting, setInMeeting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startedAt, setStartedAt] = useState(null);   // NEW — when Meeting Mode was turned ON
  const [now, setNow] = useState(Date.now());          // NEW — ticks every second while in meeting
  const [snoozeUntil, setSnoozeUntil] = useState(0);   // NEW — "Still in meeting" hides popup for 30 min
  const [endedMin, setEndedMin] = useState(null);      // NEW — shows "Meeting ended · X min" briefly

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API}/departments/meeting-mode`, { headers: authHeader() });
        const data = await res.json();
        if (data.success) {
          setIsStaff(true);
          setInMeeting(!!data.in_meeting);
          // NEW — keep the counter correct after a page refresh
          if (data.in_meeting) setStartedAt(Date.now() - (Number(data.elapsed_seconds) || 0) * 1000);
          if (onModeChange) onModeChange(!!data.in_meeting);
        }
      } catch {
        // silent — the toggle simply stays hidden if this fails
      }
    };
    load();
  }, [onModeChange]);

  // NEW — tick every second only while in a meeting
  useEffect(() => {
    if (!inMeeting) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [inMeeting]);

  // NEW — hide "Meeting ended" text after 15 seconds
  useEffect(() => {
    if (endedMin === null) return;
    const t = setTimeout(() => setEndedMin(null), 15000);
    return () => clearTimeout(t);
  }, [endedMin]);

  const elapsedMin = inMeeting && startedAt ? Math.floor((now - startedAt) / 60000) : 0;
    const overdue = inMeeting && !!startedAt && now - startedAt >= 30 * 60 * 1000;
  const showPopup = overdue && now >= snoozeUntil;
  // NEW — timer colour: green 0-15 min, orange 15-30 min, red 30+ min
  const meetingColor = !inMeeting ? "#0f6e56" : elapsedMin >= 30 ? "#d32f2f" : elapsedMin >= 15 ? "#eb6834" : "#1e9e5a";

  // NEW — browser tab title changes while the popup is showing
  useEffect(() => {
    if (!showPopup) return;
    const original = document.title;
    document.title = "(!) Meeting 30+ min - turn OFF?";
    return () => { document.title = original; };
  }, [showPopup]);

  const updateMode = async (next) => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/departments/meeting-mode`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ in_meeting: next }),
      });
      const data = await res.json();
      if (data.success) {
        if (next) {
          setStartedAt(Date.now());
          setSnoozeUntil(0);
          setEndedMin(null);
        } else {
          setEndedMin(startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 60000)) : null);
          setStartedAt(null);
        }
        setInMeeting(next);
        if (onModeChange) onModeChange(next);
      } else {
        alert("❌ " + (data.message || "Failed to update Client Meeting Mode"));
      }
    } catch {
      alert("❌ Failed to update Client Meeting Mode");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = (e) => updateMode(e.target.checked);

  if (!isStaff) return null;

  return (
    <>
      <Box
        sx={{
          display: "flex", alignItems: "center", gap: 1,
                   border: "1px solid", borderColor: inMeeting ? meetingColor : "#c9cfd9",
          borderRadius: 5, pl: 1.5, pr: 0.5, py: 0.25, bgcolor: overdue ? "#fdecea" : "#fff",
        }}
      >
        <Box>
          <Typography variant="caption" fontWeight={700} sx={{ display: "block", lineHeight: 1.2 }}>
            Client Meeting Mode
          </Typography>
          <Typography
            variant="caption"
            sx={{ display: "block", lineHeight: 1.2, fontSize: 10.5, fontWeight: inMeeting ? 700 : 400, color: meetingColor }}          >
            ● {inMeeting
              ? `In meeting · ${elapsedMin} min · leads paused`
              : endedMin !== null
                ? `Meeting ended · ${endedMin} min`
                : "Available · receiving leads"}
          </Typography>
        </Box>
        <Switch size="small" color="warning" checked={inMeeting} onChange={handleToggle} disabled={saving} />
      </Box>

      {/* NEW — 30 min reminder. Does not auto-close: stays until a button is clicked. */}
      <Dialog open={showPopup} onClose={() => {}} disableEscapeKeyDown maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, bgcolor: "#d32f2f", color: "#fff" }}>
          Is your meeting over? ({elapsedMin} min)
        </DialogTitle>       <DialogContent>
          <Typography variant="body2">
            Client Meeting Mode has been ON for {elapsedMin} minutes. New leads are paused for you.
            Turn it OFF if the meeting is finished.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setSnoozeUntil(Date.now() + 30 * 60 * 1000)}>
            Still in meeting (remind in 30 min)
          </Button>
          <Button variant="contained" color="warning" onClick={() => updateMode(false)} disabled={saving}>
            Turn OFF now
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
// ── NEW: helpers for Followup popup + Calendar ──
const FU_HEADER = "#0f9b8e";
const FU_CAL = "#00a8a5";
const FU_PAGE_SIZE = 10;
const CAL_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const pad2 = (n) => String(n).padStart(2, "0");
const toYMD = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fmtDMY = (ymd) => {
  if (!ymd) return "—";
  const [y, m, d] = String(ymd).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};
const fmtTime12 = (t, padHour) => {
  if (!t) return "";
  const [h, m] = String(t).split(":").map(Number);
  const ap = h >= 12 ? "pm" : "am";
  const h12 = h % 12 || 12;
  return padHour ? `${pad2(h12)}:${pad2(m)} ${ap}` : `${h12}:${pad2(m)}${ap}`;
};
const fmtDateTime = (iso) =>
  iso
    ? new Date(iso)
        .toLocaleString("en-GB", {
          day: "2-digit", month: "2-digit", year: "numeric",
          hour: "2-digit", minute: "2-digit", hour12: true,
        })
        .replace(",", "")
    : "—";
const calAddDays = (d, n) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
};
const calStartOfWeek = (d) => calAddDays(d, -d.getDay());

// ── NEW: Followup / Appointment popup (share icon click chesthe open avtundi) ──
function FollowupDialog({ open, onClose, lead, onChanged }) {
  const [info, setInfo] = useState(null);
  const [followups, setFollowups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [remarks, setRemarks] = useState("");
  const [country, setCountry] = useState("");
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [doneId, setDoneId] = useState(null);           // NEW — followup being completed
  const [doneRemark, setDoneRemark] = useState("");     // NEW
  const [doneSaving, setDoneSaving] = useState(false);  // NEW
  const leadId = lead?.id;

  const load = async () => {
    if (!leadId) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/leads/${leadId}/followups`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) {
        setInfo(data.lead);
        setFollowups(data.followups || []);
        const ic = data.lead?.interested_countries;
        setCountry(Array.isArray(ic) ? (ic[0] || "") : (ic || ""));
      } else {
        alert("❌ " + (data.message || "Failed to load followups"));
      }
    } catch {
      alert("❌ Failed to load followups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open || !leadId) return;
    setInfo(null); setFollowups([]); setCountry("");
    setDate(""); setTime(""); setRemarks(""); setPage(1);
    load();
    // eslint-disable-next-line
  }, [open, leadId]);

  const handleSave = async () => {
    if (!date || !time || !remarks.trim()) {
      alert("Next Followup Date, Time and Remarks are required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${API}/leads/${leadId}/followups`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ followup_date: date, followup_time: time, remarks }),
      });
      const data = await res.json();
      if (data.success) {
        setDate(""); setTime(""); setRemarks(""); setPage(1);
        onChanged?.();
        load();
      } else {
        alert("❌ " + (data.message || "Failed to save followup"));
      }
    } catch {
      alert("❌ Failed to save followup");
    } finally {
      setSaving(false);
    }
  };

  const markDone = async (id) => {
    try {
      const res = await fetch(`${API}/leads/followups/${id}/done`, {
        method: "PUT",
        headers: authHeader(),
      });
      const data = await res.json();
      if (data.success) {
        setFollowups((prev) => prev.map((f) => (f.id === id ? { ...f, done: true } : f)));
        onChanged?.();
      } else {
        alert("❌ " + (data.message || "Not authorized"));
      }
       } catch {
      alert("❌ Failed to mark done");
    }
  };

  // NEW — tick opens the Remarks popup; OK saves the reason and marks the row Completed
  const completeFollowup = async () => {
    if (!doneRemark.trim()) { alert("Remarks are required"); return; }
    setDoneSaving(true);
    try {
      const completionUrl = doneId.source === "reminder"
        ? `${API}/leads/reminders/${doneId.id}/dismiss`
        : `${API}/leads/followups/${doneId.id}/done`;
      const res = await fetch(completionUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ remark: doneRemark.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setDoneId(null);
        setDoneRemark("");
        onChanged?.();
        load();
      } else {
        alert("❌ " + (data.message || "Not authorized"));
      }
    } catch {
      alert("❌ Failed to complete followup");
    } finally {
      setDoneSaving(false);
    }
  };

  const name = info?.lead_name || lead?.lead_name || "";
  const email = info?.email || "";
  const mobile = info?.contact_number || lead?.contact_number || "";
    const stage = "Enquiry";   // CHANGED — always "Enquiry" in the followup popup

  const totalPages = Math.max(1, Math.ceil(followups.length / FU_PAGE_SIZE));
  const pageRows = followups.slice((page - 1) * FU_PAGE_SIZE, page * FU_PAGE_SIZE);

  // 30-minute slots for business hours (9 AM to 8 PM), saved as "HH:MM"
  const timeSlots = Array.from({ length: 22 }, (_, i) => {
    const hour = 9 + Math.floor(i / 2);
    const minute = i % 2 ? "30" : "00";
    return `${pad2(hour)}:${minute}`;
  });
  // all countries, plus the lead's own value if it is not in the list (e.g. "Canada PR")
  const countryOptions = country && !COUNTRIES.includes(country) ? [country, ...COUNTRIES] : COUNTRIES;

  const FU_ICON_BG = "#e4f5f5";
  const FU_LINE = "#ced4da";

  // plain input/select styling: no underline, no MUI quirks
  const plainSx = {
    width: "100%", border: "none", outline: "none", background: "transparent",
    fontSize: 16, fontFamily: "inherit", color: "#495057", p: 0, m: 0,
    "&::placeholder": { color: "#9aa1a9", opacity: 1 },
  };

  // icon box on the left + field on the right
  const fuField = (icon, content, grey) => (
    <Box sx={{ display: "flex", alignItems: "stretch", height: 44, width: "100%" }}>
      <Box
        sx={{
          width: 56, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
          bgcolor: FU_ICON_BG, color: "#3d4a52",
          border: `1px solid ${FU_LINE}`, borderRight: "none", borderRadius: "4px 0 0 4px",
        }}
      >
        {icon}
      </Box>
      <Box
        sx={{
          flex: 1, minWidth: 0, display: "flex", alignItems: "center", px: 1.75,
          bgcolor: grey ? "#e9ecef" : "#fff",
          border: `1px solid ${FU_LINE}`, borderRadius: "0 4px 4px 0",
        }}
      >
        {content}
      </Box>
    </Box>
  );

  const roField = (icon, value, placeholder) =>
    fuField(
      icon,
      <Typography noWrap sx={{ fontSize: 16, color: value ? "#495057" : "#9aa1a9" }}>
        {value || placeholder}
      </Typography>,
      true
    );

  const lbl = (text, req) => (
    <Typography sx={{ fontWeight: 500, mb: 0.75, fontSize: 17, color: "#343a40" }}>
      {text}{req && <span style={{ color: "#d32f2f" }}> *</span>}
    </Typography>
  );

  const badge = (n) => (
    <Box sx={{ bgcolor: "#343a40", color: "#fff", borderRadius: 1, fontSize: 12, fontWeight: 700, px: 0.9, py: 0.1 }}>
      {n}
    </Box>
  );

  const cardSx = { border: "1px solid #cfd4d9", borderRadius: 1.5, boxShadow: "0 1px 6px rgba(0,0,0,0.35)", p: 2.5, mb: 2, bgcolor: "#fff" };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <Box sx={{ bgcolor: FU_HEADER, color: "#fff", px: 3, py: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="h6" fontWeight={600}>Followup / Appointment</Typography>
        <IconButton onClick={onClose} sx={{ color: "#fff" }} size="small"><CloseIcon /></IconButton>
      </Box>

      <DialogContent sx={{ pt: 2.5 }}>
        {/* Top info: 4 equal full-width columns */}
        <Box sx={cardSx}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(4, minmax(0, 1fr))" }, gap: 2.5 }}>
            <Box sx={{ minWidth: 0 }}>{lbl("Name")}{roField(<PersonIcon fontSize="small" />, name, "Name")}</Box>
            <Box sx={{ minWidth: 0 }}>{lbl("Email")}{roField(<EmailIcon fontSize="small" />, email, "Email")}</Box>
            <Box sx={{ minWidth: 0 }}>{lbl("Mobile")}{roField(<CallIcon fontSize="small" />, mobile, "Mobile")}</Box>
            <Box sx={{ minWidth: 0 }}>
              {lbl("Interested Country")}
              {fuField(
                <FlagIcon fontSize="small" />,
                <Box component="select" value={country} onChange={(e) => setCountry(e.target.value)} sx={{ ...plainSx, cursor: "pointer" }}>
                  <option value="">—</option>
                  {countryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                </Box>,
                true
              )}
            </Box>
          </Box>
        </Box>

        {/* Followups header (Appointments removed) */}
        <Box sx={{ borderBottom: "1px solid #e0e0e0", mb: 2 }}>
          <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1, px: 8, py: 1.5, borderBottom: `3px solid ${FU_HEADER}`, mb: "-1px" }}>
            <Typography sx={{ fontSize: 18, color: FU_HEADER }}>Followups</Typography>
            {badge(followups.length)}
          </Box>
        </Box>

        {/* Date / Time / Remarks: 1 : 1 : 2 */}
        <Box sx={cardSx}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 2fr" }, gap: 2.5 }}>
            <Box sx={{ minWidth: 0 }}>
              {lbl("Next Followup Date", true)}
              {fuField(
                <EventIcon fontSize="small" />,
                <Box component="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} sx={plainSx} />
              )}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              {lbl("Next Followup Time", true)}
              {fuField(
                <AccessTimeIcon fontSize="small" />,
                <Box component="select" value={time} onChange={(e) => setTime(e.target.value)}
                  sx={{ ...plainSx, cursor: "pointer", color: time ? "#495057" : "#9aa1a9" }}>
                  <option value="">Follow Up Time</option>
                  {timeSlots.map((t) => <option key={t} value={t} style={{ color: "#495057" }}>{fmtTime12(t)}</option>)}
                </Box>
              )}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              {lbl("Remarks", true)}
              {fuField(
                <StickyNote2Icon fontSize="small" />,
                <Box component="input" type="text" placeholder="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} sx={plainSx} />
              )}
            </Box>
          </Box>
        </Box>

        <TableContainer sx={{ border: "1px solid #dee2e6", borderRadius: 1, p: 1 }}>
          <Table
            size="small"
            sx={{
              tableLayout: "fixed",
              minWidth: 900,
              "& .MuiTableCell-root": { border: "1px solid #dee2e6", fontSize: 15, color: "#343a40", verticalAlign: "top", py: 1.25 },
              "& .MuiTableHead-root .MuiTableCell-root": { fontWeight: 700, borderBottom: "2px solid #c9ced3", verticalAlign: "bottom" },
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 70 }}>S.No.</TableCell>
                <TableCell sx={{ width: 110 }}>Action</TableCell>
                <TableCell sx={{ width: 230 }}>Created By</TableCell>
                <TableCell>Remarks</TableCell>
                <TableCell sx={{ width: 120 }}>Stage</TableCell>
                <TableCell sx={{ width: 150 }}>Attempt<br />Date / Time</TableCell>
                <TableCell sx={{ width: 150 }}>Next Follow Up<br />Date / Time</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 3 }}><CircularProgress size={24} /></TableCell></TableRow>
              )}
              {!loading && followups.length === 0 && (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 3, color: "text.secondary" }}>No followups yet.</TableCell></TableRow>
              )}
              {!loading && pageRows.map((f, i) => (
                <TableRow key={`${f.source || "followup"}-${f.id}`} sx={f.done ? { bgcolor: "#5cb85c" } : undefined}>
                  <TableCell>{(page - 1) * FU_PAGE_SIZE + i + 1}</TableCell>
                                    <TableCell>
                    {f.done ? (
                      <Box sx={{ display: "inline-block", bgcolor: "#3d9a3d", color: "#fff", borderRadius: 1, px: 1, py: 0.5, fontSize: 14, fontWeight: 600 }}>
                        Completed
                      </Box>
                    ) : (
                      <IconButton
                        size="small"
                        onClick={() => { setDoneId({ id: f.id, source: f.source || "followup" }); setDoneRemark(""); }}
                        title="Mark as done"
                        sx={{ width: 34, height: 34, bgcolor: FU_HEADER, color: "#fff", borderRadius: 1, "&:hover": { bgcolor: "#0c7d72" } }}
                      >
                        <CheckIcon fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                  <TableCell>
                    {f.created_by_name || f.commented_by || "—"}
                    {f.department && (<><br />({f.department})</>)}
                  </TableCell>
                  <TableCell>
                    {f.remark}
                    {f.done && f.completion_remark && (
                      <Box sx={{ mt: 0.75, fontSize: 14, fontWeight: 600 }}>
                        Completed: {f.completion_remark}
                      </Box>
                    )}
                  </TableCell>                  <TableCell>
                    <Box sx={{ display: "inline-block", border: "1px solid #3d4a6b", color: "#3d4a6b", borderRadius: "4px", px: 1.25, py: 0.25, fontSize: 14, fontWeight: 600 }}>{stage}</Box>
                  </TableCell>
                  <TableCell>{fmtDateTime(f.created_at)}</TableCell>
                  <TableCell>{fmtDMY(f.reminder_date)} {fmtTime12(f.reminder_time)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Stack direction="row" spacing={0} justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button size="small" variant="outlined" disabled={page <= 1} onClick={() => setPage(page - 1)}
            sx={{ textTransform: "none", borderRadius: "4px 0 0 4px", color: "#555", borderColor: "#ddd" }}>Previous</Button>
          {Array.from({ length: totalPages }, (_, k) => k + 1).map((p) => (
            <Button key={p} size="small" variant={p === page ? "contained" : "outlined"} onClick={() => setPage(p)}
              sx={{ textTransform: "none", minWidth: 40, borderRadius: 0, bgcolor: p === page ? FU_HEADER : undefined, borderColor: "#ddd", color: p === page ? "#fff" : "#555", "&:hover": { bgcolor: p === page ? "#0c7d72" : undefined } }}>{p}</Button>
          ))}
          <Button size="small" variant="outlined" disabled={page >= totalPages} onClick={() => setPage(page + 1)}
            sx={{ textTransform: "none", borderRadius: "0 4px 4px 0", color: "#555", borderColor: "#ddd" }}>Next</Button>
        </Stack>
      </DialogContent>

      <Divider />
      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button variant="contained" onClick={onClose}
          sx={{ textTransform: "none", minWidth: 84, bgcolor: "#ff6b7d", "&:hover": { bgcolor: "#e85a6b" } }}>
          Close
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}
          sx={{ textTransform: "none", minWidth: 84, bgcolor: FU_HEADER, "&:hover": { bgcolor: "#0c7d72" } }}>
          {saving ? "Saving..." : "Save"}
        </Button>
            </DialogActions>

      {/* NEW — Remarks popup: opens when the green tick is clicked */}
      <Dialog open={doneId !== null} onClose={() => setDoneId(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ textAlign: "center", fontWeight: 600 }}>Remarks</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            multiline
            rows={4}
            placeholder="Complete Remarks"
            value={doneRemark}
            onChange={(e) => setDoneRemark(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", pb: 3, gap: 1 }}>
          <Button variant="contained" onClick={completeFollowup} disabled={doneSaving || !doneRemark.trim()}
            sx={{ textTransform: "none", minWidth: 84, bgcolor: FU_HEADER, "&:hover": { bgcolor: "#0c7d72" } }}>
            {doneSaving ? "Saving..." : "OK"}
          </Button>
          <Button variant="contained" onClick={() => setDoneId(null)}
            sx={{ textTransform: "none", minWidth: 84, bgcolor: "#6c7a89", "&:hover": { bgcolor: "#59656f" } }}>
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
}
// ── NEW: Calendar (month / day / week / list) ──
function FollowupCalendarDialog({ open, onClose }) {
  const [view, setView] = useState("month");
  const [cursor, setCursor] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
    const [fuOpen, setFuOpen] = useState(false);
  const [fuLead, setFuLead] = useState(null);
  const [moreAnchor, setMoreAnchor] = useState(null);
  const [moreDay, setMoreDay] = useState(null);

  const monthFirst = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const monthLast = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
  let rangeStart;
  let rangeEnd;
  if (view === "month") {
    rangeStart = calStartOfWeek(monthFirst);
    rangeEnd = calAddDays(calStartOfWeek(monthLast), 6);
  } else if (view === "week") {
    rangeStart = calStartOfWeek(cursor);
    rangeEnd = calAddDays(rangeStart, 6);
  } else if (view === "day") {
    rangeStart = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    rangeEnd = rangeStart;
  } else {
    rangeStart = monthFirst;
    rangeEnd = monthLast;
  }
  const fromStr = toYMD(rangeStart);
  const toStr = toYMD(rangeEnd);
  const todayYmd = toYMD(new Date());

  const loadEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/leads/calendar?from=${fromStr}&to=${toStr}`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) setEvents(data.events || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadEvents();
    // eslint-disable-next-line
  }, [open, fromStr, toStr]);

  useEffect(() => {
    if (open) { setView("month"); setCursor(new Date()); }
  }, [open]);

  const byDate = {};
  events.forEach((e) => { (byDate[e.date] = byDate[e.date] || []).push(e); });

  const shift = (dir) => {
    if (view === "month" || view === "list") setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1));
    else if (view === "week") setCursor(calAddDays(cursor, 7 * dir));
    else setCursor(calAddDays(cursor, dir));
  };

  const title =
    view === "day"
      ? cursor.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
      : view === "week"
        ? `${rangeStart.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${rangeEnd.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
        : cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const openEvent = (e) => {
    setMoreAnchor(null); setMoreDay(null);
    setFuLead({ id: e.lead_id, lead_name: e.lead_name });
    setFuOpen(true);
  };

  const renderEvent = (e, extra) => (
    <Box
      key={e.id}
      onClick={() => openEvent(e)}
      title={`${e.lead_name}${e.remark ? " – " + e.remark : ""}`}
      sx={{
        bgcolor: e.done ? "#7b8794" : FU_CAL, color: "#fff", borderRadius: 0.5, px: 1, py: 0.5, mb: 0.5,
        fontSize: 13, cursor: "pointer", whiteSpace: "nowrap", overflow: "hidden",
        textOverflow: "ellipsis", opacity: e.done ? 0.78 : 1, "&:hover": { opacity: 0.9 },
      }}
    >
      <b>{fmtTime12(e.time, true)}</b> {e.lead_name}{e.done ? " · Completed" : ""}{extra}
    </Box>
  );

  const days = [];
  if (view === "month" || view === "week") {
    for (let d = rangeStart; d <= rangeEnd; d = calAddDays(d, 1)) days.push(d);
  }

  const toolBtn = (label, active, onClick) => (
    <Button
      key={label}
      size="small"
      onClick={onClick}
      sx={{
        textTransform: "none", borderRadius: 0, px: 1.5, minWidth: 0,
        bgcolor: active ? FU_CAL : "#fff", color: active ? "#fff" : "#333",
        border: "1px solid #ddd", "&:hover": { bgcolor: active ? FU_CAL : "#f5f5f5" },
      }}
    >
      {label}
    </Button>
  );

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="xl" fullWidth>
        <Box sx={{ bgcolor: FU_HEADER, color: "#fff", px: 3, py: 1.5, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Typography variant="h6" fontWeight={600}>Followup Calendar</Typography>
          <IconButton onClick={onClose} sx={{ color: "#fff" }} size="small"><CloseIcon /></IconButton>
        </Box>

        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, mb: 2 }}>
            <Typography variant="h5" sx={{ color: "#333" }}>{title}</Typography>
            <Stack direction="row" spacing={1.5} alignItems="center">
              {loading && <CircularProgress size={18} />}
              <Box sx={{ display: "flex" }}>
                {["month", "day", "week", "list"].map((v) => toolBtn(v, view === v, () => setView(v)))}
              </Box>
              <Box sx={{ display: "flex" }}>
                {toolBtn("‹", false, () => shift(-1))}
                {toolBtn("›", false, () => shift(1))}
              </Box>
              <Button size="small" onClick={() => setCursor(new Date())}
                sx={{ textTransform: "none", border: "1px solid #ddd", color: "#777", bgcolor: "#fff" }}>today</Button>
            </Stack>
          </Box>

          {(view === "month" || view === "week") && (
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", borderLeft: "1px solid #ddd", borderTop: "1px solid #ddd" }}>
              {CAL_DAYS.map((d, i) => (
                <Box key={d} sx={{ bgcolor: FU_CAL, color: "#fff", fontWeight: 700, textAlign: "center", py: 1.25, borderRight: "1px solid #ddd" }}>
                  {view === "week" ? `${d} ${days[i] ? days[i].getDate() : ""}` : d}
                </Box>
              ))}
              {days.map((d) => {
                const ymd = toYMD(d);
                const list = byDate[ymd] || [];
                const isToday = ymd === todayYmd;
                const other = view === "month" && d.getMonth() !== cursor.getMonth();
                const limit = view === "month" ? 2 : list.length;
                return (
                  <Box key={ymd} sx={{ minHeight: view === "month" ? 130 : 320, p: 0.5, minWidth: 0, borderRight: "1px solid #ddd", borderBottom: "1px solid #ddd", bgcolor: isToday ? "#fcf8e3" : "#fff" }}>
                    {view === "month" && (
                      <Typography variant="body2" align="right" sx={{ pr: 0.5, mb: 0.5, color: other ? "#aaa" : "#333" }}>{d.getDate()}</Typography>
                    )}
                    {list.slice(0, limit).map((e) => renderEvent(e))}
                    {list.length > limit && (
                      <Typography
                        variant="body2"
                        onClick={(ev) => { setMoreAnchor(ev.currentTarget); setMoreDay(ymd); }}
                        sx={{ color: "#555", cursor: "pointer", px: 0.5, "&:hover": { textDecoration: "underline" } }}
                      >
                        +{list.length - limit} more
                      </Typography>
                    )}
                  </Box>
                );
              })}
            </Box>
          )}

          {view === "day" && (
            <Box sx={{ border: "1px solid #ddd", p: 1.5, minHeight: 200 }}>
              {(byDate[toYMD(cursor)] || []).length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: "center" }}>No followups on this day.</Typography>
              )}
              {(byDate[toYMD(cursor)] || []).map((e) =>
                renderEvent(e, `${e.agent_name ? "  ·  " + e.agent_name : ""}${e.remark ? "  ·  " + e.remark : ""}`)
              )}
            </Box>
          )}

          {view === "list" && (
            <Box sx={{ border: "1px solid #ddd" }}>
              {Object.keys(byDate).length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: "center" }}>No followups this month.</Typography>
              )}
              {Object.keys(byDate).sort().map((ymd) => (
                <Box key={ymd}>
                  <Box sx={{ bgcolor: "#f5f5f5", px: 1.5, py: 0.75, fontWeight: 700, borderBottom: "1px solid #ddd" }}>{fmtDMY(ymd)}</Box>
                  <Box sx={{ p: 1 }}>
                    {byDate[ymd].map((e) =>
                      renderEvent(e, `${e.agent_name ? "  ·  " + e.agent_name : ""}${e.remark ? "  ·  " + e.remark : ""}`)
                    )}
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>

        <Popover
          open={Boolean(moreAnchor)}
          anchorEl={moreAnchor}
          onClose={() => { setMoreAnchor(null); setMoreDay(null); }}
          anchorOrigin={{ vertical: "top", horizontal: "left" }}
          transformOrigin={{ vertical: "top", horizontal: "left" }}
          PaperProps={{ sx: { width: 300, maxHeight: 420, bgcolor: "#f0f0f0", p: 1 } }}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 0.5, pb: 1 }}>
            <Typography sx={{ fontSize: 17, color: "#333" }}>
              {moreDay
                ? new Date(moreDay + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
                : ""}
            </Typography>
            <IconButton size="small" onClick={() => { setMoreAnchor(null); setMoreDay(null); }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
          <Box sx={{ overflowY: "auto", maxHeight: 340 }}>
            {(byDate[moreDay] || []).map((e) =>
              renderEvent(e, e.agent_name ? `  ·  ${e.agent_name}` : "")
            )}
          </Box>
        </Popover>
      </Dialog>

      <FollowupDialog
        open={fuOpen}
        onClose={() => { setFuOpen(false); loadEvents(); }}
        lead={fuLead}
      />
    </>
  );
}
// ── NEW: Dead Enquiry tab — all leads with status "Dead" ─────────────────
function DeadEnquiryTab({ filters, setFilters, search, setSearch, filtersOpen, setFiltersOpen }) {
  const currentUser = getCurrentUser();
  const isChairman = currentUser.role === "chairman" || currentUser.role === "mis-executive";
  const [leads, setLeads] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [fuOpen, setFuOpen] = useState(false);
  const [fuLead, setFuLead] = useState(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesLead, setNotesLead] = useState(null);
  const [drawerLead, setDrawerLead] = useState(null);
  const [selectedDeadIds, setSelectedDeadIds] = useState([]);
  const [assignOpen, setAssignOpen] = useState(false);

  useEffect(() => {
    if (!isChairman) return;
    fetch(`${API}/auth/employees`, { headers: authHeader() })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setEmployees(data.employees || []);
      })
      .catch(() => {});
  }, [isChairman]);

  const employeeOptions = employees.length
    ? employees
    : [...new Map(leads.filter((lead) => lead.assigned_to != null).map((lead) => [
        String(lead.assigned_to),
        { id: lead.assigned_to, name: lead.assigned_to_name || `Employee ${lead.assigned_to}` },
      ])).values()];

  const buildDeadParams = (includeSearch = false) => {
    const params = new URLSearchParams({ status: "Dead", includeHistory: "true" });
    if (filters.dateMode === "range" && filters.startDate && filters.endDate) {
      params.set("dateFrom", filters.startDate);
      params.set("dateTo", filters.endDate);
      params.set("dateField", filters.dateField || "created");
    } else if (filters.dateMode === "month" && filters.month) {
      params.set("month", filters.month);
      params.set("dateField", filters.dateField || "created");
    }
    filters.employees.forEach((employeeId) => params.append("employees", employeeId));
    if (filters.serviceCategory) params.set("serviceCategory", filters.serviceCategory);
    if (filters.followup && (filters.followup !== "date" || filters.followupDate)) {
      params.set("followup", filters.followup);
    }
    if (filters.followupDate) {
      params.set("followupDate", filters.followupDate);
    }
    if (filters.branch) params.set("branch", filters.branch);
    if (filters.source) params.set("source", filters.source);
    if (filters.department) params.set("department", filters.department);
    if (includeSearch && search.trim()) params.set("keyword", search.trim());
    return params;
  };

  const fetchDead = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/leads?${buildDeadParams()}`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) setLeads(data.leads || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { setPage(0); }, [filters, search]);
  useEffect(() => { fetchDead(); }, [filters]);
  useEffect(() => { setSelectedDeadIds([]); }, [filters, search]);

  const downloadDeadExcel = async () => {
    setExporting(true);
    try {
      const params = buildDeadParams(true);
      params.set("includeHistory", "true");
      const response = await fetch(`${API}/leads?${params}`, { headers: authHeader() });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Failed to fetch Dead Enquiries");
      const rows = data.leads || [];
      if (!rows.length) {
        alert("There are no Dead Enquiries matching these filters.");
        return;
      }
      const { default: ExcelJS } = await import("exceljs");
      const headers = [
        "id", "lead_name", "contact_number", "alternate_contact_number", "email",
        "gender", "source", "education_qualification", "work_experience",
        "work_description", "interested_countries", "service_type", "status",
        "branch", "created_at", "updated_at", "assigned_at",
        "last_remark", "latest_feedback", "followup_history",
        "scheduled_followup_history", "created_by_name",
        "assigned_by_name", "assigned_to_name",
      ];
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Dead Enquiries", { views: [{ state: "frozen", ySplit: 1 }] });
      worksheet.addRow(headers);
      rows.forEach((lead) => {
        const row = worksheet.addRow(headers.map((header) => {
          const value = header === "updated_at"
            ? lead.latest_activity_at || lead.updated_at
            : lead[header];
          if (["created_at", "updated_at", "assigned_at"].includes(header)) return formatExportDateTime(value);
          return value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
        }));
        ["followup_history", "scheduled_followup_history"].forEach((header) => {
          row.getCell(headers.indexOf(header) + 1).alignment = { vertical: "top", wrapText: true };
        });
      });
      worksheet.getRow(1).font = { bold: true };
      worksheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
      worksheet.columns = headers.map((header) => ({
        header,
        key: header,
        width: ["followup_history", "scheduled_followup_history"].includes(header)
          ? 50
          : Math.min(Math.max(header.length + 2, 14), 30),
      }));
      const blob = new Blob([await workbook.xlsx.writeBuffer()], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "dead_enquiries.xlsx";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (err) {
      console.error("Dead Enquiries Excel download error:", err);
      alert(err.message || "Failed to download Dead Enquiries.");
    } finally {
      setExporting(false);
    }
  };

  const downloadDeadCsv = async () => {
    setExporting(true);
    try {
      const response = await fetch(`${API}/csv/leads?${buildDeadParams(true)}`, { headers: authHeader() });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to download the CSV file");
      }
      const blob = await response.blob();
      if (!blob.size) {
        alert("There are no Dead Enquiries matching these filters.");
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "dead_enquiries.csv";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (err) {
      console.error("Dead Enquiries CSV download error:", err);
      alert(err.message || "Failed to download Dead Enquiries CSV.");
    } finally {
      setExporting(false);
    }
  };

  // changing status away from Dead sends the lead back to View Enquiry
  const changeStatus = async (leadId, newStatus) => {
    if (newStatus === "Dead") return;
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l)));
    try {
      const res = await fetch(`${API}/leads/${leadId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.message || "Failed");
    } catch (err) {
      alert("❌ " + (err.message || "Failed to update status"));
      fetchDead();
    }
  };

  const shown = leads.filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      l.lead_name?.toLowerCase().includes(q) ||
      l.email?.toLowerCase().includes(q) ||
      l.contact_number?.toLowerCase().includes(q)
    );
  });
  const visibleDeadLeads = shown.slice(page * rowsPerPage, (page + 1) * rowsPerPage);

  const toggleDeadLead = (id) => {
    setSelectedDeadIds((previous) =>
      previous.includes(id) ? previous.filter((selectedId) => selectedId !== id) : [...previous, id]
    );
  };

  const toggleSelectAllDeadLeads = () => {
    const pageIds = visibleDeadLeads.map((lead) => lead.id);
    setSelectedDeadIds((previous) =>
      pageIds.length > 0 && pageIds.every((id) => previous.includes(id))
        ? previous.filter((id) => !pageIds.includes(id))
        : [...new Set([...previous, ...pageIds])]
    );
  };

  return (
    <>
      <Box sx={{
        display: "flex",
        gap: 1.5,
        mb: 2,
        px: { xs: 1.5, md: 2 },
        py: 1.5,
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        bgcolor: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 2,
      }}>
        <Box sx={{ display: "flex", gap: 1.25, flex: "1 1 auto", flexWrap: "wrap", alignItems: "center" }}>
        <TextField
          size="small"
          placeholder="Search Name / Email / Mobile"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: { xs: "100%", sm: 300 }, maxWidth: "100%", bgcolor: "#fff" }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
          }}
        />

        <Button
          variant="outlined"
          size="small"
          startIcon={<FilterListIcon />}
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((open) => !open)}
          sx={{
            minHeight: 40,
            px: 1.75,
            textTransform: "none",
            borderColor: filtersOpen ? "#0f9b8e" : "#cbd5e1",
            color: filtersOpen ? "#087f75" : "#334155",
            bgcolor: filtersOpen ? "#effaf8" : "#fff",
          }}
        >
          {filtersOpen ? "Hide filters" : "Filters"}
        </Button>
        {isChairman && (
          <Button
            variant="contained"
            size="small"
            startIcon={<AssignmentIndIcon fontSize="small" />}
            disabled={selectedDeadIds.length === 0}
            title={selectedDeadIds.length ? "Assign selected dead leads" : "Select dead leads to assign"}
            onClick={() => setAssignOpen(true)}
            sx={{
              minHeight: 40,
              px: 1.75,
              textTransform: "none",
              fontWeight: 600,
              bgcolor: "#174A85",
              "&:hover": { bgcolor: "#0f3a6e" },
              "&.Mui-disabled": { bgcolor: "#e2e8f0", color: "#64748b" },
            }}
          >
            Assign Enquiry{selectedDeadIds.length > 0 ? ` (${selectedDeadIds.length})` : ""}
          </Button>
        )}
        </Box>

        {!loading && (
          <TablePagination
            component="div"
            count={shown.length}
            page={page}
            onPageChange={(_, nextPage) => setPage(nextPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(event) => {
              setRowsPerPage(Number(event.target.value));
              setPage(0);
            }}
            rowsPerPageOptions={[25, 50, 100]}
            sx={{
              ml: "auto",
              width: { xs: "100%", lg: "auto" },
              border: 0,
              flex: "0 0 auto",
              "& .MuiTablePagination-toolbar": { minHeight: 40, p: 0, justifyContent: { xs: "space-between", lg: "flex-end" } },
              "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": { color: "#64748b", fontSize: 12, m: 0 },
              "& .MuiTablePagination-actions": { ml: 0.5 },
            }}
          />
        )}
      </Box>

      {filtersOpen && (
        <Box sx={{ mb: 2, p: { xs: 2, md: 2.5 }, border: "1px solid #e2e8f0", borderRadius: 2, bgcolor: "#fff", boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)" }}>
          <LeadFiltersForm
            filters={filters}
            onChange={setFilters}
            employeeOptions={employeeOptions}
            isChairman={isChairman}
            showClear
            fixedDead
          />
        </Box>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
      ) : (
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: "10px", boxShadow: "none", border: "1px solid #DCE4EC", overflow: "auto", maxHeight: "calc(100vh - 300px)", minHeight: 200 }}>
          <Table
            size="small"
            sx={{
              width: "100%",
              minWidth: 1180,
              tableLayout: "fixed",
              borderCollapse: "separate",
              borderSpacing: 0,
              "& .MuiTableCell-root": { borderBottom: "1px solid #E3EAF1", borderRight: "none", py: 1.25, bgcolor: "transparent" },
              "& .MuiTableCell-head": { borderBottom: "1px solid #DCE4EC", position: "sticky", top: 0, zIndex: 2 },
            }}
          >
            <colgroup>
              <col style={{ width: "4%" }} />
              <col style={{ width: "15%" }} />
              <col style={{ width: "11%" }} />
              <col style={{ width: "13%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "6%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "7%" }} />
            </colgroup>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox" sx={{ bgcolor: "#EDF2F7" }}>
                  <Checkbox
                    size="small"
                    checked={visibleDeadLeads.length > 0 && visibleDeadLeads.every((lead) => selectedDeadIds.includes(lead.id))}
                    indeterminate={visibleDeadLeads.some((lead) => selectedDeadIds.includes(lead.id)) && !visibleDeadLeads.every((lead) => selectedDeadIds.includes(lead.id))}
                    onChange={toggleSelectAllDeadLeads}
                    inputProps={{ "aria-label": "Select all visible dead leads" }}
                  />
                </TableCell>
                {["Customer / service", "Destination", "Previous owner", "Status", "Dead reason", "Attempts", "Recycle eligibility", "Next action"].map((h) => (
                  <TableCell key={h} sx={{ fontWeight: 700, whiteSpace: "nowrap", fontSize: 12, color: "#4F5F73", bgcolor: "#EDF2F7" }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {shown.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 4, color: "text.secondary" }}>
                    No dead enquiries.
                  </TableCell>
                </TableRow>
              )}
              {visibleDeadLeads.map((lead) => {
                const countries = lead.interested_countries || [];
                const destination = countries.length
                  ? countries.join(", ")
                  : `Unknown · legacy "${lead.service_type || "—"}"`;
                return (
                <TableRow
                  key={lead.id}
                  sx={{
                    bgcolor: statusRowColor(lead.status),
                    "& td": { borderTop: "1px solid #E3EAF1", py: 1.5, bgcolor: "transparent" },
                    "&:hover": { filter: "brightness(0.95)" },
                  }}
                >
                  <TableCell padding="checkbox">
                    <Checkbox
                      size="small"
                      checked={selectedDeadIds.includes(lead.id)}
                      onChange={() => toggleDeadLead(lead.id)}
                      inputProps={{ "aria-label": `Select ${lead.lead_name}` }}
                    />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <IconButton
                        size="small"
                        title="Followup / Appointment (see reason)"
                        onClick={() => { setFuLead(lead); setFuOpen(true); }}
                        sx={{ bgcolor: "#28a745", color: "#fff", borderRadius: 1, width: 30, height: 30, "&:hover": { bgcolor: "#1e7e34" } }}
                      >
                        <ShareIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                      <Box>
                        <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{lead.lead_name}</Typography>
                        <Typography sx={{ fontSize: 12, color: "#4F5F73" }}>{lead.service_type || "—"}</Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ fontSize: 14 }}>{destination}</TableCell>
                  <TableCell sx={{ fontSize: 14 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, minWidth: 0 }}>
                      <Typography sx={{ flex: 1, minWidth: 0, fontSize: 14, overflowWrap: "anywhere" }}>
                        {lead.assigned_to_name || "[owner]"}
                      </Typography>
                      {isChairman && (
                        <Button
                          size="small"
                          variant="outlined"
                          title={`${lead.assigned_to_name ? "Reassign" : "Assign"} ${lead.lead_name}`}
                          aria-label={`${lead.assigned_to_name ? "Reassign" : "Assign"} ${lead.lead_name}`}
                          onClick={() => {
                            setSelectedDeadIds([lead.id]);
                            setAssignOpen(true);
                          }}
                          sx={{
                            minWidth: "auto",
                            flexShrink: 0,
                            px: 0.75,
                            py: 0.25,
                            borderColor: "#B7C9DF",
                            borderRadius: 1.5,
                            color: "#174A85",
                            fontSize: 11,
                            fontWeight: 600,
                            lineHeight: 1.4,
                            textTransform: "none",
                            whiteSpace: "nowrap",
                            "&:hover": { borderColor: "#174A85", bgcolor: "#EAF2FB" },
                          }}
                        >
                          {lead.assigned_to_name ? "Reassign" : "Assign"}
                        </Button>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <StatusSelect value="Dead" onChange={(e) => changeStatus(lead.id, e.target.value)} />
                  </TableCell>
                  <TableCell sx={{ fontSize: 13, minWidth: 0, overflowWrap: "anywhere" }}>
                    <Box>
                      <Typography sx={{ fontWeight: 600, color: "#174A85" }}>
                        {displayLatestFeedback(lead.latest_feedback) || lead.last_remark || "—"}
                      </Typography>
                      {lead.latest_feedback && lead.last_remark && lead.last_remark !== lead.latest_feedback && (
                        <Typography sx={{ fontSize: 12, color: "#4F5F73" }}>{lead.last_remark}</Typography>
                      )}
                      {!!lead.notes_count && (
                        <Typography sx={{ fontSize: 11, color: "#0f9b8e" }}>{lead.notes_count} note{lead.notes_count > 1 ? "s" : ""}</Typography>
                      )}
                    </Box>
                  </TableCell>
                  <TableCell sx={{ fontSize: 14 }}>{lead.attempts ?? lead.followup_count ?? "—"}</TableCell>
                  <TableCell sx={{ fontSize: 14 }}>{lead.recycle_eligibility || "[eligible / waiting / blocked]"}</TableCell>
                  <TableCell>
                    <Button
                      size="small" variant="contained"
                      onClick={() => setDrawerLead(lead)}
                      sx={{
                        textTransform: "none",
                        height: 32,
                        minWidth: "auto",
                        px: 1.5,
                        borderRadius: 1,
                        fontSize: 12,
                        bgcolor: "#174A85 !important",
                        color: "#fff !important",
                        boxShadow: "none",
                        "&:hover": { bgcolor: "#0f3a6e !important", boxShadow: "none" },
                        "&:focus-visible": { boxShadow: "0 0 0 3px rgba(23, 74, 133, 0.25)" },
                      }}
                    >
                      Open
                    </Button>
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <FollowupDialog open={fuOpen} onClose={() => setFuOpen(false)} lead={fuLead} onChanged={fetchDead} />
      <NotesDialog open={notesOpen} onClose={() => setNotesOpen(false)} lead={notesLead} onSaved={fetchDead} />
      <AssignEnquiryDialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        selectedIds={selectedDeadIds}
        onAssigned={() => {
          setAssignOpen(false);
          setSelectedDeadIds([]);
          fetchDead();
        }}
      />
      <LeadDrawer
        key={drawerLead?.id}
        lead={drawerLead}
        onClose={() => setDrawerLead(null)}
        onFollowup={(l) => { setFuLead(l); setFuOpen(true); }}
        onNotes={(l) => { setNotesLead(l); setNotesOpen(true); }}
      />
    </>
  );
}

function LeadFiltersForm({ filters, onChange, employeeOptions, isChairman, search, onSearchChange, showClear, showSearch = false, includeDead = false, fixedDead = false }) {
  const setField = (field) => (event) => onChange((prev) => ({ ...prev, [field]: event.target.value }));
  const clearFilters = () => onChange({
    dateMode: "all",
    dateField: "created",
    startDate: "",
    endDate: "",
    month: new Date().toISOString().slice(0, 7),
    statuses: [],
    employees: [],
    serviceCategory: "",
    followup: "",
    followupDate: "",
    branch: "",
    source: "",
    department: "",
  });

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "#1e293b" }}>
            Filter enquiries
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Narrow results using any combination of the filters below.
          </Typography>
        </Box>
        {showClear && (
          <Button size="small" onClick={clearFilters} sx={{ fontWeight: 600, textTransform: "none" }}>
            Clear filters
          </Button>
        )}
      </Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" },
          gap: 1.5,
          "& .MuiOutlinedInput-root": { borderRadius: 1.5, bgcolor: "#fff" },
          "& .MuiFormLabel-root": { color: "#64748b" },
        }}
      >
      {showSearch && (
        <TextField
          size="small"
          label="Search leads"
          placeholder="Name / Email / Mobile"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      )}
      <TextField select size="small" label="Date field" value={filters.dateField || "created"} onChange={setField("dateField")}>
        <MenuItem value="created">Lead created date</MenuItem>
        <MenuItem value="assigned">Lead assigned date</MenuItem>
        <MenuItem value="updated">Lead updated date</MenuItem>
      </TextField>
      <FormControl size="small" fullWidth>
        <InputLabel id="lead-date-mode-label">Date filter</InputLabel>
        <Select labelId="lead-date-mode-label" label="Date filter" value={filters.dateMode} onChange={setField("dateMode")}>
          <MenuItem value="all">All dates</MenuItem>
          <MenuItem value="range">Date range</MenuItem>
          <MenuItem value="month">Month</MenuItem>
        </Select>
      </FormControl>
      {filters.dateMode === "range" && (
        <>
          <Box>
            <Typography variant="caption" display="block">Start Date</Typography>
            <TextField
              fullWidth
              size="small"
              type="date"
              inputProps={{ "aria-label": "Start Date" }}
              value={filters.startDate}
              onChange={setField("startDate")}
            />
          </Box>
          <Box>
            <Typography variant="caption" display="block">End Date</Typography>
            <TextField
              fullWidth
              size="small"
              type="date"
              inputProps={{ "aria-label": "End Date" }}
              value={filters.endDate}
              onChange={setField("endDate")}
            />
          </Box>
        </>
      )}
      {filters.dateMode === "month" && (
        <Box>
          <Typography variant="caption" display="block">Month</Typography>
          <TextField
            fullWidth
            size="small"
            type="month"
            inputProps={{ "aria-label": "Month" }}
            value={filters.month}
            onChange={setField("month")}
          />
        </Box>
      )}
      <TextField select size="small" label="Branch" value={filters.branch} onChange={setField("branch")}>
        <MenuItem value="">All branches</MenuItem>
        {BRANCH_OPTIONS.map((branch) => <MenuItem key={branch} value={branch}>{branch}</MenuItem>)}
      </TextField>
      <TextField select size="small" label="Source" value={filters.source} onChange={setField("source")}>
        <MenuItem value="">All sources</MenuItem>
        {SOURCES.map((source) => <MenuItem key={source} value={source}>{source}</MenuItem>)}
      </TextField>
      <TextField select size="small" label="Department" value={filters.department} onChange={setField("department")}>
        <MenuItem value="">All departments</MenuItem>
        {DEPARTMENTS.map(({ label }) => <MenuItem key={label} value={label}>{label}</MenuItem>)}
      </TextField>
      {fixedDead ? (
        <TextField size="small" label="Status" value="Dead" disabled />
      ) : (
        <FormControl size="small" fullWidth>
          <InputLabel id="lead-status-filter-label">Statuses</InputLabel>
          <Select
            multiple
            labelId="lead-status-filter-label"
            label="Statuses"
            value={filters.statuses}
            onChange={setField("statuses")}
            renderValue={(selected) => selected.length ? selected.join(", ") : "All statuses"}
          >
            {STATUS_OPTIONS.filter((status) => includeDead || status !== "Dead").map((status) => (
              <MenuItem key={status} value={status}>
                <Checkbox checked={filters.statuses.includes(status)} />
                {status}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}
      {isChairman && (
        <FormControl size="small" fullWidth>
          <InputLabel id="lead-employee-filter-label">Employees</InputLabel>
          <Select
            multiple
            labelId="lead-employee-filter-label"
            label="Employees"
            value={filters.employees}
            onChange={setField("employees")}
            renderValue={(selected) => selected.length ? `${selected.length} selected` : "All employees"}
          >
            {employeeOptions.map((employee) => (
              <MenuItem key={employee.id} value={String(employee.id)}>
                <Checkbox checked={filters.employees.includes(String(employee.id))} />
                {employee.name || employee.email || `Employee ${employee.id}`}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}
      <TextField select size="small" label="Service" value={filters.serviceCategory} onChange={setField("serviceCategory")}>
        <MenuItem value="">All services</MenuItem>
        <MenuItem value="study">Study</MenuItem>
        <MenuItem value="immigration">Immigration</MenuItem>
      </TextField>
      <TextField select size="small" label="Follow-up" value={filters.followup} onChange={setField("followup")}>
        <MenuItem value="">All</MenuItem>
        <MenuItem value="with">Has follow-up</MenuItem>
        <MenuItem value="without">No follow-up</MenuItem>
        <MenuItem value="pending">Pending on a date</MenuItem>
        <MenuItem value="completed">Completed on a date</MenuItem>
        <MenuItem value="date">Any follow-up on a date</MenuItem>
      </TextField>
      {["date", "pending", "completed"].includes(filters.followup) && (
        <Box>
          <Typography variant="caption" display="block">
            {filters.followup === "pending"
              ? "Date of pending follow-up"
              : filters.followup === "completed"
                ? "Date of completed follow-up"
                : "Follow-up Date"}
          </Typography>
          <TextField
            fullWidth
            size="small"
            type="date"
            required={filters.followup === "date"}
            inputProps={{ "aria-label": "Follow-up Date" }}
            value={filters.followupDate}
            onChange={setField("followupDate")}
          />
        </Box>
      )}
      </Box>
    </Box>
  );
}

// ── Main Lead Management Page ────────────────────────────────────────────
function LeadManagement() {
  const currentUser = getCurrentUser();
  const isChairman = currentUser.role === "chairman" || currentUser.role === "mis-executive";

  const [leads, setLeads] = useState([]);
  const [totalLeadCount, setTotalLeadCount] = useState(0);
  const [chipCounts, setChipCounts] = useState({ without: null, pending: null });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [exportEmployees, setExportEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(() => {
    const openTab = localStorage.getItem("vjc_open_leads_tab");
    if (openTab) localStorage.removeItem("vjc_open_leads_tab");
    if (openTab === "walk-in") return 8;
    if (openTab === "pending" && isChairman) return 3;
    if (openTab === "all") return 1;
    return isChairman ? 4 : 1;
  }); // 0 = Add Enquiry, 1 = View Enquiry
  const [drawerLead, setDrawerLead] = useState(null); // NEW — lead panel
  const [editLead, setEditLead] = useState(null); // lead being edited in EditLeadDialog
  const [colsAnchor, setColsAnchor] = useState(null); // Columns menu
  const [listCols, setListCols] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem("vjc_leads_columns"));
      return Array.isArray(v) ? v : DEFAULT_LIST_COLS;
    } catch { return DEFAULT_LIST_COLS; }
  });
  const toggleListCol = (key) => setListCols((cur) => {
    const next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
    try { localStorage.setItem("vjc_leads_columns", JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  });
  const resetListCols = () => {
    setListCols(DEFAULT_LIST_COLS);
    try { localStorage.removeItem("vjc_leads_columns"); } catch { /* ignore */ }
  };
  const [inMeeting, setInMeeting] = useState(false); // NEW — drives the "In meeting" banner
  const [assignOpen, setAssignOpen] = useState(false);  const [selectedIds, setSelectedIds] = useState([]);
  const [leadFilters, setLeadFilters] = useState({
    dateMode: "all",
    dateField: "created",
    startDate: "",
    endDate: "",
    month: new Date().toISOString().slice(0, 7),
    statuses: [],
    employees: [],
    serviceCategory: "",
    followup: "",
    followupDate: "",
    branch: "",
    source: "",
    department: "",
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [excelDialogOpen, setExcelDialogOpen] = useState(false);
  const [search, setSearch] = useState(""); // Name / Email / Mobile search — client-side filter
  const [followupOpen, setFollowupOpen] = useState(false);   // NEW
  const [followupLead, setFollowupLead] = useState(null);    // NEW
  const [calendarOpen, setCalendarOpen] = useState(false);   // NEW
    const [notesOpen, setNotesOpen] = useState(false);
    //   const [notesOpen, setNotesOpen] = useState(false);
  const [notesLead, setNotesLead] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!isChairman) return;
    const loadPendingCount = () => {
      fetch(`${API}/leads/pending-assignment`, { headers: authHeader() })
        .then((res) => res.json())
        .then((data) => { if (data.success) setPendingCount((data.leads || []).length); })
        .catch(() => {});
    };
    loadPendingCount();
    const interval = setInterval(loadPendingCount, 30000);
    return () => clearInterval(interval);
  }, [isChairman]);

  useEffect(() => {
    const openWalkIn = () => {
      localStorage.removeItem("vjc_open_leads_tab");
      setTab(6);
    };
    window.addEventListener("vjc-open-walkin", openWalkIn);
    return () => window.removeEventListener("vjc-open-walkin", openWalkIn);
  }, []);

  useEffect(() => {
    fetch(`${API}/auth/employees`, { headers: authHeader() })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setExportEmployees(data.employees || []);
      })
      .catch(() => {});
  }, []);

  const exportEmployeeOptions = exportEmployees.length
    ? exportEmployees
    : [...new Map(leads.filter(lead => lead.assigned_to != null).map(lead => [
        String(lead.assigned_to),
        { id: lead.assigned_to, name: lead.assigned_to_name || `Employee ${lead.assigned_to}` }
      ])).values()];

  const buildLeadFilterParams = useCallback((includeSearch = false) => {
    const params = new URLSearchParams();
    if (leadFilters.dateMode === "range" && leadFilters.startDate && leadFilters.endDate) {
      params.set("dateFrom", leadFilters.startDate);
      params.set("dateTo", leadFilters.endDate);
      params.set("dateField", leadFilters.dateField || "created");
    } else if (leadFilters.dateMode === "month" && leadFilters.month) {
      params.set("month", leadFilters.month);
      params.set("dateField", leadFilters.dateField || "created");
    }
    leadFilters.statuses.forEach((status) => params.append("statuses", status));
    leadFilters.employees.forEach((employeeId) => params.append("employees", employeeId));
    if (leadFilters.serviceCategory) params.set("serviceCategory", leadFilters.serviceCategory);
    if (leadFilters.followup && (leadFilters.followup !== "date" || leadFilters.followupDate)) {
      params.set("followup", leadFilters.followup);
    }
    if (leadFilters.followupDate) {
      params.set("followupDate", leadFilters.followupDate);
    }
    if (leadFilters.branch) params.set("branch", leadFilters.branch);
    if (leadFilters.source) params.set("source", leadFilters.source);
    if (leadFilters.department) params.set("department", leadFilters.department);
    if ((includeSearch || search.trim()) && search.trim()) params.set("keyword", search.trim());
    return params;
  }, [leadFilters, search]);

  const fetchLeads = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const params = buildLeadFilterParams();
      params.set("excludeDead", "true");
      params.set("page", String(page));
      params.set("limit", String(rowsPerPage));
      const res = await fetch(`${API}/leads?${params}`, { headers: authHeader() });
      const data = await res.json();
      if (data.success) {
        setLeads(data.leads || []);
        setTotalLeadCount(data.total || 0);
      }
      else setError(data.message || "Failed to load leads");
    } catch {
      setError("Unable to connect to backend server!");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [buildLeadFilterParams, page, rowsPerPage]);

  // Counts shown on the quick-filter chips — same filters the chips apply.
  const fetchChipCounts = useCallback(async () => {
    try {
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      const countFor = (qs) => fetch(`${API}/leads?${qs}`, { headers: authHeader() }).then((r) => r.json());
      const [a, b] = await Promise.all([
        countFor(new URLSearchParams({ followup: "without", dateFrom: weekAgo, dateTo: today, dateField: "created", excludeDead: "true", page: "0", limit: "1" })),
        countFor(new URLSearchParams({ followup: "pending", followupDate: today, excludeDead: "true", page: "0", limit: "1" })),
      ]);
      setChipCounts({ without: a.total ?? null, pending: b.total ?? null });
    } catch { /* counts are best-effort */ }
  }, []);
  useEffect(() => {
    fetchChipCounts();
    const t = setInterval(fetchChipCounts, 60000);
    return () => clearInterval(t);
  }, [fetchChipCounts]);

  useEffect(() => { setPage(0); }, [leadFilters, search]);
  useEffect(() => {
    fetchLeads();
    if (tab !== 1) return undefined;

    const refreshVisibleLeads = () => {
      if (document.visibilityState === "visible") fetchLeads(false);
    };
    const interval = setInterval(refreshVisibleLeads, 20000);
    window.addEventListener("focus", refreshVisibleLeads);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshVisibleLeads);
    };
  }, [fetchLeads, tab]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const pageIds = filteredLeads.map((lead) => lead.id);
    setSelectedIds((previous) =>
      pageIds.every((id) => previous.includes(id))
        ? previous.filter((id) => !pageIds.includes(id))
        : [...new Set([...previous, ...pageIds])]
    );
  };

  // Opens the full profile-history page in a NEW TAB, same layout as
  // screenshot 4. This points to a route "/lead-history/:id" — you need to
  // add that route in your router (App.jsx / wherever your <Routes> live)
  // pointing to the new LeadProfileHistory component given separately below.
  const openHistory = (lead) => {
    window.open(leadHistoryUrl(lead.id), "_blank");
  };

  const handleStatusChange = async (leadId, newStatus) => {
    // optimistic update
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l)));
    try {
      await fetch(`${API}/leads/${leadId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch {
      alert("❌ Failed to update status");
      fetchLeads();
    }
  };

  // Follow-up activity: what staff RECORDED on the chosen day(s), with the text, not entries merely scheduled for that day
  const downloadFollowupActivity = async () => {
    const hasDay = Boolean(leadFilters.followupDate);
    const hasRange = leadFilters.dateMode === "range" && leadFilters.startDate && leadFilters.endDate;
    let dateFrom;
    let dateTo;
    if (hasDay) {
      dateFrom = dateTo = leadFilters.followupDate;
    } else if (hasRange) {
      dateFrom = leadFilters.startDate;
      dateTo = leadFilters.endDate;
    } else if (leadFilters.month) {
      const [y, m] = leadFilters.month.split("-").map(Number);
      dateFrom = `${leadFilters.month}-01`;
      dateTo = `${leadFilters.month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
    } else {
      alert("Choose a follow-up date or a date range to download follow-up activity.");
      return;
    }
    setDownloading(true);
    try {
      const params = new URLSearchParams({ dateFrom, dateTo });
      leadFilters.employees.forEach((employeeId) => params.append("employees", employeeId));
      const response = await fetch(`${API}/leads/followup-activity?${params}`, { headers: authHeader() });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Failed to fetch follow-up activity");
      const rows = data.rows || [];
      if (!rows.length) {
        alert("No follow-up was recorded for these dates.");
        return;
      }
      const { default: ExcelJS } = await import("exceljs");
      const headers = [
        "Recorded on", "Recorded by", "Lead", "Mobile", "Service", "Type",
        "Follow-up text", "Scheduled for", "Status", "Completion remark",
      ];
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Follow-up activity", { views: [{ state: "frozen", ySplit: 1 }] });
      worksheet.addRow(headers);
      rows.forEach((r) => {
        worksheet.addRow([
          r.recorded_at ? new Date(r.recorded_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "",
          r.recorded_by || "",
          r.lead_name || "",
          r.contact_number || "",
          r.service_type || "",
          r.entry_type || "",
          r.remark || "",
          [r.scheduled_date, r.scheduled_time].filter(Boolean).join(" "),
          r.status || "",
          r.completion_remark || "",
        ]);
      });
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true };
      headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8EEF7" } };
      worksheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
      worksheet.columns = [
        { width: 20 }, { width: 22 }, { width: 24 }, { width: 16 }, { width: 22 }, { width: 16 },
        { width: 60 }, { width: 18 }, { width: 12 }, { width: 36 },
      ];
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = dateFrom === dateTo ? `followup-activity_${dateFrom}.xlsx` : `followup-activity_${dateFrom}_to_${dateTo}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (err) {
      console.error("Follow-up activity download error:", err);
      alert(err.message || "Failed to download follow-up activity.");
    } finally {
      setDownloading(false);
    }
  };

  const downloadLeadsExcel = async () => {
    if (leadFilters.followup === "date" && leadFilters.followupDate) {
      return downloadFollowupActivity();
    }

    setDownloading(true);
    try {
      const params = buildLeadFilterParams(true);
      params.set("includeHistory", "true");
      const response = await fetch(`${API}/leads?${params}`, { headers: authHeader() });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to fetch leads for Excel export");
      }
      const exportLeads = data.leads || [];
      if (!exportLeads.length) {
        alert("There are no leads matching the current filters.");
        return;
      }
      const { default: ExcelJS } = await import('exceljs');
      const headers = [
        'id', 'lead_name', 'contact_number', 'alternate_contact_number', 'email',
        'gender', 'source', 'education_qualification', 'work_experience',
        'work_description', 'interested_countries', 'service_type', 'status',
        'branch', 'created_at', 'updated_at', 'assigned_at',
        'last_remark', 'latest_feedback', 'followup_history',
        'scheduled_followup_history',
        'created_by_name',
        'assigned_by_name', 'assigned_to_name'
      ];
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Leads', { views: [{ state: 'frozen', ySplit: 1 }] });
      worksheet.addRow(headers);
      exportLeads.forEach((lead) => {
        const row = worksheet.addRow(headers.map((header) => {
          const value = header === 'updated_at'
            ? lead.latest_activity_at || lead.updated_at
            : lead[header];
          if (value === null || value === undefined) return '';
          if (['created_at', 'updated_at', 'assigned_at'].includes(header)) return formatExportDateTime(value);
          return typeof value === 'object' ? JSON.stringify(value) : String(value);
        }));
        ['followup_history', 'scheduled_followup_history'].forEach((header) => {
          row.getCell(headers.indexOf(header) + 1).alignment = { vertical: 'top', wrapText: true };
        });
      });
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EEF7' } };
      headerRow.alignment = { vertical: 'middle' };
      worksheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
      worksheet.columns = headers.map((header) => ({
        header,
        key: header,
        width: ['followup_history', 'scheduled_followup_history'].includes(header)
          ? 50
          : Math.min(Math.max(header.length + 2, 14), 30),
      }));
      const workbookBuffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([workbookBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

      const filename = leadFilters.dateMode === "month"
        ? `leads_${leadFilters.month}.xlsx`
        : leadFilters.dateMode === "range" && leadFilters.startDate && leadFilters.endDate
          ? `leads_${leadFilters.startDate}_to_${leadFilters.endDate}.xlsx`
          : "leads.xlsx";

      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      setExcelDialogOpen(false);

    } catch (err) {
      console.error('Download Error:', err);
      alert(err.message || 'Failed to create the Excel file.');
    } finally {
      setDownloading(false);
    }
  };

  // Client-side search — filters by Name / Email / Mobile, matches the "Search Customers" bar style
    const filteredLeads = leads.filter((l) => {
    if (l.status === "Dead") return false;   // NEW — Dead leads live in the Dead Enquiry tab
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      l.lead_name?.toLowerCase().includes(q) ||
      l.email?.toLowerCase().includes(q) ||
      l.contact_number?.toLowerCase().includes(q)
    );
  });
  const visibleLeads = filteredLeads;
  const visibleCols = LIST_COLUMNS.filter((c) => c.required || listCols.includes(c.key));
  const cellFor = (key, lead) => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const due = lead.next_followup_date ? String(lead.next_followup_date).slice(0, 10) : "";
    const fmtD = (v) => new Date(v).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" });
    switch (key) {
      case "customer": return (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <IconButton
            size="small"
            title="Followup / Appointment"
            onClick={(e) => { e.stopPropagation(); setFollowupLead(lead); setFollowupOpen(true); }}
            sx={{ bgcolor: "#28a745", color: "#fff", borderRadius: 1, "&:hover": { bgcolor: "#1e7e34" }, width: 28, height: 28 }}
          >
            <ShareIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <Box sx={{ fontWeight: 600, color: "#174A85" }}>{lead.lead_name}</Box>
        </Box>
      );
      case "mobile": return lead.contact_number || "—";
      case "email": return lead.email || "—";
      case "country": return (lead.interested_countries || []).join(", ") || "—";
      case "service": return lead.service_type || "—";
      case "source": return lead.source || "—";
      case "owner": return lead.assigned_to_name || "Not assigned";
      case "assigned_by": return lead.assigned_by_name || "—";
      case "branch": return lead.branch || "—";
      case "status": return (
        <StatusSelect value={lead.status || ""} onChange={(e) => handleStatusChange(lead.id, e.target.value)} />
      );
      case "followup": return (
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          <span>{due ? fmtD(due) : "—"}</span>
          {due && due < today && <Chip size="small" label="! Overdue" sx={{ bgcolor: "#FDE8E7", color: "#9A1F18", fontWeight: 600 }} />}
        </Stack>
      );
      case "feedback": return (
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1, maxWidth: 320 }}>
          <Typography sx={{ flex: 1, minWidth: 0, whiteSpace: "normal", overflowWrap: "anywhere" }}>
            {displayLatestFeedback(lead.latest_feedback) || "—"}
          </Typography>
          {lead.latest_feedback && (
            <IconButton
              size="small"
              title="View lead feedback and history"
              onClick={(e) => { e.stopPropagation(); setDrawerLead(lead); }}
              sx={{ flexShrink: 0 }}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      );
      case "sla": return <SlaCountdown deadline={lead.sla_deadline} status={lead.status} />;
      case "created": return lead.created_at ? fmtD(lead.created_at) : "—";
      case "updated": {
        const updatedAt = lead.latest_activity_at || lead.updated_at;
        return updatedAt ? fmtD(updatedAt) : "—";
      }
      default: return "—";
    }
  };

  return (
    <Box sx={{ width: "100%", minWidth: 0, pb: 3 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", md: "center" }, gap: 2, flexWrap: "wrap", mb: 2.5 }}>
        <Box>
          <Typography variant="h4" fontWeight={750} sx={{ color: "#172b4d", letterSpacing: "-0.03em", fontSize: { xs: 26, md: 30 } }}>Lead Management</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Manage enquiries, assignments and customer follow-ups</Typography>
        </Box>
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" alignItems="center">
          {!isChairman && <ClientMeetingToggle onModeChange={setInMeeting} />}
          <Button
            variant="contained"
            size="small"
            startIcon={<EventIcon fontSize="small" />}
            onClick={() => setCalendarOpen(true)}
            sx={{ minHeight: 38, px: 1.75, textTransform: "none", fontWeight: 600, color: "#fff", bgcolor: "#0f9b8e", boxShadow: "none", "&:hover": { bgcolor: "#0c7d72", boxShadow: "none" } }}
          >
            Calendar
          </Button>
          <Button
            variant="contained"
            size="small"
            onClick={() => setTab(0)}
            sx={{ minHeight: 44, px: 2, textTransform: "none", fontWeight: 600, bgcolor: "#0B6E66", boxShadow: "none", "&:hover": { bgcolor: "#095a54", boxShadow: "none" } }}
          >
            + New Lead
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={<DownloadIcon fontSize="small" />}
            onClick={() => setExcelDialogOpen(true)}
            disabled={downloading}
            sx={{ minHeight: 38, px: 1.75, textTransform: "none", fontWeight: 600, bgcolor: "#f5820c", boxShadow: "none", "&:hover": { bgcolor: "#e67300", boxShadow: "none" } }}
          >
            {downloading ? "Preparing Excel..." : "Download Excel"}
          </Button>
          <ReminderBell />
          {isChairman && <ChairmanAssignmentFeed />}
        </Stack>
      </Box>

      <AssignmentDesktopNotifier />
      <Paper elevation={0} sx={{ mb: 2.5, border: "1px solid #e2e8f0", borderRadius: 2, overflow: "hidden", bgcolor: "#fff" }}>
        <Box sx={{ px: { xs: 1, md: 1.5 }, borderBottom: "1px solid #e8edf3", bgcolor: "#fbfcfe", overflowX: "auto" }}>
          <Tabs
          value={tab === 5 ? 1 : tab === 3 ? false : [4, 1, 8, 6, 7].includes(tab) ? tab : false}
          onChange={(_, v) => setTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{ minHeight: 50, "& .MuiTab-root": { minHeight: 50, px: 2, textTransform: "none", fontSize: 13, fontWeight: 600, color: "#64748b" }, "& .Mui-selected": { color: "#0f766e" }, "& .MuiTabs-indicator": { height: 3, borderRadius: "3px 3px 0 0", bgcolor: "#0f9b8e" } }}
          >
          {isChairman && <Tab label="Overview" value={4} />}
          <Tab label="All Leads" value={1} />
          <Tab label="Walk-ins" value={8} />
          {isChairman && <Tab label="Lead Control" value={6} />}
          {isChairman && <Tab label="Admin Settings" value={10} />}
          {isChairman && <Tab label="Technical Admin" value={11} />}
          {!isChairman && <Tab label="My Leads" value={7} />}
          </Tabs>
        </Box>
      </Paper>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {inMeeting && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Client Meeting Mode is ON — you are skipped in lead assignment. Turn it OFF after the meeting to start receiving leads again.
        </Alert>
      )}
      {(tab === 1 || tab === 5) && (
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          <Chip clickable label="Active" onClick={() => setTab(1)} sx={{ height: 36, fontWeight: 600, bgcolor: tab === 1 ? "#174A85" : "#fff", color: tab === 1 ? "#fff" : "#17263A", border: "1px solid #BCC9D6" }} />
          <Chip clickable label="Dead" onClick={() => setTab(5)} sx={{ height: 36, fontWeight: 600, bgcolor: tab === 5 ? "#174A85" : "#fff", color: tab === 5 ? "#fff" : "#17263A", border: "1px solid #BCC9D6" }} />
          {tab === 1 && (
            <>
              <Chip
                clickable
                label={`No follow-up (7d)${chipCounts.without != null ? ` (${chipCounts.without})` : ""}`}
                onClick={() => {
                  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
                  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
                  setLeadFilters((f) => f.followup === "without"
                    ? { ...f, followup: "", followupDate: "" }
                    : { ...f, followup: "without", followupDate: "", dateMode: "range", dateField: "created", startDate: weekAgo, endDate: today });
                }}
                sx={{ height: 36, fontWeight: 600, bgcolor: leadFilters.followup === "without" ? "#B3261E" : "#fff", color: leadFilters.followup === "without" ? "#fff" : "#9A1F18", border: "1px solid #BCC9D6" }}
              />
              <Chip
                clickable
                label={`Follow-up pending today${chipCounts.pending != null ? ` (${chipCounts.pending})` : ""}`}
                onClick={() => {
                  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
                  setLeadFilters((f) => ({
                    ...f,
                    followup: f.followup === "pending" && f.followupDate === today ? "" : "pending",
                    followupDate: f.followup === "pending" && f.followupDate === today ? "" : today,
                  }));
                }}
                sx={{ height: 36, fontWeight: 600, bgcolor: leadFilters.followup === "pending" ? "#9A3412" : "#fff", color: leadFilters.followup === "pending" ? "#fff" : "#9A3412", border: "1px solid #BCC9D6" }}
              />
            </>
          )}
          {isChairman && (
            <Chip
              clickable
              label={pendingCount > 0 ? `Pending (${pendingCount})` : "Pending"}
              onClick={() => setTab(3)}
              sx={{
                height: 36, fontWeight: 600,
                bgcolor: pendingCount > 0 ? "#FFF0D9" : "#fff",
                color: pendingCount > 0 ? "#7A4000" : "#17263A",
                border: pendingCount > 0 ? "1px solid #E8B04B" : "1px solid #BCC9D6",
              }}
            />
          )}
        </Stack>
      )}
      {(tab === 6 || tab === 3 || tab === 9) && isChairman && (
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          <Chip clickable label="Lead Control" onClick={() => setTab(6)} sx={{ height: 36, fontWeight: 600, bgcolor: tab === 6 ? "#174A85" : "#fff", color: tab === 6 ? "#fff" : "#17263A", border: "1px solid #BCC9D6" }} />
          <Chip clickable label={pendingCount > 0 ? `Pending Assignment (${pendingCount})` : "Pending Assignment"} onClick={() => setTab(3)} sx={{ height: 36, fontWeight: 600, bgcolor: tab === 3 ? "#174A85" : "#fff", color: tab === 3 ? "#fff" : "#17263A", border: "1px solid #BCC9D6" }} />
          <Chip clickable label="Legacy Import" onClick={() => setTab(9)} sx={{ height: 36, fontWeight: 600, bgcolor: tab === 9 ? "#174A85" : "#fff", color: tab === 9 ? "#fff" : "#17263A", border: "1px solid #BCC9D6" }} />
        </Stack>
      )}
      {/* ── Tab 0: New Lead (opened from the "+ New Lead" button) ── */}

      {tab === 0 && (
        <AddEnquiryForm
          isChairman={isChairman}
          onSaved={() => {
            fetchLeads();   // refresh the list so the new lead is already there
            setTab(1);      // jump straight to "View Enquiry" to show it
          }}
        />
      )}

            {/* ── Tab 2: Departments (chairman only) ── */}
      {tab === 2 && isChairman && <DepartmentsTab />}

           {/* ── Tab 3: Pending Assignment (chairman only) ── */}
      {tab === 3 && isChairman && <PendingAssignmentTab />}

      {/* ── Tab 4: Team Monitor (chairman / mis-executive only) ── */}
      {tab === 4 && isChairman && <Overview onGoAll={() => setTab(1)} onGoControl={() => setTab(6)} onGoPending={() => setTab(3)} />}
      {/* NEW — Tab 5: Dead Enquiry (chairman + employee) */}
      {tab === 5 && (
        <DeadEnquiryTab
          filters={leadFilters}
          setFilters={setLeadFilters}
          search={search}
          setSearch={setSearch}
          filtersOpen={filtersOpen}
          setFiltersOpen={setFiltersOpen}
        />
      )}

      {tab === 6 && isChairman && <RecyclingQueueTab daily canAct={currentUser.role === "chairman"} />}
      {tab === 7 && <ContactAttemptTab />}
      {tab === 8 && <WalkInDesk onSaved={fetchLeads} />}
      {tab === 9 && isChairman && <RecyclingLegacy />}
      {tab === 10 && isChairman && <AdminSettings mode="settings" />}
      {tab === 11 && isChairman && <AdminSettings mode="technical" />}

      {/* ── Tab 1: View Enquiry ── */}
      {tab === 1 && (
      <>
      <Box sx={{
        display: "flex",
        gap: 1.5,
        mb: 2,
        px: { xs: 1.5, md: 2 },
        py: 1.5,
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        bgcolor: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 2,
      }}>
        <Box sx={{ display: "flex", gap: 1.25, flex: "1 1 auto", flexWrap: "wrap", alignItems: "center" }}>
        <TextField
          size="small"
          placeholder="Search Name / Email / Mobile"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: { xs: "100%", sm: 300 }, maxWidth: "100%", bgcolor: "#fff" }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
          }}
        />

        <Button
          variant="outlined"
          size="small"
          startIcon={<FilterListIcon />}
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((open) => !open)}
          sx={{
            minHeight: 40,
            px: 1.75,
            textTransform: "none",
            borderColor: filtersOpen ? "#0f9b8e" : "#cbd5e1",
            color: filtersOpen ? "#087f75" : "#334155",
            bgcolor: filtersOpen ? "#effaf8" : "#fff",
          }}
        >
          {filtersOpen ? "Hide filters" : "Filters"}
        </Button>

        {isChairman && (
          <Button
            variant="outlined"
            size="small"
            disabled={selectedIds.length === 0}
            onClick={() => setAssignOpen(true)}
            sx={{
              minHeight: 40,
              px: 2,
              textTransform: "none",
              fontWeight: 600,
              borderColor: selectedIds.length ? "#0f9b8e" : "#d5dbe5",
              color: selectedIds.length ? "#fff" : "#94a3b8",
              bgcolor: selectedIds.length ? "#0f9b8e" : "#f8fafc",
              "&:hover": { bgcolor: selectedIds.length ? "#0c7d72" : "#f8fafc", borderColor: selectedIds.length ? "#0c7d72" : "#d5dbe5" },
            }}
          >
            Assign Enquiry {selectedIds.length > 0 && `(${selectedIds.length})`}
          </Button>
        )}

        <Button
          variant="outlined"
          size="small"
          aria-haspopup="true"
          onClick={(e) => setColsAnchor(e.currentTarget)}
          sx={{ minHeight: 40, px: 1.75, textTransform: "none", borderColor: "#cbd5e1", color: "#334155", bgcolor: "#fff" }}
        >
          Columns ({visibleCols.length})
        </Button>
        <Popover
          open={!!colsAnchor}
          anchorEl={colsAnchor}
          onClose={() => setColsAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        >
          <Box sx={{ p: 2, display: "flex", flexDirection: "column", minWidth: 220 }}>
            <Typography fontWeight={700} sx={{ mb: 0.5 }}>Show columns</Typography>
            {LIST_COLUMNS.filter((c) => !c.required).map((c) => (
              <FormControlLabel
                key={c.key}
                control={<Checkbox size="small" checked={listCols.includes(c.key)} onChange={() => toggleListCol(c.key)} />}
                label={c.label}
              />
            ))}
            <Button size="small" onClick={resetListCols} sx={{ mt: 1, textTransform: "none", alignSelf: "flex-start" }}>Reset to default</Button>
          </Box>
        </Popover>
        </Box>

        {!loading && (
          <TablePagination
            component="div"
            count={totalLeadCount}
            page={page}
            onPageChange={(_, nextPage) => setPage(nextPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(event) => {
              setRowsPerPage(Number(event.target.value));
              setPage(0);
            }}
            rowsPerPageOptions={[25, 50, 100]}
            sx={{
              ml: "auto",
              width: { xs: "100%", lg: "auto" },
              border: 0,
              flex: "0 0 auto",
              "& .MuiTablePagination-toolbar": { minHeight: 40, p: 0, justifyContent: { xs: "space-between", lg: "flex-end" } },
              "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": { color: "#64748b", fontSize: 12, m: 0 },
              "& .MuiTablePagination-actions": { ml: 0.5 },
            }}
          />
        )}
      </Box>

      {filtersOpen && (
        <Box sx={{ mb: 2, p: { xs: 2, md: 2.5 }, border: "1px solid #e2e8f0", borderRadius: 2, bgcolor: "#fff", boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)" }}>
          <LeadFiltersForm
            filters={leadFilters}
            onChange={setLeadFilters}
            employeeOptions={exportEmployeeOptions}
            isChairman={isChairman}
            showClear
            includeDead
          />
        </Box>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 2, border: "1px solid #DCE4EC", overflowX: "auto", bgcolor: "transparent", "& .MuiPaper-root": { bgcolor: "transparent !important" } }}>
          <Table size="small" sx={{
            "& .MuiTableCell-root": { borderBottom: "1px solid #E3EAF1", py: 1.25, px: 1.5, fontSize: 13.5, verticalAlign: "middle", bgcolor: "transparent !important" },
            "& .MuiTableHead-root .MuiTableCell-root": { bgcolor: "#EDF2F7 !important", color: "#4F5F73", fontWeight: 700, fontSize: 12, whiteSpace: "nowrap" },
            "& .MuiTableBody-root .MuiTableRow-root": { transition: "none" },
            "& .MuiTableBody-root .MuiTableRow-root:hover": { bgcolor: "transparent !important" },
            "& .MuiTableBody-root .MuiTableRow-root:hover .MuiTableCell-root": { bgcolor: "transparent !important" },
          }}>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={filteredLeads.length > 0 && filteredLeads.every((lead) => selectedIds.includes(lead.id))}
                    onChange={toggleSelectAll}
                    inputProps={{ "aria-label": "Select all leads" }}
                  />
                </TableCell>
                {visibleCols.map((c) => <TableCell key={c.key}>{c.label}</TableCell>)}
                <TableCell align="right">Edit</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredLeads.length === 0 && (
                <TableRow>
                  <TableCell colSpan={visibleCols.length + 2} align="center" sx={{ py: 4, color: "text.secondary" }}>
                    No enquiries found. Click "+ New Lead" to create one.
                  </TableCell>
                </TableRow>
              )}
              {visibleLeads.map((lead) => (
                <TableRow
                  key={lead.id}
                  onClick={() => setDrawerLead(lead)}
                  sx={{
                    cursor: "pointer",
                    bgcolor: `${statusRowColor(lead.status)} !important`,
                  }}
                >
                  <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()} sx={{ bgcolor: "transparent !important" }}>
                    <Checkbox
                      checked={selectedIds.includes(lead.id)}
                      onChange={() => toggleSelect(lead.id)}
                      inputProps={{ "aria-label": `Select ${lead.lead_name}` }}
                    />
                  </TableCell>
                  {visibleCols.map((c) => (
                    <TableCell key={c.key} onClick={c.key === "status" ? (e) => e.stopPropagation() : undefined} sx={{ bgcolor: "transparent !important" }}>
                      {cellFor(c.key, lead)}
                    </TableCell>
                  ))}
                  <TableCell align="right" sx={{ bgcolor: "transparent !important" }}>
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      {isChairman && (
                        <Button
                          size="small" variant="outlined"
                          onClick={(e) => { e.stopPropagation(); setEditLead(lead); }}
                          sx={{ textTransform: "none", minHeight: 36, borderColor: "#BCC9D6", color: "#174A85" }}
                        >
                          Edit
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {!loading && (
        <TablePagination
          component="div"
          count={totalLeadCount}
          page={page}
          onPageChange={(_, nextPage) => setPage(nextPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(Number(event.target.value));
            setPage(0);
          }}
          rowsPerPageOptions={[25, 50, 100]}
          sx={{ mt: 1.25, border: "1px solid #e2e8f0", borderRadius: 2, bgcolor: "#fff", "& .MuiTablePagination-toolbar": { minHeight: 48, px: 1.5 }, "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": { color: "#64748b", fontSize: 13 } }}
        />
      )}
      </>
      )}

      <EditLeadDialog lead={editLead} onClose={() => setEditLead(null)} onSaved={() => { setEditLead(null); fetchLeads(); }} />

      <LeadDrawer
        lead={drawerLead}
        onClose={() => setDrawerLead(null)}
        onFollowup={(l) => { setFollowupLead(l); setFollowupOpen(true); }}
        onNotes={(l) => { setNotesLead(l); setNotesOpen(true); }}
        onChanged={fetchLeads}
      />

      <AssignEnquiryDialog
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        selectedIds={selectedIds}
        onAssigned={() => { setSelectedIds([]); fetchLeads(); }}
      />

           <NotesDialog
        open={notesOpen}
        onClose={() => setNotesOpen(false)}
        lead={notesLead}
        onSaved={fetchLeads}
      />

      {/* NEW — Followup popup + Calendar */}
      <FollowupDialog
        open={followupOpen}
        onClose={() => setFollowupOpen(false)}
        lead={followupLead}
        onChanged={fetchLeads}
      />
      <FollowupCalendarDialog
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
      />

      <Dialog open={excelDialogOpen} onClose={() => setExcelDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Download Leads Excel</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Combine any filters. Leave a field unselected to include all matching leads.
          </Typography>
          <LeadFiltersForm
            filters={leadFilters}
            onChange={setLeadFilters}
            employeeOptions={exportEmployeeOptions}
            isChairman={isChairman}
            search={search}
            onSearchChange={setSearch}
            showClear
            showSearch
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setExcelDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={downloadLeadsExcel}
            disabled={downloading}
            startIcon={<DownloadIcon />}
            sx={{ bgcolor: "#F5820C", "&:hover": { bgcolor: "#e67300" } }}
          >
            {downloading ? "Preparing Excel..." : "Download Excel"}
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  );
}

export default LeadManagement;
// ── Edit Lead dialog — basic contact details ──────────────────────────────
function EditLeadDialog({ lead, onClose, onSaved }) {
  const [form, setForm] = useState({ lead_name: "", contact_number: "", alternate_contact_number: "", email: "", gender: "", source: "", interested_countries: [] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!lead) return;
    setForm({
      lead_name: lead.lead_name || "",
      contact_number: lead.contact_number || "",
      alternate_contact_number: lead.alternate_contact_number || "",
      email: lead.email || "",
      gender: lead.gender || "",
      source: lead.source || "",
      interested_countries: Array.isArray(lead.interested_countries) ? lead.interested_countries : [],
    });
    setError("");
  }, [lead]);

  if (!lead) return null;
  const set = (f) => (e) => setForm((c) => ({ ...c, [f]: e.target.value }));
  const ic = Array.isArray(form.interested_countries) ? form.interested_countries[0] || "" : "";

  const save = async () => {
    setSaving(true); setError("");
    try {
      const res = await fetch(`${API}/leads/${lead.id}/details`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ ...form, interested_countries: ic ? [ic] : [] }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to update lead");
      onSaved();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={Boolean(lead)} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>Edit Lead</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth size="small" label="Lead Name *" value={form.lead_name} onChange={set("lead_name")} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth size="small" label="Contact Number" value={form.contact_number} onChange={set("contact_number")} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth size="small" label="Alternate Contact" value={form.alternate_contact_number} onChange={set("alternate_contact_number")} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField fullWidth size="small" label="Email" value={form.email} onChange={set("email")} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField select fullWidth size="small" label="Gender" value={form.gender} onChange={set("gender")} SelectProps={{ displayEmpty: true }}>
              <MenuItem value=""><em>Select</em></MenuItem>
              <MenuItem value="Male">Male</MenuItem>
              <MenuItem value="Female">Female</MenuItem>
              <MenuItem value="Other">Other</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField select fullWidth size="small" label="Source" value={form.source} onChange={set("source")} SelectProps={{ displayEmpty: true }}>
              <MenuItem value=""><em>Select</em></MenuItem>
              {SOURCES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12}>
            <TextField select fullWidth size="small" label="Interested Country" value={ic} onChange={(e) => setForm((c) => ({ ...c, interested_countries: e.target.value ? [e.target.value] : [] }))} SelectProps={{ displayEmpty: true }}>
              <MenuItem value=""><em>Select Country</em></MenuItem>
              {COUNTRIES.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
            </TextField>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save} disabled={saving || !form.lead_name.trim()}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
