import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AddPatient from './pages/AddPatient';
import PatientRecords from './pages/PatientRecords';
import PatientDetails from './pages/PatientDetails';
import AddDetails from './pages/AddDetails';
import Appointments from './pages/Appointments';
import StockFormPage from './pages/StockFormPage';
import StockListPage from './pages/StockListPage';
import NotFound from './pages/NotFound';

const Private = ({ children }) => (
  <PrivateRoute>
    <Layout>{children}</Layout>
  </PrivateRoute>
);

const App = () => (
  <Router>
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/" element={<Private><Dashboard /></Private>} />
      <Route path="/patients/add" element={<Private><AddPatient /></Private>} />
      <Route path="/patients/records" element={<Private><PatientRecords /></Private>} />
      <Route path="/patients/:id" element={<Private><PatientDetails /></Private>} />
      <Route path="/add-details/:id" element={<Private><AddDetails /></Private>} />
      <Route path="/appointments" element={<Private><Appointments /></Private>} />
      <Route path="/medicine-stock/add" element={<Private><StockFormPage type="medicine" /></Private>} />
      <Route path="/medicine-stock/view" element={<Private><StockListPage type="medicine" /></Private>} />
      <Route path="/vaccine-stock/add" element={<Private><StockFormPage type="vaccine" /></Private>} />
      <Route path="/vaccine-stock/view" element={<Private><StockListPage type="vaccine" /></Private>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  </Router>
);

export default App;
