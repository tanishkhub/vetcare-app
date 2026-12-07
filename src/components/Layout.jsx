import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Badge,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Toolbar,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import FolderSharedIcon from '@mui/icons-material/FolderShared';
import MedicationIcon from '@mui/icons-material/Medication';
import VaccinesIcon from '@mui/icons-material/Vaccines';
import AddBoxIcon from '@mui/icons-material/AddBox';
import EventIcon from '@mui/icons-material/Event';
import NotificationsIcon from '@mui/icons-material/Notifications';
import api from '../api/client';
import pawImage from '../assets/paw.png';

const drawerWidth = 250;

const NAV_SECTIONS = [
  {
    title: 'Dashboard',
    items: [
      { label: 'Home', to: '/', icon: <DashboardIcon /> },
      { label: 'Appointments', to: '/appointments', icon: <EventIcon /> },
    ],
  },
  {
    title: 'Patients',
    items: [
      { label: 'Add Patient', to: '/patients/add', icon: <PersonAddIcon /> },
      { label: 'Patient Records', to: '/patients/records', icon: <FolderSharedIcon /> },
    ],
  },
  {
    title: 'Medicine Stock',
    items: [
      { label: 'Add Stock', to: '/medicine-stock/add', icon: <AddBoxIcon /> },
      { label: 'View Stock', to: '/medicine-stock/view', icon: <MedicationIcon /> },
    ],
  },
  {
    title: 'Vaccine Stock',
    items: [
      { label: 'Add Stock', to: '/vaccine-stock/add', icon: <AddBoxIcon /> },
      { label: 'View Stock', to: '/vaccine-stock/view', icon: <VaccinesIcon /> },
    ],
  },
];

const Layout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [appointmentCount, setAppointmentCount] = useState(0);
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || 'User';

  useEffect(() => {
    api
      .get('/details/appointments', { params: { days: 30 } })
      .then((res) => {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        setAppointmentCount(
          res.data.filter((a) => new Date(a.nextAppointmentDate) >= startOfToday).length
        );
      })
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    navigate('/login', { replace: true });
  };

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ gap: 1.5 }}>
        <Box component="img" src={pawImage} alt="VetCare" sx={{ width: 32, height: 32 }} />
        <Typography variant="h6" color="primary">
          VetCare
        </Typography>
      </Toolbar>
      <Divider />
      <Box sx={{ overflow: 'auto', flex: 1 }}>
        {NAV_SECTIONS.map((section) => (
          <List
            key={section.title}
            subheader={
              <ListSubheader disableSticky sx={{ lineHeight: 2.5 }}>
                {section.title}
              </ListSubheader>
            }
          >
            {section.items.map((item) => (
              <ListItemButton
                key={item.to}
                component={NavLink}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                sx={{
                  mx: 1,
                  borderRadius: 2,
                  '&.active': {
                    bgcolor: 'primary.main',
                    color: 'common.white',
                    '& .MuiListItemIcon-root': { color: 'common.white' },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
        ))}
      </Box>
      <Divider />
      <List>
        <ListItemButton onClick={handleLogout} sx={{ mx: 1, borderRadius: 2 }}>
          <ListItemIcon sx={{ minWidth: 40 }}>
            <LogoutIcon />
          </ListItemIcon>
          <ListItemText primary="Logout" />
        </ListItemButton>
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Toolbar>
          <IconButton
            edge="start"
            onClick={() => setMobileOpen((prev) => !prev)}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ flex: 1 }} />
          <IconButton onClick={() => navigate('/appointments')} sx={{ mr: 1 }}>
            <Badge badgeContent={appointmentCount} color="error">
              <NotificationsIcon />
            </Badge>
          </IconButton>
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            Signed in as <strong>{username}</strong>
          </Typography>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { width: drawerWidth, borderRight: '1px solid', borderColor: 'divider' },
          }}
        >
          {drawer}
        </Drawer>
      </Box>

      <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 3 }, minWidth: 0 }}>
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
};

export default Layout;
