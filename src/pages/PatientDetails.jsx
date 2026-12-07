import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Grid from '@mui/material/Grid2';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
                startIcon={<PrintIcon />}
                onClick={() => setInvoiceOpen(true)}
                disabled={details.length === 0}
              >
                Invoice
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
                  <TableCell colSpan={9} align="center" sx={{ py: 4, color: 'text.secondary' }}>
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

      <Dialog open={invoiceOpen} onClose={() => setInvoiceOpen(false)} maxWidth="sm" fullWidth>
        <DialogContent className="invoice-print">
          <Box sx={{ textAlign: 'center', mb: 2 }}>
            <Typography variant="h5">VetCare Clinic</Typography>
            <Typography variant="body2" color="text.secondary">
              Invoice · {new Date().toLocaleDateString()}
            </Typography>
          </Box>
          <Typography variant="body2"><strong>Patient:</strong> {patient.patientName} ({patient.species})</Typography>
          <Typography variant="body2"><strong>Owner:</strong> {patient.ownerName} · {patient.mobileNumber}</Typography>
          <Table size="small" sx={{ mt: 2 }}>
            <TableHead>
              <TableRow>
                <TableCell>Item</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">MRP</TableCell>
                <TableCell align="right">Amount</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {details.map((d) => {
                const qty = d.quantity ?? 1;
                return (
                  <TableRow key={d._id}>
                    <TableCell>{d.name} ({d.brand})</TableCell>
                    <TableCell align="right">{qty}</TableCell>
                    <TableCell align="right">₹{d.mrp}</TableCell>
                    <TableCell align="right">₹{(d.mrp * qty).toFixed(2)}</TableCell>
                  </TableRow>
                );
              })}
              <TableRow>
                <TableCell colSpan={3} align="right"><strong>Total</strong></TableCell>
                <TableCell align="right">
                  <strong>₹{details.reduce((s, d) => s + d.mrp * (d.quantity ?? 1), 0).toFixed(2)}</strong>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInvoiceOpen(false)}>Close</Button>
          <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
            Print
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PatientDetails;
