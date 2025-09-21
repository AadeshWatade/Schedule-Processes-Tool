import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Check, X, Loader2, Play, Calendar, Clock, Repeat, ChevronDown, ChevronRight, Search, FileJson, AlertTriangle, UserCheck } from 'lucide-react';
import mainLogo from '../public/Screenshot_2025-09-21_163838-removebg-preview.png';

// --- API Helper ---
// This now points to our own backend proxy, not Oracle directly.
const api = {
  submitProcesses: async (payload, credentials) => {
    const response = await fetch('/api/submit-processes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload, credentials })
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }
    return response.json();
  },
  getProcessStatus: async (requestIds, credentials) => {
    // In a real implementation, you'd build a backend endpoint for this.
    // For this demo, we'll continue to simulate the polling part on the frontend
    // to avoid complexity, but a real app would proxy this too.
    console.log("Polling for status of requests:", requestIds);
    return new Promise(resolve => {
        setTimeout(() => {
            const statuses = ['RUNNING', 'COMPLETED', 'FAILED', 'WAITING'];
            const updatedJobs = requestIds.map(job => {
                const currentStatus = job.status;
                let newStatus = currentStatus;
                if (currentStatus === 'SCHEDULED' || currentStatus === 'WAITING' ) {
                    newStatus = Math.random() > 0.7 ? 'RUNNING' : currentStatus;
                } else if (currentStatus === 'RUNNING') {
                    newStatus = Math.random() > 0.5 ? 'COMPLETED' : (Math.random() > 0.9 ? 'FAILED' : currentStatus);
                }
                return { ...job, status: newStatus };
            });
            resolve({ success: true, jobs: updatedJobs });
        }, 1000);
    });
  }
};


// --- React Components ---

const OracleLogo = () => (
    <svg className="w-32 h-auto text-red-600" viewBox="0 0 241.32 67.21" fill="currentColor">
        <path d="M149.2,34.3a13.1,13.1,0,0,0-1.7-6.8,12.3,12.3,0,0,0-10.9-4.7,12.2,12.2,0,0,0-11,4.7,13.1,13.1,0,0,0-1.7,6.8,12.6,12.6,0,0,0,1.7,6.7,12.2,12.2,0,0,0,11,4.7,12.3,12.3,0,0,0,10.9-4.7A12.6,12.6,0,0,0,149.2,34.3Zm-18.4.2a6,6,0,0,1-6.1-6.2,5.9,5.9,0,0,1,1.1-3.7,5.7,5.7,0,0,1,10,0,5.9,5.9,0,0,1,1.1,3.7,6,6,0,0,1-6.1,6.2Z" />
        <path d="M151.7,39.8v-11h4.9v1.8h-2.9v2.2h2.9v1.8h-2.9v3.3Z" />
        <path d="M167,39.8h-2.1l-2.4-4.8h-1.1v4.8h-2V28.8h3.8a4.1,4.1,0,0,1,3.1,1.2,3.7,3.7,0,0,1,1.1,2.8,3.4,3.4,0,0,1-1.6,3l2.8,4.1Zm-5.5-6.5h1.7a2,2,0,0,0,1.5-.6,1.9,1.9,0,0,0,.5-1.4,1.8,1.8,0,0,0-.5-1.3,1.9,1.9,0,0,0-1.5-.5h-1.7Z" />
        <path d="M178.6,39.8l-2.8-5.3-2.8,5.3h-2.2l4-7-3.9-6h2.2l2.7,5,2.7-5h2.1l-3.9,6,4,7Z" />
        <path d="M189,39.8v-11h2v11Z" />
        <path d="M198.6,39.8h-2.1l-2.4-4.8h-1.1v4.8h-2V28.8h3.8a4.1,4.1,0,0,1,3.1,1.2,3.7,3.7,0,0,1,1.1,2.8,3.4,3.4,0,0,1-1.6,3l2.8,4.1Zm-5.5-6.5h1.7a2,2,0,0,0,1.5-.6,1.9,1.9,0,0,0,.5-1.4,1.8,1.8,0,0,0-.5-1.3,1.9,1.9,0,0,0-1.5-.5h-1.7Z" />
        <path d="M211,33.7a4.9,4.9,0,0,1,4.4,2.4l-1.6,1a3.1,3.1,0,0,0-2.8-1.5,3.3,3.3,0,0,0-3.5,3.5,3.2,3.2,0,0,0,3.5,3.4,3.1,3.1,0,0,0,2.8-1.5l1.6,1a5,5,0,0,1-4.4,2.4,5.2,5.2,0,0,1-5.7-5.3A5.3,5.3,0,0,1,211,33.7Z" />
        <path d="M47.88,0A33.6,33.6,0,0,0,14.28,33.6,33.6,33.6,0,0,0,47.88,67.21a33.4,33.4,0,0,0,28-13.84,1.2,1.2,0,0,0-.84-2,23,23,0,1,1,0-35.15,1.2,1.2,0,0,0,.84-2A33.4,33.4,0,0,0,47.88,0Z" />
        <path d="M96.79,33.6A33.6,33.6,0,0,0,63.19,0a33.4,33.4,0,0,0-28,13.84,1.2,1.2,0,0,0,.84,2,23,23,0,1,1,0,35.15,1.2,1.2,0,0,0-.84,2,33.4,33.4,0,0,0,28,13.84,33.6,33.6,0,0,0,33.6-33.61Z" />
    </svg>
);
const Spinner = () => <Loader2 className="animate-spin" />;

const CredentialsModal = ({ isOpen, onSave, onCancel }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (username && password) {
            onSave({ username, password });
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
            <div className="bg-primary rounded-lg shadow-2xl w-full max-w-md border border-gray-100">
                <div className="p-6 border-b">
                    <h3 className="text-xl font-semibold text-secondary">Authentication Required</h3>
                    <p className="text-sm text-gray-500 mt-1">Enter your Oracle Fusion credentials for this session.</p>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="text-sm font-medium text-gray-600 block mb-1">Username</label>
                        <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="input" required />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-gray-600 block mb-1">Password</label>
                        <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="input" required />
                    </div>
                     <div className="p-4 bg-yellow-50 border-l-4 border-yellow-400 text-yellow-800 text-sm">
                        <div className="flex">
                            <AlertTriangle className="h-5 w-5 mr-3"/>
                            <div>
                                <p className="font-bold">Session Credentials</p>
                                <p>Your credentials are only used for API calls in this session and are not stored.</p>
                            </div>
                        </div>
                    </div>
                    <div className="pt-2 flex justify-end space-x-3">
                        <button type="button" onClick={onCancel} className="px-4 py-2 bg-gray-200 text-secondary rounded-md hover:bg-gray-300">Cancel</button>
                        <button type="submit" className="btn-accent">Set Credentials</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const ParameterEditModal = ({ process, isOpen, onClose, onSave }) => {
    const [localProcess, setLocalProcess] = useState(process);

    useEffect(() => {
        setLocalProcess(process);
    }, [process]);

    const handleParamChange = (paramName, value) => {
        setLocalProcess(prev => ({
            ...prev,
            parameters: { ...prev.parameters, [paramName]: value }
        }));
    };
    
    const getDefaultStartTime = () => {
        const now = new Date();
        now.setMinutes(now.getMinutes() + 30);
        return now.toISOString().slice(0, 16);
    };

    const handleScheduleChange = (field, value) => {
        let newSchedule = { ...localProcess.schedule, [field]: value };
        if (field === 'type' && value === 'OneTime') {
            delete newSchedule.frequency;
            delete newSchedule.endDate;
        }
        if (field === 'type' && value === 'Recurring') {
            newSchedule.frequency = 'Daily';
        }
        if(!newSchedule.startTime) {
            newSchedule.startTime = getDefaultStartTime();
        }
        setLocalProcess(prev => ({...prev, schedule: newSchedule}));
    };


    if (!isOpen || !localProcess) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
                <div className="bg-primary rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-gray-100">
                <div className="p-6 border-b">
                    <h3 className="text-xl font-semibold text-secondary">Configure Process</h3>
                    <p className="text-sm text-gray-500">{localProcess.name}</p>
                </div>
                <div className="p-6 space-y-6 overflow-y-auto">
                    <div>
                        <h4 className="font-semibold text-gray-700 mb-2">Parameters</h4>
                        <div className="space-y-4">
                            {Object.entries(localProcess.parameters).map(([key, value]) => (
                                <div key={key}>
                                    <label className="text-sm font-medium text-gray-600 block mb-1">{key}</label>
                                    <input
                                        type="text"
                                        value={value}
                                        onChange={(e) => handleParamChange(key, e.target.value)}
                                        className="input"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h4 className="font-semibold text-gray-700 mb-2">Scheduling</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <div>
                                <label className="text-sm font-medium text-gray-600 block mb-1">Run Type</label>
                                <select value={localProcess.schedule.type} onChange={e => handleScheduleChange('type', e.target.value)} className="input">
                                    <option value="OneTime">One Time</option>
                                    <option value="Recurring">Recurring</option>
                                </select>
                            </div>
                           {localProcess.schedule.type === 'Recurring' && (
                               <div>
                                   <label className="text-sm font-medium text-gray-600 block mb-1">Frequency</label>
                                   <select value={localProcess.schedule.frequency} onChange={e => handleScheduleChange('frequency', e.target.value)} className="input">
                                       <option value="Daily">Daily</option>
                                       <option value="Weekly">Weekly</option>
                                       <option value="Monthly">Monthly</option>
                                   </select>
                               </div>
                           )}
                           <div>
                                <label className="text-sm font-medium text-gray-600 block mb-1">Start Time (UTC)</label>
                                <input type="datetime-local" value={localProcess.schedule.startTime || ''} onChange={e => handleScheduleChange('startTime', e.target.value)} className="input" />
                            </div>
                            {localProcess.schedule.type === 'Recurring' && (
                                <div>
                                    <label className="text-sm font-medium text-gray-600 block mb-1">End Date (Optional)</label>
                                    <input type="date" value={localProcess.schedule.endDate || ''} onChange={e => handleScheduleChange('endDate', e.target.value)} className="input"/>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                <div className="p-4 bg-muted border-t flex justify-end space-x-3">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-secondary rounded-md hover:bg-gray-300">Cancel</button>
                    <button onClick={() => onSave(localProcess)} className="btn-accent">Save Configuration</button>
                </div>
            </div>
        </div>
    );
};

const ProcessCard = ({ process, onSelect, isSelected, onEdit }) => {
    return (
        <div className={`card transition-all duration-200 ${isSelected ? 'ring-2 ring-accent/30 border-accent' : 'hover:shadow-md'}`}>
            <div className="flex items-start">
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onSelect(process.id)}
                    className="h-5 w-5 rounded border-gray-300 text-accent focus:ring-accent mt-1"
                />
                <div className="ml-4 flex-1">
                    <p className="font-semibold text-secondary">{process.name}</p>
                    <p className="text-sm text-gray-500 mt-1">{process.description}</p>
                    <div className="mt-3 text-xs text-secondary bg-muted rounded p-2 font-mono">
                       <p className="font-bold">Parameters:</p>
                        {Object.entries(process.parameters).map(([key, value]) => <p key={key}>{key}: {value}</p>)}
                    </div>
                </div>
                    <button onClick={() => onEdit(process)} className="text-sm text-accent hover:underline ml-4">
                    Edit
                </button>
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center text-sm text-gray-600">
                <div className="flex items-center space-x-1">
                    {process.schedule.type === 'OneTime' ? <Clock size={14} /> : <Repeat size={14} />}
                    <span>{process.schedule.type === 'OneTime' ? 'One Time' : `Recurring: ${process.schedule.frequency}`}</span>
                </div>
                <div className="flex items-center space-x-1">
                    <Calendar size={14} />
                    <span>Start: {new Date(process.schedule.startTime).toLocaleString('en-US', { timeZone: 'UTC', dateStyle: 'short', timeStyle: 'short' })} UTC</span>
                </div>
            </div>
        </div>
    )
};

const ProcessDashboard = ({ processes, setProcesses, onBatchSubmit, credentials, onRequestCredentials }) => {
    const [selectedProcesses, setSelectedProcesses] = useState(new Set());
    const [editingProcess, setEditingProcess] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const handleSelect = (processId) => {
        setSelectedProcesses(prev => {
            const newSet = new Set(prev);
            if (newSet.has(processId)) {
                newSet.delete(processId);
            } else {
                newSet.add(processId);
            }
            return newSet;
        });
    };

    const handleSave = (updatedProcess) => {
        setProcesses(prev => prev.map(p => p.id === updatedProcess.id ? updatedProcess : p));
        setEditingProcess(null);
    };
    
    const handleSubmit = async () => {
        if (!credentials) {
            onRequestCredentials();
            return;
        }
        setIsLoading(true);
        const toSubmit = processes.filter(p => selectedProcesses.has(p.id));
        await onBatchSubmit(toSubmit);
        setIsLoading(false);
        setSelectedProcesses(new Set());
    };

    const filteredProcesses = useMemo(() => {
        return processes.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [processes, searchTerm]);

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Process Dashboard</h1>
                        <p className="text-gray-500 mt-1">Select, configure, and submit processes to Oracle ESS.</p>
                    </div>
                    <div className="relative mt-4 md:mt-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Search processes..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="pl-10 pr-4 py-2 input w-full md:w-64"
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    {filteredProcesses.map(process => (
                        <ProcessCard
                            key={process.id}
                            process={process}
                            isSelected={selectedProcesses.has(process.id)}
                            onSelect={handleSelect}
                            onEdit={setEditingProcess}
                        />
                    ))}
                     {filteredProcesses.length === 0 && (
                        <div className="text-center py-10 bg-primary rounded-lg border border-gray-100">
                            <p className="text-gray-500">No processes found for your search term.</p>
                        </div>
                     )}
                </div>

                <div className="mt-8 p-4 bg-primary/90 sticky bottom-4 rounded-lg shadow-lg border border-gray-100 flex justify-between items-center">
                    <p className="font-semibold text-secondary">{selectedProcesses.size} processes selected</p>
                    <button
                        onClick={handleSubmit}
                        disabled={selectedProcesses.size === 0 || isLoading}
                        className="btn-accent--glow pulse-accent disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {isLoading ? <Spinner /> : <><Play size={18} /> Submit Selected</>}
                    </button>
                </div>
            </div>
            {editingProcess && (
                <ParameterEditModal
                    isOpen={!!editingProcess}
                    process={editingProcess}
                    onClose={() => setEditingProcess(null)}
                    onSave={handleSave}
                />
            )}
        </div>
    );
};

const StatusBadge = ({ status }) => {
    const baseClasses = "px-2.5 py-0.5 text-xs font-semibold rounded-full inline-block";
    const statusMap = {
        SCHEDULED: "bg-blue-100 text-blue-800",
        WAITING: "bg-yellow-100 text-yellow-800",
        RUNNING: "bg-indigo-100 text-indigo-800 animate-pulse",
        COMPLETED: "bg-green-100 text-green-800",
        FAILED: "bg-red-100 text-red-800",
    };
    return <span className={`${baseClasses} ${statusMap[status] || "bg-gray-100 text-gray-800"}`}>{status}</span>;
};


const MonitoringView = ({ jobs, setJobs, credentials }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    
    const pollStatuses = useCallback(async () => {
        if (!credentials) return; // Don't poll without creds
        const activeJobs = jobs.filter(j => ['SCHEDULED', 'RUNNING', 'WAITING'].includes(j.status));
        if (activeJobs.length === 0) return;

        try {
            const response = await api.getProcessStatus(activeJobs, credentials);
            if (response.success) {
                setJobs(prevJobs => {
                    const updatedJobsMap = new Map(response.jobs.map(j => [j.requestId, j]));
                    return prevJobs.map(job => updatedJobsMap.get(job.requestId) || job);
                });
            }
        } catch (error) {
            console.error("Failed to poll statuses:", error);
        }
    }, [jobs, setJobs, credentials]);

    useEffect(() => {
        const interval = setInterval(pollStatuses, 10000); // Poll every 10 seconds
        return () => clearInterval(interval);
    }, [pollStatuses]);

    const filteredJobs = useMemo(() => {
        return jobs.filter(job => {
            const matchesSearch = job.processName.toLowerCase().includes(searchTerm.toLowerCase()) || job.requestId.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = statusFilter === 'All' || job.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [jobs, searchTerm, statusFilter]);
    
    const [expandedPayload, setExpandedPayload] = useState(null);

    const togglePayload = (requestId) => {
        setExpandedPayload(expandedPayload === requestId ? null : requestId);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <div className="bg-primary p-6 rounded-lg shadow-sm border border-gray-100 mb-6">
                    <h1 className="text-2xl font-bold text-secondary">Process Monitoring</h1>
                    <p className="text-gray-500 mt-1">Real-time status of submitted processes.</p>
                     <div className="mt-4 flex flex-col md:flex-row gap-4">
                         <div className="relative flex-grow">
                             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                             <input type="text" placeholder="Search by name or request ID..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-10 pr-4 py-2 input w-full"/>
                         </div>
                         <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input w-auto">
                             <option value="All">All Statuses</option>
                             <option value="SCHEDULED">Scheduled</option>
                             <option value="RUNNING">Running</option>
                             <option value="COMPLETED">Completed</option>
                             <option value="FAILED">Failed</option>
                         </select>
                     </div>
                </div>

                <div className="bg-primary rounded-lg shadow-sm border border-gray-100 overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-500">
                        <thead className="text-xs text-gray-700 uppercase bg-muted">
                            <tr>
                                <th scope="col" className="px-6 py-3"></th>
                                <th scope="col" className="px-6 py-3">Process Name</th>
                                <th scope="col" className="px-6 py-3">Request ID</th>
                                <th scope="col" className="px-6 py-3">Status</th>
                                <th scope="col" className="px-6 py-3">Submitted At (UTC)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredJobs.map(job => (
                                <React.Fragment key={job.requestId}>
                                    <tr className="bg-primary border-b hover:bg-muted">
                                        <td className="px-6 py-4">
                                            <button onClick={() => togglePayload(job.requestId)} className="text-gray-500 hover:text-gray-800">
                                                {expandedPayload === job.requestId ? <ChevronDown size={16}/> : <ChevronRight size={16} />}
                                            </button>
                                        </td>
                                        <td className="px-6 py-4 font-medium text-secondary">{job.processName}</td>
                                        <td className="px-6 py-4 font-mono text-secondary">{job.requestId}</td>
                                        <td className="px-6 py-4"><StatusBadge status={job.status} /></td>
                                        <td className="px-6 py-4 text-secondary">{new Date(job.submittedAt).toLocaleString('en-US', { timeZone: 'UTC' })}</td>
                                    </tr>
                                    {expandedPayload === job.requestId && (
                                        <tr className="bg-gray-50">
                                            <td colSpan="5" className="p-4">
                                                <div className="bg-secondary text-white rounded-lg p-4 font-mono text-xs">
                                                    <h4 className="text-sm font-bold mb-2 flex items-center gap-2"><FileJson size={16} /> Submitted Payload</h4>
                                                    <pre><code>{JSON.stringify(job.payload, null, 2)}</code></pre>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))}
                             {filteredJobs.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="text-center py-10 text-gray-500">
                                        {jobs.length === 0 ? "No processes have been submitted yet." : "No processes match your criteria."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

const App = () => {
    const [credentials, setCredentials] = useState(null);
    const [isCredentialModalOpen, setCredentialModalOpen] = useState(true);
    const [processes, setProcesses] = useState([]);
    const [submittedJobs, setSubmittedJobs] = useState([]);
    const [currentView, setCurrentView] = useState('dashboard');
    const [appLoading, setAppLoading] = useState(true);
    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    useEffect(() => {
        const loadProcessData = async () => {
            try {
                const response = await fetch('./processes.json');
                const data = await response.json();
                const getDefaultStartTime = () => {
                    const now = new Date();
                    now.setMinutes(now.getMinutes() + 30);
                    return now.toISOString().slice(0, 16);
                };
                
                const formattedProcesses = data.map((item, index) => {
                    const scheduleParts = item.RECOMMENDED_SCHEDULING_FREQUENCY.toLowerCase();
                    let schedule = {
                        type: 'OneTime',
                        startTime: getDefaultStartTime(),
                    };
                    if (scheduleParts.includes('daily')) schedule = { type: 'Recurring', frequency: 'Daily', startTime: getDefaultStartTime() };
                    else if (scheduleParts.includes('weekly')) schedule = { type: 'Recurring', frequency: 'Weekly', startTime: getDefaultStartTime() };
                    else if (scheduleParts.includes('monthly')) schedule = { type: 'Recurring', frequency: 'Monthly', startTime: getDefaultStartTime() };
                    
                    return {
                        id: `${item.SCHEDULE_PROCESSES.replace(/\s/g, '')}-${index}`,
                        name: item.SCHEDULE_PROCESSES,
                        description: `Recommended: ${item.RECOMMENDED_SCHEDULING_FREQUENCY}`,
                        parameters: { 'ParameterValue': item.INPUT_PARAMETER_VALUE || 'Not Applicable' },
                        schedule
                    };
                });
                setProcesses(formattedProcesses);
            } catch (error) {
                console.error("Failed to load process data:", error);
                showToast("Failed to load process definitions.", "error");
            } finally {
                setAppLoading(false);
            }
        };

        loadProcessData();
    }, []);

    const showToast = (message, type = 'success') => {
        setToast({ show: true, message, type });
        setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
    };

    const handleSetCredentials = (creds) => {
        setCredentials(creds);
        setCredentialModalOpen(false);
        showToast(`Credentials set for user: ${creds.username}.`, 'success');
    };

    const handleBatchSubmit = async (selectedProcs) => {
        if (!credentials) {
            setCredentialModalOpen(true);
            return;
        }

        const payload = selectedProcs.map(p => ({
            jobDefinition: p.name,
            application: "FscmEss",
            "PARAMETER_LIST": Object.values(p.parameters).join(','),
        }));

        try {
            const response = await api.submitProcesses(payload, credentials);
            // Assuming the backend returns a list of request IDs and initial statuses
            const newJobs = response.items.map((job, index) => ({
                processName: selectedProcs[index].name,
                requestId: job.RequestID,
                status: 'SCHEDULED', // Initial status
                submittedAt: new Date().toISOString(),
                payload: payload[index]
            }));

            setSubmittedJobs(prev => [...newJobs, ...prev]);
            showToast(`${newJobs.length} processes submitted successfully!`, 'success');
            setCurrentView('monitoring');
        } catch (error) {
            console.error("Submission error:", error);
            showToast(`Submission failed: ${error.message}`, 'error');
        }
    };

    if (appLoading) {
        return (
            <div className="min-h-screen bg-primary flex justify-center items-center">
                <div className="flex flex-col items-center gap-4 text-secondary">
                    <Spinner />
                    <p className="text-secondary">Loading Process Definitions...</p>
                </div>
            </div>
        );
    }
    
    return (
        <div className="min-h-screen bg-gray-100 font-sans">
            <CredentialsModal 
                isOpen={isCredentialModalOpen}
                onSave={handleSetCredentials}
                onCancel={() => setCredentialModalOpen(false)}
            />
            <header className="header-gradient shadow-md sticky top-0 z-40 border-b">
                <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                         <div className="flex items-center space-x-4">
                            {/* <OracleLogo /> */}
                            <img className='h-8' src={mainLogo} alt="" srcset="" />
                            <span className="text-xl font-bold text-white hidden sm:block">Process Scheduler</span>
                        </div>
                        <div className="flex items-center space-x-4">
                            <button onClick={() => setCurrentView('dashboard')} className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-150 ${currentView === 'dashboard' ? 'bg-white/10 text-white ring-1 ring-white/20' : 'text-white/80 hover:bg-white/10'}`}>Dashboard</button>
                            <button onClick={() => setCurrentView('monitoring')} className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-150 ${currentView === 'monitoring' ? 'bg-white/10 text-white ring-1 ring-white/20' : 'text-white/80 hover:bg-white/10'}`}>Monitoring</button>
                        </div>
                        <div className="flex items-center">
                            {credentials ? (
                                <div className="flex items-center gap-2 text-sm text-secondary bg-muted px-3 py-1 rounded-full">
                                    <UserCheck size={16} />
                                    <span>{credentials.username}</span>
                                </div>
                            ) : (
                                <button onClick={() => setCredentialModalOpen(true)} className="px-3 py-1 rounded-md text-sm font-medium bg-white/10 text-white hover:bg-white/20 transition-colors">Set Credentials</button>
                            )}
                        </div>
                    </div>
                </nav>
            </header>

            <main>
                {currentView === 'dashboard' ? (
                    <ProcessDashboard 
                        processes={processes} 
                        setProcesses={setProcesses} 
                        onBatchSubmit={handleBatchSubmit}
                        credentials={credentials}
                        onRequestCredentials={() => setCredentialModalOpen(true)}
                    />
                ) : (
                    <MonitoringView 
                        jobs={submittedJobs} 
                        setJobs={setSubmittedJobs} 
                        credentials={credentials}
                    />
                )}
            </main>
            
            {toast.show && (
                <div className={`fixed bottom-5 right-5 p-4 rounded-lg shadow-lg text-white flex items-center gap-3 animate-fade-in-up z-50 ${toast.type === 'success' ? 'bg-accent' : 'bg-red-500'}`}>
                    {toast.type === 'success' ? <Check /> : <X />}
                    <span className="ml-2 text-sm">{toast.message}</span>
                </div>
            )}
        </div>
    );
};

export default App;

