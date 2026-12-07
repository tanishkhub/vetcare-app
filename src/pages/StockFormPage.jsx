import React, { useEffect, useState } from 'react';
import Grid from '@mui/material/Grid2';
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { toast } from 'react-toastify';
import api, { notify } from '../api/client';

// Shared form for adding a medicine/vaccine product and for adding stock to it.
const StockFormPage = ({ type }) => {
  const isMedicine = type === 'medicine';
  const label = isMedicine ? 'Medicine' : 'Vaccine';
  const nameKey = isMedicine ? 'medicineName' : 'vaccineName';
  const idKey = isMedicine ? 'medicineId' : 'vaccineId';
  const catalogEndpoint = isMedicine ? '/medicines' : '/vaccines';
  const stockEndpoint = isMedicine ? '/medicine-stock' : '/vaccine-stock';

  const [items, setItems] = useState([]);
  const [productForm, setProductForm] = useState({ brandName: '', name: '', mrp: '' });
  const [selectedId, setSelectedId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const fetchItems = async () => {
    try {
      const res = await api.get(catalogEndpoint);
      setItems(res.data);
    } catch (error) {
      toast.error(`Failed to load ${label.toLowerCase()}s`);
    }
  };

  useEffect(() => {
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const selected = items.find((item) => item._id === selectedId);

  const handleDeleteProduct = async () => {
    try {
      await api.delete(`${catalogEndpoint}/${toDelete._id}`);
      toast.success(`${label} and its stock deleted`);
      setToDelete(null);
      if (selectedId === toDelete._id) setSelectedId('');
      fetchItems();
    } catch (error) {
      toast.error(`Failed to delete ${label.toLowerCase()}`);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(catalogEndpoint, {
        brandName: productForm.brandName,
        [nameKey]: productForm.name,
        mrp: Number(productForm.mrp),
      });
      notify(`New ${label.toLowerCase()} added: ${productForm.name}`);
      toast.success(`${label} added`);
      setProductForm({ brandName: '', name: '', mrp: '' });
      fetchItems();
    } catch (error) {
      toast.error(`Failed to add ${label.toLowerCase()}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddStock = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.post(stockEndpoint, {
        [idKey]: selected._id,
        brandName: selected.brandName,
        [nameKey]: selected[nameKey],
        mrp: selected.mrp,
        quantity: Number(quantity),
        expiryDate,
      });
      notify(`${selected[nameKey]} stock updated by +${quantity} units`);
      toast.success('Stock added');
      setSelectedId('');
      setQuantity('');
      setExpiryDate('');
    } catch (error) {
      toast.error('Failed to add stock');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 960, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>
        {label} Stock
      </Typography>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Add New {label}
              </Typography>
              <Box component="form" onSubmit={handleAddProduct}>
                <TextField
                  label="Brand Name"
                  value={productForm.brandName}
                  onChange={(e) => setProductForm((p) => ({ ...p, brandName: e.target.value }))}
                  fullWidth
                  margin="normal"
                  required
                />
                <TextField
                  label={`${label} Name`}
                  value={productForm.name}
                  onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                  fullWidth
                  margin="normal"
                  required
                />
                <TextField
                  label="MRP"
                  type="number"
                  value={productForm.mrp}
                  onChange={(e) => setProductForm((p) => ({ ...p, mrp: e.target.value }))}
                  inputProps={{ min: 0, step: '0.01' }}
                  fullWidth
                  margin="normal"
                  required
                />
                <Button type="submit" variant="contained" disabled={saving} sx={{ mt: 2 }}>
                  Add {label}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Add Stock
              </Typography>
              <Box component="form" onSubmit={handleAddStock}>
                <TextField
                  label={`Select ${label}`}
                  select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  fullWidth
                  margin="normal"
                  required
                >
                  {items
                    .slice()
                    .sort((a, b) => a[nameKey].localeCompare(b[nameKey]))
                    .map((item) => (
                      <MenuItem key={item._id} value={item._id}>
                        {item[nameKey]}
                      </MenuItem>
                    ))}
                </TextField>

                {selected && (
                  <>
                    <Grid container spacing={2} sx={{ mt: 0 }}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField label="Brand" value={selected.brandName} fullWidth InputProps={{ readOnly: true }} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField label="MRP" value={selected.mrp} fullWidth InputProps={{ readOnly: true }} />
                      </Grid>
                    </Grid>
                    <TextField
                      label="Quantity"
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      inputProps={{ min: 1 }}
                      fullWidth
                      margin="normal"
                      required
                    />
                    <TextField
                      label="Expiry Date"
                      type="date"
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      InputLabelProps={{ shrink: true }}
                      fullWidth
                      margin="normal"
                      required
                    />
                    <Button type="submit" variant="contained" disabled={saving} sx={{ mt: 2 }}>
                      Add Stock
                    </Button>
                  </>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Manage {label}s
          </Typography>
          {items.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No {label.toLowerCase()}s yet — add one above.
            </Typography>
          ) : (
            <List dense disablePadding>
              {items
                .slice()
                .sort((a, b) => a[nameKey].localeCompare(b[nameKey]))
                .map((item) => (
                  <ListItem
                    key={item._id}
                    disableGutters
                    secondaryAction={
                      <IconButton edge="end" color="error" onClick={() => setToDelete(item)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    }
                  >
                    <ListItemText
                      primary={item[nameKey]}
                      secondary={`${item.brandName} · MRP ₹${item.mrp}`}
                      primaryTypographyProps={{ variant: 'body2' }}
                    />
                  </ListItem>
                ))}
            </List>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(toDelete)} onClose={() => setToDelete(null)}>
        <DialogTitle>Delete {label}?</DialogTitle>
        <DialogContent>
          {toDelete && `Delete ${toDelete[nameKey]} (${toDelete.brandName}) and all of its stock records?`}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDeleteProduct}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default StockFormPage;
