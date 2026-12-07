import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Grid from '@mui/material/Grid2';
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PrintIcon from '@mui/icons-material/Print';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import { toast } from 'react-toastify';
import api from '../api/client';

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString() : '—';

const PatientDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [invoiceNo, setInvoiceNo] = useState('');
  const [doctorName, setDoctorName] = useState(
    () => localStorage.getItem('vetcareDoctorName') || ''
  );
  const [remark, setRemark] = useState('');
  const [markingPaid, setMarkingPaid] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const fetchPatientDetails = async () => {
    try {
      const res = await api.get(`/patients/get-details/${id}`);
      setData(res.data);
    } catch (error) {
      setNotFound(true);
    }
  };

  useEffect(() => {
    fetchPatientDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const openEdit = () => {
    const { ownerName, patientName, species, age, sex, mobileNumber } = data.patient;
    setEditForm({ ownerName, patientName, species, age, sex, mobileNumber });
    setEditOpen(true);
  };

  const handleEditSave = async () => {
    try {
      await api.put(`/patients/${id}`, editForm);
      toast.success('Patient updated');
      setEditOpen(false);
      fetchPatientDetails();
    } catch (error) {
      toast.error('Failed to update patient');
    }
  };

  const openInvoice = () => {
    // Default to billing items that haven't been paid yet
    setSelectedIds(data.details.filter((d) => !d.paid).map((d) => d._id));
    setInvoiceNo(`INV-${Date.now().toString(36).toUpperCase()}`);
    setRemark('');
    setInvoiceOpen(true);
  };

  const toggleItem = (detailId) => {
    setSelectedIds((prev) =>
      prev.includes(detailId) ? prev.filter((x) => x !== detailId) : [...prev, detailId]
    );
  };

  const handleDoctorChange = (e) => {
    setDoctorName(e.target.value);
    localStorage.setItem('vetcareDoctorName', e.target.value);
  };

  const handleTogglePaid = async (markPaid) => {
    setMarkingPaid(true);
    try {
      await api.put('/details/mark-paid', { ids: selectedIds, paid: markPaid });
      toast.success(markPaid ? 'Marked as paid' : 'Marked as unpaid');
      await fetchPatientDetails();
    } catch (error) {
      toast.error('Failed to update payment status');
    } finally {
      setMarkingPaid(false);
    }
  };

  const handleDeleteDetail = async (detail) => {
    try {
      await api.delete(`/details/${detail._id}`);
      toast.success('Visit detail deleted');
      fetchPatientDetails();
    } catch (error) {
      toast.error('Failed to delete detail');
    }
  };

  if (notFound) {
    return (
      <Box>
        <Typography variant="h6">Patient not found</Typography>
        <Button startIcon={<ArrowBackIcon />} sx={{ mt: 2 }} onClick={() => navigate('/patients/records')}>
          Back to records
        </Button>
      </Box>
    );
  }

  if (!data) {
    return <Typography>Loading patient details...</Typography>;
  }

  const { patient, details } = data;
  const selectedItems = details.filter((d) => selectedIds.includes(d._id));
  const selectedTotal = selectedItems.reduce((s, d) => s + d.mrp * (d.quantity ?? 1), 0);
  const allSelectedPaid = selectedItems.length > 0 && selectedItems.every((d) => d.paid);

  return (
    <Box sx={{ maxWidth: 960, mx: 'auto' }}>
      <Button startIcon={<ArrowBackIcon />} sx={{ mb: 2 }} onClick={() => navigate('/patients/records')}>
        Back to records
      </Button>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h5">{patient.patientName}</Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                startIcon={<ReceiptLongIcon />}
                onClick={openInvoice}
                disabled={details.length === 0}
              >
                Create Invoice
              </Button>
              <Button variant="outlined" startIcon={<EditIcon />} onClick={openEdit}>
                Edit
              </Button>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => navigate(`/add-details/${id}`)}
              >
                Add Details
              </Button>
            </Box>
          </Box>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Typography variant="body2" color="text.secondary">Owner</Typography>
              <Typography>{patient.ownerName}</Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Typography variant="body2" color="text.secondary">Mobile</Typography>
              <Typography>{patient.mobileNumber}</Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Typography variant="body2" color="text.secondary">Species</Typography>
              <Typography>{patient.species}</Typography>
            </Grid>
            <Grid size={{ xs: 6, md: 4 }}>
              <Typography variant="body2" color="text.secondary">Sex</Typography>
              <Typography>{patient.sex}</Typography>
            </Grid>
            <Grid size={{ xs: 6, md: 4 }}>
              <Typography variant="body2" color="text.secondary">Age</Typography>
              <Typography>{patient.age}</Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Typography variant="h6" gutterBottom>
        Visit Details
      </Typography>
      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Brand</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">MRP</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell>Date Added</TableCell>
                <TableCell>Next Appointment</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right"></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {details.map((detail) => {
                const qty = detail.quantity ?? 1;
                return (
                  <TableRow key={detail._id} hover>
                    <TableCell>{detail.name}</TableCell>
                    <TableCell>
                      <Chip
                        label={detail.type}
                        size="small"
                        color={detail.type === 'vaccine' ? 'secondary' : 'primary'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>{detail.brand}</TableCell>
                    <TableCell align="right">{qty}</TableCell>
                    <TableCell align="right">{detail.mrp}</TableCell>
                    <TableCell align="right">₹{(detail.mrp * qty).toFixed(2)}</TableCell>
                    <TableCell>{formatDate(detail.dateAdded)}</TableCell>
                    <TableCell>{formatDate(detail.nextAppointmentDate)}</TableCell>
                    <TableCell>
                      <Chip
                        label={detail.paid ? 'Paid' : 'Unpaid'}
                        size="small"
                        color={detail.paid ? 'success' : 'default'}
                        variant={detail.paid ? 'filled' : 'outlined'}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton size="small" color="error" onClick={() => setDeleting(detail)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
              {details.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    No visit details yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {details.length > 0 && (
          <Box sx={{ p: 2, textAlign: 'right' }}>
            <Typography variant="subtitle1">
              Total: ₹{details.reduce((sum, d) => sum + d.mrp * (d.quantity ?? 1), 0).toFixed(2)}
            </Typography>
          </Box>
        )}
      </Card>

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Patient</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField label="Owner Name" value={editForm.ownerName || ''} onChange={(e) => setEditForm((p) => ({ ...p, ownerName: e.target.value }))} fullWidth />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField label="Mobile Number" value={editForm.mobileNumber || ''} onChange={(e) => setEditForm((p) => ({ ...p, mobileNumber: e.target.value }))} fullWidth />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField label="Patient Name" value={editForm.patientName || ''} onChange={(e) => setEditForm((p) => ({ ...p, patientName: e.target.value }))} fullWidth />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField label="Species" value={editForm.species || ''} onChange={(e) => setEditForm((p) => ({ ...p, species: e.target.value }))} fullWidth />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField label="Age" type="number" value={editForm.age ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, age: e.target.value }))} fullWidth />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField label="Sex" select value={editForm.sex || ''} onChange={(e) => setEditForm((p) => ({ ...p, sex: e.target.value }))} fullWidth>
                <MenuItem value="Male">Male</MenuItem>
                <MenuItem value="Female">Female</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleEditSave}>Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
        <DialogTitle>Delete visit detail?</DialogTitle>
        <DialogContent>
          {deleting && `Delete ${deleting.name} (${deleting.brand}) recorded on ${formatDate(deleting.dateAdded)}?`}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleting(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={async () => {
              await handleDeleteDetail(deleting);
              setDeleting(null);
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={invoiceOpen} onClose={() => setInvoiceOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle className="no-print">Create Invoice</DialogTitle>
        <DialogContent>
          {/* Controls — not part of the printed invoice */}
          <Box className="no-print" sx={{ mb: 2 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Doctor Name"
                  value={doctorName}
                  onChange={handleDoctorChange}
                  placeholder="e.g. Dr. Sharma"
                  fullWidth
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Remark (optional)"
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  fullWidth
                />
              </Grid>
            </Grid>
            <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
              Items to bill — total applies to selected items only
            </Typography>
            <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
              {details.map((d) => (
                <Box
                  key={d._id}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.25 }}
                >
                  <Checkbox
                    size="small"
                    checked={selectedIds.includes(d._id)}
                    onChange={() => toggleItem(d._id)}
                  />
                  <Typography variant="body2" sx={{ flexGrow: 1 }}>
                    {d.name} ({d.brand}) · {formatDate(d.dateAdded)}
                  </Typography>
                  {d.paid && <Chip label="Paid" size="small" color="success" />}
                  <Typography variant="body2" sx={{ minWidth: 70, textAlign: 'right' }}>
                    ₹{(d.mrp * (d.quantity ?? 1)).toFixed(2)}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>

          {/* Printable invoice document */}
          <Box
            className="invoice-print"
            sx={{
              position: 'relative',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1,
              p: 3,
            }}
          >
            {allSelectedPaid && (
              <Box
                sx={{
                  position: 'absolute',
                  top: '45%',
                  left: '50%',
                  transform: 'translate(-50%, -50%) rotate(-20deg)',
                  border: '4px solid',
                  borderColor: 'success.main',
                  color: 'success.main',
                  fontSize: 44,
                  fontWeight: 800,
                  letterSpacing: 8,
                  px: 4,
                  py: 0.5,
                  borderRadius: 2,
                  opacity: 0.3,
                  pointerEvents: 'none',
                }}
              >
                PAID
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
              <Box>
                <Typography variant="h5">VetCare Clinic</Typography>
                <Typography variant="body2" color="text.secondary">
                  Veterinary Invoice
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="body2"><strong>{invoiceNo}</strong></Typography>
                <Typography variant="body2" color="text.secondary">
                  {new Date().toLocaleDateString()}
                </Typography>
              </Box>
            </Box>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={1} sx={{ mb: 2 }}>
              <Grid size={{ xs: 6 }}>
                <Typography variant="body2"><strong>Billed To:</strong> {patient.ownerName}</Typography>
                <Typography variant="body2" color="text.secondary">{patient.mobileNumber}</Typography>
              </Grid>
              <Grid size={{ xs: 6 }} sx={{ textAlign: 'right' }}>
                <Typography variant="body2">
                  <strong>Patient:</strong> {patient.patientName} ({patient.species}, {patient.age}y {patient.sex})
                </Typography>
              </Grid>
            </Grid>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Item</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">MRP</TableCell>
                  <TableCell align="right">Amount</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {selectedItems.map((d, i) => {
                  const qty = d.quantity ?? 1;
                  return (
                    <TableRow key={d._id}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>{d.name} ({d.brand})</TableCell>
                      <TableCell>{formatDate(d.dateAdded)}</TableCell>
                      <TableCell align="right">{qty}</TableCell>
                      <TableCell align="right">₹{d.mrp}</TableCell>
                      <TableCell align="right">₹{(d.mrp * qty).toFixed(2)}</TableCell>
                    </TableRow>
                  );
                })}
                {selectedItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      No items selected
                    </TableCell>
                  </TableRow>
                )}
                <TableRow>
                  <TableCell colSpan={5} align="right"><strong>Total</strong></TableCell>
                  <TableCell align="right">
                    <strong>₹{selectedTotal.toFixed(2)}</strong>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            {remark && (
              <Typography variant="body2" sx={{ mt: 2 }}>
                <strong>Remark:</strong> {remark}
              </Typography>
            )}
            <Box sx={{ mt: 5, display: 'flex', justifyContent: 'flex-end' }}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="body2" sx={{ mb: 4 }}>
                  {doctorName || '________________'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Doctor's Signature
                </Typography>
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions className="no-print">
          <Button onClick={() => setInvoiceOpen(false)}>Close</Button>
          <Button
            onClick={() => handleTogglePaid(!allSelectedPaid)}
            disabled={markingPaid || selectedItems.length === 0}
            color={allSelectedPaid ? 'warning' : 'success'}
          >
            {markingPaid ? 'Saving...' : allSelectedPaid ? 'Mark as Unpaid' : 'Mark as Paid'}
          </Button>
          <Button
            variant="contained"
            startIcon={<PrintIcon />}
            onClick={() => window.print()}
            disabled={selectedItems.length === 0}
          >
            Print / Save PDF
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PatientDetails;
