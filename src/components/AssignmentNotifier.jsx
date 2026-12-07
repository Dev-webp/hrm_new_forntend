import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Box, IconButton, Badge, Paper, Typography, Button } from "@mui/material";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import { useInvoiceAuth } from "../context/InvoiceAuthContext";
import { getStoredUser } from "../utils/auth";
import { ROLE_BASE_PATH } from "../config/navConfig";

const INVOICE_API_URL = import.meta.env.VITE_INVOICE_API_URL || "http://localhost:5000/api";

const playNotificationSound = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.3, 0.6].forEach((startOffset) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.frequency.value = 880;
      const startTime = ctx.currentTime + startOffset;
      gain.gain.setValueAtTime(0.15, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);
      oscillator.start(startTime);
      oscillator.stop(startTime + 0.25);
    });
  } catch {
    // Silent if browser blocks audio
  }
};

// Lead-assignment "round robin" notifier — ported from the original Invoice
// Sidebar.jsx's AssignmentNotifier. Two changes from the original:
//   1. Reads the token from useInvoiceAuth() context instead of localStorage
//      directly, and never starts polling until `ready` is true — this is
//      what prevents it from firing immediately on mount (before the SSO
//      exchange finishes) and re-triggering the same "Invalid token on
//      first load" race we spent a long time fixing elsewhere.
//   2. Uses INVOICE_API_URL (env-driven) instead of a hardcoded production
//      URL, matching the rest of the integrated app.
export default function AssignmentNotifier() {
  const { ready, token, user } = useInvoiceAuth();
  const navigate = useNavigate();
  const hrmsRole = getStoredUser()?.role;
  const leadsPath = `${ROLE_BASE_PATH[hrmsRole] || "/admin"}/crm/leads`;
  const [assignments, setAssignments] = useState([]);
  const [unseenCount, setUnseenCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [permissionState, setPermissionState] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  const enableNotifications = () => {
    if (typeof Notification === "undefined") return;
    Notification.requestPermission().then((result) => setPermissionState(result));
  };

  const fetchNew = async () => {
    if (!token) return;
    try {
      const [leadRes, walkInRes] = await Promise.all([
        fetch(`${INVOICE_API_URL}/leads/assignments/new`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
        fetch(`${INVOICE_API_URL}/walk-ins/assignments/new`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json()),
      ]);
      const leadData = leadRes?.success ? leadRes : null;
      const walkInData = walkInRes?.success ? walkInRes : null;
      if (!leadData && !walkInData) return;

      const newOnes = [
        ...((leadData?.assignments) || []).map((item) => ({ ...item, notification_type: "lead" })),
        ...((walkInData?.assignments) || []).map((item) => ({ ...item, notification_type: "walk-in" })),
      ];
      newOnes.forEach((a) => {
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          new Notification(a.notification_type === "walk-in" ? "New Walk-In Assigned" : "New Lead Assigned", {
            body: a.notification_type === "walk-in"
              ? `${a.lead_name} checked in for ${a.service_type || a.purpose || "walk-in"}. Please accept the walk-in.`
              : `${a.lead_name} has been assigned to you.`,
          });
          playNotificationSound();
        }
        if (a.notification_type === "walk-in") {
          fetch(`${INVOICE_API_URL}/walk-ins/assignments/${a.id}/notified`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {});
        } else {
          fetch(`${INVOICE_API_URL}/leads/assignments/${a.history_id}/notified`, {
            method: "PUT",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {});
        }
      });

      if (newOnes.length > 0) {
        setAssignments((prev) => [...newOnes, ...prev].slice(0, 20));
        setUnseenCount((prev) => prev + newOnes.length);
      }
    } catch {
      // Silent — don't surface transient polling failures as UI errors
    }
  };

  useEffect(() => {
    // Do not poll until the SSO exchange has actually completed.
    if (!ready) return undefined;

    fetchNew();
    const interval = setInterval(fetchNew, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Nothing to show until authenticated, or for people who can't see Leads.
  if (!ready) return null;
  if (!user?.permissions?.customers) return null;

  return (
    <Box sx={{ position: "relative", display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
      {permissionState === "default" && (
        <Button
          size="small"
          variant="outlined"
          onClick={enableNotifications}
          sx={{ textTransform: "none", color: "#fff", borderColor: "rgba(255,255,255,0.3)", fontSize: 12 }}
        >
          🔔 Enable Notifications
        </Button>
      )}

      <IconButton
        onClick={() => {
          setOpen(!open);
          if (!open) setUnseenCount(0);
        }}
        sx={{ color: "#fff" }}
      >
        <Badge badgeContent={unseenCount} color="primary">
          <AssignmentIndIcon />
        </Badge>
      </IconButton>

      {open && (
        <Paper
          elevation={4}
          sx={{ position: "absolute", left: 0, top: 44, width: 300, zIndex: 2000, maxHeight: 360, overflowY: "auto", borderRadius: 2 }}
        >
          <Box sx={{ px: 2, py: 1.5, borderBottom: "1px solid #eee" }}>
            <Typography variant="subtitle2" fontWeight={700}>
              Assignments &amp; Walk-Ins
            </Typography>
          </Box>

          {assignments.length === 0 && (
            <Box sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary">
                No new assignments.
              </Typography>
            </Box>
          )}

          {assignments.map((a) => {
            const isWalkIn = a.notification_type === "walk-in";
            return (
              <Box
                key={isWalkIn ? `walk-in-${a.id}` : `lead-${a.history_id}`}
                onClick={() => {
                  if (isWalkIn) {
                    localStorage.setItem("vjc_open_leads_tab", "walk-in");
                    window.dispatchEvent(new Event("vjc-open-walkin"));
                  }
                  navigate(leadsPath);
                  setOpen(false);
                  setUnseenCount(0);
                }}
                sx={{ px: 2, py: 1.5, borderBottom: "1px solid #f0f0f0", cursor: "pointer", "&:hover": { bgcolor: "#f5f8fc" } }}
              >
                <Typography variant="caption" color={isWalkIn ? "primary" : "text.secondary"} fontWeight={700}>
                  {isWalkIn ? "WALK-IN — ACCEPT REQUIRED" : "LEAD ASSIGNMENT"}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {a.lead_name}
                </Typography>
                {isWalkIn && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    {a.purpose} · {a.service_type} · {a.contact_number}
                  </Typography>
                )}
                <Typography variant="caption" color="text.secondary">
                  Assigned {a.assigned_date ? new Date(a.assigned_date).toLocaleString("en-GB") : ""}
                </Typography>
              </Box>
            );
          })}
        </Paper>
      )}
    </Box>
  );
}