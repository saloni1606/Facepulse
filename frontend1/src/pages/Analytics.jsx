import React, { useState, useEffect } from 'react';
import { 
  FaUsers, FaCheckCircle, FaTimesCircle, FaClock, 
  FaChartPie, FaChartBar, FaChartLine, FaChartArea 
} from 'react-icons/fa';
import { 
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line, AreaChart, Area
} from 'recharts';
import DashboardCard from '../components/DashboardCard';
import Loader from '../components/Loader';
import { API } from '../services/api';
import { useToast } from '../context/ToastContext';

const Analytics = () => {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    absentToday: 0,
    onLeave: 0,
    lateArrivals: 0,
    attendanceRate: '0%'
  });

  const [distributionData, setDistributionData] = useState([]);
  const [departmentStats, setDepartmentStats] = useState([]);
  const [weeklyTrend, setWeeklyTrend] = useState([]);

  // Theme palettes
  const COLORS = ['#10B981', '#EF4444', '#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6'];

  const fetchData = async () => {
    try {
      // Fetch stats
      const statsRes = await API.getAttendanceStats();
      const statsData = statsRes.data;
      setStats({
        totalEmployees: statsData.total,
        presentToday: statsData.present,
        absentToday: statsData.absent,
        onLeave: statsData.onLeave,
        lateArrivals: statsData.late,
        attendanceRate: statsData.attendanceRate
      });

      // Distribution Pie Chart data
      setDistributionData([
        { name: 'Present', value: statsData.present },
        { name: 'Absent', value: statsData.absent },
        { name: 'On Leave', value: statsData.onLeave },
      ]);

      // Fetch Department wise counts
      const deptRes = await API.getDepartmentStats();
      setDepartmentStats(deptRes.data);

      // Fetch Weekly/Monthly Trends
      const trendRes = await API.getAttendanceTrend();
      setWeeklyTrend(trendRes.data);

      setLoading(false);
    } catch (err) {
      console.error(err);
      addToast('Failed to retrieve analytics metrics.', 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Custom tooltips for premium styling
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-dark-card/90 border border-dark-border p-3 rounded-xl shadow-2xl glass text-xs">
          <p className="font-bold text-white mb-1.5">{label || payload[0].name}</p>
          <div className="space-y-1">
            {payload.map((item, idx) => (
              <p key={idx} style={{ color: item.color || item.fill }} className="font-medium">
                {item.name}: {item.value}%
              </p>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  if (loading) return <Loader fullScreen text="Compiling analytics engine..." />;

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Analytics Dashboard</h1>
        <p className="text-gray-400 text-sm">Visualize attendance trends, department distribution, and metric anomalies.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <DashboardCard icon={FaUsers} label="Total Employees" value={stats.totalEmployees} color="blue" />
        <DashboardCard icon={FaCheckCircle} label="Present Today" value={stats.presentToday} color="green" />
        <DashboardCard icon={FaTimesCircle} label="Absent Today" value={stats.absentToday} color="red" />
        <DashboardCard icon={FaClock} label="Late Arrivals" value={stats.lateArrivals} color="orange" />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Attendance Distribution (Pie) */}
        <div className="card bg-dark-card/40 glass border border-dark-border">
          <h3 className="font-bold text-base text-white mb-6 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaChartPie className="text-primary-500" /> Daily Attendance Ratio
          </h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {distributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Distribution (Bar) */}
        <div className="card bg-dark-card/40 glass border border-dark-border">
          <h3 className="font-bold text-base text-white mb-6 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaChartBar className="text-primary-500" /> Employees by Department
          </h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={10} axisLine={false} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                <Bar dataKey="count" fill="#3B82F6" radius={[6, 6, 0, 0]}>
                  {departmentStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Attendance Trend (Area) */}
        <div className="card lg:col-span-2 bg-dark-card/40 glass border border-dark-border">
          <h3 className="font-bold text-base text-white mb-6 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaChartArea className="text-primary-500" /> Weekly Presence & Leave Performance
          </h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyTrend}>
                <defs>
                  <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorAbsent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area 
                  type="monotone" 
                  dataKey="present" 
                  name="Present %" 
                  stroke="#10B981" 
                  fillOpacity={1} 
                  fill="url(#colorPresent)" 
                  strokeWidth={2.5} 
                />
                <Area 
                  type="monotone" 
                  dataKey="absent" 
                  name="Absent %" 
                  stroke="#EF4444" 
                  fillOpacity={1} 
                  fill="url(#colorAbsent)" 
                  strokeWidth={2} 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Attendance Trend (Line) */}
        <div className="card lg:col-span-2 bg-dark-card/40 glass border border-dark-border">
          <h3 className="font-bold text-base text-white mb-6 flex items-center gap-2 border-b border-dark-border pb-3">
            <FaChartLine className="text-primary-500" /> Historic Attendance Run-Rate
          </h3>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} axisLine={false} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} axisLine={false} tickLine={false} domain={[50, 100]} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line 
                  type="monotone" 
                  dataKey="present" 
                  name="Average Presence" 
                  stroke="#3B82F6" 
                  strokeWidth={3} 
                  activeDot={{ r: 6 }} 
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Analytics;