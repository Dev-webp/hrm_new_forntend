// NEW FILE — Section 12 UI: Acceptance tests (AT-01..AT-16). Read-only self-check, changes no data.
// Put in: src/pages/RecyclingUAT.jsx
import { useState, useEffect, useCallback } from "react";
import { Box, Typography, Paper, Chip, Button, CircularProgress, Alert, Stack, Collapse } from "@mui/material";

const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL || "https://invoice.vjcoverseas.com/api";
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("vjc_invoice_auth")}` });

const COLORS = { pass: "success", fail: "error", skip: "default" };
const LABEL = { pass: "PASS", fail: "FAIL", skip: "NO DATA YET" };

export default function RecyclingUAT() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState({});

  const run = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const d = await fetch(`${API}/recycle/uat`, { headers: authHeader() }).then((r) => r.json());
      if (!d.success) throw new Error(d.message || "Failed to run tests");
      setData(d);
      const o = {};
      d.tests.forEach((t) => { if (t.status === "fail") o[t.id] = true; });
      setOpen(o);
    } catch (e) { setError(e.message); }
    setBusy(false);
  }, []);
  useEffect(() => { run(); }, [run]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }} flexWrap="wrap" rowGap={1}>
        <Typography variant="h6" fontWeight="bold">Acceptance tests (AT-01 to AT-16)</Typography>
        <Button size="small" variant="contained" disabled={busy} onClick={run} sx={{ textTransform: "none" }}>
          {busy ? "Running..." : "Run all tests"}
        </Button>
      </Stack>
      <Alert severity="info" sx={{ mb: 2 }}>
        Read-only self-check: it never recycles, assigns or edits a lead. Rule logic is tested with sample leads; routing, concurrency, privacy and audit are checked against the live database.
        Tests marked <b>NO DATA YET</b> pass automatically once real data exists (for example after the first recycle).
      </Alert>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {!data && !error && <Box sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} /></Box>}
      {data && (
        <>
          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            <Chip color="success" label={`Pass ${data.summary.pass}`} />
            <Chip color={data.summary.fail ? "error" : "default"} label={`Fail ${data.summary.fail}`} />
            <Chip label={`No data yet ${data.summary.skip}`} />
            <Typography variant="caption" color="text.secondary" sx={{ alignSelf: "center" }}>
              Run at {new Date(data.ran_at).toLocaleString("en-GB", { timeZone: "Asia/Kolkata" })} IST
            </Typography>
          </Stack>
          <Stack spacing={1}>
            {data.tests.map((t) => (
              <Paper key={t.id} variant="outlined" sx={{ p: 1.2 }}>
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ cursor: "pointer" }} onClick={() => setOpen({ ...open, [t.id]: !open[t.id] })}>
                  <Chip size="small" color={COLORS[t.status]} label={LABEL[t.status]} sx={{ minWidth: 92, fontWeight: 700 }} />
                  <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 54 }}>{t.id}</Typography>
                  <Typography variant="body2" sx={{ flex: 1 }}>{t.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{open[t.id] ? "Hide" : "Details"}</Typography>
                </Stack>
                <Collapse in={!!open[t.id]}>
                  <Box sx={{ mt: 1, pl: 1 }}>
                    {t.checks.map((c, i) => (
                      <Typography key={i} variant="body2" sx={{ color: c.ok ? "#1b6e35" : "#b3261e" }}>
                        {c.ok ? "✓" : "✗"} {c.label}
                      </Typography>
                    ))}
                    {t.note && <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>{t.note}</Typography>}
                  </Box>
                </Collapse>
              </Paper>
            ))}
          </Stack>
        </>
      )}
    </Box>
  );
}