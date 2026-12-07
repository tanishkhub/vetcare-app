import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material';
import EventIcon from '@mui/icons-material/Event';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { IconButton, Tooltip } from '@mui/material';
import { toast } from 'react-toastify';
import api from '../api/client';

const dayLabel = (date) => {
  const d = new Date(date);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  if (sameDay(d, today)) return 'Today';
  if (sameDay(d, tomorrow)) return 'Tomorrow';
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
};

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/details/appointments', { params: { days: 90 } });
      setAppointments(res.data);
    } catch (error) {
      // handled by interceptor for 401; other errors just show empty
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markDone = async (item) => {
    try {
      await api.put(`/details/${item._id}`, { nextAppointmentDate: null });
      toast.success(`Follow-up for ${item.patientName} marked done`);
      setAppointments((prev) => prev.filter((a) => a._id !== item._id));
    } catch (error) {
      toast.error('Failed to update appointment');
    }
  };

  const { overdue, upcoming } = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return {
      overdue: appointments.filter((a) => new Date(a.nextAppointmentDate) < startOfToday),
      upcoming: appointments.filter((a) => new Date(a.nextAppointmentDate) >= startOfToday),
    };
  }, [appointments]);

  const renderList = (items, color) => {
    // Group items by their display day label, preserving sort order
    const groups = [];
    items.forEach((item) => {
      const label = dayLabel(item.nextAppointmentDate);
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(item);
      } else {
        groups.push({ label, items: [item] });
      }
    });

    return (
      <List disablePadding>
        {groups.map((group) => (
          <Box key={group.label + items.indexOf(group.items[0])}>
            <Typography variant="overline" color={color}>
              {group.label}
            </Typography>
            {group.items.map((item) => (
              <ListItem key={item._id} disableGutters>
                <EventIcon sx={{ mr: 1.5, color: 'text.secondary' }} fontSize="small" />
                <ListItemText
                  primary={
                    item.patient ? (
                      <Link to={`/patients/${item.patient._id}`} style={{ color: 'inherit' }}>
                        {item.patient.patientName}
                        <Typography component="span" variant="body2" color="text.secondary">
                          {' '}— {item.patient.ownerName} ({item.patient.mobileNumber})
                        </Typography>
                      </Link>
                    ) : (
                      `${item.patientName} — ${item.ownerName} (${item.mobileNumber})`
                    )
                  }
                  secondary={`${item.name} · ${item.brand}`}
                  primaryTypographyProps={{ variant: 'body2' }}
                />
                <Chip
                  label={item.type}
                  size="small"
                  variant="outlined"
                  color={item.type === 'vaccine' ? 'secondary' : 'primary'}
                />
                <Tooltip title="Mark done">
                  <IconButton size="small" color="success" onClick={() => markDone(item)}>
                    <CheckCircleOutlineIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </ListItem>
            ))}
            <Divider sx={{ my: 1 }} />
          </Box>
        ))}
      </List>
    );
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 860, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>
        Follow-up Appointments
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Upcoming
          </Typography>
          {upcoming.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No upcoming appointments
            </Typography>
          ) : (
            renderList(upcoming, 'primary')
          )}
        </CardContent>
      </Card>

      {overdue.length > 0 && (
        <Card>
          <CardContent>
            <Typography variant="h6" color="error" gutterBottom>
              Overdue
            </Typography>
            {renderList(overdue, 'error')}
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default Appointments;
