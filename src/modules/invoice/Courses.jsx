import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Box, Typography, TextField, Button, Chip, Pagination, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Checkbox, Skeleton,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import PaymentsIcon from "@mui/icons-material/Payments";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import DescriptionIcon from "@mui/icons-material/Description";
import SchoolIcon from "@mui/icons-material/School";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import EditIcon from "@mui/icons-material/Edit";
import { UI } from "../crm/ui.jsx";

const API = axios.create({
  baseURL:
    import.meta.env.VITE_INVOICE_API_URL ||
    import.meta.env.VITE_API_URL ||
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "http://localhost:5000/api"
      : "https://invoice.vjcoverseas.com/api"),
});
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("vjc_invoice_auth");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const LEVELS = ["Bachelor","ESL Program","Foundation","Master","PG Diploma","PhD","Short Term Programs","Twinning Programmes (PG)","UG Diploma","UG+PG (Accelerated) Degree"];
const DURATIONS = [["0-12","0 - 12 Months"],["12-24","12 - 24 Months"],["24-36","24 - 36 Months"],["36-48","36 - 48 Months"],["48+","Above 48 Months"]];
const FEE_RANGES = [["0-1000","0 to 1,000"],["1001-5000","1,001 to 5,000"],["5001-10000","5,001 to 10,000"],["10001-20000","10,001 to 20,000"],["20001-35000","20,001 to 35,000"],["35001+","35,001 +"]];
const TESTS = [
  ["ielts", "IELTS"], ["toefl", "TOEFL"], ["pte", "PTE"], ["duolingo", "Duolingo"], ["gpa", "GPA"],
];
const SORTS = [
  ["fee_asc", "Tuition Fee (Low to High)"],
  ["fee_desc", "Tuition Fee (High to Low)"],
  ["appfee_asc", "Application Fee (Low to High)"],
  ["appfee_desc", "Application Fee (High to Low)"],
  ["name", "Course Name (A–Z)"],
  ["newest", "Recently Imported"],
];
const PAGE_SIZE = 24;
const MAX_COMPARE = 5;

const dash = (v) => (v === null || v === undefined || v === "" || v === "NULL" ? "—" : v);
const feeNum = (v) => {
  if (v === null || v === undefined || v === "" || v === "NULL" || v === "Waiver" || v === "ASAP") return null;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
};
const feeText = (v) => {
  const n = feeNum(v);
  return n === null ? dash(v) : n.toLocaleString("en-IN");
};

const LEVEL_COLORS = {
  Bachelor: ["#E3EEFB", UI.blue],
  Master: ["#E2F4F0", UI.teal],
  PhD: ["#F3E8FD", "#6B21A8"],
  "PG Diploma": ["#FFF0D9", "#7A4000"],
  "UG Diploma": ["#FFF0D9", "#7A4000"],
  "ESL Program": ["#E8F6EC", "#1E7B34"],
  "Foundation": ["#FDECEC", "#B3261E"],
};
const levelColors = (l) => LEVEL_COLORS[l] || ["#EDF0F4", "#3D4A5C"];

const toggle = (set, key) => {
  const next = new Set(set);
  next.has(key) ? next.delete(key) : next.add(key);
  return next;
};
const joinSet = (s) => [...s].join(",");

function FilterGroup({ title, children }) {
  return (
    <Box sx={{ mb: 2.5, pb: 2, borderBottom: "1px solid #EDF1F7" }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#0F1B2D", mb: 1 }}>{title}</Typography>
      {children}
    </Box>
  );
}

function ChipRow({ items, active, onToggle, activeBg, activeFg = "#fff" }) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
      {items.map(([key, label]) => (
        <Chip key={key} size="small" label={label} clickable
          onClick={() => onToggle(key)}
          sx={{
            fontWeight: 600, fontSize: 11.5, height: 26,
            bgcolor: active.has(key) ? activeBg : "#F1F4F9",
            color: active.has(key) ? activeFg : "#3D4A5C",
            "&:hover": { bgcolor: active.has(key) ? activeBg : "#E4EAF3" },
          }} />
      ))}
    </Box>
  );
}

export default function Courses() {
  const navigate = useNavigate();
  const portalBase = window.location.pathname.startsWith("/manager") ? "/manager"
    : window.location.pathname.startsWith("/sub-admin") ? "/sub-admin" : "/admin";
  const [q, setQ] = useState({ country: "", university: "", course: "", entry: "" });
  const [draftQ, setDraftQ] = useState({ country: "", university: "", course: "", entry: "" });
  const [sort, setSort] = useState("fee_asc");
  const [levels, setLevels] = useState(new Set());
  const [intakes, setIntakes] = useState(new Set());
  const [durations, setDurations] = useState(new Set());
  const [feeRanges, setFeeRanges] = useState(new Set());
  const [scores, setScores] = useState({ ielts: "", ieltsBand: "", toefl: "", toeflBand: "", pte: "", pteBand: "", duolingo: "", gpa: "" });
  const [entryReq, setEntryReq] = useState("");

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(new Map());
  const [compareOpen, setCompareOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [meta, setMeta] = useState({ countries: [], universities: [] });

  useEffect(() => {
    API.get("/courses/meta").then(({ data }) => {
      if (data.success) setMeta({ countries: data.countries || [], universities: data.universities || [] });
    }).catch(() => {});
  }, []);

  const EDIT_FIELDS = [
    ["course_name", "Course Name"], ["university_name", "University"],
    ["country_name", "Country"], ["course_level", "Course Level"],
    ["campus", "Campus"], ["duration", "Duration (months)"],
    ["intake", "Intake"], ["currency_name", "Currency"],
    ["tuition_fee", "Tuition Fee"], ["application_fee", "Application Fee"],
    ["expected_commission", "Expected Commission"],
    ["ielts_score", "IELTS Score"], ["ielts_band", "IELTS Band"],
    ["toefl_score", "TOEFL Score"], ["toefl_band", "TOEFL Band"],
    ["pte_score", "PTE Score"], ["pte_band", "PTE Band"],
    ["duolingo_score", "Duolingo Score"], ["gpa_score", "GPA Score"],
    ["application_deadline", "Application Deadline"],
    ["course_website", "Course Website"],
  ];

  const params = useMemo(() => {
    const p = { page, limit: PAGE_SIZE, sort };
    Object.entries(q).forEach(([k, v]) => { if (v.trim()) p[k] = v.trim(); });
    if (levels.size) p.level = joinSet(levels);
    if (intakes.size) p.intake = joinSet(intakes);
    if (durations.size) p.durations = joinSet(durations);
    if (feeRanges.size) p.feeRanges = joinSet(feeRanges);
    if (entryReq.trim()) p.entry = entryReq.trim();
    Object.entries(scores).forEach(([k, v]) => { if (v !== "") p[k] = v; });
    return p;
  }, [q, sort, levels, intakes, durations, feeRanges, scores, entryReq, page]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await API.get("/courses", { params });
      if (data.success) { setRows(data.courses); setTotal(data.total); }
    } catch { /* keep previous rows */ }
    setLoading(false);
  }, [params]);

  useEffect(() => { load(); }, [load]);

  const applySearch = () => { setPage(1); setQ({ ...draftQ }); };
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const activeFilters = levels.size + intakes.size + durations.size + feeRanges.size +
    Object.values(scores).filter((v) => v !== "").length + (entryReq ? 1 : 0);

  const toggleSelect = (c) => {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(c.id)) next.delete(c.id);
      else if (next.size < MAX_COMPARE) next.set(c.id, c);
      return next;
    });
  };

  const openEdit = (c) => {
    const form = {};
    EDIT_FIELDS.forEach(([k]) => { form[k] = c[k] ?? ""; });
    form.entry_requirements = c.entry_requirements ?? "";
    form.scholarship = c.scholarship ?? "";
    form.is_active = c.is_active ?? "1";
    setEditForm(form);
    setEditing(c);
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      const payload = { ...editForm };
      ["ielts_score","ielts_band","toefl_score","toefl_band","pte_score","pte_band","duolingo_score","gpa_score","duration"]
        .forEach((k) => { if (payload[k] !== "") payload[k] = String(payload[k]); });
      const { data } = await API.put(`/courses/${editing.id}`, payload);
      if (data.success) {
        setRows((rs) => rs.map((r) => (r.id === editing.id ? { ...r, ...data.course } : r)));
        setSelected((prev) => { const n = new Map(prev); if (n.has(editing.id)) n.set(editing.id, { ...n.get(editing.id), ...data.course }); return n; });
        if (detail?.id === editing.id) setDetail((d) => ({ ...d, ...data.course }));
        setEditing(null);
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save course");
    }
    setSaving(false);
  };

  const clearFilters = () => {
    setLevels(new Set()); setIntakes(new Set()); setDurations(new Set());
    setFeeRanges(new Set()); setScores({ ielts: "", ieltsBand: "", toefl: "", toeflBand: "", pte: "", pteBand: "", duolingo: "", gpa: "" });
    setEntryReq(""); setPage(1);
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f8fafc", py: 2.5, px: { xs: 2, md: 3 } }}>
      <Button size="small" startIcon={<ArrowBackIcon />} onClick={() => navigate(portalBase)}
        sx={{ mb: 1.5, textTransform: "none", fontWeight: 700, color: "#5A6B82" }}>
        Back to Portal
      </Button>
      <Box sx={{ display: "flex", gap: 2.5, alignItems: "flex-start", maxWidth: 1600, mx: "auto" }}>
      {/* ═══ LEFT: Filters sidebar ═══ */}
      <Paper sx={{
        width: 300, flexShrink: 0, p: 2, borderRadius: 3, position: "sticky", top: 16,
        maxHeight: "calc(100vh - 90px)", overflowY: "auto",
      }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
          <Typography sx={{ fontWeight: 800, fontSize: 15, color: "#0F1B2D" }}>Advanced Filters</Typography>
          {activeFilters > 0 && (
            <Chip size="small" label={activeFilters} onDelete={clearFilters}
              sx={{ bgcolor: UI.blue, color: "#fff", fontWeight: 700, height: 22, fontSize: 11 }} />
          )}
        </Box>

        <FilterGroup title="Entry Requirements">
          <TextField fullWidth size="small" placeholder="e.g. IELTS, graduation..."
            value={entryReq} onChange={(e) => { setEntryReq(e.target.value); setPage(1); }} />
        </FilterGroup>

        <FilterGroup title="Program Level">
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
            {LEVELS.map((l) => (
              <FormControlLabelCompact key={l} label={l}
                checked={levels.has(l)}
                onChange={() => { setLevels((s) => toggle(s, l)); setPage(1); }} />
            ))}
          </Box>
        </FilterGroup>

        <FilterGroup title="Program duration">
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
            {DURATIONS.map(([k, l]) => (
              <FormControlLabelCompact key={k} label={l}
                checked={durations.has(k)}
                onChange={() => { setDurations((s) => toggle(s, k)); setPage(1); }} />
            ))}
          </Box>
        </FilterGroup>

        <FilterGroup title="Test Score">
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0.75, mb: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: "#7A8699" }}>Score</Typography>
            <Typography variant="caption" sx={{ fontWeight: 800, color: "#7A8699" }}>Band</Typography>
            {TESTS.map(([key, label]) => (
              <Box key={key} sx={{ display: "contents" }}>
                <TextField size="small" placeholder={label} type="number" fullWidth
                  value={scores[key]} onChange={(e) => setScores((s) => ({ ...s, [key]: e.target.value }))} />
                <TextField size="small" placeholder="Band" type="number" fullWidth
                  value={scores[`${key}Band`] || ""} disabled={["duolingo", "gpa"].includes(key)}
                  onChange={(e) => setScores((s) => ({ ...s, [`${key}Band`]: e.target.value }))} />
              </Box>
            ))}
          </Box>
        </FilterGroup>

        <FilterGroup title="Intakes">
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.4 }}>
            {MONTHS.map((m) => (
              <Chip key={m} size="small" label={m.slice(0, 3)} clickable
                onClick={() => { setIntakes((s) => toggle(s, m)); setPage(1); }}
                sx={{
                  fontWeight: 600, fontSize: 11, height: 26,
                  bgcolor: intakes.has(m) ? "#7A4000" : "#F1F4F9",
                  color: intakes.has(m) ? "#fff" : "#3D4A5C",
                }} />
            ))}
          </Box>
        </FilterGroup>

        <FilterGroup title="Tuition Fee">
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
            {FEE_RANGES.map(([k, l]) => (
              <FormControlLabelCompact key={k} label={l}
                checked={feeRanges.has(k)}
                onChange={() => { setFeeRanges((s) => toggle(s, k)); setPage(1); }} />
            ))}
          </Box>
        </FilterGroup>
      </Paper>

      {/* ═══ RIGHT: Results ═══ */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {/* Search row */}
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px,1fr))", gap: 1.5, mb: 2 }}>
          <TextField select size="small" fullWidth label="Country"
            value={draftQ.country}
            onChange={(e) => { const v = e.target.value; setDraftQ((d) => ({ ...d, country: v })); setQ((p) => ({ ...p, country: v })); setPage(1); }}>
            <MenuItem value="">All Countries</MenuItem>
            {meta.countries.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
          </TextField>
          {[
            ["university", "Search University"],
            ["course", "Search By Programs"],
            ["entry", "Student eligibility"],
          ].map(([key, label]) => (
            <TextField key={key} size="small" fullWidth label={label}
              value={draftQ[key]} onChange={(e) => setDraftQ((d) => ({ ...d, [key]: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && applySearch()} />
          ))}
          <Button variant="contained" onClick={applySearch}
            sx={{ bgcolor: UI.blue, textTransform: "none", fontWeight: 700, height: 40, whiteSpace: "nowrap" }}>
            Search
          </Button>
        </Box>

        {/* Count + compare + sort */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5, mb: 1.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Typography sx={{ fontWeight: 700, color: "#1B2A3A" }}>
              We found <Box component="span" sx={{ color: UI.blue }}>{total.toLocaleString("en-IN")}</Box> programs.
            </Typography>
            <Button size="small" variant="outlined" startIcon={<CompareArrowsIcon />}
              onClick={() => setCompareOpen(true)} disabled={selected.size === 0}
              sx={{ textTransform: "none", fontWeight: 700 }}>
              Compare{selected.size > 0 ? ` (${selected.size}/${MAX_COMPARE})` : ""}
            </Button>
            {selected.size > 0 && (
              <Typography variant="caption" sx={{ color: "#7A8699" }}>{selected.size} of {MAX_COMPARE} Programs Selected</Typography>
            )}
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 700, color: "#5A6B82" }}>Sort By</Typography>
            <TextField select size="small" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}
              sx={{ minWidth: 230, bgcolor: "#fff" }}>
              {SORTS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
            </TextField>
          </Box>
        </Box>

        {/* Results grid */}
        {loading ? (
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr", gap: 2 }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <Paper key={i} sx={{ p: 2.5, borderRadius: 3 }}><Skeleton variant="rectangular" height={220} sx={{ borderRadius: 2 }} /></Paper>
            ))}
          </Box>
        ) : rows.length === 0 ? (
          <Paper sx={{ p: 6, textAlign: "center", borderRadius: 3, color: "#7A8699" }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>No programs found</Typography>
            <Typography variant="body2">Try adjusting your search or filters</Typography>
          </Paper>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr", gap: 2 }}>
            {rows.map((c) => {
              const [lbg, lfg] = levelColors(c.course_level);
              const isSel = selected.has(c.id);
              const selDisabled = !isSel && selected.size >= MAX_COMPARE;
              return (
                <Paper key={c.id} onClick={() => setDetail(c)} sx={{
                  borderRadius: 2.5, cursor: "pointer", overflow: "hidden", position: "relative",
                  border: isSel ? `2px solid ${UI.blue}` : "1px solid #E6EAF1",
                  bgcolor: "#fff",
                  transition: "box-shadow .15s",
                  "&:hover": { boxShadow: "0 8px 28px rgba(15,27,45,.10)" },
                }}>
                  {/* Country ribbon */}
                  <Box sx={{
                    position: "absolute", top: 14, left: -34, zIndex: 2,
                    transform: "rotate(-45deg)", transformOrigin: "center",
                    bgcolor: "#164A87", color: "#fff",
                    px: 4, py: "3px", fontSize: 10.5, fontWeight: 800,
                    letterSpacing: 0.4, textTransform: "uppercase", whiteSpace: "nowrap",
                  }}>
                    {dash(c.country_name)}
                  </Box>

                  {/* Compare checkbox */}
                  <Box sx={{ position: "absolute", top: 8, right: 8, zIndex: 2, bgcolor: "#fff", borderRadius: "50%" }}>
                    {isSel && <Chip size="small" label="Selected" sx={{ position: "absolute", top: -18, right: 0, bgcolor: UI.blue, color: "#fff", fontWeight: 700, height: 20, fontSize: 10 }} />}
                    <Checkbox size="small" checked={isSel} disabled={selDisabled}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleSelect(c)} sx={{ p: 0.5 }} />
                  </Box>

                  <Box sx={{ p: 2.5, pt: 3, pl: { xs: 2.5, sm: 9 } }}>
                    {/* 1. Title + university */}
                    <Typography sx={{ fontWeight: 800, fontSize: 16, color: "#0F1B2D", lineHeight: 1.3, mb: 0.75, pr: 4 }}>
                      {dash(c.course_name)}
                    </Typography>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 2 }}>
                      <SchoolIcon sx={{ fontSize: 17, color: "#164A87" }} />
                      <Typography variant="body2" sx={{ fontWeight: 600, color: "#3D4A5C" }}>
                        {dash(c.university_name)}
                      </Typography>
                    </Box>

                    {/* 2. Info: left facts / right scores */}
                    <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 24px", mb: 2 }}>
                      {[
                        [CalendarMonthIcon, "Intake", c.intake],
                        [PaymentsIcon, "Tuition Fee", c.tuition_fee !== null && c.tuition_fee !== undefined && c.tuition_fee !== "" && c.tuition_fee !== "NULL"
                          ? `${c.currency_name ? c.currency_name + " " : ""}${feeText(c.tuition_fee)}${feeNum(c.tuition_fee) !== null ? " / Year" : ""}`
                          : null],
                        [LocationOnIcon, "Campus", c.campus],
                      ].map(([Icon, label, val]) => (
                        <Box key={label} sx={{ display: "flex", alignItems: "flex-start", gap: 0.9 }}>
                          <Icon sx={{ fontSize: 17, color: "#164A87", mt: "2px", flexShrink: 0 }} />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="caption" sx={{ fontWeight: 800, color: "#8A97A8", fontSize: 10.5, textTransform: "uppercase", display: "block", lineHeight: 1.2 }}>{label}</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 600, color: "#1B2A3A", fontSize: 12.5 }}>{dash(val)}</Typography>
                          </Box>
                        </Box>
                      ))}
                      {[
                        ["IELTS Score", c.ielts_score],
                        ["IELTS Band", c.ielts_band],
                        ["GPA Score", c.gpa_score],
                      ].map(([label, val]) => val !== null && val !== undefined && val !== "" && val !== "NULL" && (
                        <Box key={label} sx={{ display: "flex", alignItems: "flex-start", gap: 0.9 }}>
                          <DescriptionIcon sx={{ fontSize: 17, color: "#164A87", mt: "2px", flexShrink: 0 }} />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="caption" sx={{ fontWeight: 800, color: "#8A97A8", fontSize: 10.5, textTransform: "uppercase", display: "block", lineHeight: 1.2 }}>{label}</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: "#1B2A3A", fontSize: 12.5 }}>{val}</Typography>
                          </Box>
                        </Box>
                      ))}
                    </Box>

                    {/* 3. Attribute pills */}
                    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
                      <Chip size="small" icon={<SchoolIcon sx={{ fontSize: 14 }} />} label={dash(c.course_level)}
                        sx={{ bgcolor: lbg, color: lfg, fontWeight: 700, fontSize: 12, height: 30, borderRadius: 2 }} />
                      <Chip size="small" icon={<AccessTimeIcon sx={{ fontSize: 14 }} />}
                        label={c.duration && c.duration !== "—" ? `${c.duration} Months` : "—"}
                        sx={{ bgcolor: "#EDF3FB", color: "#164A87", fontWeight: 700, fontSize: 12, height: 30, borderRadius: 2 }} />
                    </Box>

                    {/* 4. Entry requirements box */}
                    <Box sx={{ border: "1px solid #E2E8F0", borderRadius: 2, p: 1.5, mb: 2, bgcolor: "#FBFCFE" }}>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: "#1B2A3A", fontSize: 11, textTransform: "uppercase" }}>
                        Entry Requirements
                      </Typography>
                      <Typography variant="body2" sx={{ color: "#4A5A6E", fontSize: 12.5, mt: 0.25,
                        display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {dash(c.entry_requirements)}
                      </Typography>
                    </Box>

                    {/* 5. Bottom action bar */}
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, pt: 1.5, borderTop: "1px solid #EDF1F7" }}>
                      {c.course_website && c.course_website !== "NULL" ? (
                        <Button size="small" variant="text" endIcon={<ArrowForwardIcon />}
                          href={c.course_website} target="_blank" rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          sx={{ textTransform: "none", fontWeight: 700, fontSize: 12.5, color: UI.blue, p: 0, "&:hover": { bgcolor: "transparent", textDecoration: "underline" } }}>
                          Website: Go To Course Website
                        </Button>
                      ) : <Box />}
                      <Box sx={{ display: "flex", gap: 1 }}>
                        <Button size="small" variant="outlined" startIcon={<EditIcon />}
                          onClick={(e) => { e.stopPropagation(); openEdit(c); }}
                          sx={{ textTransform: "none", fontWeight: 700, fontSize: 12.5, borderRadius: 2, px: 2 }}>
                          Edit
                        </Button>
                        <Button size="small" variant="contained" startIcon={<VisibilityIcon />}
                          onClick={(e) => { e.stopPropagation(); setDetail(c); }}
                          sx={{ textTransform: "none", fontWeight: 700, fontSize: 12.5, bgcolor: "#164A87", borderRadius: 2, px: 2, "&:hover": { bgcolor: "#0F3560" } }}>
                          Course Details
                        </Button>
                      </Box>
                    </Box>
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <Box sx={{ display: "flex", justifyContent: "center", mt: 3, mb: 1 }}>
            <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)} color="primary" />
          </Box>
        )}
      </Box>

      {/* ═══ Course detail dialog ═══ */}
      <Dialog open={!!detail} onClose={() => setDetail(null)} maxWidth="md" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ pb: 1 }}>
          <Typography sx={{ fontWeight: 800, fontSize: 20, color: "#0F1B2D" }}>
            {dash(detail?.university_name)}
          </Typography>
          <Typography variant="body2" sx={{ color: "#7A8699", fontWeight: 600 }}>
            {dash(detail?.country_name)}
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          {detail && (
            <Box>
              {/* Share row */}
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexWrap: "wrap", mb: 2 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: "#7A8699", mr: 0.5 }}>Share On</Typography>
                {[
                  ["WhatsApp", `https://wa.me/?text=${encodeURIComponent(`${detail.course_name} — ${detail.university_name} (${detail.country_name}) ${detail.course_website || ""}`)}`],
                  ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(detail.course_website || "")}`],
                  ["Email", `mailto:?subject=${encodeURIComponent(detail.course_name)}&body=${encodeURIComponent(`${detail.course_name}\n${detail.university_name}, ${detail.country_name}\n${detail.course_website || ""}`)}`],
                  ["Twitter", `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${detail.course_name} — ${detail.university_name}`)}`],
                  ["Gmail", `https://mail.google.com/mail/?view=cm&su=${encodeURIComponent(detail.course_name)}&body=${encodeURIComponent(`${detail.course_name}\n${detail.university_name}, ${detail.country_name}\n${detail.course_website || ""}`)}`],
                  ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(detail.course_website || "")}`],
                ].map(([label, href]) => (
                  <Button key={label} size="small" variant="outlined"
                    href={href} target="_blank" rel="noreferrer"
                    sx={{ textTransform: "none", fontSize: 11.5, fontWeight: 700, borderRadius: 2, py: 0.4, px: 1.2 }}>
                    {label}
                  </Button>
                ))}
                <Button size="small" variant="outlined" startIcon={<ContentCopyIcon />}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(detail.course_website || `${detail.course_name} — ${detail.university_name}`);
                      setCopied(true); setTimeout(() => setCopied(false), 1500);
                    } catch { /* clipboard unavailable */ }
                  }}
                  sx={{ textTransform: "none", fontSize: 11.5, fontWeight: 700, borderRadius: 2, py: 0.4, px: 1.2 }}>
                  {copied ? "Copied!" : "Copy Link"}
                </Button>
              </Box>

              <Typography sx={{ fontWeight: 800, fontSize: 17, color: "#0F1B2D", mb: 2 }}>
                {dash(detail.course_name)}
              </Typography>

              {/* Key facts grid */}
              <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px,1fr))", gap: 1.5, mb: 2.5 }}>
                {[
                  ["Study Level", detail.course_level],
                  ["Open Intake", detail.intake],
                  ["Duration (In Months)", detail.duration ? `${detail.duration} Months` : null],
                  ["Campus", detail.campus],
                  ["Application Deadline", detail.application_deadline],
                  ["Application Fees", detail.application_fee],
                  ["Yearly Tuition Fees", detail.tuition_fee ? `${detail.currency_name ? detail.currency_name + " " : ""}${feeText(detail.tuition_fee)} / Year` : null],
                ].map(([label, val]) => (
                  <Box key={label} sx={{ bgcolor: "#F7F9FC", borderRadius: 2, p: 1.25 }}>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: "#7A8699", textTransform: "uppercase", fontSize: 10.5 }}>{label}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: "#1B2A3A" }}>{dash(val)}</Typography>
                  </Box>
                ))}
                <Box sx={{ bgcolor: "#F7F9FC", borderRadius: 2, p: 1.25 }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: "#7A8699", textTransform: "uppercase", fontSize: 10.5 }}>Website Link</Typography>
                  {detail.course_website && detail.course_website !== "NULL" ? (
                    <Button size="small" variant="contained" endIcon={<OpenInNewIcon />}
                      href={detail.course_website} target="_blank" rel="noreferrer"
                      sx={{ textTransform: "none", fontWeight: 700, fontSize: 12, py: 0.4, mt: 0.3, display: "block" }}>
                      Go To Website
                    </Button>
                  ) : <Typography variant="body2" sx={{ fontWeight: 700 }}>—</Typography>}
                </Box>
              </Box>

              {/* English proficiency */}
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#0F1B2D", mb: 1 }}>
                English Proficiency Test Requirement
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px,1fr))", gap: 1, mb: 2.5 }}>
                {[
                  ["IELTS Score", detail.ielts_score],
                  ["IELTS No Band Less Than", detail.ielts_band],
                  ["TOEFL Score", detail.toefl_score],
                  ["TOEFL No Band Less Than", detail.toefl_band],
                  ["PTE Score", detail.pte_score],
                  ["PTE No Band Less Than", detail.pte_band],
                  ["Duolingo Score", detail.duolingo_score],
                  ["GPA Score", detail.gpa_score],
                ].map(([label, val]) => (
                  <Box key={label} sx={{ border: "1px solid #EDF1F7", borderRadius: 2, p: 1.25 }}>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: "#7A8699", fontSize: 10.5 }}>{label}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: "#1B2A3A" }}>{dash(val)}</Typography>
                  </Box>
                ))}
              </Box>

              {/* Entry requirements */}
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#0F1B2D", mb: 0.75 }}>
                Entry Requirements
              </Typography>
              <Typography variant="body2" sx={{ color: "#3D4A5C", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                {dash(detail.entry_requirements)}
              </Typography>
              {detail.scholarship && detail.scholarship !== "NULL" && detail.scholarship !== "" && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#0F1B2D", mb: 0.5 }}>Scholarship</Typography>
                  <Typography variant="body2" sx={{ color: "#3D4A5C", whiteSpace: "pre-wrap" }}>{detail.scholarship}</Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {detail && (
            <Button startIcon={<EditIcon />} onClick={() => openEdit(detail)}
              sx={{ textTransform: "none", fontWeight: 700, mr: "auto" }}>
              Edit Course
            </Button>
          )}
          <Button onClick={() => setDetail(null)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* ═══ Edit course dialog ═══ */}
      <Dialog open={!!editing} onClose={() => setEditing(null)} maxWidth="md" fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ fontWeight: 800, color: "#0F1B2D" }}>
          Edit Course {editing?.course_name ? `— ${editing.course_name}` : ""}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px,1fr))", gap: 1.5, pt: 1 }}>
            {EDIT_FIELDS.map(([key, label]) => (
              <TextField key={key} size="small" fullWidth label={label}
                value={editForm[key] ?? ""}
                onChange={(e) => setEditForm((f) => ({ ...f, [key]: e.target.value }))} />
            ))}
            {[["entry_requirements", "Entry Requirements"], ["scholarship", "Scholarship"]].map(([key, label]) => (
              <TextField key={key} size="small" fullWidth multiline minRows={3} label={label}
                value={editForm[key] ?? ""}
                onChange={(e) => setEditForm((f) => ({ ...f, [key]: e.target.value }))} />
            ))}
            <TextField select size="small" fullWidth label="Status"
              value={editForm.is_active ?? "1"}
              onChange={(e) => setEditForm((f) => ({ ...f, is_active: e.target.value }))}>
              <MenuItem value="1">Active</MenuItem>
              <MenuItem value="0">Inactive</MenuItem>
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={saveEdit} disabled={saving}
            sx={{ textTransform: "none", fontWeight: 700, bgcolor: "#164A87", "&:hover": { bgcolor: "#0F3560" } }}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ═══ Compare dialog ═══ */}
      <Dialog open={compareOpen} onClose={() => setCompareOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Compare Programs ({selected.size})</DialogTitle>
        <DialogContent dividers>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 800, minWidth: 140 }}>Field</TableCell>
                  {[...selected.values()].map((c) => (
                    <TableCell key={c.id} sx={{ fontWeight: 800, minWidth: 180 }}>{dash(c.course_name)}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {[
                  ["University", (c) => c.university_name],
                  ["Country", (c) => c.country_name],
                  ["Level", (c) => c.course_level],
                  ["Duration", (c) => c.duration],
                  ["Intake", (c) => c.intake],
                  ["Campus", (c) => c.campus],
                  ["Tuition Fee", (c) => `${c.currency_name ? c.currency_name + " " : ""}${feeText(c.tuition_fee)}`],
                  ["Application Fee", (c) => `${c.currency_name ? c.currency_name + " " : ""}${feeText(c.application_fee)}`],
                  ["IELTS", (c) => `${dash(c.ielts_score)}${c.ielts_band ? ` / ${c.ielts_band}` : ""}`],
                  ["TOEFL", (c) => `${dash(c.toefl_score)}${c.toefl_band ? ` / ${c.toefl_band}` : ""}`],
                  ["PTE", (c) => `${dash(c.pte_score)}${c.pte_band ? ` / ${c.pte_band}` : ""}`],
                  ["GPA", (c) => c.gpa_score],
                ].map(([label, fn]) => (
                  <TableRow key={label}>
                    <TableCell sx={{ fontWeight: 700, color: "#7A8699" }}>{label}</TableCell>
                    {[...selected.values()].map((c) => (
                      <TableCell key={c.id} sx={{ fontSize: 12.5 }}>{dash(fn(c))}</TableCell>
                    ))}
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell />
                  {[...selected.values()].map((c) => (
                    <TableCell key={c.id}>
                      {c.course_website && c.course_website !== "NULL" && (
                        <Button size="small" variant="outlined" endIcon={<OpenInNewIcon />}
                          href={c.course_website} target="_blank" rel="noreferrer"
                          sx={{ textTransform: "none", fontSize: 11 }}>Website</Button>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(new Map())} color="error" sx={{ textTransform: "none" }}>Clear Selection</Button>
          <Button onClick={() => setCompareOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
      </Box>
    </Box>
  );
}

function FormControlLabelCompact({ label, checked, onChange }) {
  return (
    <Box
      onClick={onChange}
      sx={{
        display: "flex", alignItems: "center", gap: 0.75, py: 0.3, px: 0.75,
        borderRadius: 1.5, cursor: "pointer",
        bgcolor: checked ? "#EAF1FB" : "transparent",
        "&:hover": { bgcolor: checked ? "#EAF1FB" : "#F5F7FB" },
      }}
    >
      <Checkbox size="small" checked={checked} onChange={onChange} sx={{ p: 0.25 }} />
      <Typography variant="body2" sx={{ fontWeight: 600, color: "#1B2A3A", fontSize: 13 }}>{label}</Typography>
    </Box>
  );
}
