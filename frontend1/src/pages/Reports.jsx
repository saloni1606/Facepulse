import React, { useState, useEffect } from 'react';
import { 
  FaFilePdf, FaFileExcel, FaPrint, FaFilter,
  FaSearch, FaDownload, FaCalendarAlt, FaTable
} from 'react-icons/fa';
import { motion } from 'framer-motion';
import SearchBar from '../components/SearchBar';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { API } from '../services/api';
import { useToast } from '../context/ToastContext';

const Reports = () => {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    department: '',
    status: '',
    month: '',
    year: new Date().getFullYear().toString()
  });
  const [reportsData, setReportsData] = useState([]);

  const departments = [
    'All Departments',
    'Human Resources',
    'Information Technology',
    'Finance',
    'Marketing',
    'Sales',
    'Operations',
    'Administration'
  ];

  const fetchReports = async () => {
    try {
      const response = await API.getReports({
        search,
        department: filters.department,
        status: filters.status,
        month: filters.month,
        year: filters.year
      });
      setReportsData(response.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      addToast('Failed to pull reports repository.', 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [search, filters]);

  const filteredData = reportsData.filter(record => {
    const matchesDepartment = !filters.department || filters.department === 'All Departments' || 
                              record.department?.toLowerCase() === filters.department?.toLowerCase() ||
                              (record.department === 'IT' && filters.department === 'Information Technology') ||
                              (record.department === 'HR' && filters.department === 'Human Resources');
    const matchesStatus = !filters.status || record.status?.toLowerCase() === filters.status?.toLowerCase();
    const matchesMonth = !filters.month || record.date?.startsWith(filters.month);
    return matchesDepartment && matchesStatus && matchesMonth;
  });

  const getStatusColor = (status) => {
    const colors = {
      'Present': 'status-present',
      'Absent': 'status-absent',
      'Leave': 'status-leave',
      'Late': 'status-pending',
    };
    return colors[status] || 'status-pending';
  };

  const handleExport = async (format) => {
    try {
      addToast(`Preparing ${format.toUpperCase()} export payload...`, 'info');
      // Fetch binary blob from export endpoint
      const response = await API.exportReport(format, {
        search,
        ...filters
      });
      
      const blob = new Blob([response.data], { 
        type: format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `attendance_report_${Date.now()}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      addToast(`Downloaded ${format.toUpperCase()} successfully!`, 'success');
    } catch (err) {
      console.warn('Backend reporting microservice is offline. Triggering client-side exporter.', err);
      
      if (format === 'excel' || format === 'csv') {
        // Generate CSV file locally
        let csv = "Employee,ID,Department,Date,Time In,Time Out,Hours,Status\n";
        filteredData.forEach(r => {
          csv += `"${r.employee}","${r.employeeId}","${r.department}","${r.date}","${r.timeIn}","${r.timeOut}","${r.hours}","${r.status}"\n`;
        });
        
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `attendance_report_${Date.now()}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        addToast('Downloaded CSV report successfully.', 'success');
      } else if (format === 'pdf' || format === 'print') {
        window.print();
        addToast('Opening print dialog.', 'success');
      }
    }
  };

  if (loading) return <Loader fullScreen text="Compiling ledger records..." />;

  return (
    <div className="space-y-6 fade-in print:p-0 print:bg-white print:text-black">
      <div className="print:hidden">
        <h1 className="text-2xl font-bold text-white tracking-tight">System Reports</h1>
        <p className="text-gray-400 text-sm">Query and audit employee check-in timelines and print compliance documentation.</p>
      </div>

      {/* Filters Form */}
      <div className="card bg-dark-card/40 glass border border-dark-border print:hidden">
        <div className="flex items-center gap-2 mb-4 border-b border-dark-border/40 pb-2">
          <FaFilter className="text-primary-500 text-sm" />
          <h3 className="font-bold text-sm text-white">Filter Parameters</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="input-label">Employee Search</label>
            <SearchBar 
              value={search} 
              onChange={setSearch} 
              placeholder="Name or ID..." 
              className="w-full"
              onClear={() => setSearch('')}
            />
          </div>
          <div>
            <label className="input-label">Department Group</label>
            <select 
              className="input-field py-2"
              value={filters.department}
              onChange={(e) => setFilters({ ...filters, department: e.target.value })}
            >
              {departments.map(dept => (
                <option key={dept} value={dept === 'All Departments' ? '' : dept}>{dept}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="input-label">Shift Status</label>
            <select 
              className="input-field py-2"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Leave">Leave</option>
            </select>
          </div>
          <div>
            <label className="input-label">Month</label>
            <input 
              type="month" 
              className="input-field py-2"
              value={filters.month}
              onChange={(e) => setFilters({ ...filters, month: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Records Table Card */}
      <div className="card bg-dark-card/40 glass border border-dark-border print:border-none print:shadow-none print:p-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 border-b border-dark-border pb-3 print:hidden">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <FaTable className="text-primary-500" /> Attendance Ledger ({filteredData.length} entries)
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <button onClick={() => handleExport('pdf')} className="btn-secondary py-2 px-4 rounded-xl border border-dark-border flex items-center gap-2 text-gray-300 hover:text-white">
              <FaFilePdf className="text-red-400 text-sm" /> PDF Document
            </button>
            <button onClick={() => handleExport('excel')} className="btn-secondary py-2 px-4 rounded-xl border border-dark-border flex items-center gap-2 text-gray-300 hover:text-white">
              <FaFileExcel className="text-green-400 text-sm" /> Excel Sheet
            </button>
            <button onClick={() => handleExport('print')} className="btn-secondary py-2 px-4 rounded-xl border border-dark-border flex items-center gap-2 text-gray-300 hover:text-white">
              <FaPrint className="text-sm" /> Local Print
            </button>
          </div>
        </div>

        {/* Print Header */}
        <div className="hidden print:block mb-6 border-b border-gray-300 pb-4">
          <h1 className="text-2xl font-bold text-gray-900">Facepulse Attendance Report</h1>
          <p className="text-sm text-gray-600">Generated on {new Date().toLocaleDateString()} · Filtered Results</p>
        </div>

        {filteredData.length === 0 ? (
          <EmptyState 
            icon="📊"
            title="No ledger files matching criteria" 
            description="Adjust employee keys, departments, or year parameters and search again."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs print:text-[10px]">
              <thead>
                <tr className="text-left text-[10px] font-semibold text-gray-400 uppercase tracking-wider border-b border-dark-border/50 print:text-gray-800 print:border-gray-300">
                  <th className="pb-3">Employee</th>
                  <th className="pb-3">ID</th>
                  <th className="pb-3">Department</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Time In</th>
                  <th className="pb-3">Time Out</th>
                  <th className="pb-3">Hours</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/30 print:divide-gray-200">
                {filteredData.map((record, index) => (
                  <tr key={record.id} className="hover:bg-dark-hover/30 transition-colors print:hover:bg-transparent">
                    <td className="py-2.5 font-medium text-white print:text-black">{record.employee}</td>
                    <td className="py-2.5 text-gray-400 print:text-gray-600">{record.employeeId}</td>
                    <td className="py-2.5 text-gray-400 print:text-gray-600">{record.department}</td>
                    <td className="py-2.5 text-gray-400 print:text-gray-600">{record.date}</td>
                    <td className="py-2.5 text-gray-400 print:text-gray-600">{record.timeIn}</td>
                    <td className="py-2.5 text-gray-400 print:text-gray-600">{record.timeOut}</td>
                    <td className="py-2.5 text-gray-400 print:text-gray-600">{record.hours}</td>
                    <td className="py-2.5">
                      <span className={`status-badge ${getStatusColor(record.status)} print:border-none print:bg-transparent print:text-black print:p-0`}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;