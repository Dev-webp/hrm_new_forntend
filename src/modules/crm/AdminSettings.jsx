// NEW FILE — "Admin Settings" (Departments + CRM Rules) and "Technical Admin" (Health, Acceptance, Release).
// Both sidebar items use this file; `mode` picks which tabs show.
import { useState } from "react";
import { Box, Tabs, Tab, Typography, Alert } from "@mui/material";
import { DepartmentsTab } from "./Leads";
import { RulesPanel, HealthPanel } from "./RecyclingQueueTab";
import RecyclingUAT from "./RecyclingUAT";
import RecyclingRelease from "./RecyclingRelease";

const getUser = () => { try { return JSON.parse(localStorage.getItem("vjc_invoice_user")) || {}; } catch { return {}; } };

export default function AdminSettings({ mode = "settings" }) {
  const user = getUser();
  const allowed = user.role === "chairman" || user.role === "mis-executive";
  const tabs = mode === "technical"
    ? [["Health", <HealthPanel key="h" />], ["Acceptance", <RecyclingUAT key="u" />], ["Release", <RecyclingRelease key="r" />]]
    : [["Departments", <DepartmentsTab key="d" />], ["CRM Rules", <RulesPanel key="c" canEdit={user.role === "chairman"} />]];
  const [i, setI] = useState(0);

  if (!allowed) return <Alert severity="warning">You do not have access to this page.</Alert>;
  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <Typography variant="h4" fontWeight={750} sx={{ color: "#172b4d", fontSize: { xs: 26, md: 30 }, mb: 2 }}>
        {mode === "technical" ? "Technical Admin" : "Admin Settings"}
      </Typography>
      <Box sx={{ bgcolor: "#fff", border: "1px solid #DCE4EC", borderRadius: 2, mb: 2.5 }}>
        <Tabs value={i} onChange={(_, v) => setI(v)} variant="scrollable" sx={{ "& .MuiTab-root": { textTransform: "none", fontWeight: 600, minHeight: 48 }, "& .MuiTabs-indicator": { bgcolor: "#0B6E66" }, "& .Mui-selected": { color: "#0B6E66" } }}>
          {tabs.map(([label]) => <Tab key={label} label={label} />)}
        </Tabs>
      </Box>
      {tabs[i][1]}
    </Box>
  );
}
