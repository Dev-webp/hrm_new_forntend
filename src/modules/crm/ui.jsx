// NEW FILE — shared look for the redesigned CRM screens (colours + small pieces).
/* eslint-disable react-refresh/only-export-components */
import { Box, Chip, Typography, Drawer, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

export const UI = {
  sidebar: "#143F73",
  teal: "#0B6E66",
  blue: "#174A85",
  bg: "#F4F7FA",
  text: "#17263A",
  muted: "#4F5F73",
  border: "#DCE4EC",
};

// Small text chips instead of full-row colours.
const CHIP = {
  New: ["#E2F4F0", "#0B5E56"],
  Warm: ["#FFF0D9", "#7A4000"],
  Cold: ["#E3EEFB", "#174A85"],
  Prospect: ["#E2F4F0", "#0B5E56"],
  HOLD: ["#FFF0D9", "#7A4000"],
  "Pending Agreement": ["#E3EEFB", "#174A85"],
  Closed: ["#E9ECF0", "#3D4A5C"],
  Dead: ["#E9ECF0", "#3D4A5C"],
};
export function StatusChip({ status }) {
  const [bg, fg] = CHIP[status] || ["#EDF0F4", "#3D4A5C"];
  return <Chip size="small" label={status || "—"} sx={{ bgcolor: bg, color: fg, fontWeight: 600, height: 24 }} />;
}

// Overdue is a separate flag; it never replaces the lead status.
export function OverdueFlag() {
  return <Chip size="small" label="! Overdue" sx={{ bgcolor: "#FDE8E7", color: "#9A1F18", fontWeight: 600, height: 24 }} />;
}

export function KpiCard({ label, value, note, onClick }) {
  return (
    <Box
      component={onClick ? "button" : "div"}
      onClick={onClick}
      sx={{
        textAlign: "left", font: "inherit", cursor: onClick ? "pointer" : "default",
        bgcolor: "#fff", border: `1px solid ${UI.border}`, borderRadius: "10px", p: 2,
        display: "flex", flexDirection: "column", gap: 0.5, color: UI.text,
        "&:hover": onClick ? { borderColor: UI.teal } : undefined,
        "&:focus-visible": { outline: `2px solid ${UI.teal}`, outlineOffset: 2 },
      }}
    >
      <Typography variant="body2" sx={{ color: UI.muted }}>{label}</Typography>
      <Typography sx={{ fontSize: 32, fontWeight: 700, lineHeight: 1.2 }}>{value ?? "—"}</Typography>
      {note && <Typography variant="caption" sx={{ color: UI.muted }}>{note}</Typography>}
    </Box>
  );
}

export function EmptyState({ title, hint }) {
  return (
    <Box sx={{ border: "1px dashed #9FB0C3", borderRadius: "10px", p: 3, textAlign: "center", bgcolor: "#fff" }}>
      <Typography fontWeight={700}>{title}</Typography>
      {hint && <Typography variant="body2" sx={{ color: UI.muted }}>{hint}</Typography>}
    </Box>
  );
}

// Right-hand panel. MUI Drawer already traps focus and closes on Esc.
export function SideDrawer({ open, onClose, title, children }) {
  return (
    <Drawer anchor="right" open={open} onClose={onClose} PaperProps={{ sx: { width: { xs: "100%", md: 620 }, bgcolor: UI.bg } }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 2.5, py: 1.5, bgcolor: "#fff", borderBottom: `1px solid ${UI.border}` }}>
        <Typography variant="h6" fontWeight={700}>{title}</Typography>
        <IconButton aria-label="Close" onClick={onClose}><CloseIcon /></IconButton>
      </Box>
      <Box sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 2, overflowY: "auto" }}>{children}</Box>
    </Drawer>
  );
}

// WhatsApp chat link. Numbers without a country code are treated as Indian (+91).
export function waHref(number) {
  let d = String(number || "").replace(/\D/g, "");
  if (!d) return null;
  if (d.length === 10) d = "91" + d;
  return `https://wa.me/${d}`;
}

export function WhatsAppIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91A9.9 9.9 0 0 0 12.04 2zm0 18.15h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.11.82.83-3.03-.2-.31a8.2 8.2 0 0 1-1.26-4.37c0-4.54 3.7-8.23 8.24-8.23a8.2 8.2 0 0 1 8.24 8.23c0 4.54-3.7 8.22-8.25 8.22z" />
    </svg>
  );
}

// Round green button that opens the WhatsApp chat for this number.
export function WhatsAppIconButton({ number }) {
  const href = waHref(number);
  return (
    <IconButton
      component="a"
      href={href || undefined}
      target="_blank"
      rel="noopener noreferrer"
      disabled={!href}
      aria-label="Open WhatsApp chat"
      title="Open WhatsApp chat"
      sx={{ width: 44, height: 44, bgcolor: "#25D366", color: "#fff", "&:hover": { bgcolor: "#1ebe5a" }, "&.Mui-disabled": { bgcolor: "#cfd8dc", color: "#fff" } }}
    >
      <WhatsAppIcon />
    </IconButton>
  );
}

export function WhatsAppLink({ number }) {
  const href = waHref(number);
  if (!href) return <span>—</span>;
  return (
    <Box
      component="a"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Open WhatsApp chat"
      onClick={(e) => e.stopPropagation()}
      sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, color: "#128C7E", fontWeight: 600, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}
    >
      <WhatsAppIcon size={16} />
      {number}
    </Box>
  );
}
