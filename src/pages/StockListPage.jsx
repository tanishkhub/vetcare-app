import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Button,
  IconButton,
  InputAdornment,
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
import SearchIcon from '@mui/icons-material/Search';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { toast } from 'react-toastify';
import api from '../api/client';

const EXPIRY_WARNING_DAYS = 60;

const daysUntil = (date) => Math.ceil((new Date(date) - Date.now()) / 86400000);

// Shared stock list for medicines and vaccines.
const StockListPage = ({ type }) => {
  const isMedicine = type === 'medicine';
  const label = isMedicine ? 'Medicine' : 'Vaccine';
  const nameKey = isMedicine ? 'medicineName' : 'vaccineName';
  const stockEndpoint = isMedicine ? '/medicine-stock' : '/vaccine-stock';

  const [stock, setStock] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [toDelete, setToDelete] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});

  const fetchStock = async () => {
    try {
      const res = await api.get(stockEndpoint);
      setStock(res.data);
    } catch (error) {
      toast.error(`Failed to load ${label.toLowerCase()} stock`);
    }
  };

  useEffect(() => {
    fetchStock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return stock;
    return stock.filter(
      (item) =>
        item[nameKey]?.toLowerCase().includes(term) ||
        item.brandName?.toLowerCase().includes(term)
    );
  }, [stock, search, nameKey]);

  const visible = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const openEdit = (item) => {
    setEditing(item);
    setEditForm({
      quantity: item.quantity,
      mrp: item.mrp,
      expiryDate: item.expiryDate ? item.expiryDate.slice(0, 10) : '',
    });
  };

  const handleEditSave = async () => {
    try {
      await api.put(`${stockEndpoint}/put/${editing._id}`, {
        quantity: Number(editForm.quantity),
        mrp: Number(editForm.mrp),
        expiryDate: editForm.expiryDate,
      });
      toast.success('Stock updated');
      setEditing(null);
      fetchStock();
    } catch (error) {
      toast.error('Failed to update stock');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`${stockEndpoint}/delete/${toDelete._id}`);
      toast.success('Stock record deleted');
      setToDelete(null);
      fetchStock();
    } catch (error) {
      toast.error('Failed to delete stock record');
    }
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        {label} Stock
      </Typography>
      <Card>
        <CardContent>
          <TextField
            placeholder={`Search by ${label.toLowerCase()} or brand name`}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            size="small"
            sx={{ mb: 2, width: { xs: '100%', sm: 360 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{label} Name</TableCell>
                  <TableCell>Brand</TableCell>
                  <TableCell align="right">MRP</TableCell>
                  <TableCell align="right">Quantity</TableCell>
                  <TableCell>Expiry Date</TableCell>
                  <TableCell align="right">Value</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visible.map((item) => {
                  const days = daysUntil(item.expiryDate);
                  return (
                    <TableRow key={item._id} hover>
                      <TableCell>{item[nameKey]}</TableCell>
                      <TableCell>{item.brandName}</TableCell>
                      <TableCell align="right">{item.mrp}</TableCell>
                      <TableCell align="right">
                        {item.quantity}
                        {item.quantity < 5 && (
                          <Chip label="low" color="error" size="small" sx={{ ml: 1 }} />
                        )}
                      </TableCell>
                      <TableCell>
                        {new Date(item.expiryDate).toLocaleDateString()}
                        {days <= EXPIRY_WARNING_DAYS && (
                          <Chip
                            label={days <= 0 ? 'expired' : `${days}d left`}
                            color={days <= 30 ? 'error' : 'warning'}
                            size="small"
                            sx={{ ml: 1 }}
                          />
                        )}
                      </TableCell>
                      <TableCell align="right">₹{(item.mrp * item.quantity).toFixed(2)}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => openEdit(item)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => setToDelete(item)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {visible.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      No stock records found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={filtered.length}
            page={page}
            onPageChange={(e, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 25, 50]}
          />
        </CardContent>
      </Card>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Edit Stock{editing ? ` — ${editing[nameKey]}` : ''}</DialogTitle>
        <DialogContent>
          <TextField
            label="Quantity"
            type="number"
            value={editForm.quantity ?? ''}
            onChange={(e) => setEditForm((p) => ({ ...p, quantity: e.target.value }))}
            inputProps={{ min: 0 }}
            fullWidth
            margin="normal"
          />
          <TextField
            label="MRP"
            type="number"
            value={editForm.mrp ?? ''}
            onChange={(e) => setEditForm((p) => ({ ...p, mrp: e.target.value }))}
            inputProps={{ min: 0, step: '0.01' }}
            fullWidth
            margin="normal"
          />
          <TextField
            label="Expiry Date"
            type="date"
            value={editForm.expiryDate || ''}
            onChange={(e) => setEditForm((p) => ({ ...p, expiryDate: e.target.value }))}
            InputLabelProps={{ shrink: true }}
            fullWidth
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleEditSave}>Save</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(toDelete)} onClose={() => setToDelete(null)}>
        <DialogTitle>Delete stock record?</DialogTitle>
        <DialogContent>
          {toDelete && `Delete ${toDelete[nameKey]} (${toDelete.brandName}), qty ${toDelete.quantity}?`}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default StockListPage;
