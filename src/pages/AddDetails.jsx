import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Grid from '@mui/material/Grid2';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { toast } from 'react-toastify';
import api, { notify } from '../api/client';

const AddDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [type, setType] = useState('');
  const [items, setItems] = useState([]);
  const [selectedStockId, setSelectedStockId] = useState('');
  const [quantityGiven, setQuantityGiven] = useState(1);
  const [nextAppointmentDate, setNextAppointmentDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const nameKey = type === 'medicine' ? 'medicineName' : 'vaccineName';
  const stockEndpoint = type ? `/${type}-stock` : null;
  const selected = items.find((item) => item._id === selectedStockId);

  useEffect(() => {
    const fetchItems = async () => {
      if (!stockEndpoint) return;
      try {
        const res = await api.get(stockEndpoint);
        // FEFO: soonest-expiring batches first
        const sorted = res.data
          .slice()
          .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
        setItems(sorted);
        // Auto-select the first batch that has stock
        const first = sorted.find((item) => item.quantity > 0);
        if (first) setSelectedStockId(first._id);
      } catch (err) {
        toast.error('Failed to load stock items');
      }
    };
    fetchItems();
  }, [stockEndpoint]);

  const handleTypeChange = (e) => {
    setType(e.target.value);
    setSelectedStockId('');
    setItems([]);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const given = parseInt(quantityGiven, 10) || 0;
    if (!type || !selected) {
      setError(`Please select a ${type || 'stock'} item`);
      return;
    }
    if (given < 1) {
      setError('Quantity must be at least 1');
      return;
    }
    if (given > selected.quantity) {
      setError(`Only ${selected.quantity} unit(s) available in stock`);
      return;
    }

    setSaving(true);
    try {
      const patientRes = await api.get(`/patients/get-details/${id}`);
      const { ownerName, patientName, species, age, sex, mobileNumber } = patientRes.data.patient;

      await api.post(`/details/${id}`, {
        type,
        name: selected[nameKey],
        brand: selected.brandName,
        mrp: selected.mrp,
        quantity: given,
        nextAppointmentDate: nextAppointmentDate || undefined,
        ownerName,
        patientName,
        species,
        age,
        sex,
        mobileNumber,
      });

      const newQuantity = selected.quantity - given;
      if (newQuantity > 0) {
        await api.put(`${stockEndpoint}/put/${selected._id}`, { quantity: newQuantity });
      } else {
        await api.delete(`${stockEndpoint}/delete/${selected._id}`);
      }

      notify(`Visit recorded for ${patientName}: ${given}x ${selected[nameKey]}`);

      toast.success('Details added and stock updated');
      navigate(`/patients/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto' }}>
      <Button startIcon={<ArrowBackIcon />} sx={{ mb: 2 }} onClick={() => navigate(`/patients/${id}`)}>
        Back to patient
      </Button>
      <Typography variant="h5" gutterBottom>
        Add Details
      </Typography>
      <Card>
        <CardContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Box component="form" onSubmit={handleSubmit}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Type" select value={type} onChange={handleTypeChange} fullWidth required>
                  <MenuItem value="medicine">Medicine</MenuItem>
                  <MenuItem value="vaccine">Vaccine</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label={`Select ${type ? type[0].toUpperCase() + type.slice(1) : 'Item'}`}
                  select
                  value={selectedStockId}
                  onChange={(e) => setSelectedStockId(e.target.value)}
                  disabled={!type}
                  fullWidth
                  required
                >
                  {items.map((item) => (
                    <MenuItem key={item._id} value={item._id} disabled={item.quantity <= 0}>
                      {item[nameKey]} — {item.brandName} · {item.quantity} left · expires{' '}
                      {new Date(item.expiryDate).toLocaleDateString()}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              {selected && (
                <>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField label="Brand" value={selected.brandName} fullWidth InputProps={{ readOnly: true }} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField label="MRP" value={selected.mrp} fullWidth InputProps={{ readOnly: true }} />
                  </Grid>
                </>
              )}

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Quantity Given"
                  type="number"
                  value={quantityGiven}
                  onChange={(e) => setQuantityGiven(e.target.value)}
                  inputProps={{ min: 1, max: selected?.quantity }}
                  fullWidth
                  required
                />
              </Grid>
              {selected && (
                <Grid size={{ xs: 12 }}>
                  <Alert severity="info" icon={false}>
                    Total: <strong>₹{(selected.mrp * (parseInt(quantityGiven, 10) || 0)).toFixed(2)}</strong>
                    {' '}({parseInt(quantityGiven, 10) || 0} × ₹{selected.mrp})
                  </Alert>
                </Grid>
              )}

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Next Appointment Date"
                  type="date"
                  value={nextAppointmentDate}
                  onChange={(e) => setNextAppointmentDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                />
              </Grid>
            </Grid>
            <Button type="submit" variant="contained" size="large" disabled={saving} sx={{ mt: 3 }}>
              {saving ? 'Saving...' : 'Save Details'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default AddDetails;
