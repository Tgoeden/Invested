import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Star, Trash2, Phone, Mail, ChevronRight, Filter, Search } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from 'sonner';

export default function CustomerList() {
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTemp, setFilterTemp] = useState('all');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const data = await api.getCustomers();
      setCustomers(data);
    } catch (error) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTopClient = async (customer) => {
    try {
      await api.toggleTopClient(customer.id, !customer.is_top_client);
      setCustomers(customers.map(c => 
        c.id === customer.id ? { ...c, is_top_client: !c.is_top_client } : c
      ));
      toast.success(customer.is_top_client ? 'Removed from top clients' : 'Added to top clients');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update');
    }
  };

  const handleRemoveCustomer = async (customerId) => {
    if (!window.confirm('Remove this customer from tracking? They can still access your card.')) return;
    
    try {
      await api.removeCustomer(customerId);
      setCustomers(customers.filter(c => c.id !== customerId));
      setSelectedCustomer(null);
      toast.success('Customer removed from tracking');
    } catch (error) {
      toast.error('Failed to remove customer');
    }
  };

  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.email?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTemp = filterTemp === 'all' || c.temperature === filterTemp;
    return matchesSearch && matchesTemp;
  });

  const getTemperatureBadge = (temp) => {
    const classes = {
      hot: 'badge-hot',
      warm: 'badge-warm',
      cold: 'badge-cold'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${classes[temp] || classes.cold}`}>
        {temp}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Customers</h1>
          <p className="text-zinc-500 mt-1">{customers.length} total customers</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customers..."
            className="input-base pl-10"
            data-testid="customer-search-input"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'hot', 'warm', 'cold'].map((temp) => (
            <Button
              key={temp}
              variant={filterTemp === temp ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterTemp(temp)}
              className={filterTemp === temp 
                ? 'bg-blue-500 hover:bg-blue-600' 
                : 'bg-white/5 border-white/10 hover:bg-white/10'}
              data-testid={`filter-${temp}-btn`}
            >
              {temp === 'all' ? 'All' : temp.charAt(0).toUpperCase() + temp.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Customer List */}
      {filteredCustomers.length > 0 ? (
        <div className="space-y-3">
          {filteredCustomers.map((customer) => (
            <div 
              key={customer.id}
              onClick={() => setSelectedCustomer(customer)}
              className="card card-interactive cursor-pointer"
              data-testid={`customer-card-${customer.id}`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center font-bold text-lg">
                  {customer.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold truncate">{customer.name}</p>
                    {customer.is_top_client && (
                      <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-sm text-zinc-500">Stage {customer.journey_stage + 1}/6</span>
                    {getTemperatureBadge(customer.temperature)}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-zinc-500" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <p className="text-zinc-500">No customers found</p>
          <p className="text-sm text-zinc-600 mt-2">
            Share your card link to start getting customers
          </p>
        </div>
      )}

      {/* Customer Detail Modal */}
      <Dialog open={!!selectedCustomer} onOpenChange={() => setSelectedCustomer(null)}>
        <DialogContent className="glass max-w-md">
          {selectedCustomer && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center font-bold text-lg">
                    {selectedCustomer.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-xl font-bold">{selectedCustomer.name}</p>
                    {getTemperatureBadge(selectedCustomer.temperature)}
                  </div>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 mt-4">
                {/* Contact Info */}
                {selectedCustomer.phone && (
                  <a 
                    href={`tel:${selectedCustomer.phone}`}
                    className="flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <Phone className="w-5 h-5 text-blue-500" />
                    <span>{selectedCustomer.phone}</span>
                  </a>
                )}
                {selectedCustomer.email && (
                  <a 
                    href={`mailto:${selectedCustomer.email}`}
                    className="flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  >
                    <Mail className="w-5 h-5 text-blue-500" />
                    <span>{selectedCustomer.email}</span>
                  </a>
                )}

                {/* Journey Progress */}
                <div className="p-4 rounded-lg bg-white/5">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-zinc-500">Journey Progress</span>
                    <span className="font-bold">Stage {selectedCustomer.journey_stage + 1}/6</span>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ width: `${((selectedCustomer.journey_stage + 1) / 6) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Last Activity */}
                <div className="p-4 rounded-lg bg-white/5">
                  <p className="text-sm text-zinc-500">Last Activity</p>
                  <p className="font-semibold">
                    {new Date(selectedCustomer.last_activity).toLocaleDateString()}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => handleToggleTopClient(selectedCustomer)}
                    variant="outline"
                    className={`flex-1 ${selectedCustomer.is_top_client 
                      ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-500' 
                      : 'bg-white/5 border-white/10'}`}
                    data-testid="toggle-top-client-btn"
                  >
                    <Star className={`w-4 h-4 mr-2 ${selectedCustomer.is_top_client ? 'fill-yellow-500' : ''}`} />
                    {selectedCustomer.is_top_client ? 'Top Client' : 'Mark as Top'}
                  </Button>
                  <Button
                    onClick={() => handleRemoveCustomer(selectedCustomer.id)}
                    variant="outline"
                    className="bg-red-500/10 border-red-500/30 text-red-500 hover:bg-red-500/20"
                    data-testid="remove-customer-btn"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
