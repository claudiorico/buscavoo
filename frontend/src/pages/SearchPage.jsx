import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../App';
import { Plane, Search, Calendar, Users, ArrowRight, LogOut } from 'lucide-react';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { toast } from 'sonner';
import AirportSearch from '../components/AirportSearch';

const SearchPage = ({ user, logout }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    departureDate: null,
    returnDate: null,
    adults: 1,
    cabin_class: 'ECONOMY',
    non_stop: false,
    max_price: ''
  });

  const handleSearch = async () => {
    console.log('handleSearch chamado', formData);
    
    if (!formData.origin || !formData.destination || !formData.departureDate) {
      console.error('Validação falhou:', formData);
      toast.error('Preencha origem, destino e data de partida');
      return;
    }

    console.log('Iniciando busca...');
    setLoading(true);
    try {
      const searchData = {
        origin: formData.origin,
        destination: formData.destination,
        departure_date: format(formData.departureDate, 'yyyy-MM-dd'),
        return_date: formData.returnDate ? format(formData.returnDate, 'yyyy-MM-dd') : null,
        adults: formData.adults,
        children: 0,
        cabin_class: formData.cabin_class,
        non_stop: formData.non_stop,
        max_price: formData.max_price ? parseFloat(formData.max_price) : null
      };

      const response = await api.post('/flights/search', searchData);
      const flights = response.data.flights || [];
      setResults(flights);
      
      if (flights.length === 0) {
        toast.info('Nenhum voo encontrado para esta busca');
      } else {
        toast.success(`${flights.length} voos encontrados!`);
        console.log('Voos encontrados:', flights);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao buscar voos');
    } finally {
      setLoading(false);
    }
  };

  const parseDuration = (duration) => {
    const hours = duration.match(/(\d+)H/)?.[1] || '0';
    const minutes = duration.match(/(\d+)M/)?.[1] || '0';
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <Plane className="text-[#0066FF]" size={32} />
            <span className="text-2xl font-bold text-[#0F172A]" style={{ fontFamily: 'Outfit' }}>VooBusca</span>
          </div>
          <div className="flex items-center gap-4">
            {user && (
              <>
                <button
                  onClick={() => navigate('/dashboard')}
                  className="text-[#64748B] hover:text-[#0F172A] transition-colors"
                  data-testid="dashboard-link"
                >
                  Dashboard
                </button>
                <button
                  onClick={logout}
                  className="text-[#64748B] hover:text-[#0F172A] flex items-center gap-2"
                  data-testid="logout-btn"
                >
                  <LogOut size={18} />
                  Sair
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Search Form */}
      <div className="bg-white py-12 px-6 shadow-sm">
        <div className="container mx-auto max-w-5xl">
          <h1 className="text-3xl font-bold text-[#0F172A] mb-4" style={{ fontFamily: 'Outfit' }}>
            Buscar Passagens Aéreas
          </h1>
          
          <div className="flex gap-2 mb-6 flex-wrap">
            <span className="text-sm text-[#64748B]">Populares:</span>
            {[
              { code: 'GRU', name: 'São Paulo (Guarulhos)' },
              { code: 'CGH', name: 'São Paulo (Congonhas)' },
              { code: 'GIG', name: 'Rio de Janeiro' },
              { code: 'BSB', name: 'Brasília' },
              { code: 'SSA', name: 'Salvador' }
            ].map((airport) => (
              <button
                key={airport.code}
                onClick={() => setFormData({...formData, origin: airport.code})}
                className="text-xs px-3 py-1 bg-[#F8FAFC] hover:bg-[#0066FF] hover:text-white text-[#64748B] hover:text-white rounded-full transition-colors"
                data-testid={`quick-select-${airport.code}`}
              >
                {airport.code} - {airport.name}
              </button>
            ))}
          </div>
          
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <AirportSearch
              label="Origem"
              value={formData.origin}
              onChange={(code) => setFormData({...formData, origin: code})}
              placeholder="São Paulo, Rio de Janeiro, Brasília..."
              testId="origin-input"
            />
            
            <AirportSearch
              label="Destino"
              value={formData.destination}
              onChange={(code) => setFormData({...formData, destination: code})}
              placeholder="Buenos Aires, Nova York, Londres..."
              testId="destination-input"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">Data de Ida</label>
              <Popover>
                <PopoverTrigger asChild>
                  <button className="w-full px-4 py-3 border border-[#E2E8F0] rounded-lg text-left flex items-center justify-between hover:border-[#0066FF]" data-testid="departure-date-picker">
                    <span>{formData.departureDate ? format(formData.departureDate, 'dd/MM/yyyy') : 'Selecione'}</span>
                    <Calendar size={18} className="text-[#64748B]" />
                  </button>
                </PopoverTrigger>
                <PopoverContent>
                  <CalendarComponent
                    mode="single"
                    selected={formData.departureDate}
                    onSelect={(date) => setFormData({...formData, departureDate: date})}
                    disabled={(date) => date < new Date()}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">Data de Volta (Opcional)</label>
              <Popover>
                <PopoverTrigger asChild>
                  <button className="w-full px-4 py-3 border border-[#E2E8F0] rounded-lg text-left flex items-center justify-between hover:border-[#0066FF]" data-testid="return-date-picker">
                    <span>{formData.returnDate ? format(formData.returnDate, 'dd/MM/yyyy') : 'Selecione'}</span>
                    <Calendar size={18} className="text-[#64748B]" />
                  </button>
                </PopoverTrigger>
                <PopoverContent>
                  <CalendarComponent
                    mode="single"
                    selected={formData.returnDate}
                    onSelect={(date) => setFormData({...formData, returnDate: date})}
                    disabled={(date) => date < (formData.departureDate || new Date())}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">Passageiros</label>
              <div className="flex items-center gap-2 px-4 py-3 border border-[#E2E8F0] rounded-lg">
                <Users size={18} className="text-[#64748B]" />
                <input
                  type="number"
                  min="1"
                  max="9"
                  className="w-full focus:outline-none"
                  value={formData.adults}
                  onChange={(e) => setFormData({...formData, adults: parseInt(e.target.value) || 1})}
                  data-testid="passengers-input"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 mb-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.non_stop}
                onChange={(e) => setFormData({...formData, non_stop: e.target.checked})}
                className="w-4 h-4 text-[#0066FF]"
                data-testid="non-stop-checkbox"
              />
              <span className="text-sm text-[#64748B]">Somente voos diretos</span>
            </label>

            <div className="flex-1">
              <input
                type="number"
                placeholder="Preço máximo (opcional)"
                className="w-full px-4 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
                value={formData.max_price}
                onChange={(e) => setFormData({...formData, max_price: e.target.value})}
                data-testid="max-price-input"
              />
            </div>
          </div>

          <button
            onClick={handleSearch}
            disabled={loading}
            className="w-full bg-[#0066FF] text-white py-4 rounded-lg font-semibold text-lg hover:bg-[#0052CC] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            data-testid="search-btn"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Buscando...
              </>
            ) : (
              <>
                <Search size={20} />
                Buscar Voos
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="container mx-auto px-6 py-12 max-w-6xl">
          <h2 className="text-2xl font-bold text-[#0F172A] mb-6" style={{ fontFamily: 'Outfit' }}>
            {results.length} voos encontrados
          </h2>
          
          <div className="space-y-4">
            {results.map((flight) => (
              <div
                key={flight.id}
                className="bg-white rounded-xl border border-[#E2E8F0] p-6 hover:shadow-lg transition-shadow"
                data-testid="flight-card"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-4">
                      <span className="text-sm font-medium text-[#64748B]">{flight.airline_name}</span>
                      {!flight.oneWay && <span className="text-xs bg-[#0066FF]/10 text-[#0066FF] px-2 py-1 rounded">IDA E VOLTA</span>}
                    </div>
                    
                    {flight.itineraries.map((itin, idx) => (
                      <div key={idx} className="mb-3">
                        <div className="flex items-center gap-6">
                          <div>
                            <div className="text-2xl font-bold text-[#0F172A]">{itin.segments[0].departure.iataCode}</div>
                            <div className="text-sm text-[#64748B]">{new Date(itin.segments[0].departure.at).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}</div>
                          </div>
                          <div className="flex-1 flex items-center justify-center">
                            <div className="text-center">
                              <div className="text-sm text-[#64748B] mb-1">{parseDuration(itin.duration)}</div>
                              <div className="h-px bg-[#E2E8F0] w-32 relative">
                                <ArrowRight className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[#64748B]" size={16} />
                              </div>
                              <div className="text-xs text-[#64748B] mt-1">{itin.segments.length > 1 ? `${itin.segments.length - 1} escala(s)` : 'Direto'}</div>
                            </div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-[#0F172A]">{itin.segments[itin.segments.length - 1].arrival.iataCode}</div>
                            <div className="text-sm text-[#64748B]">{new Date(itin.segments[itin.segments.length - 1].arrival.at).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="text-right pl-8 border-l border-[#E2E8F0] ml-8">
                    <div className="text-3xl font-bold text-[#0066FF]" style={{ fontFamily: 'Outfit' }}>
                      {flight.currency} {flight.price.toFixed(2)}
                    </div>
                    <div className="text-sm text-[#64748B] mt-1">por pessoa</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchPage;
