
import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  CalendarDays, 
  Sparkles, 
  LogOut, 
  Search, 
  Menu, 
  Package, 
  Wallet, 
  ClipboardCheck, 
  X, 
  Briefcase, 
  Leaf, 
  Bell,
  Building2,
  Plus,
  RefreshCw,
  LayoutGrid,
  ShieldAlert
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import Bookings from './components/Bookings';
import Guests from './components/Guests';
import AIInsights from './components/AIInsights';
import Inventory from './components/Inventory';
import StaffPortal from './components/StaffPortal';
import Financials from './components/Financials';
import CheckInCounter from './components/CheckInCounter';
import Onboarding from './components/Onboarding';
import Auth from './components/Auth';
import MasterAdmin from './components/MasterAdmin';
import { Booking, Transaction, Guest, StaffLog, PropertyConfig, InventoryItem, User, StayPackage } from './types';
import { MOCK_INVENTORY } from './constants';
import { cloudSync } from './services/cloudService';

enum View {
  DASHBOARD = 'Dashboard',
  COUNTER = 'Check-in Counter',
  BOOKINGS = 'Bookings',
  GUESTS = 'Guests',
  INVENTORY = 'Inventory',
  FINANCIALS = 'Financials',
  INSIGHTS = 'AI Strategy',
  STAFF_PORTAL = 'Staff Portal',
  MASTER_ADMIN = 'Master Admin'
}

const STORAGE_KEY_SESSION = 'hostflow_session_v29_prod';

const DEFAULT_PACKAGES: StayPackage[] = [
  { id: 'p1', title: 'Basic Stay', desc: 'Standard room access.', iconType: 'home' },
  { id: 'p2', title: 'Premium Suite', desc: 'Luxury quarters upgrade.', iconType: 'star' },
  { id: 'p3', title: 'Event Hall', desc: 'Access to gardens and main hall.', iconType: 'sparkles' }
];

const SidebarItem = ({ icon: Icon, label, active, onClick, danger }: { icon: any, label: string, active: boolean, onClick: () => void, danger?: boolean }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group ${
      active 
        ? (danger ? 'bg-rose-600 text-white shadow-lg' : 'bg-emerald-600 text-white shadow-lg') 
        : (danger ? 'text-rose-400 hover:bg-rose-50 hover:text-rose-600' : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-700')
    }`}
  >
    <Icon className={`w-5 h-5 ${active ? 'text-white' : (danger ? 'text-rose-300 group-hover:text-rose-500' : 'text-slate-400 group-hover:text-emerald-600')}`} />
    <span className="font-bold text-sm">{label}</span>
  </button>
);

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [properties, setProperties] = useState<PropertyConfig[]>([]);
  const [activePropertyId, setActivePropertyId] = useState<string | 'all'>('all');
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  
  // Data State
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [allGuests, setAllGuests] = useState<Guest[]>([]);
  const [allStaffLogs, setAllStaffLogs] = useState<StaffLog[]>([]);
  const [allInventory, setAllInventory] = useState<InventoryItem[]>([]); 
  const [stayPackages, setStayPackages] = useState<StayPackage[]>(DEFAULT_PACKAGES);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showAddPropertyModal, setShowAddPropertyModal] = useState(false);

  const syncTimeoutRef = useRef<number | null>(null);

  // Check for Super Admin status
  const isSuperAdmin = userEmail?.toLowerCase().includes('admin');

  useEffect(() => {
    const bootstrap = async () => {
      const savedSession = localStorage.getItem(STORAGE_KEY_SESSION);
      if (savedSession) {
        try {
          const { email, password } = JSON.parse(savedSession);
          const remoteData = await cloudSync.login(email, password);
          if (remoteData?.currentUser) {
            setUserEmail(email);
            rehydrateState(remoteData);
          } else {
            localStorage.removeItem(STORAGE_KEY_SESSION);
          }
        } catch (e) {
          console.error("Vercel Cloud Bootstrap failure:", e);
        }
      }
      setIsInitialLoading(false);
    };
    bootstrap();
  }, []);

  const rehydrateState = (data: any) => {
    if (!data) return;
    if (data.currentUser) setCurrentUser(data.currentUser);
    if (data.properties) setProperties(data.properties);
    if (data.allBookings) setAllBookings(data.allBookings);
    if (data.allTransactions) setAllTransactions(data.allTransactions);
    if (data.allGuests) setAllGuests(data.allGuests);
    if (data.allStaffLogs) setAllStaffLogs(data.allStaffLogs);
    if (data.allInventory) setAllInventory(data.allInventory.length > 0 ? data.allInventory : MOCK_INVENTORY);
    if (data.stayPackages) setStayPackages(data.stayPackages);
    if (data.activePropertyId) setActivePropertyId(data.activePropertyId);
  };

  useEffect(() => { 
    if (userEmail && currentUser && !isInitialLoading) {
      if (syncTimeoutRef.current) window.clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = window.setTimeout(async () => {
        setIsSyncing(true);
        const stateToPersist = {
          currentUser, properties, activePropertyId, allBookings, 
          allTransactions, allGuests, allStaffLogs, allInventory, stayPackages
        };
        await cloudSync.saveData(userEmail, stateToPersist);
        setIsSyncing(false);
      }, 3000);
    }
  }, [properties, activePropertyId, allBookings, allTransactions, allGuests, allStaffLogs, allInventory, stayPackages, userEmail, currentUser, isInitialLoading]);

  const handleLogin = (user: User, email: string, password: string, remoteData: any | null) => {
    setUserEmail(email);
    setCurrentUser(user);
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify({ email, password }));
    if (remoteData) rehydrateState(remoteData);
  };

  const handleAddProperty = (newConfig: PropertyConfig) => {
    setProperties(prev => [...prev, newConfig]);
    setActivePropertyId(newConfig.id);
    setShowAddPropertyModal(false);
  };

  const activeProperty = properties.find(p => p.id === activePropertyId);
  const filteredBookings = activePropertyId === 'all' ? allBookings : allBookings.filter(b => b.propertyId === activePropertyId);
  const filteredTransactions = activePropertyId === 'all' ? allTransactions : allTransactions.filter(t => t.propertyId === activePropertyId);
  const filteredGuests = activePropertyId === 'all' ? allGuests : allGuests.filter(g => g.propertyId === activePropertyId);
  const filteredInventory = activePropertyId === 'all' ? allInventory : allInventory.filter(i => i.propertyId === activePropertyId);
  const filteredLogs = activePropertyId === 'all' ? allStaffLogs : allStaffLogs.filter(l => l.propertyId === activePropertyId);

  const handleAddTransaction = (newTrans: Transaction) => {
    const pId = activePropertyId === 'all' ? (properties[0]?.id || 'p1') : activePropertyId;
    setAllTransactions(prev => [{ ...newTrans, propertyId: pId }, ...prev]);
  };

  const handleAddBooking = (newBooking: Booking, newTransaction: Transaction, newGuestList?: Guest[]) => {
    const pId = activePropertyId === 'all' ? (properties[0]?.id || 'p1') : activePropertyId;
    setAllBookings(prev => [{ ...newBooking, propertyId: pId }, ...prev]);
    handleAddTransaction({ ...newTransaction, propertyId: pId });
    if (newGuestList) {
      newGuestList.forEach(g => {
        setAllGuests(prev => {
          if (prev.some(ex => ex.phone === g.phone && g.phone)) return prev;
          return [...prev, { ...g, propertyId: pId }];
        });
      });
    }
    setAllStaffLogs(prev => [{
      id: `log-${Date.now()}`,
      propertyId: pId,
      staffName: currentUser?.name || 'System',
      action: `Check-in: ${newBooking.guestName} (${newBooking.guestsCount} guests)`,
      timestamp: new Date().toLocaleString(),
      type: 'RECEPTION'
    }, ...prev]);
  };

  const renderView = () => {
    if (currentView === View.MASTER_ADMIN) {
      return <MasterAdmin onExit={() => setCurrentView(View.DASHBOARD)} />;
    }

    if (properties.length === 0) return null;
    const propName = activeProperty?.name || properties[0].name;
    const pId = activePropertyId === 'all' ? properties[0].id : activePropertyId;

    switch(currentView) {
      case View.DASHBOARD: return <Dashboard bookings={filteredBookings} transactions={filteredTransactions} guests={filteredGuests} staffLogs={filteredLogs} property={activeProperty || { name: 'Portfolio Overview' } as any} isGlobal={activePropertyId === 'all'} />;
      case View.COUNTER: return <CheckInCounter onCheckInComplete={handleAddBooking} propertyName={propName} stayPackages={stayPackages} />;
      case View.BOOKINGS: return <Bookings bookings={filteredBookings} onAddBooking={handleAddBooking} onDeleteBooking={id => setAllBookings(p => p.filter(b => b.id !== id))} onUpdateBooking={b => setAllBookings(p => p.map(x => x.id === b.id ? b : x))} property={activeProperty || properties[0]} onUpdateProperty={p => setProperties(x => x.map(y => y.id === p.id ? p : y))} />;
      case View.GUESTS: return <Guests guests={filteredGuests} transactions={allTransactions} propertyName={propName} onDeleteGuest={id => setAllGuests(p => p.filter(g => g.id !== id))} onAddGuest={g => setAllGuests(prev => [...prev, { ...g, propertyId: pId }])} />;
      case View.INVENTORY: return <Inventory propertyName={propName} bookings={filteredBookings} inventoryItems={filteredInventory} onUpdateInventory={setAllInventory} />;
      case View.FINANCIALS: return <Financials transactions={filteredTransactions} onAddTransaction={handleAddTransaction} onUpdateTransaction={t => setAllTransactions(p => p.map(x => x.id === t.id ? t : x))} onDeleteTransaction={id => setAllTransactions(p => p.filter(t => t.id !== id))} />;
      case View.INSIGHTS: return <AIInsights propertyName={propName} />;
      case View.STAFF_PORTAL: return <StaffPortal propertyName={propName} guests={filteredGuests} property={activeProperty || properties[0]} staffLogs={filteredLogs} onAddTransaction={handleAddTransaction} bookings={filteredBookings} transactions={filteredTransactions} stayPackages={stayPackages} onUpdatePackages={setStayPackages} />;
      default: return null;
    }
  };

  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-6">
        <div className="w-20 h-20 bg-emerald-600 rounded-3xl flex items-center justify-center text-white shadow-2xl animate-bounce"><Leaf className="w-10 h-10" /></div>
        <div className="text-center">
          <p className="text-emerald-600 font-black text-xs uppercase tracking-[0.5em] animate-pulse">Initializing Secure Vault</p>
          <p className="text-[10px] text-slate-400 font-bold uppercase mt-2">V29 Stable Handshake</p>
        </div>
      </div>
    );
  }

  if (!currentUser) return <Auth onLogin={handleLogin} />;
  
  if (properties.length === 0 && !showAddPropertyModal && currentView !== View.MASTER_ADMIN) {
    return <Onboarding onComplete={handleAddProperty} defaultManager={{ name: currentUser.name, email: currentUser.email, phone: currentUser.phone }} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row overflow-hidden font-inter text-slate-900">
      {isSidebarOpen && <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden" onClick={() => setIsSidebarOpen(false)} />}
      
      <aside className={`fixed inset-y-0 left-0 w-72 bg-white border-r border-slate-100 z-50 transition-transform duration-300 md:static md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-full flex flex-col p-6">
          <div className="flex items-center gap-4 mb-10 px-2">
            <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-100"><Leaf className="w-7 h-7" /></div>
            <span className="text-2xl font-black text-slate-900 tracking-tighter uppercase">HostFlow</span>
          </div>

          <div className="mb-8 px-2">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Property Fleet</span>
              <button onClick={() => setShowAddPropertyModal(true)} className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
              <button 
                onClick={() => { setActivePropertyId('all'); setCurrentView(View.DASHBOARD); }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${activePropertyId === 'all' && currentView !== View.MASTER_ADMIN ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="text-[10px] font-black uppercase truncate">All Portfolio</span>
              </button>
              {properties.map(p => (
                <button 
                  key={p.id}
                  onClick={() => { setActivePropertyId(p.id); setCurrentView(View.DASHBOARD); }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${activePropertyId === p.id && currentView !== View.MASTER_ADMIN ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <Building2 className="w-4 h-4" />
                  <span className="text-[10px] font-black uppercase truncate">{p.name}</span>
                </button>
              ))}
            </div>
          </div>
          
          <nav className="flex-1 space-y-1 overflow-y-auto pr-2 custom-scrollbar">
            <SidebarItem icon={LayoutDashboard} label="Dashboard" active={currentView === View.DASHBOARD} onClick={() => { setCurrentView(View.DASHBOARD); setIsSidebarOpen(false); }} />
            <SidebarItem icon={ClipboardCheck} label="Reception Counter" active={currentView === View.COUNTER} onClick={() => { setCurrentView(View.COUNTER); setIsSidebarOpen(false); }} />
            <SidebarItem icon={CalendarDays} label="Reservations" active={currentView === View.BOOKINGS} onClick={() => { setCurrentView(View.BOOKINGS); setIsSidebarOpen(false); }} />
            <SidebarItem icon={Users} label="Guests CRM" active={currentView === View.GUESTS} onClick={() => { setCurrentView(View.GUESTS); setIsSidebarOpen(false); }} />
            <SidebarItem icon={Package} label="Inventory Hub" active={currentView === View.INVENTORY} onClick={() => { setCurrentView(View.INVENTORY); setIsSidebarOpen(false); }} />
            <SidebarItem icon={Wallet} label="Financials" active={currentView === View.FINANCIALS} onClick={() => { setCurrentView(View.FINANCIALS); setIsSidebarOpen(false); }} />
            <SidebarItem icon={Sparkles} label="AI Strategy" active={currentView === View.INSIGHTS} onClick={() => { setCurrentView(View.INSIGHTS); setIsSidebarOpen(false); }} />
            
            <div className="pt-6 mt-6 border-t border-slate-50">
              <SidebarItem icon={Briefcase} label="Staff Portal" active={currentView === View.STAFF_PORTAL} onClick={() => { setCurrentView(View.STAFF_PORTAL); setIsSidebarOpen(false); }} />
              {isSuperAdmin && (
                <SidebarItem icon={ShieldAlert} label="System Admin" active={currentView === View.MASTER_ADMIN} onClick={() => { setCurrentView(View.MASTER_ADMIN); setIsSidebarOpen(false); }} danger />
              )}
            </div>
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-50">
            <button 
              onClick={() => {
                if (window.confirm("Confirm Sign Out? Your property vault is secured in the Vercel Cloud.")) {
                  localStorage.removeItem(STORAGE_KEY_SESSION);
                  window.location.reload();
                }
              }} 
              className="w-full flex items-center gap-4 px-4 py-3 text-slate-400 hover:text-rose-600 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-black text-sm uppercase tracking-tight">Exit System</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-h-0 overflow-auto bg-[#f8fafc]">
        {currentView !== View.MASTER_ADMIN && (
          <header className="h-24 bg-white/80 backdrop-blur-md border-b border-slate-100 px-6 md:px-12 flex items-center justify-between sticky top-0 z-30">
            <div className="flex items-center gap-4">
              <button className="md:hidden p-3 bg-slate-50 rounded-xl text-slate-500" onClick={() => setIsSidebarOpen(true)}><Menu className="w-6 h-6" /></button>
              <div className="hidden sm:flex items-center bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 w-80 shadow-inner">
                <Search className="w-4 h-4 text-slate-400 mr-3" />
                <input type="text" placeholder="Quick find records..." className="bg-transparent text-[10px] font-black uppercase outline-none w-full" />
              </div>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center text-white font-black text-sm uppercase shadow-sm shadow-indigo-100">{currentUser.name.charAt(0)}</div>
                <div className="hidden sm:block">
                    <p className="text-[10px] font-black leading-none mb-1 uppercase tracking-tight text-slate-700">{currentUser.name}</p>
                    <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest leading-none flex items-center gap-1">
                      {isSyncing ? <RefreshCw className="w-2 h-2 animate-spin text-emerald-500" /> : <RefreshCw className="w-2 h-2 text-emerald-500" />}
                      Vault Synced
                    </p>
                </div>
              </div>
              <button className="p-3 bg-slate-50 rounded-2xl text-slate-400 relative hover:text-indigo-600 transition-colors">
                <Bell className="w-5 h-5" />
                <span className="absolute top-3.5 right-3.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
              </button>
            </div>
          </header>
        )}
        <div className={`${currentView === View.MASTER_ADMIN ? '' : 'p-6 md:p-12 max-w-7xl mx-auto w-full'}`}>{renderView()}</div>
      </main>

      {showAddPropertyModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in">
           <div className="bg-white w-full max-w-xl rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in-95">
              <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-emerald-50/20">
                 <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg"><Building2 className="w-5 h-5" /></div>
                   <h2 className="text-2xl font-black uppercase tracking-tight">Provision Unit</h2>
                 </div>
                 <button onClick={() => setShowAddPropertyModal(false)} className="p-2 hover:bg-white rounded-full text-slate-400 transition-colors">
                   <X className="w-8 h-8" />
                 </button>
              </div>
              <div className="p-10">
                <Onboarding 
                  isModal 
                  onComplete={handleAddProperty} 
                  defaultManager={{ name: currentUser.name, email: currentUser.email, phone: currentUser.phone }} 
                />
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
