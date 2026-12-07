import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Grid from '@mui/material/Grid2';
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { toast } from 'react-toastify';
import api from '../api/client';

const emptyFilters = {
  ownerName: '',
  patientName: '',
  species: '',
  mobileNumber: '',
  sex: '',
  age: '',
};

const PatientRecords = () => {
  const [filters, setFilters] = useState(emptyFilters);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const navigate = useNavigate();

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const fetchPatients = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const params = Object.fromEntries(
        Object.entries(activeFilters).filter(([, v]) => v !== '')
      );
      const res = await api.get('/patients', { params });
      setPatients(res.data);
      setPage(0);
      setSelected([]);
    } catch (error) {
      toast.error('Failed to fetch patients');
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounce filter changes so each keystroke does not fire a request
  useEffect(() => {
    const timer = setTimeout(() => fetchPatients(filters), 300);
    return () => clearTimeout(timer);
  }, [filters, fetchPatients]);

  const visible = patients.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const allVisibleSelected = visible.length > 0 && visible.every((p) => selected.includes(p._id));

  const toggleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelected((prev) => prev.filter((id) => !visible.some((p) => p._id === id)));
    } else {
      setSelected((prev) => [...new Set([...prev, ...visible.map((p) => p._id)])]);
    }
  };

  const handleDeleteSelected = async () => {
    try {
      await Promise.all(selected.map((id) => api.delete(`/patients/${id}`)));
      toast.success(`${selected.length} patient record(s) deleted`);
      setConfirmOpen(false);
      fetchPatients(filters);
    } catch (error) {
      toast.error('Failed to delete patients');
    }
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Patient Records
      </Typography>
      <Card>
        <CardContent>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, sm: 4, md: 2 }}>
              <TextField label="Owner" name="ownerName" value={filters.ownerName} onChange={handleFilterChange} size="small" fullWidth />
            </Grid>
            <Grid size={{ xs: 12, sm: 4, md: 2 }}>
              <TextField label="Patient" name="patientName" value={filters.patientName} onChange={handleFilterChange} size="small" fullWidth />
            </Grid>
            <Grid size={{ xs: 12, sm: 4, md: 2 }}>
              <TextField label="Species" name="species" value={filters.species} onChange={handleFilterChange} size="small" fullWidth />
            </Grid>
            <Grid size={{ xs: 12, sm: 4, md: 2 }}>
              <TextField label="Mobile" name="mobileNumber" value={filters.mobileNumber} onChange={handleFilterChange} size="small" fullWidth />
            </Grid>
            <Grid size={{ xs: 6, sm: 4, md: 2 }}>
              <TextField label="Sex" name="sex" select value={filters.sex} onChange={handleFilterChange} size="small" fullWidth>
                <MenuItem value="">All</MenuItem>
                <MenuItem value="Male">Male</MenuItem>
                <MenuItem value="Female">Female</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 4, md: 2 }}>
              <TextField label="Age" name="age" type="number" value={filters.age} onChange={handleFilterChange} size="small" fullWidth />
            </Grid>
          </Grid>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox checked={allVisibleSelected} onChange={toggleSelectAll} size="small" />
                  </TableCell>
                  <TableCell>Owner</TableCell>
                  <TableCell>Patient</TableCell>
                  <TableCell>Species</TableCell>
                  <TableCell>Mobile</TableCell>
                  <TableCell>Sex</TableCell>
                  <TableCell align="right">Age</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((patient) => (
                  <TableRow
                    key={patient._id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/patients/${patient._id}`)}
                  >
                    <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selected.includes(patient._id)}
                        onChange={() => toggleSelect(patient._id)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{patient.ownerName}</TableCell>
                    <TableCell>{patient.patientName}</TableCell>
                    <TableCell>{patient.species}</TableCell>
                    <TableCell>{patient.mobileNumber}</TableCell>
                    <TableCell>{patient.sex}</TableCell>
                    <TableCell align="right">{patient.age}</TableCell>
                  </TableRow>
                ))}
                {visible.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      {loading ? 'Loading...' : 'No records found'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {selected.length > 0 && (
              <Button
                color="error"
                startIcon={<DeleteIcon />}
                onClick={() => setConfirmOpen(true)}
              >
                Delete {selected.length} selected
              </Button>
            )}
            <Box sx={{ flex: 1 }} />
            <TablePagination
              component="div"
              count={patients.length}
              page={page}
              onPageChange={(e, p) => setPage(p)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 25, 50]}
            />
          </Box>
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Delete {selected.length} patient record(s)?</DialogTitle>
        <DialogContent>
          This will permanently delete the selected patients and their visit details.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDeleteSelected}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PatientRecords;
