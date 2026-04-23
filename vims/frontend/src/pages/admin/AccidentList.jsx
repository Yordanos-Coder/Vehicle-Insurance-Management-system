import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, getAuthHeaders } from '../../api/auth';
import {
  Box,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  IconButton,
  TextField,
  MenuItem,
  Grid,
  Typography,
  Button
} from '@mui/material';
import { Visibility, FilterList, Download } from '@mui/icons-material';

const AccidentList = () => {
  const navigate = useNavigate();
  const [accidents, setAccidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    status: '',
    severity: '',
    search: '',
    startDate: '',
    endDate: ''
  });
  const [pagination, setPagination] = useState({});
  const [stats, setStats] = useState({});

  const fetchAccidents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams(filters);
      const url = `${API_BASE}/admin/accidents?${params}`;
      const headers = getAuthHeaders();

      const response = await axios.get(url, { headers });

      const data = response.data?.data || {};
      setAccidents(data.accidents || []);
      setPagination({
        totalAccidents: data.total || 0,
        totalPages: data.totalPages || 0,
        currentPage: data.currentPage || filters.page
      });
      setStats(data.stats || {});
    } catch (error) {
      console.error('Error fetching accidents:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccidents();
  }, [filters]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1
    }));
  };

  const getStatusColor = (status) => {
    const colors = {
      'Reported': 'primary',
      'Under Investigation': 'warning',
      'Claim Filed': 'info',
      'Settled': 'success',
      'Closed': 'default'
    };
    return colors[status] || 'default';
  };

  const getSeverityColor = (severity) => {
    const colors = {
      'Minor': 'success',
      'Moderate': 'warning',
      'Major': 'error',
      'Total Loss': 'error'
    };
    return colors[severity] || 'default';
  };

  if (loading) {
    return <Typography>Loading accidents...</Typography>;
  }

  return (
    <Box>
      {/* Filters (already rendered above) */}

      {/* Statistics */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={2}>
          <Card sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="h4" color="primary">
              {pagination.totalAccidents || 0}
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Total Accidents
            </Typography>
          </Card>
        </Grid>
        {(stats.byStatus || []).map(stat => (
          <Grid item xs={6} md={2} key={stat._id}>
            <Card sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="h4" color="primary">{stat.count}</Typography>
              <Typography variant="body2" color="textSecondary">{stat._id}</Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Accidents Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Accident ID</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Vehicle</TableCell>
                <TableCell>Location</TableCell>
                <TableCell>Severity</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Estimated Damage</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {accidents.map((accident) => {
                const id = accident.report?._id || accident.report?.reportId || accident._id || accident.id || 'N/A';
                const dateStr = (accident.incident && accident.incident.date && accident.incident.date !== 'N/A') ? new Date(accident.incident.date).toLocaleDateString() : 'N/A';
                const customerName = accident.customer?.fullName || 'N/A';
                const vehicleLabel = accident.vehicle?.vehicleName || accident.vehicle?.make || 'N/A';
                const plate = accident.vehicle?.plateNumber || 'N/A';
                const locationLabel = accident.incident?.location || 'N/A';

                return (
                    <TableRow key={id || accident._id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight="bold">{id || 'N/A'}</Typography>
                    </TableCell>
                    <TableCell>{dateStr}</TableCell>
                    <TableCell>{customerName}</TableCell>
                    <TableCell>
                      <Typography variant="body2">{vehicleLabel}</Typography>
                      <Typography variant="caption" color="textSecondary">{plate}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 200 }}>{locationLabel}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={accident.severity || 'N/A'} color={getSeverityColor(accident.severity || 'N/A')} size="small" />
                    </TableCell>
                    <TableCell>
                      <Chip label={accident.status || 'pending'} color={getStatusColor(accident.status || 'pending')} size="small" />
                    </TableCell>
                    <TableCell>
                      {accident.estimatedDamage ? (typeof accident.estimatedDamage === 'number' ? `$${accident.estimatedDamage.toLocaleString()}` : `${accident.estimatedDamage}`) : 'N/A'}
                    </TableCell>
                    <TableCell>
                      <IconButton 
                        color="primary" 
                        title={accident.hasPhotos ? `${accident.photosCount} photos` : 'View details'} 
                        onClick={() => navigate(`/admin/accidents/${accident._id || id}`)}
                      >
                        <Visibility />
                      </IconButton>
                      {accident.hasPhotos && (
                        <Typography variant="caption" sx={{ ml: 1 }}>
                          {accident.photosCount}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={pagination.totalAccidents || 0}
          rowsPerPage={filters.limit}
          page={filters.page - 1}
          onPageChange={(event, newPage) => handleFilterChange('page', newPage + 1)}
          onRowsPerPageChange={(event) => handleFilterChange('limit', parseInt(event.target.value, 10))}
        />
      </Card>
    </Box>
  );
};

export default AccidentList;
