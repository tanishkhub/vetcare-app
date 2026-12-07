import React, { useState } from 'react';
import Grid from '@mui/material/Grid2';
import {
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { toast } from 'react-toastify';
import api, { notify } from '../api/client';

const initialForm = {
  ownerName: '',
  patientName: '',
  species: '',
  age: '',
  sex: '',
  mobileNumber: '',
};

const AddPatient = () => {
  const [formData, setFormData] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/patients/add', formData);
      notify(`New patient added: ${formData.patientName} (${formData.ownerName})`);
      toast.success('Patient added successfully');
      setFormData(initialForm);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to add patient');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>
        Add Patient
      </Typography>
      <Card>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Owner Name"
                  name="ownerName"
                  value={formData.ownerName}
                  onChange={handleChange}
                  fullWidth
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Mobile Number"
                  name="mobileNumber"
                  type="tel"
                  value={formData.mobileNumber}
                  onChange={handleChange}
                  inputProps={{ maxLength: 15 }}
                  fullWidth
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Patient Name"
                  name="patientName"
                  value={formData.patientName}
                  onChange={handleChange}
                  fullWidth
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Autocomplete
                  freeSolo
                  options={['Dog', 'Cat', 'Rabbit', 'Bird', 'Cow', 'Goat', 'Horse', 'Other']}
                  value={formData.species}
                  onChange={(e, value) => setFormData((p) => ({ ...p, species: value || '' }))}
                  onInputChange={(e, value) => setFormData((p) => ({ ...p, species: value }))}
                  renderInput={(params) => (
                    <TextField {...params} label="Species" required />
                  )}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Age"
                  name="age"
                  type="number"
                  value={formData.age}
                  onChange={handleChange}
                  inputProps={{ min: 0 }}
                  fullWidth
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Sex"
                  name="sex"
                  select
                  value={formData.sex}
                  onChange={handleChange}
                  fullWidth
                  required
                >
                  <MenuItem value="Male">Male</MenuItem>
                  <MenuItem value="Female">Female</MenuItem>
                </TextField>
              </Grid>
            </Grid>
            <Button type="submit" variant="contained" size="large" disabled={submitting} sx={{ mt: 3 }}>
              {submitting ? 'Saving...' : 'Add Patient'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default AddPatient;
