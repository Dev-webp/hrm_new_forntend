import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress,
  Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid,
  FormControl, InputLabel, MenuItem, Paper, Select, Stack, TextField,
  Typography,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
} from '@mui/material';
import {
  Person as PersonIcon,
  Phone as PhoneIcon,
  Business as BusinessIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import { COUNTRIES } from './Leads';

// Lead history route is nested under the portal prefix (/admin, /manager, /employee, /subadmin).
const leadHistoryUrl = (id) => {
  const p = window.location.pathname;
  const base = p.startsWith("/manager") ? "/manager"
    : p.startsWith("/employee") ? "/employee"
    : p.startsWith("/subadmin") ? "/subadmin" : "/admin";
  return `${base}/crm/lead-history/${id}`;
};


const API = import.meta.env.VITE_INVOICE_API_URL || import.meta.env.VITE_API_URL ||
  (['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? 'http://localhost:5000/api' : 'https://invoice.vjcoverseas.com/api');
const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('vjc_invoice_auth')}`,
  'Content-Type': 'application/json',
});
const services = [
  'Study', 'Visit', 'Immigration-PR', 'Investor Visa', 'Job Seeker Visa',
  'Work Permit', 'Air Tickets', 'Forex', 'To Verify',
];
const purposes = ['New Enquiry', 'Existing', 'Documents', 'Payment', 'Other'];
const countryCodes = [
  { code: '+1', name: 'USA/Canada', flag: 'us' },
  { code: '+44', name: 'United Kingdom', flag: 'gb' },
  { code: '+61', name: 'Australia', flag: 'au' },
  { code: '+64', name: 'New Zealand', flag: 'nz' },
  { code: '+49', name: 'Germany', flag: 'de' },
  { code: '+33', name: 'France', flag: 'fr' },
  { code: '+39', name: 'Italy', flag: 'it' },
  { code: '+34', name: 'Spain', flag: 'es' },
  { code: '+31', name: 'Netherlands', flag: 'nl' },
  { code: '+41', name: 'Switzerland', flag: 'ch' },
  { code: '+46', name: 'Sweden', flag: 'se' },
  { code: '+47', name: 'Norway', flag: 'no' },
  { code: '+45', name: 'Denmark', flag: 'dk' },
  { code: '+358', name: 'Finland', flag: 'fi' },
  { code: '+351', name: 'Portugal', flag: 'pt' },
  { code: '+352', name: 'Luxembourg', flag: 'lu' },
  { code: '+32', name: 'Belgium', flag: 'be' },
  { code: '+43', name: 'Austria', flag: 'at' },
  { code: '+353', name: 'Ireland', flag: 'ie' },
  { code: '+370', name: 'Lithuania', flag: 'lt' },
  { code: '+371', name: 'Latvia', flag: 'lv' },
  { code: '+372', name: 'Estonia', flag: 'ee' },
  { code: '+48', name: 'Poland', flag: 'pl' },
  { code: '+420', name: 'Czech Republic', flag: 'cz' },
  { code: '+421', name: 'Slovakia', flag: 'sk' },
  { code: '+36', name: 'Hungary', flag: 'hu' },
  { code: '+40', name: 'Romania', flag: 'ro' },
  { code: '+359', name: 'Bulgaria', flag: 'bg' },
  { code: '+381', name: 'Serbia', flag: 'rs' },
  { code: '+385', name: 'Croatia', flag: 'hr' },
  { code: '+386', name: 'Slovenia', flag: 'si' },
  { code: '+387', name: 'Bosnia and Herzegovina', flag: 'ba' },
  { code: '+382', name: 'Montenegro', flag: 'me' },
  { code: '+389', name: 'North Macedonia', flag: 'mk' },
  { code: '+30', name: 'Greece', flag: 'gr' },
  { code: '+90', name: 'Turkey', flag: 'tr' },
  { code: '+354', name: 'Iceland', flag: 'is' },
  { code: '+376', name: 'Andorra', flag: 'ad' },
  { code: '+377', name: 'Monaco', flag: 'mc' },
  { code: '+378', name: 'San Marino', flag: 'sm' },
  { code: '+379', name: 'Vatican City', flag: 'va' },
  { code: '+357', name: 'Cyprus', flag: 'cy' },
  { code: '+383', name: 'Kosovo', flag: 'xk' },
  { code: '+7', name: 'Russia', flag: 'ru' },
  { code: '+380', name: 'Ukraine', flag: 'ua' },
  { code: '+375', name: 'Belarus', flag: 'by' },
  { code: '+374', name: 'Armenia', flag: 'am' },
  { code: '+994', name: 'Azerbaijan', flag: 'az' },
  { code: '+995', name: 'Georgia', flag: 'ge' },
  { code: '+998', name: 'Uzbekistan', flag: 'uz' },
  { code: '+996', name: 'Kyrgyzstan', flag: 'kg' },
  { code: '+992', name: 'Tajikistan', flag: 'tj' },
  { code: '+993', name: 'Turkmenistan', flag: 'tm' },
  { code: '+7', name: 'Kazakhstan', flag: 'kz' },
  { code: '+81', name: 'Japan', flag: 'jp' },
  { code: '+82', name: 'South Korea', flag: 'kr' },
  { code: '+86', name: 'China', flag: 'cn' },
  { code: '+852', name: 'Hong Kong', flag: 'hk' },
  { code: '+853', name: 'Macau', flag: 'mo' },
  { code: '+886', name: 'Taiwan', flag: 'tw' },
  { code: '+65', name: 'Singapore', flag: 'sg' },
  { code: '+60', name: 'Malaysia', flag: 'my' },
  { code: '+62', name: 'Indonesia', flag: 'id' },
  { code: '+63', name: 'Philippines', flag: 'ph' },
  { code: '+66', name: 'Thailand', flag: 'th' },
  { code: '+84', name: 'Vietnam', flag: 'vn' },
  { code: '+855', name: 'Cambodia', flag: 'kh' },
  { code: '+856', name: 'Laos', flag: 'la' },
  { code: '+95', name: 'Myanmar', flag: 'mm' },
  { code: '+673', name: 'Brunei', flag: 'bn' },
  { code: '+670', name: 'East Timor', flag: 'tl' },
  { code: '+91', name: 'India', flag: 'in' },
  { code: '+92', name: 'Pakistan', flag: 'pk' },
  { code: '+93', name: 'Afghanistan', flag: 'af' },
  { code: '+94', name: 'Sri Lanka', flag: 'lk' },
  { code: '+880', name: 'Bangladesh', flag: 'bd' },
  { code: '+977', name: 'Nepal', flag: 'np' },
  { code: '+975', name: 'Bhutan', flag: 'bt' },
  { code: '+960', name: 'Maldives', flag: 'mv' },
  { code: '+966', name: 'Saudi Arabia', flag: 'sa' },
  { code: '+971', name: 'United Arab Emirates', flag: 'ae' },
  { code: '+968', name: 'Oman', flag: 'om' },
  { code: '+974', name: 'Qatar', flag: 'qa' },
  { code: '+973', name: 'Bahrain', flag: 'bh' },
  { code: '+965', name: 'Kuwait', flag: 'kw' },
  { code: '+20', name: 'Egypt', flag: 'eg' },
  { code: '+27', name: 'South Africa', flag: 'za' },
  { code: '+234', name: 'Nigeria', flag: 'ng' },
  { code: '+254', name: 'Kenya', flag: 'ke' },
  { code: '+255', name: 'Tanzania', flag: 'tz' },
  { code: '+256', name: 'Uganda', flag: 'ug' },
  { code: '+250', name: 'Rwanda', flag: 'rw' },
  { code: '+251', name: 'Ethiopia', flag: 'et' },
  { code: '+258', name: 'Mozambique', flag: 'mz' },
  { code: '+260', name: 'Zambia', flag: 'zm' },
  { code: '+263', name: 'Zimbabwe', flag: 'zw' },
  { code: '+267', name: 'Botswana', flag: 'bw' },
  { code: '+268', name: 'Eswatini', flag: 'sz' },
  { code: '+27', name: 'Lesotho', flag: 'ls' },
  { code: '+265', name: 'Malawi', flag: 'mw' },
  { code: '+230', name: 'Mauritius', flag: 'mu' },
  { code: '+248', name: 'Seychelles', flag: 'sc' },
  { code: '+257', name: 'Burundi', flag: 'bi' },
  { code: '+222', name: 'Mauritania', flag: 'mr' },
  { code: '+221', name: 'Senegal', flag: 'sn' },
  { code: '+225', name: 'Ivory Coast', flag: 'ci' },
  { code: '+224', name: 'Guinea', flag: 'gn' },
  { code: '+223', name: 'Mali', flag: 'ml' },
  { code: '+226', name: 'Burkina Faso', flag: 'bf' },
  { code: '+228', name: 'Togo', flag: 'tg' },
  { code: '+229', name: 'Benin', flag: 'bj' },
  { code: '+237', name: 'Cameroon', flag: 'cm' },
  { code: '+236', name: 'Central African Republic', flag: 'cf' },
  { code: '+235', name: 'Chad', flag: 'td' },
  { code: '+240', name: 'Equatorial Guinea', flag: 'gq' },
  { code: '+241', name: 'Gabon', flag: 'ga' },
  { code: '+242', name: 'Republic of the Congo', flag: 'cg' },
  { code: '+243', name: 'Democratic Republic of the Congo', flag: 'cd' },
  { code: '+244', name: 'Angola', flag: 'ao' },
  { code: '+245', name: 'Guinea-Bissau', flag: 'gw' },
  { code: '+246', name: 'British Indian Ocean Territory', flag: 'io' },
  { code: '+249', name: 'Sudan', flag: 'sd' },
  { code: '+211', name: 'South Sudan', flag: 'ss' },
  { code: '+212', name: 'Morocco', flag: 'ma' },
  { code: '+213', name: 'Algeria', flag: 'dz' },
  { code: '+216', name: 'Tunisia', flag: 'tn' },
  { code: '+218', name: 'Libya', flag: 'ly' },
  { code: '+220', name: 'Gambia', flag: 'gm' },
  { code: '+231', name: 'Liberia', flag: 'lr' },
  { code: '+232', name: 'Sierra Leone', flag: 'sl' },
  { code: '+233', name: 'Ghana', flag: 'gh' },
  { code: '+238', name: 'Cape Verde', flag: 'cv' },
  { code: '+239', name: 'Sao Tome and Principe', flag: 'st' },
  { code: '+252', name: 'Somalia', flag: 'so' },
  { code: '+253', name: 'Djibouti', flag: 'dj' },
  { code: '+259', name: 'Mayotte', flag: 'yt' },
  { code: '+264', name: 'Namibia', flag: 'na' },
  { code: '+266', name: 'South Africa', flag: 'za' },
  { code: '+269', name: 'Comoros', flag: 'km' },
  { code: '+290', name: 'Saint Helena', flag: 'sh' },
  { code: '+291', name: 'Eritrea', flag: 'er' },
  { code: '+297', name: 'Aruba', flag: 'aw' },
  { code: '+298', name: 'Faroe Islands', flag: 'fo' },
  { code: '+299', name: 'Greenland', flag: 'gl' },
  { code: '+1', name: 'Jamaica', flag: 'jm' },
  { code: '+1', name: 'Trinidad and Tobago', flag: 'tt' },
  { code: '+1', name: 'Barbados', flag: 'bb' },
  { code: '+1', name: 'Bahamas', flag: 'bs' },
  { code: '+1', name: 'Dominican Republic' },
  { code: '+1', name: 'Haiti' },
  { code: '+1', name: 'Cuba' },
  { code: '+1', name: 'Puerto Rico' },
  { code: '+506', name: 'Costa Rica' },
  { code: '+507', name: 'Panama' },
  { code: '+503', name: 'El Salvador' },
  { code: '+502', name: 'Guatemala' },
  { code: '+501', name: 'Belize' },
  { code: '+504', name: 'Honduras' },
  { code: '+505', name: 'Nicaragua' },
  { code: '+52', name: 'Mexico' },
  { code: '+55', name: 'Brazil' },
  { code: '+54', name: 'Argentina' },
  { code: '+56', name: 'Chile' },
  { code: '+57', name: 'Colombia' },
  { code: '+58', name: 'Venezuela' },
  { code: '+593', name: 'Ecuador' },
  { code: '+591', name: 'Bolivia' },
  { code: '+595', name: 'Paraguay' },
  { code: '+598', name: 'Uruguay' },
  { code: '+51', name: 'Peru' },
  { code: '+53', name: 'Cuba' },
  { code: '+55', name: 'Suriname' },
  { code: '+597', name: 'Guyana' },
  { code: '+599', name: 'Netherlands Antilles' },
  { code: '+354', name: 'Iceland' },
  { code: '+1', name: 'Bermuda' },
  { code: '+1', name: 'Cayman Islands' },
  { code: '+1', name: 'Virgin Islands' },
  { code: '+1', name: 'Antigua and Barbuda' },
  { code: '+1', name: 'Saint Kitts and Nevis' },
  { code: '+1', name: 'Saint Lucia' },
  { code: '+1', name: 'Saint Vincent and the Grenadines' },
  { code: '+1', name: 'Grenada' },
  { code: '+1', name: 'Dominica' },
  { code: '+1', name: 'Anguilla' },
  { code: '+1', name: 'Montserrat' },
  { code: '+1', name: 'Turks and Caicos Islands' },
  { code: '+1', name: 'British Virgin Islands' },
  { code: '+47', name: 'Svalbard and Jan Mayen' },
  { code: '+47', name: 'Norway' },
  { code: '+672', name: 'Australian External Territories' },
  { code: '+672', name: 'Antarctica' },
  { code: '+672', name: 'Norfolk Island' },
  { code: '+682', name: 'Cook Islands' },
  { code: '+683', name: 'Niue' },
  { code: '+685', name: 'Samoa' },
  { code: '+686', name: 'Kiribati' },
  { code: '+687', name: 'New Caledonia' },
  { code: '+688', name: 'Tuvalu' },
  { code: '+689', name: 'French Polynesia' },
  { code: '+690', name: 'Tokelau' },
  { code: '+691', name: 'Federated States of Micronesia' },
  { code: '+692', name: 'Marshall Islands' },
  { code: '+850', name: 'North Korea' },
  { code: '+852', name: 'Hong Kong' },
  { code: '+853', name: 'Macau' },
  { code: '+855', name: 'Cambodia' },
  { code: '+856', name: 'Laos' },
  { code: '+880', name: 'Bangladesh' },
  { code: '+886', name: 'Taiwan' },
  { code: '+960', name: 'Maldives' },
  { code: '+961', name: 'Lebanon' },
  { code: '+962', name: 'Jordan' },
  { code: '+963', name: 'Syria' },
  { code: '+964', name: 'Iraq' },
  { code: '+965', name: 'Kuwait' },
  { code: '+966', name: 'Saudi Arabia' },
  { code: '+967', name: 'Yemen' },
  { code: '+968', name: 'Oman' },
  { code: '+970', name: 'Palestine' },
  { code: '+971', name: 'United Arab Emirates' },
  { code: '+972', name: 'Israel' },
  { code: '+973', name: 'Bahrain' },
  { code: '+974', name: 'Qatar' },
  { code: '+975', name: 'Bhutan' },
  { code: '+976', name: 'Mongolia' },
  { code: '+977', name: 'Nepal' },
  { code: '+992', name: 'Tajikistan' },
  { code: '+993', name: 'Turkmenistan' },
  { code: '+994', name: 'Azerbaijan' },
  { code: '+995', name: 'Georgia' },
  { code: '+996', name: 'Kyrgyzstan' },
  { code: '+998', name: 'Uzbekistan' },
];
const outcomes = ['Interested', 'Follow-up Required', 'Converted', 'Not Interested', 'Ineligible', 'Other'];
const leadStatuses = ['New', 'Warm', 'Cold', 'Prospect', 'HOLD', 'Pending Agreement', 'Closed', 'Dead'];
const outcomeLeadStatuses = {
  Interested: 'Warm',
  'Follow-up Required': 'Prospect',
  Converted: 'Closed',
  'Not Interested': 'Dead',
  Ineligible: 'Dead',
};
const serviceLabels = {
  'Study Visas': 'Study',
  'Visitor Visas / Tourism Packages': 'Visit',
  'Immigration / PR': 'Immigration-PR',
  'Air Tickets Enquiries': 'Air Tickets',
  'Forex Enquiries': 'Forex',
};
const displayService = (service) => serviceLabels[service] || service || '';
const statusColor = (status) => ({
  Waiting: 'warning', Assigned: 'info', Accepted: 'info',
  'In Consultation': 'primary', 'Awaiting Feedback': 'warning', Completed: 'success',
}[status] || 'default');

export default function WalkInDesk({ onSaved }) {
  const [form, setForm] = useState({ name: '', mobile: '', gender: '', purpose: '', service: '', destination_country: '', countryCode: '+91' });
  const [matches, setMatches] = useState([]);
  const [leadId, setLeadId] = useState('');
  const [previousLeadId, setPreviousLeadId] = useState('');
  const [matchDialogOpen, setMatchDialogOpen] = useState(false);
  const [createNewService, setCreateNewService] = useState(false);
  const [preferredConsultantId, setPreferredConsultantId] = useState('');
  const [consultants, setConsultants] = useState([]);
  const [consultantId, setConsultantId] = useState('');
  const [visits, setVisits] = useState([]);
  const [loadingConsultants, setLoadingConsultants] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [feedbackVisit, setFeedbackVisit] = useState(null);
  const [viewVisit, setViewVisit] = useState(null);
  const [addOpen, setAddOpen] = useState(false); // "+ Add Walk-in" dialog
  const [assignmentVisit, setAssignmentVisit] = useState(null);
  const [assignmentConsultantId, setAssignmentConsultantId] = useState('');
  const [assignmentConsultants, setAssignmentConsultants] = useState([]);
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [feedback, setFeedback] = useState({ outcome: '', lead_status: '', summary: '', confirmed_service: '', country: '', followup_date: '', followup_time: '', closure_reason: '' });

  const fetchVisits = useCallback(async () => {
    try {
      const response = await fetch(`${API}/walk-ins/visits`, { headers: authHeaders() });
      const data = await response.json();
      if (data.success) setVisits(data.visits || []);
    } catch { /* retain the current queue during a temporary network issue */ }
  }, []);

  useEffect(() => {
    fetchVisits();
    const timer = window.setInterval(fetchVisits, 15000);
    return () => window.clearInterval(timer);
  }, [fetchVisits]);

  useEffect(() => {
    const digits = form.mobile.replace(/\D/g, '');
    setLeadId('');
    setPreviousLeadId('');
    setMatches([]);
    setMatchDialogOpen(false);
    setCreateNewService(false);
    if (digits.length < 10) { setMatches([]); return undefined; }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const fullMobile = `${form.countryCode}${form.mobile}`;
        const response = await fetch(`${API}/walk-ins/lookup?mobile=${encodeURIComponent(fullMobile)}`, { headers: authHeaders() });
        const data = await response.json();
        if (!cancelled) {
          const found = data.success ? data.matches || [] : [];
          setMatches(found);
          if (found.length) {
            setLeadId(String(found[0].id));
            setForm((current) => ({ ...current, name: current.name || found[0].lead_name || '', gender: current.gender || found[0].gender || '' }));
            setMatchDialogOpen(true);
          }
        }
      } catch { if (!cancelled) setMatches([]); }
    }, 350);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [form.mobile, form.countryCode]);

  useEffect(() => {
    setConsultants([]); setConsultantId('');
    if (!form.service || form.service === 'To Verify') return undefined;
    let cancelled = false;
    setLoadingConsultants(true);
    fetch(`${API}/walk-ins/consultants?service=${encodeURIComponent(form.service)}`, { headers: authHeaders() })
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return;
        if (data.success) {
          const available = data.consultants || [];
          setConsultants(available);
          if (preferredConsultantId && available.some((person) => String(person.id) === String(preferredConsultantId))) {
            setConsultantId(String(preferredConsultantId));
          }
        }
        else setError(data.message || 'Could not load checked-in consultants');
      })
      .catch(() => { if (!cancelled) setError('Could not load live HRMS check-ins'); })
      .finally(() => { if (!cancelled) setLoadingConsultants(false); });
    return () => { cancelled = true; };
  }, [form.service, preferredConsultantId]);

  const selectedMatch = useMemo(() => matches.find((item) => String(item.id) === String(leadId)), [matches, leadId]);
  const setField = (name) => (event) => setForm((current) => ({ ...current, [name]: event.target.value }));

  const continueExisting = () => {
    if (!selectedMatch) return;
    setCreateNewService(false);
    setPreferredConsultantId(selectedMatch.assigned_to ? String(selectedMatch.assigned_to) : '');
    setConsultantId('');
    const prevCountries = (() => { try { const ic = selectedMatch.interested_countries; const arr = typeof ic === 'string' ? JSON.parse(ic) : ic; return Array.isArray(arr) ? arr : []; } catch { return []; } })();
    setForm((current) => ({ ...current, name: selectedMatch.lead_name || current.name, gender: current.gender || selectedMatch.gender || '', service: displayService(selectedMatch.service_type), destination_country: current.destination_country || prevCountries[0] || '' }));
    setMatchDialogOpen(false);
  };

  const startNewService = () => {
    const customerName = selectedMatch?.lead_name || form.name;
    setCreateNewService(true);
    setPreviousLeadId(String(selectedMatch?.id || ''));
    setLeadId('');
    setPreferredConsultantId('');
    setConsultantId('');
    setForm((current) => ({ ...current, name: customerName, gender: current.gender || selectedMatch?.gender || '', service: '' }));
    setMatchDialogOpen(false);
  };

  const register = async (event) => {
    event.preventDefault(); setError(''); setMessage(''); setSaving(true);
    try {
      const fullMobile = `${form.countryCode}${form.mobile}`;
      const response = await fetch(`${API}/walk-ins/visits`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ ...form, mobile: fullMobile, lead_id: leadId || null, previous_lead_id: previousLeadId || null, consultant_id: consultantId || null, create_new_service: createNewService }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not register walk-in');
      setMessage('Walk-in checked in successfully.');
      setAddOpen(false);
      setForm({ name: '', mobile: '', gender: '', purpose: '', service: '', destination_country: '', countryCode: '+91' });
      setMatches([]); setLeadId(''); setConsultantId('');
      setPreviousLeadId('');
      setCreateNewService(false); setPreferredConsultantId('');
      await fetchVisits(); onSaved?.();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };

  const performAction = async (visit, action) => {
    setError(''); setMessage('');
    if (action === 'feedback') {
      setFeedbackVisit(visit);
      setFeedback({ outcome: '', lead_status: visit.lead_status || '', summary: '', confirmed_service: visit.service_type || '', country: '', followup_date: '', followup_time: '', closure_reason: '' });
      return;
    }
    try {
      const response = await fetch(`${API}/walk-ins/visits/${visit.id}/action`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not update visit');
      await fetchVisits();
    } catch (err) { setError(err.message); }
  };

  const submitFeedback = async (event) => {
    event.preventDefault(); if (!feedbackVisit) return; setError('');
    try {
      const response = await fetch(`${API}/walk-ins/visits/${feedbackVisit.id}/action`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ action: 'feedback', ...feedback }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not submit feedback');
      setFeedbackVisit(null);
      setFeedback({ outcome: '', lead_status: '', summary: '', confirmed_service: '', country: '', followup_date: '', followup_time: '', closure_reason: '' });
      await fetchVisits();
    } catch (err) { setError(err.message); }
  };

  const openVisit = async (visit) => {
    try {
      const response = await fetch(`${API}/walk-ins/visits/${visit.id}`, { headers: authHeaders() });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load visit');
      setViewVisit(data.visit);
    } catch (err) { setError(err.message); }
  };

  const openAssign = async (visit) => {
    setAssignmentVisit(visit); setAssignmentConsultantId(''); setAssignmentConsultants([]); setAssignmentLoading(true);
    try {
      const response = await fetch(`${API}/walk-ins/consultants?service=${encodeURIComponent(visit.service_type)}`, { headers: authHeaders() });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load checked-in consultants');
      setAssignmentConsultants((data.consultants || []).filter((person) => person.is_available));
    } catch (err) { setError(err.message); setAssignmentVisit(null); }
    finally { setAssignmentLoading(false); }
  };

  const assignVisitNow = async () => {
    if (!assignmentVisit || !assignmentConsultantId) return;
    try {
      const response = await fetch(`${API}/walk-ins/visits/${assignmentVisit.id}/assign`, {
        method: 'POST', headers: authHeaders(), body: JSON.stringify({ consultant_id: assignmentConsultantId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not assign visit');
      setAssignmentVisit(null); setMessage('Consultant assigned.'); await fetchVisits();
    } catch (err) { setError(err.message); }
  };

  const user = (() => { try { return JSON.parse(localStorage.getItem('vjc_invoice_user')) || {}; } catch { return {}; } })();
  const canManageWalkIns = ['mis-executive', 'chairman'].includes(String(user.role || '').toLowerCase());
  const queueStats = useMemo(() => ({
    total: visits.length,
    waiting: visits.filter((visit) => ['Waiting', 'Assigned'].includes(visit.status)).length,
    active: visits.filter((visit) => ['Accepted', 'In Consultation', 'Awaiting Feedback'].includes(visit.status)).length,
  }), [visits]);

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, boxSizing: 'border-box', mx: 'auto', pb: 3, px: { xs: 1.5, sm: 2.5 } }}>
      {/* Header Section */}
      <Box sx={{ mb: 2.5, pb: 1.5, borderBottom: '1px solid #e2e8f0' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2}>
          <Box>
            <Typography variant="h4" fontWeight={750} sx={{ color: '#172b4d', display: 'flex', alignItems: 'center', gap: 1, fontSize: { xs: 25, md: 29 }, letterSpacing: '-0.02em' }}>
              <BusinessIcon sx={{ fontSize: 28, color: '#0f9b8e' }} />
              Walk-In Desk
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Register visitors, manage assignments, and track consultation outcomes
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Counters */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 1.5, mb: 2.25 }}>
        {[
          { label: "Today's visits", value: queueStats.total },
          { label: 'Waiting', value: queueStats.waiting },
          { label: 'In progress', value: queueStats.active },
        ].map((stat) => (
          <Box key={stat.label} sx={{ bgcolor: '#fff', border: '1px solid #DCE4EC', borderRadius: '10px', p: 2 }}>
            <Typography variant="body2" sx={{ color: '#4F5F73' }}>{stat.label}</Typography>
            <Typography sx={{ fontSize: 32, fontWeight: 700, lineHeight: 1.2, color: '#17263A' }}>{stat.value ?? 0}</Typography>
          </Box>
        ))}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2, fontSize: '0.95rem' }}>{error}</Alert>}
      {message && <Alert severity="success" sx={{ mb: 3, borderRadius: 2, fontSize: '0.95rem' }}>{message}</Alert>}

      {/* Match Dialog */}
      <Dialog open={matchDialogOpen && matches.length > 0} onClose={() => {}} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ bgcolor: '#e3f2fd', color: '#1565c0', fontWeight: 700 }}>Existing Customer Found</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            This mobile number already appears in Leads. Select the previous enquiry to review its service and consultant.
          </Typography>
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel id="walkin-match-label">Previous Enquiry</InputLabel>
            <Select labelId="walkin-match-label" label="Previous Enquiry" value={leadId} onChange={(event) => setLeadId(String(event.target.value))}>
              {matches.map((match) => <MenuItem key={match.id} value={String(match.id)}>
                {match.lead_name} · {displayService(match.service_type) || 'Service not set'} · {match.status || 'New'}
              </MenuItem>)}
            </Select>
          </FormControl>
          {selectedMatch && (
            <Paper variant="outlined" sx={{ p: 2, mb: 1, borderRadius: 2, bgcolor: '#fafafa' }}>
              <Typography variant="body2" sx={{ mb: 0.5 }}><strong>Customer:</strong> {selectedMatch.lead_name}</Typography>
              <Typography variant="body2" sx={{ mb: 0.5 }}><strong>Gender:</strong> {selectedMatch.gender || 'Not specified'}</Typography>
              <Typography variant="body2" sx={{ mb: 0.5 }}><strong>Previous Service:</strong> {displayService(selectedMatch.service_type) || 'Not recorded'}</Typography>
              <Typography variant="body2" sx={{ mb: 0.5 }}><strong>Previous Consultant:</strong> {selectedMatch.consultant_name || 'Not assigned'}</Typography>
              <Typography variant="body2"><strong>Enquiry Status:</strong> {selectedMatch.status || 'New'}</Typography>
            </Paper>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 0, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <Button variant="outlined" onClick={startNewService} sx={{ borderRadius: 2 }}>Create New Service Enquiry</Button>
          <Button variant="contained" onClick={continueExisting} disabled={!selectedMatch} sx={{ bgcolor: '#1565c0', borderRadius: 2, '&:hover': { bgcolor: '#0d47a1' } }}>
            Continue Existing Enquiry
          </Button>
        </DialogActions>
      </Dialog>

      {/* Today's Walk-Ins Section */}
      <Box sx={{ display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <Box>
          <Typography variant="h5" fontWeight={750} sx={{ color: '#172b4d' }}>Today's Walk-Ins</Typography>
          <Typography variant="body2" color="text.secondary">Live visit status and consultant actions</Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center">
          <Chip size="small" variant="outlined" label={`${visits.length} ${visits.length === 1 ? 'visit' : 'visits'}`} sx={{ borderRadius: 2, fontWeight: 600 }} />
          {canManageWalkIns && (
            <Button
              variant="contained"
              startIcon={<AssignmentIcon />}
              onClick={() => setAddOpen(true)}
              sx={{ bgcolor: '#0f9b8e', borderRadius: 2, textTransform: 'none', fontWeight: 700, boxShadow: 'none', '&:hover': { bgcolor: '#0c7d72', boxShadow: 'none' } }}
            >
              + Add Walk-in
            </Button>
          )}
        </Stack>
      </Box>

      <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 2, border: '1px solid #DCE4EC', overflowX: 'auto', bgcolor: '#fff' }}>
        <Table size="small" sx={{
          '& .MuiTableCell-root': { borderBottom: '1px solid #E3EAF1', py: 1.25, px: 1.5, fontSize: 13.5, verticalAlign: 'middle' },
          '& .MuiTableHead-root .MuiTableCell-root': { bgcolor: '#EDF2F7', color: '#4F5F73', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap' },
        }}>
          <TableHead>
            <TableRow>
              <TableCell>Visitor / service</TableCell>
              <TableCell>Consultant</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Checked in</TableCell>
              <TableCell>Session started</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visits.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  No walk-ins for today. Checked-in visitors appear here with their live status.
                </TableCell>
              </TableRow>
            )}
            {visits.map((visit) => {
              const isAssigned = Number(visit.assigned_to) === Number(user.id);
              const status = visit.status === 'Assigned' ? 'Waiting' : visit.status;
              const btn = { textTransform: 'none', borderRadius: 2, fontWeight: 600, minHeight: 36 };
              return (
                <TableRow key={visit.id} hover>
                  <TableCell>
                    <Box sx={{ fontWeight: 600, color: '#174A85' }}>{visit.lead_name}</Box>
                    <Box sx={{ fontSize: 12, color: '#4F5F73' }}>
                      {[visit.contact_number, visit.purpose, displayService(visit.service_type)].filter(Boolean).join(' · ')}
                    </Box>
                  </TableCell>
                  <TableCell>{visit.consultant_name || 'Unassigned'}</TableCell>
                  <TableCell><Chip size="small" label={status} color={statusColor(status)} sx={{ fontWeight: 600 }} /></TableCell>
                  <TableCell>{visit.checked_in_at ? new Date(visit.checked_in_at).toLocaleString() : '—'}</TableCell>
                  <TableCell>{visit.started_at ? new Date(visit.started_at).toLocaleString() : '—'}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
                      <Button size="small" variant="outlined" onClick={() => openVisit(visit)} sx={btn}>View</Button>
                      {canManageWalkIns && ['Waiting', 'Assigned'].includes(visit.status) && (
                        <Button size="small" variant="outlined" onClick={() => openAssign(visit)} sx={btn}>Assign</Button>
                      )}
                      {isAssigned && visit.status === 'Assigned' && (
                        <Button size="small" variant="contained" onClick={() => performAction(visit, 'accept')} sx={{ ...btn, bgcolor: '#1565c0', '&:hover': { bgcolor: '#0d47a1' } }}>Accept</Button>
                      )}
                      {isAssigned && visit.status === 'Accepted' && (
                        <Button size="small" variant="contained" onClick={() => performAction(visit, 'start')} sx={{ ...btn, bgcolor: '#2e7d32', '&:hover': { bgcolor: '#1b5e20' } }}>Start</Button>
                      )}
                      {isAssigned && visit.status === 'In Consultation' && (
                        <Button size="small" variant="contained" onClick={() => performAction(visit, 'end')} sx={{ ...btn, bgcolor: '#f57c00', '&:hover': { bgcolor: '#e65100' } }}>End</Button>
                      )}
                      {isAssigned && visit.status === 'Awaiting Feedback' && (
                        <Button size="small" variant="contained" onClick={() => performAction(visit, 'feedback')} sx={{ ...btn, bgcolor: '#1565c0', '&:hover': { bgcolor: '#0d47a1' } }}>Feedback</Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Registration Form */}
      {canManageWalkIns && (
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="md" PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogContent sx={{ p: 0 }}>
        <Card id="walkin-registration-form" elevation={0} sx={{ mb: 3, borderRadius: 2, overflow: 'hidden', border: '1px solid #dbe5ee', scrollMarginTop: 24 }}>
          <Box sx={{ px: 2.5, py: 1.75, background: 'linear-gradient(110deg, #0f766e 0%, #0f9b8e 100%)' }}>
            <Typography variant="h6" fontWeight={700} sx={{ color: '#fff', display: 'flex', alignItems: 'center', gap: 1 }}>
              <AssignmentIcon />
              Register a Visitor
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.35, color: 'rgba(255,255,255,0.88)' }}>
              Enter visitor details and assign an available consultant
            </Typography>
          </Box>
          <CardContent sx={{ p: { xs: 1.75, md: 2.25 } }}>
            <Box component="form" onSubmit={register}>
              <Grid container spacing={3}>
                {/* Visitor Details */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <Box sx={{ p: 2.5, bgcolor: '#fafafa', borderRadius: 2, border: '1px solid #e0e0e0' }}>
                    <Typography variant="subtitle1" fontWeight={700} color="#1565c0" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <PersonIcon />
                      Visitor Details
                    </Typography>
                    <Stack spacing={2}>
                      <TextField
                        required
                        fullWidth
                        label="Customer Name"
                        value={form.name}
                        onChange={setField('name')}
                        sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                        InputProps={{
                          startAdornment: <PersonIcon sx={{ mr: 1, color: '#1565c0' }} />,
                        }}
                      />
                      <Stack direction="row" spacing={1.5}>
                        <FormControl sx={{ minWidth: 160 }}>
                          <InputLabel id="walkin-countrycode-label">Country Code</InputLabel>
                          <Select
                            labelId="walkin-countrycode-label"
                            label="Country Code"
                            value={form.countryCode}
                            onChange={setField('countryCode')}
                            sx={{ borderRadius: 2 }}
                            renderValue={(selected) => {
                              const country = countryCodes.find((c) => c.code === selected);
                              return country ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <img
                                    src={`https://flagcdn.com/w40/${country.flag}.png`}
                                    alt={country.name}
                                    style={{ width: 20, height: 14, borderRadius: 1, objectFit: 'cover' }}
                                  />
                                  <span>{country.code}</span>
                                </Box>
                              ) : selected;
                            }}
                          >
                            {countryCodes.map((country) => (
                              <MenuItem key={country.code} value={country.code}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                  <img
                                    src={`https://flagcdn.com/w40/${country.flag}.png`}
                                    alt={country.name}
                                    style={{ width: 24, height: 16, borderRadius: 2, objectFit: 'cover' }}
                                  />
                                  <Box>
                                    <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>{country.name}</Typography>
                                    <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1 }}>{country.code}</Typography>
                                  </Box>
                                </Box>
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                        <TextField
                          required
                          fullWidth
                          label="Mobile Number"
                          value={form.mobile}
                          onChange={setField('mobile')}
                          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                          InputProps={{
                            startAdornment: <PhoneIcon sx={{ mr: 1, color: '#1565c0' }} />,
                          }}
                        />
                      </Stack>
                      <FormControl fullWidth>
                        <InputLabel id="walkin-gender-label">Gender (Optional)</InputLabel>
                        <Select
                          labelId="walkin-gender-label"
                          label="Gender (Optional)"
                          value={form.gender}
                          onChange={setField('gender')}
                          sx={{ borderRadius: 2 }}
                        >
                          <MenuItem value="Male">Male</MenuItem>
                          <MenuItem value="Female">Female</MenuItem>
                          <MenuItem value="Other">Other</MenuItem>
                        </Select>
                      </FormControl>
                      {selectedMatch && !createNewService && (
                        <Alert severity="info" sx={{ borderRadius: 2 }}>
                          This visit will continue <strong>{selectedMatch.lead_name}</strong>'s existing <strong>{displayService(selectedMatch.service_type) || 'enquiry'}</strong>; no duplicate lead will be created.
                        </Alert>
                      )}
                      {createNewService && (
                        <Alert severity="info" sx={{ borderRadius: 2 }}>
                          This will create a new service enquiry for the existing customer. Choose a different service below.
                        </Alert>
                      )}
                      <FormControl fullWidth required>
                        <InputLabel id="walkin-purpose-label">Purpose</InputLabel>
                        <Select
                          labelId="walkin-purpose-label"
                          label="Purpose"
                          value={form.purpose}
                          onChange={setField('purpose')}
                          sx={{ borderRadius: 2 }}
                        >
                          {purposes.map((purpose) => <MenuItem key={purpose} value={purpose}>{purpose}</MenuItem>)}
                        </Select>
                      </FormControl>
                      <FormControl fullWidth required>
                        <InputLabel id="walkin-service-label">Service</InputLabel>
                        <Select
                          labelId="walkin-service-label"
                          label="Service"
                          value={form.service}
                          onChange={setField('service')}
                          disabled={Boolean(selectedMatch && !createNewService && form.service)}
                          sx={{ borderRadius: 2 }}
                        >
                          {form.service && !services.includes(form.service) && <MenuItem value={form.service}>{form.service}</MenuItem>}
                          {services.map((service) => <MenuItem key={service} value={service}>{service}</MenuItem>)}
                        </Select>
                      </FormControl>
                      <FormControl fullWidth>
                        <InputLabel id="walkin-destination-label">Destination Country</InputLabel>
                        <Select
                          labelId="walkin-destination-label"
                          label="Destination Country"
                          value={form.destination_country}
                          onChange={setField('destination_country')}
                          sx={{ borderRadius: 2 }}
                        >
                          <MenuItem value="">— Select —</MenuItem>
                          {COUNTRIES.map((country) => <MenuItem key={country} value={country}>{country}</MenuItem>)}
                        </Select>
                      </FormControl>
                    </Stack>
                  </Box>
                </Grid>

                {/* Consultant Assignment */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <Box sx={{ p: 2.5, bgcolor: '#fafafa', borderRadius: 2, border: '1px solid #e0e0e0' }}>
                    <Typography variant="subtitle1" fontWeight={700} color="#1565c0" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <BusinessIcon />
                      Consultant Assignment
                    </Typography>
                    <Stack spacing={2}>
                      <FormControl fullWidth disabled={!form.service || form.service === 'To Verify' || loadingConsultants || consultants.length === 0}>
                        <InputLabel id="walkin-consultant-label">Consultant (HRMS Checked In)</InputLabel>
                        <Select
                          labelId="walkin-consultant-label"
                          label="Consultant (HRMS Checked In)"
                          value={consultantId}
                          onChange={(event) => setConsultantId(event.target.value)}
                          sx={{ borderRadius: 2 }}
                        >
                          <MenuItem value="">{loadingConsultants ? 'Loading live attendance…' : 'Auto-assign first available'}</MenuItem>
                          {consultants.map((person) => (
                            <MenuItem key={person.id} value={person.id} disabled={!person.is_available}>
                              {person.name} — {person.availability_reason}{person.department ? ` · ${person.department}` : ''}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      {loadingConsultants ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                          <CircularProgress size={28} />
                        </Box>
                      ) : form.service && form.service !== 'To Verify' && consultants.filter((person) => person.is_available).length === 0 && (
                        <Alert severity="warning" sx={{ borderRadius: 2 }}>
                          {consultants.length ? 'HRMS check-ins were found, but none currently pass the CRM team and availability checks.' : 'No HRMS employees are currently checked in for this service.'}
                        </Alert>
                      )}
                      {consultants.length > 0 && (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                          {consultants.map((person) => (
                            <Chip
                              key={`availability-${person.id}`}
                              size="small"
                              color={person.is_available ? 'success' : 'warning'}
                              label={`${person.name}: ${person.availability_reason}`}
                              sx={{ borderRadius: 1.5 }}
                            />
                          ))}
                        </Box>
                      )}
                      <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        Only checked-in consultants who are available for this service can be assigned.
                      </Typography>
                      <Box sx={{ p: 2, bgcolor: '#e3f2fd', borderRadius: 2, border: '1px solid #bbdefb' }}>
                        <Stack direction="row" alignItems="center" justifyContent="space-between">
                          <Box>
                            <Typography variant="caption" color="text.secondary" fontWeight={600}>Status After Check-in</Typography>
                            <Typography variant="body2" fontWeight={700} color="#1565c0">Waiting for Consultant</Typography>
                          </Box>
                          <Chip size="small" color="warning" label="Waiting" sx={{ fontWeight: 600 }} />
                        </Stack>
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        Check-in time is recorded by the server when you register.
                      </Typography>
                    </Stack>
                  </Box>
                </Grid>
              </Grid>
              <Button
                type="submit"
                variant="contained"
                disabled={saving || !form.service || (form.service !== 'To Verify' && loadingConsultants)}
                sx={{
                  mt: 3,
                  px: 4,
                  py: 1.2,
                  borderRadius: 2,
                  bgcolor: '#1565c0',
                  fontWeight: 700,
                  textTransform: 'none',
                  fontSize: '1rem',
                  boxShadow: '0 4px 12px rgba(21, 101, 192, 0.3)',
                  '&:hover': {
                    bgcolor: '#0d47a1',
                    boxShadow: '0 6px 16px rgba(21, 101, 192, 0.4)',
                  },
                  '&:disabled': {
                    bgcolor: '#bdbdbd',
                  },
                }}
                startIcon={saving ? <CircularProgress size={20} color="inherit" /> : <CheckCircleIcon />}
              >
                {saving ? 'Registering…' : 'Register Walk-In'}
              </Button>
            </Box>
          </CardContent>
        </Card>
      </DialogContent>
      </Dialog>
      )}

      {/* Assignment Dialog */}
      <Dialog open={Boolean(assignmentVisit)} onClose={() => setAssignmentVisit(null)} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ bgcolor: '#e3f2fd', color: '#1565c0', fontWeight: 700 }}>Assign Walk-In Consultant</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" sx={{ mb: 2, fontWeight: 600 }}>{assignmentVisit?.lead_name} · {assignmentVisit?.service_type}</Typography>
          {assignmentLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
              <CircularProgress size={28} />
            </Box>
          ) : assignmentConsultants.length ? (
            <FormControl fullWidth>
              <InputLabel id="walkin-reassign-label">Checked-in Available Consultant</InputLabel>
              <Select labelId="walkin-reassign-label" label="Checked-in Available Consultant" value={assignmentConsultantId} onChange={(event) => setAssignmentConsultantId(event.target.value)}>
                {assignmentConsultants.map((person) => <MenuItem key={person.id} value={person.id}>{person.name} · Available · Checked in</MenuItem>)}
              </Select>
            </FormControl>
          ) : (
            <Alert severity="warning" sx={{ borderRadius: 2 }}>No checked-in consultant is available for this service.</Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setAssignmentVisit(null)} sx={{ borderRadius: 2 }}>Cancel</Button>
          <Button variant="contained" disabled={!assignmentConsultantId || assignmentLoading} onClick={assignVisitNow} sx={{ bgcolor: '#1565c0', borderRadius: 2, '&:hover': { bgcolor: '#0d47a1' } }}>
            Assign
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Visit Dialog */}
      <Dialog open={Boolean(viewVisit)} onClose={() => setViewVisit(null)} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ bgcolor: '#e3f2fd', color: '#1565c0', fontWeight: 700 }}>Walk-In Visit Details</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {viewVisit && (
            <Stack spacing={1.5}>
              <Typography><strong>Customer:</strong> {viewVisit.lead_name} · {viewVisit.contact_number}</Typography>
              <Typography><strong>Service / Purpose:</strong> {viewVisit.service_type} · {viewVisit.purpose}</Typography>
              <Typography><strong>Status:</strong> {viewVisit.status}</Typography>
              <Typography><strong>Server Check-in:</strong> {new Date(viewVisit.checked_in_at).toLocaleString()}</Typography>
              {viewVisit.accepted_at && <Typography><strong>Accepted:</strong> {new Date(viewVisit.accepted_at).toLocaleString()}</Typography>}
              {viewVisit.started_at && <Typography color="#2e7d32"><strong>Session Started:</strong> {new Date(viewVisit.started_at).toLocaleString()}</Typography>}
              {viewVisit.ended_at && <Typography><strong>Session Ended:</strong> {new Date(viewVisit.ended_at).toLocaleString()}</Typography>}
              {viewVisit.feedback_at && <Typography><strong>Feedback Submitted:</strong> {new Date(viewVisit.feedback_at).toLocaleString()}</Typography>}
              <Typography><strong>Consultant:</strong> {viewVisit.consultant_name || 'Unassigned'}</Typography>
              <Divider />
              <Typography variant="subtitle2" fontWeight={700} color="#1565c0">Visit Timeline</Typography>
              {(viewVisit.events || []).map((event) => (
                <Typography key={event.id} variant="body2" sx={{ pl: 2, borderLeft: '2px solid #e3f2fd' }}>
                  {event.event_type.replaceAll('_', ' ')} · {new Date(event.created_at).toLocaleString()}
                </Typography>
              ))}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          {viewVisit?.lead_id && (
            <Button onClick={() => window.open(leadHistoryUrl(viewVisit.lead_id), "_blank")} sx={{ borderRadius: 2 }}>
              Open Lead History
            </Button>
          )}
          <Button onClick={() => setViewVisit(null)} sx={{ borderRadius: 2 }}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Feedback Dialog */}
      <Dialog open={Boolean(feedbackVisit)} onClose={() => setFeedbackVisit(null)} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3 } }}>
        <Box component="form" onSubmit={submitFeedback}>
          <DialogTitle sx={{ bgcolor: '#e3f2fd', color: '#1565c0', fontWeight: 700 }}>Consultation Feedback · {feedbackVisit?.lead_name}</DialogTitle>
          <DialogContent sx={{ pt: 2 }}>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <FormControl required fullWidth>
                <InputLabel id="walkin-outcome-label">Outcome</InputLabel>
                <Select labelId="walkin-outcome-label" label="Outcome" value={feedback.outcome} onChange={(event) => {
                  const outcome = event.target.value;
                  setFeedback((current) => ({ ...current, outcome, lead_status: outcomeLeadStatuses[outcome] || current.lead_status || feedbackVisit?.lead_status || '' }));
                }}>
                  {outcomes.map((outcome) => <MenuItem key={outcome} value={outcome}>{outcome}</MenuItem>)}
                </Select>
              </FormControl>
              <FormControl required fullWidth>
                <InputLabel id="walkin-lead-status-label">CRM Lead Status</InputLabel>
                <Select labelId="walkin-lead-status-label" label="CRM Lead Status" value={feedback.lead_status} onChange={(event) => setFeedback((current) => ({ ...current, lead_status: event.target.value }))}>
                  {leadStatuses.map((status) => <MenuItem key={status} value={status}>{status}</MenuItem>)}
                </Select>
              </FormControl>
              <Alert severity="info" sx={{ borderRadius: 2 }}>The selected status and feedback will be saved to the existing CRM lead and shown in Lead History. Any follow-up date/time will be added to the existing lead calendar.</Alert>
              <TextField required fullWidth multiline minRows={3} label="Discussion Summary" value={feedback.summary} onChange={(event) => setFeedback((current) => ({ ...current, summary: event.target.value }))} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
              <TextField fullWidth label="Confirmed Service" value={feedback.confirmed_service} onChange={(event) => setFeedback((current) => ({ ...current, confirmed_service: event.target.value }))} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
              <TextField fullWidth label="Country (if relevant)" value={feedback.country} onChange={(event) => setFeedback((current) => ({ ...current, country: event.target.value }))} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
              {['Interested', 'Follow-up Required'].includes(feedback.outcome) ? (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <TextField required fullWidth type="date" label="Follow-up Date" InputLabelProps={{ shrink: true }} value={feedback.followup_date} onChange={(event) => setFeedback((current) => ({ ...current, followup_date: event.target.value }))} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
                  <TextField required fullWidth type="time" label="Follow-up Time" InputLabelProps={{ shrink: true }} value={feedback.followup_time} onChange={(event) => setFeedback((current) => ({ ...current, followup_time: event.target.value }))} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
                </Stack>
              ) : feedback.outcome && (
                <TextField required fullWidth multiline label="Closure Reason" value={feedback.closure_reason} onChange={(event) => setFeedback((current) => ({ ...current, closure_reason: event.target.value }))} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setFeedbackVisit(null)} sx={{ borderRadius: 2 }}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: '#1565c0', borderRadius: 2, '&:hover': { bgcolor: '#0d47a1' } }}>
              Submit Feedback
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
