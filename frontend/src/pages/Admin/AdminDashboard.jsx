import { useState, useEffect } from "react";
import api from "../../services/api";
import { ProgressSpinner } from "primereact/progressspinner";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { InputSwitch } from "primereact/inputswitch";
import { Chart } from "primereact/chart";
import { useAuth } from "../../context/AuthContext";
import "./AdminDashboard.css"; // Import the custom styles

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  
  const [activeTab, setActiveTab] = useState('users');
  const [stats, setStats] = useState({ totalUsers: 0, totalTrips: 0, totalPosts: 0, totalDestinations: 0 });
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    try {
      const [statsRes, analyticsRes, usersRes, postsRes, destsRes, tripsRes] = await Promise.all([
        api.get('/admin/stats').catch(() => ({ data: {} })),
        api.get('/admin/analytics').catch(() => ({ data: {} })),
        api.get('/admin/users/recent').catch(() => ({ data: {} })),
        api.get('/admin/posts').catch(() => ({ data: {} })),
        api.get('/admin/destinations').catch(() => ({ data: {} })),
        api.get('/admin/trips').catch(() => ({ data: {} })),
      ]);
      
      if (statsRes.data?.success) setStats(statsRes.data.data);
      if (analyticsRes.data?.success) setAnalytics(analyticsRes.data.data);
      if (usersRes.data?.success) setUsers(usersRes.data.data);
      if (postsRes.data?.success) setPosts(postsRes.data.data);
      if (destsRes.data?.success) setDestinations(destsRes.data.data);
      if (tripsRes.data?.success) setTrips(tripsRes.data.data);

    } catch (error) {
      console.error("Error fetching admin data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  // --- Handlers ---
  const handleBanUser = async (userId) => {
    try {
      await api.put(`/admin/users/${userId}/ban`);
      fetchAdminData();
    } catch (error) {
      console.error("Error banning user", error);
    }
  };

  const handleToggleAdmin = async (userId) => {
    try {
      await api.put(`/admin/users/${userId}/admin`);
      fetchAdminData();
    } catch (error) {
      console.error("Error toggling admin", error);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to delete this user? This cannot be undone.")) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      fetchAdminData();
    } catch (error) {
      console.error("Error deleting user", error);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Delete this community post?")) return;
    try {
      await api.delete(`/admin/posts/${postId}`);
      fetchAdminData();
    } catch (error) {
      console.error("Error deleting post", error);
    }
  };

  const handleToggleFeatured = async (destId) => {
    try {
      await api.put(`/admin/destinations/${destId}/feature`);
      fetchAdminData(); // refresh
    } catch (error) {
      console.error("Error toggling feature", error);
    }
  };

  // --- Templates ---
  const userActionTemplate = (rowData) => {
    const isSelf = currentUser && (currentUser.id === rowData._id || currentUser._id === rowData._id);
    return (
      <div className="flex gap-2">
        <Button 
          icon="pi pi-shield" 
          className={`p-button-sm ${rowData.isAdmin ? 'p-button-success' : 'p-button-secondary p-button-outlined'}`} 
          tooltip={rowData.isAdmin ? "Remove Admin" : "Make Admin"} 
          onClick={() => handleToggleAdmin(rowData._id)} 
          disabled={isSelf}
        />
        <Button 
          icon="pi pi-ban" 
          className={`p-button-sm ${rowData.isBanned ? 'p-button-danger' : 'p-button-warning p-button-outlined'}`} 
          tooltip={rowData.isBanned ? "Unban User" : "Ban User"} 
          onClick={() => handleBanUser(rowData._id)} 
          disabled={isSelf}
        />
        <Button 
          icon="pi pi-trash" 
          className="p-button-sm p-button-danger p-button-outlined" 
          tooltip="Delete User" 
          onClick={() => handleDeleteUser(rowData._id)} 
          disabled={isSelf}
        />
      </div>
    );
  };

  const postActionTemplate = (rowData) => {
    return (
      <Button 
        icon="pi pi-trash" 
        className="p-button-sm p-button-danger p-button-outlined" 
        tooltip="Delete Post" 
        onClick={() => handleDeletePost(rowData._id)} 
      />
    );
  };

  const featuredTemplate = (rowData) => {
    const isFeatured = rowData.discover?.featured || false;
    return (
      <InputSwitch 
        checked={isFeatured} 
        onChange={() => handleToggleFeatured(rowData._id)} 
      />
    );
  };

  // --- Chart Setup ---
  const chartData = analytics ? {
    labels: ['Upcoming', 'Active', 'Completed'],
    datasets: [
        {
            data: [analytics.upcoming, analytics.active, analytics.completed],
            backgroundColor: ['rgba(59, 130, 246, 0.8)', 'rgba(16, 185, 129, 0.8)', 'rgba(245, 158, 11, 0.8)'],
            hoverBackgroundColor: ['#3b82f6', '#10b981', '#f59e0b'],
            borderColor: ['#2563eb', '#059669', '#d97706'],
            borderWidth: 1
        }
    ]
  } : null;
  const chartOptions = {
      plugins: {
          legend: { labels: { color: '#e5e7eb', font: { family: 'Inter, sans-serif', size: 13 } } }
      }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#050505]">
        <ProgressSpinner strokeWidth="4" />
      </div>
    );
  }

  const tabs = [
    { id: 'users', label: 'Users', icon: 'pi-users' },
    { id: 'posts', label: 'Community Posts', icon: 'pi-comments' },
    { id: 'destinations', label: 'Destinations', icon: 'pi-map-marker' },
    { id: 'trips', label: 'All Trips', icon: 'pi-calendar' },
    { id: 'analytics', label: 'Analytics', icon: 'pi-chart-pie' }
  ];

  return (
    <div className="flex min-h-screen pt-20 admin-main-content">
      
      {/* Sidebar Navigation */}
      <aside className="hidden w-72 flex-col admin-sidebar md:flex fixed top-20 bottom-0 left-0 p-6">
        <h2 className="text-xl font-bold text-white mb-8 pl-4 tracking-wide uppercase text-transparent bg-clip-text bg-gradient-to-r from-[#00c6ff] to-[#0072ff]">
          Control Panel
        </h2>
        
        <div className="flex flex-col gap-2">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-4 px-6 py-4 rounded-xl font-semibold transition-all duration-300 ${
                activeTab === tab.id 
                  ? 'bg-gradient-to-r from-[#00c6ff]/20 to-transparent text-[#00c6ff] border-l-4 border-[#00c6ff]' 
                  : 'text-gray-400 hover:bg-white/5 hover:text-white border-l-4 border-transparent'
              }`}
            >
              <i className={`pi ${tab.icon} text-lg`}></i>
              {tab.label}
            </button>
          ))}
        </div>
      </aside>

      {/* Main Content Area (offset by sidebar width on desktop) */}
      <main className="flex-1 px-4 md:ml-72 md:px-10 py-10 overflow-y-auto">
        <h1 className="text-4xl font-extrabold text-white mb-10 tracking-tight">Admin Overview</h1>

        {/* 4 Premium Stat Cards */}
        <div className="mb-12 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          
          <div className="stat-card-wrapper p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-1">Total Users</p>
              <h3 className="text-4xl font-bold text-white">{stats.totalUsers}</h3>
            </div>
            <div className="icon-glow" style={{ '--glow-color': '#00c6ff' }}>
              <i className="pi pi-users text-4xl text-[#00c6ff]"></i>
            </div>
          </div>
          
          <div className="stat-card-wrapper p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-1">Total Trips</p>
              <h3 className="text-4xl font-bold text-white">{stats.totalTrips}</h3>
            </div>
            <div className="icon-glow" style={{ '--glow-color': '#10b981' }}>
              <i className="pi pi-map text-4xl text-[#10b981]"></i>
            </div>
          </div>

          <div className="stat-card-wrapper p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-1">Total Posts</p>
              <h3 className="text-4xl font-bold text-white">{stats.totalPosts}</h3>
            </div>
            <div className="icon-glow" style={{ '--glow-color': '#f59e0b' }}>
              <i className="pi pi-images text-4xl text-[#f59e0b]"></i>
            </div>
          </div>

          <div className="stat-card-wrapper p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-1">Destinations</p>
              <h3 className="text-4xl font-bold text-white">{stats.totalDestinations}</h3>
            </div>
            <div className="icon-glow" style={{ '--glow-color': '#8b5cf6' }}>
              <i className="pi pi-compass text-4xl text-[#8b5cf6]"></i>
            </div>
          </div>

        </div>

        {/* Mobile Tab Navigation (only shows on small screens) */}
        <div className="md:hidden flex flex-wrap gap-2 mb-8 border-b border-gray-800 pb-4">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-semibold flex items-center gap-2 transition-colors ${
                activeTab === tab.id 
                  ? 'bg-[#00c6ff] text-black shadow-[0_0_15px_rgba(0,198,255,0.3)]' 
                  : 'bg-[#111] text-gray-400 hover:text-white border border-gray-800'
              }`}
            >
              <i className={`pi ${tab.icon}`}></i>
              <span className="text-sm">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* DYNAMIC TAB CONTENTS */}
        
        {activeTab === 'users' && (
          <div className="glass-table-wrapper animate-fade-in-up">
            <DataTable 
              value={users} 
              paginator 
              rows={10} 
              className="p-datatable-dark"
              emptyMessage="No users found."
            >
              <Column field="name" header="Name" body={(rowData) => {
                const isSelf = currentUser && (currentUser.id === rowData._id || currentUser._id === rowData._id);
                return (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#00c6ff] to-[#0072ff] flex items-center justify-center text-white font-bold text-xs">
                      {rowData.name.charAt(0).toUpperCase()}
                    </div>
                    <span>{rowData.name} {isSelf && <span className="text-[#00c6ff] text-xs font-bold ml-1">(YOU)</span>}</span>
                  </div>
                );
              }} sortable></Column>
              <Column field="email" header="Email" sortable></Column>
              <Column field="username" header="Username" sortable></Column>
              <Column field="isAdmin" header="Role" body={(rowData) => rowData.isAdmin ? <span className="px-2 py-1 rounded bg-blue-500/20 text-blue-400 text-xs font-bold uppercase">Admin</span> : <span className="px-2 py-1 rounded bg-gray-500/20 text-gray-400 text-xs font-bold uppercase">User</span>}></Column>
              <Column field="isBanned" header="Status" body={(rowData) => rowData.isBanned ? <span className="px-2 py-1 rounded bg-red-500/20 text-red-400 text-xs font-bold uppercase flex items-center gap-1 w-max"><i className="pi pi-lock text-[10px]"></i> Banned</span> : <span className="px-2 py-1 rounded bg-green-500/20 text-green-400 text-xs font-bold uppercase flex items-center gap-1 w-max"><i className="pi pi-check text-[10px]"></i> Active</span>}></Column>
              <Column field="createdAt" header="Joined" body={(rowData) => new Date(rowData.createdAt).toLocaleDateString()}></Column>
              <Column header="Actions" body={userActionTemplate}></Column>
            </DataTable>
          </div>
        )}

        {activeTab === 'posts' && (
          <div className="glass-table-wrapper animate-fade-in-up">
            <DataTable 
              value={posts} 
              paginator 
              rows={10} 
              className="p-datatable-dark"
              emptyMessage="No posts found."
            >
              <Column field="author.name" header="Author" sortable></Column>
              <Column field="title" header="Title" sortable></Column>
              <Column field="likesCount" header="Likes" sortable></Column>
              <Column field="createdAt" header="Posted At" body={(rowData) => new Date(rowData.createdAt).toLocaleDateString()}></Column>
              <Column header="Actions" body={postActionTemplate} align="right"></Column>
            </DataTable>
          </div>
        )}

        {activeTab === 'destinations' && (
          <div className="glass-table-wrapper animate-fade-in-up">
            <DataTable 
              value={destinations} 
              paginator 
              rows={10} 
              className="p-datatable-dark"
              emptyMessage="No destinations found."
            >
              <Column field="title" header="Destination" body={(rowData) => (
                <span className="font-semibold text-white">{rowData.title}</span>
              )} sortable></Column>
              <Column field="location.country" header="Country" sortable></Column>
              <Column field="difficulty" header="Difficulty" body={(rowData) => (
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                      rowData.difficulty === 'Challenging' ? 'bg-red-500/20 text-red-400' :
                      rowData.difficulty === 'Moderate' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-green-500/20 text-green-400'
                  }`}>
                      {rowData.difficulty || 'N/A'}
                  </span>
              )} sortable></Column>
              <Column field="stats.rating" header="Rating" body={(rowData) => (
                <div className="flex items-center gap-1 text-yellow-400">
                  <i className="pi pi-star-fill text-xs"></i>
                  <span>{rowData.stats?.rating || 0}</span>
                </div>
              )} sortable></Column>
              <Column header="Featured on Homepage" body={featuredTemplate} align="center"></Column>
            </DataTable>
          </div>
        )}

        {activeTab === 'trips' && (
          <div className="glass-table-wrapper animate-fade-in-up">
            <DataTable 
              value={trips} 
              paginator 
              rows={10} 
              className="p-datatable-dark"
              emptyMessage="No trips generated yet."
            >
              <Column field="user.name" header="User" sortable></Column>
              <Column field="name" header="Trip Name" body={(rowData) => <span className="font-semibold text-white">{rowData.name}</span>} sortable></Column>
              <Column field="destination" header="Destination" sortable></Column>
              <Column field="daysCount" header="Days" sortable></Column>
              <Column field="budget" header="Budget" body={(rowData) => (
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                      rowData.budget === 'Luxury' ? 'bg-purple-500/20 text-purple-400' :
                      rowData.budget === 'Mid-range' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-green-500/20 text-green-400'
                  }`}>
                      {rowData.budget || 'Medium'}
                  </span>
              )} sortable></Column>
              <Column field="status" header="Status" body={(rowData) => (
                  <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                      rowData.status === 'completed' ? 'bg-orange-500/20 text-orange-400' :
                      rowData.status === 'active' ? 'bg-green-500/20 text-green-400' :
                      'bg-blue-500/20 text-blue-400'
                  }`}>
                      {rowData.status?.toUpperCase()}
                  </span>
              )} sortable></Column>
              <Column field="createdAt" header="Created" body={(rowData) => new Date(rowData.createdAt).toLocaleDateString()}></Column>
            </DataTable>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-4 animate-fade-in-up">
              <div className="stat-card-wrapper p-8 border border-gray-800">
                  <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider flex items-center gap-3">
                    <i className="pi pi-chart-pie text-[#00c6ff]"></i>
                    Trip Status Distribution
                  </h3>
                  <div className="flex justify-center p-4">
                      {chartData ? (
                          <Chart type="pie" data={chartData} options={chartOptions} className="w-full max-w-sm drop-shadow-2xl" />
                      ) : (
                          <p className="text-gray-400">No data available.</p>
                      )}
                  </div>
              </div>
          </div>
        )}

      </main>
    </div>
  );
}
