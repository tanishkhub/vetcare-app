import React, { useEffect, useMemo, useState } from 'react';
import { Line, Pie, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement,
  Filler,
} from 'chart.js';
import Grid from '@mui/material/Grid2';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material';
import api from '../api/client';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  BarElement,
  Filler
);

const LOW_STOCK_THRESHOLD = 5;
const EXPIRY_WINDOW_DAYS = 60;
const PREVIEW_COUNT = 5;

const formatDate = (value) =>
  new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

const formatINR = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

// Aggregate stock rows into one row per product.
const aggregateStock = (rows, idKey, nameKey) =>
  rows.reduce((acc, row) => {
    const productId = row[idKey]?._id || row._id;
    const existing = acc.find((item) => item.productId === productId);
    if (existing) {
      existing.quantity += row.quantity;
    } else {
      acc.push({
        productId,
        name: row[nameKey],
        brand: row.brandName,
        quantity: row.quantity,
      });
    }
    return acc;
  }, []);

const DashboardCard = ({ title, children, expanded, onToggle, expandable }) => (
  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
    <CardContent sx={{ flex: 1 }}>
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      {children}
    </CardContent>
    {expandable && (
      <>
        <Divider />
        <Button size="small" onClick={onToggle} sx={{ m: 1, alignSelf: 'flex-start' }}>
          {expanded ? 'View less' : 'View more'}
        </Button>
      </>
    )}
  </Card>
);

const ItemList = ({ items, emptyText, expanded }) => {
  if (items.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        {emptyText}
      </Typography>
    );
  }
  const shown = expanded ? items : items.slice(0, PREVIEW_COUNT);
  return (
    <List dense disablePadding>
      {shown.map((item, i) => (
        <ListItem key={item.key || i} disableGutters secondaryAction={item.secondary}>
          <ListItemText
            primary={item.primary}
            secondary={item.secondaryText}
            primaryTypographyProps={{ variant: 'body2' }}
            secondaryTypographyProps={{ variant: 'caption' }}
          />
        </ListItem>
      ))}
    </List>
  );
};

const Dashboard = () => {
  const username = localStorage.getItem('username') || 'User';
  const [patients, setPatients] = useState([]);
  const [patientCount, setPatientCount] = useState(0);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [vaccineStock, setVaccineStock] = useState([]);
  const [medicineStock, setMedicineStock] = useState([]);
  const [monthlyDetails, setMonthlyDetails] = useState([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [expanded, setExpanded] = useState({});

  const toggle = (key) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  useEffect(() => {
    const load = async () => {
      const [patientsRes, allPatientsRes, appointmentsRes, notificationsRes, detailsRes, revenueRes, vaccineRes, medicineRes] =
        await Promise.allSettled([
          api.get('/patients/dashpatients/fetch'),
          api.get('/patients'),
          api.get('/details/appointments', { params: { days: 30 } }),
          api.get('/notifications'),
          api.get('/details/dashdetails/fetch'),
          api.get('/details/revenue/fetch'),
          api.get('/vaccine-stock'),
          api.get('/medicine-stock'),
        ]);

      if (patientsRes.status === 'fulfilled') setPatients(patientsRes.value.data);
      if (revenueRes.status === 'fulfilled') setMonthlyRevenue(revenueRes.value.data);
      if (allPatientsRes.status === 'fulfilled') setPatientCount(allPatientsRes.value.data.length);
      if (appointmentsRes.status === 'fulfilled') setAppointments(appointmentsRes.value.data);
      if (notificationsRes.status === 'fulfilled') setNotifications(notificationsRes.value.data);
      if (detailsRes.status === 'fulfilled') setMonthlyDetails(detailsRes.value.data);
      if (vaccineRes.status === 'fulfilled') setVaccineStock(vaccineRes.value.data);
      if (medicineRes.status === 'fulfilled') setMedicineStock(medicineRes.value.data);
    };
    load();
  }, []);

  const expiryAlerts = useMemo(() => {
    const limit = Date.now() + EXPIRY_WINDOW_DAYS * 86400000;
    const alerts = [];
    vaccineStock
      .filter((item) => new Date(item.expiryDate) <= limit)
      .forEach((item) =>
        alerts.push({
          key: `v-${item._id}`,
          primary: `${item.vaccineName} (${item.brandName})`,
          secondaryText: `Qty ${item.quantity} · expires ${formatDate(item.expiryDate)}`,
        })
      );
    medicineStock
      .filter((item) => new Date(item.expiryDate) <= limit)
      .forEach((item) =>
        alerts.push({
          key: `m-${item._id}`,
          primary: `${item.medicineName} (${item.brandName})`,
          secondaryText: `Qty ${item.quantity} · expires ${formatDate(item.expiryDate)}`,
        })
      );
    return alerts;
  }, [vaccineStock, medicineStock]);

  const lowStockAlerts = useMemo(() => {
    const combined = [
      ...aggregateStock(vaccineStock, 'vaccineId', 'vaccineName').map((x) => ({ ...x, type: 'Vaccine' })),
      ...aggregateStock(medicineStock, 'medicineId', 'medicineName').map((x) => ({ ...x, type: 'Medicine' })),
    ];
    return combined
      .filter((item) => item.quantity < LOW_STOCK_THRESHOLD)
      .map((item) => ({
        key: `${item.type}-${item.productId}`,
        primary: `${item.name} (${item.brand})`,
        secondary: <Chip label={`${item.quantity} left`} color="error" size="small" />,
      }));
  }, [vaccineStock, medicineStock]);

  const upcomingAppointments = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return appointments.filter((a) => new Date(a.nextAppointmentDate) >= startOfToday);
  }, [appointments]);

  const vaccineTotals = useMemo(
    () => aggregateStock(vaccineStock, 'vaccineId', 'vaccineName'),
    [vaccineStock]
  );
  const medicineTotals = useMemo(
    () => aggregateStock(medicineStock, 'medicineId', 'medicineName'),
    [medicineStock]
  );

  const lineChartData = useMemo(() => {
    const monthCounts = {};
    monthlyDetails.forEach(({ month, count }) => {
      monthCounts[month] = count;
    });
    const labels = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(d.toISOString().slice(0, 7));
    }
    return {
      labels,
      datasets: [
        {
          label: 'Visit Details',
          data: labels.map((m) => monthCounts[m] || 0),
          borderColor: '#0f766e',
          backgroundColor: 'rgba(15, 118, 110, 0.15)',
          fill: true,
          tension: 0.3,
        },
      ],
    };
  }, [monthlyDetails]);

  const barChartData = useMemo(() => {
    const brands = [...new Set([...vaccineTotals, ...medicineTotals].map((x) => x.brand))];
    return {
      labels: brands,
      datasets: [
        {
          label: 'Vaccines',
          data: brands.map((b) => vaccineTotals.find((x) => x.brand === b)?.quantity || 0),
          backgroundColor: '#f59e0b',
        },
        {
          label: 'Medicines',
          data: brands.map((b) => medicineTotals.find((x) => x.brand === b)?.quantity || 0),
          backgroundColor: '#0f766e',
        },
      ],
    };
  }, [vaccineTotals, medicineTotals]);

  const pieChartData = useMemo(() => {
    const total = (list) => list.reduce((sum, x) => sum + x.quantity, 0);
    return {
      labels: ['Vaccines', 'Medicines'],
      datasets: [
        {
          data: [total(vaccineTotals), total(medicineTotals)],
          backgroundColor: ['#f59e0b', '#0f766e'],
        },
      ],
    };
  }, [vaccineTotals, medicineTotals]);

  const stockValue = useMemo(() => {
    const sum = (rows) => rows.reduce((total, row) => total + row.mrp * row.quantity, 0);
    return sum(vaccineStock) + sum(medicineStock);
  }, [vaccineStock, medicineStock]);

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const revenueChartData = useMemo(() => {
    const monthMap = {};
    monthlyRevenue.forEach(({ month, revenue }) => {
      monthMap[month] = revenue;
    });
    const labels = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(d.toISOString().slice(0, 7));
    }
    return {
      labels,
      datasets: [
        {
          label: 'Revenue (₹)',
          data: labels.map((m) => monthMap[m] || 0),
          backgroundColor: '#0f766e',
          borderRadius: 6,
        },
      ],
    };
  }, [monthlyRevenue]);

  const totalRevenue = useMemo(
    () => monthlyRevenue.reduce((sum, r) => sum + r.revenue, 0),
    [monthlyRevenue]
  );

  const kpis = [
    { label: 'Total Patients', value: patientCount },
    { label: 'Appointments (30d)', value: upcomingAppointments.length },
    { label: 'Expiring Soon', value: expiryAlerts.length },
    { label: 'Stock Value', value: formatINR(stockValue) },
    { label: 'Revenue', value: formatINR(totalRevenue) },
  ];

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5">Hi, {username}</Typography>
        <Typography variant="body2" color="text.secondary">
          {today}
        </Typography>
      </Box>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        {kpis.map((kpi) => (
          <Grid key={kpi.label} size={{ xs: 6, sm: 4, md: 2.4 }}>
            <Card>
              <CardContent>
                <Typography variant="body2" color="text.secondary">
                  {kpi.label}
                </Typography>
                <Typography
                  variant="h4"
                  noWrap
                  sx={{ mt: 0.5, fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2.125rem' } }}
                >
                  {kpi.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard title="Recent Patients">
            <ItemList
              items={patients.map((p) => ({
                key: p._id,
                primary: `${p.patientName} (${p.species})`,
                secondaryText: `Owner: ${p.ownerName} · ${p.mobileNumber}`,
              }))}
              emptyText="No patients yet"
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Upcoming Appointments"
            expanded={expanded.appointments}
            onToggle={() => toggle('appointments')}
            expandable={upcomingAppointments.length > PREVIEW_COUNT}
          >
            <ItemList
              items={upcomingAppointments.map((a) => ({
                key: a._id,
                primary: `${a.patientName} — ${a.name}`,
                secondaryText: `${a.ownerName} · ${formatDate(a.nextAppointmentDate)}`,
              }))}
              emptyText="No upcoming appointments"
              expanded={expanded.appointments}
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Expiry Alerts"
            expanded={expanded.expiry}
            onToggle={() => toggle('expiry')}
            expandable={expiryAlerts.length > PREVIEW_COUNT}
          >
            <ItemList
              items={expiryAlerts}
              emptyText="No items expiring soon"
              expanded={expanded.expiry}
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Low Stock"
            expanded={expanded.lowStock}
            onToggle={() => toggle('lowStock')}
            expandable={lowStockAlerts.length > PREVIEW_COUNT}
          >
            <ItemList
              items={lowStockAlerts}
              emptyText="No low stock items"
              expanded={expanded.lowStock}
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard title="Notifications">
            <ItemList
              items={notifications.map((n) => ({
                key: n._id,
                primary: n.comment,
                secondaryText: formatDate(n.createdAt),
              }))}
              emptyText="No notifications"
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Vaccine Stock"
            expanded={expanded.vaccines}
            onToggle={() => toggle('vaccines')}
            expandable={vaccineTotals.length > PREVIEW_COUNT}
          >
            <ItemList
              items={vaccineTotals.map((v) => ({
                key: v.productId,
                primary: `${v.name} (${v.brand})`,
                secondary: <Chip label={`${v.quantity} units`} size="small" variant="outlined" />,
              }))}
              emptyText="No vaccine stock"
              expanded={expanded.vaccines}
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Medicine Stock"
            expanded={expanded.medicines}
            onToggle={() => toggle('medicines')}
            expandable={medicineTotals.length > PREVIEW_COUNT}
          >
            <ItemList
              items={medicineTotals.map((m) => ({
                key: m.productId,
                primary: `${m.name} (${m.brand})`,
                secondary: <Chip label={`${m.quantity} units`} size="small" variant="outlined" />,
              }))}
              emptyText="No medicine stock"
              expanded={expanded.medicines}
            />
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <DashboardCard title="Visit Details per Month">
            <Box sx={{ height: 260 }}>
              <Line
                data={lineChartData}
                options={{ responsive: true, maintainAspectRatio: false }}
              />
            </Box>
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <DashboardCard title="Monthly Revenue">
            <Box sx={{ height: 260 }}>
              <Bar
                data={revenueChartData}
                options={{ responsive: true, maintainAspectRatio: false }}
              />
            </Box>
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <DashboardCard title="Stock by Brand">
            <Box sx={{ height: 260 }}>
              <Bar
                data={barChartData}
                options={{ responsive: true, maintainAspectRatio: false }}
              />
            </Box>
          </DashboardCard>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <DashboardCard title="Stock Distribution">
            <Box sx={{ height: 260 }}>
              <Pie
                data={pieChartData}
                options={{ responsive: true, maintainAspectRatio: false }}
              />
            </Box>
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
