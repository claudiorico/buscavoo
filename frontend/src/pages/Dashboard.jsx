import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Plane, Bell, Plus, Trash2, LogOut } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';

const Dashboard = ({ user, logout }) => {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    max_price: '',
    departure_date: ''
  });

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const response = await api.get('/alerts');
      setAlerts(response.data);
    } catch (error) {
      toast.error('Erro ao carregar alertas');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAlert = async () => {
    if (!formData.origin || !formData.destination || !formData.max_price) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    try {
      const alertData = {
        ...formData,
        max_price: parseFloat(formData.max_price),
        departure_date: formData.departure_date || null
      };

      await api.post('/alerts', alertData);
      toast.success('Alerta criado com sucesso!');
      setShowCreateDialog(false);
      setFormData({ origin: '', destination: '', max_price: '', departure_date: '' });
      fetchAlerts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar alerta');
    }
  };

  const handleDeleteAlert = async (alertId) => {
    try {
      await api.delete(`/alerts/${alertId}`);
      toast.success('Alerta removido');
      fetchAlerts();
    } catch (error) {
      toast.error('Erro ao remover alerta');
    }
  };

  return (
    <div className=\"min-h-screen bg-[#F8FAFC]\">
      {/* Header */}
      <header className=\"bg-white border-b border-[#E2E8F0] sticky top-0 z-50\">
        <div className=\"container mx-auto px-6 py-4 flex justify-between items-center\">
          <div className=\"flex items-center gap-2 cursor-pointer\" onClick={() => navigate('/')}>
            <Plane className=\"text-[#0066FF]\" size={32} />
            <span className=\"text-2xl font-bold text-[#0F172A]\" style={{ fontFamily: 'Outfit' }}>VooBusca</span>
          </div>
          <div className=\"flex items-center gap-4\">
            <button
              onClick={() => navigate('/search')}
              className=\"text-[#64748B] hover:text-[#0F172A] transition-colors\"
              data-testid=\"search-link\"
            >
              Buscar Voos
            </button>
            <div className=\"flex items-center gap-3\">
              <img
                src={user.picture || 'https://via.placeholder.com/40'}
                alt={user.name}
                className=\"w-10 h-10 rounded-full\"
              />
              <span className=\"text-[#0F172A] font-medium\">{user.name}</span>
            </div>
            <button
              onClick={logout}
              className=\"text-[#64748B] hover:text-[#0F172A] flex items-center gap-2\"
              data-testid=\"logout-btn\"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <div className=\"container mx-auto px-6 py-12 max-w-6xl\">
        <div className=\"mb-8\">
          <h1 className=\"text-3xl font-bold text-[#0F172A] mb-2\" style={{ fontFamily: 'Outfit' }}>
            Meus Alertas de Preço
          </h1>
          <p className=\"text-[#64748B]\">
            Gerencie seus alertas e receba notificações quando os preços caírem.
          </p>
        </div>

        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <button
              className=\"bg-[#0066FF] text-white px-6 py-3 rounded-lg font-semibold flex items-center gap-2 hover:bg-[#0052CC] transition-colors mb-8\"
              data-testid=\"create-alert-btn\"
            >
              <Plus size={20} />
              Criar Novo Alerta
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Alerta de Preço</DialogTitle>
            </DialogHeader>
            <div className=\"space-y-4 mt-4\">
              <div>
                <label className=\"block text-sm font-medium text-[#0F172A] mb-2\">Origem</label>
                <input
                  type=\"text\"
                  placeholder=\"GRU, CGH, GIG...\"
                  className=\"w-full px-4 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0066FF]\"
                  value={formData.origin}
                  onChange={(e) => setFormData({...formData, origin: e.target.value.toUpperCase()})}
                  maxLength={3}
                  data-testid=\"alert-origin-input\"
                />
              </div>
              <div>
                <label className=\"block text-sm font-medium text-[#0F172A] mb-2\">Destino</label>
                <input
                  type=\"text\"
                  placeholder=\"EZE, JFK, LHR...\"
                  className=\"w-full px-4 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0066FF]\"
                  value={formData.destination}
                  onChange={(e) => setFormData({...formData, destination: e.target.value.toUpperCase()})}
                  maxLength={3}
                  data-testid=\"alert-destination-input\"
                />
              </div>
              <div>
                <label className=\"block text-sm font-medium text-[#0F172A] mb-2\">Preço Máximo</label>
                <input
                  type=\"number\"
                  placeholder=\"1000\"
                  className=\"w-full px-4 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0066FF]\"
                  value={formData.max_price}
                  onChange={(e) => setFormData({...formData, max_price: e.target.value})}
                  data-testid=\"alert-max-price-input\"
                />
              </div>
              <div>
                <label className=\"block text-sm font-medium text-[#0F172A] mb-2\">Data de Partida (Opcional)</label>
                <input
                  type=\"date\"
                  className=\"w-full px-4 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0066FF]\"
                  value={formData.departure_date}
                  onChange={(e) => setFormData({...formData, departure_date: e.target.value})}
                  data-testid=\"alert-departure-date-input\"
                />
              </div>
              <button
                onClick={handleCreateAlert}
                className=\"w-full bg-[#0066FF] text-white py-3 rounded-lg font-semibold hover:bg-[#0052CC] transition-colors\"
                data-testid=\"save-alert-btn\"
              >
                Criar Alerta
              </button>
            </div>
          </DialogContent>
        </Dialog>

        {loading ? (
          <div className=\"text-center py-12\">
            <div className=\"animate-spin rounded-full h-12 w-12 border-b-2 border-[#0066FF] mx-auto\"></div>
          </div>
        ) : alerts.length === 0 ? (
          <div className=\"bg-white rounded-xl border border-[#E2E8F0] p-12 text-center\">
            <Bell className=\"mx-auto text-[#64748B] mb-4\" size={48} />
            <h3 className=\"text-xl font-semibold text-[#0F172A] mb-2\" style={{ fontFamily: 'Outfit' }}>
              Nenhum alerta criado
            </h3>
            <p className=\"text-[#64748B] mb-6\">
              Crie seu primeiro alerta e receba notificações por email quando os preços caírem.
            </p>
          </div>
        ) : (
          <div className=\"grid md:grid-cols-2 gap-6\">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className=\"bg-white rounded-xl border border-[#E2E8F0] p-6 hover:shadow-lg transition-shadow\"
                data-testid=\"alert-card\"
              >
                <div className=\"flex items-start justify-between mb-4\">
                  <div className=\"flex items-center gap-3\">
                    <div className=\"w-12 h-12 bg-[#0066FF]/10 rounded-full flex items-center justify-center\">
                      <Bell className=\"text-[#0066FF]\" size={24} />
                    </div>
                    <div>
                      <div className=\"text-xl font-bold text-[#0F172A]\" style={{ fontFamily: 'Outfit' }}>
                        {alert.origin} → {alert.destination}
                      </div>
                      <div className=\"text-sm text-[#64748B]\">
                        {alert.departure_date || 'Data flexível'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteAlert(alert.id)}
                    className=\"text-[#EF4444] hover:bg-[#EF4444]/10 p-2 rounded-lg transition-colors\"
                    data-testid=\"delete-alert-btn\"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                
                <div className=\"bg-[#F8FAFC] rounded-lg p-4\">
                  <div className=\"text-sm text-[#64748B] mb-1\">Preço máximo</div>
                  <div className=\"text-2xl font-bold text-[#0066FF]\" style={{ fontFamily: 'Outfit' }}>
                    R$ {alert.max_price.toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
