import { Box, Typography, TextField, Button, MenuItem, Checkbox, FormControl, Select, InputLabel } from "@mui/material";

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

const STATUS_OPTIONS = ["New", "Warm", "Cold", "Prospect", "HOLD", "Pending Agreement", "Closed", "Dead"];
const BRANCH_OPTIONS = ["Hyderabad", "Bangalore"];

function LeadFiltersForm({ filters, onChange, employeeOptions, isChairman, search, onSearchChange, showClear, showSearch = false, includeDead = false, fixedDead = false }) {
  const setField = (field) => (event) => onChange((prev) => ({ ...prev, [field]: event.target.value }));
  const clearFilters = () => onChange({
    dateMode: "all",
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
      <FormControl size="small" fullWidth>
        <InputLabel id="lead-date-mode-label">Created</InputLabel>
        <Select labelId="lead-date-mode-label" label="Created" value={filters.dateMode} onChange={setField("dateMode")}>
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
        <MenuItem value="date">Follow-up date</MenuItem>
      </TextField>
      {filters.followup === "date" && (
        <Box>
          <Typography variant="caption" display="block">Follow-up Date</Typography>
          <TextField
            fullWidth
            size="small"
            type="date"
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

export default LeadFiltersForm;
