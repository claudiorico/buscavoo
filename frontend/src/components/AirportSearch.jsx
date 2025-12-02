import React, { useState, useEffect, useRef } from 'react';
import { api } from '../App';
import { MapPin, Search, Loader2 } from 'lucide-react';

const AirportSearch = ({ label, value, onChange, placeholder, testId }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fallback airports list (Brazilian + International)
  const fallbackAirports = [
    { iataCode: 'GRU', name: 'Aeroporto Internacional de Guarulhos', city: 'São Paulo', country: 'Brasil' },
    { iataCode: 'CGH', name: 'Aeroporto de Congonhas', city: 'São Paulo', country: 'Brasil' },
    { iataCode: 'GIG', name: 'Aeroporto Internacional do Galeão', city: 'Rio de Janeiro', country: 'Brasil' },
    { iataCode: 'BSB', name: 'Aeroporto Internacional de Brasília', city: 'Brasília', country: 'Brasil' },
    { iataCode: 'SSA', name: 'Aeroporto Internacional de Salvador', city: 'Salvador', country: 'Brasil' },
    { iataCode: 'POA', name: 'Aeroporto Internacional Salgado Filho', city: 'Porto Alegre', country: 'Brasil' },
    { iataCode: 'REC', name: 'Aeroporto Internacional do Recife', city: 'Recife', country: 'Brasil' },
    { iataCode: 'FOR', name: 'Aeroporto Internacional Pinto Martins', city: 'Fortaleza', country: 'Brasil' },
    { iataCode: 'CWB', name: 'Aeroporto Internacional Afonso Pena', city: 'Curitiba', country: 'Brasil' },
    { iataCode: 'MAO', name: 'Aeroporto Internacional Eduardo Gomes', city: 'Manaus', country: 'Brasil' },
    { iataCode: 'BEL', name: 'Aeroporto Internacional Val de Cans', city: 'Belém', country: 'Brasil' },
    { iataCode: 'VCP', name: 'Aeroporto Internacional de Viracopos', city: 'Campinas', country: 'Brasil' },
    { iataCode: 'CNF', name: 'Aeroporto Internacional Tancredo Neves', city: 'Belo Horizonte', country: 'Brasil' },
    { iataCode: 'EZE', name: 'Aeropuerto Internacional Ministro Pistarini', city: 'Buenos Aires', country: 'Argentina' },
    { iataCode: 'SCL', name: 'Aeropuerto Internacional Arturo Merino Benítez', city: 'Santiago', country: 'Chile' },
    { iataCode: 'LIM', name: 'Aeropuerto Internacional Jorge Chávez', city: 'Lima', country: 'Peru' },
    { iataCode: 'BOG', name: 'Aeropuerto Internacional El Dorado', city: 'Bogotá', country: 'Colômbia' },
    { iataCode: 'JFK', name: 'John F. Kennedy International Airport', city: 'Nova York', country: 'Estados Unidos' },
    { iataCode: 'MIA', name: 'Miami International Airport', city: 'Miami', country: 'Estados Unidos' },
    { iataCode: 'LAX', name: 'Los Angeles International Airport', city: 'Los Angeles', country: 'Estados Unidos' },
    { iataCode: 'LHR', name: 'London Heathrow Airport', city: 'Londres', country: 'Reino Unido' },
    { iataCode: 'CDG', name: 'Aéroport Paris-Charles-de-Gaulle', city: 'Paris', country: 'França' },
    { iataCode: 'MAD', name: 'Aeropuerto Adolfo Suárez Madrid-Barajas', city: 'Madrid', country: 'Espanha' },
    { iataCode: 'LIS', name: 'Aeroporto de Lisboa', city: 'Lisboa', country: 'Portugal' },
    { iataCode: 'FCO', name: 'Aeroporto di Roma-Fiumicino', city: 'Roma', country: 'Itália' },
    { iataCode: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Alemanha' },
    { iataCode: 'AMS', name: 'Amsterdam Airport Schiphol', city: 'Amsterdam', country: 'Holanda' },
    { iataCode: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'Emirados Árabes' }
  ];

  // Search airports
  useEffect(() => {
    const searchAirports = async () => {
      if (query.length < 2) {
        setResults([]);
        setIsOpen(false);
        return;
      }

      setLoading(true);
      
      // Always use fallback first for better UX
      const searchLower = query.toLowerCase();
      const filtered = fallbackAirports.filter(airport => 
        airport.iataCode.toLowerCase().includes(searchLower) ||
        airport.name.toLowerCase().includes(searchLower) ||
        airport.city.toLowerCase().includes(searchLower) ||
        airport.country.toLowerCase().includes(searchLower)
      );
      
      if (filtered.length > 0) {
        setResults(filtered);
        setIsOpen(true);
        setLoading(false);
        return;
      }
      
      // If no results in fallback, try API
      try {
        const response = await api.get(`/airports/search?query=${encodeURIComponent(query)}`);
        const apiResults = response.data.airports || [];
        setResults(apiResults);
        setIsOpen(apiResults.length > 0);
      } catch (error) {
        console.log('API não disponível, sem resultados no fallback');
        setResults([]);
        setIsOpen(false);
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(searchAirports, 300);
    return () => clearTimeout(debounce);
  }, [query]);

  const handleSelect = (airport) => {
    onChange(airport.iataCode);
    setQuery(`${airport.iataCode} - ${airport.city}`);
    setIsOpen(false);
  };

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setQuery(newValue);
    
    // If user clears the input, clear the selected value
    if (!newValue) {
      onChange('');
    }
  };

  // Set initial display value
  useEffect(() => {
    if (value && !query) {
      setQuery(value);
    }
  }, [value]);

  return (
    <div className="relative" ref={wrapperRef}>
      <label className="block text-sm font-medium text-[#0F172A] mb-2">
        {label}
      </label>
      
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={() => query.length >= 2 && setIsOpen(true)}
          placeholder={placeholder}
          className="w-full px-4 py-3 pl-10 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-transparent"
          data-testid={testId}
        />
        
        <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
          {loading ? (
            <Loader2 className="text-[#64748B] animate-spin" size={18} />
          ) : (
            <Search className="text-[#64748B]" size={18} />
          )}
        </div>
      </div>

      {isOpen && results.length > 0 && (
        <div 
          className="absolute z-50 w-full mt-2 bg-white border border-[#E2E8F0] rounded-lg shadow-xl max-h-80 overflow-y-auto"
          data-testid={`${testId}-dropdown`}
        >
          {results.map((airport, index) => (
            <button
              key={index}
              onClick={() => handleSelect(airport)}
              className="w-full px-4 py-3 text-left hover:bg-[#F8FAFC] transition-colors flex items-start gap-3 border-b border-[#E2E8F0] last:border-b-0"
              data-testid={`airport-option-${airport.iataCode}`}
            >
              <MapPin className="text-[#0066FF] mt-1 flex-shrink-0" size={18} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[#0F172A] flex items-center gap-2">
                  <span className="text-[#0066FF]">{airport.iataCode}</span>
                  <span>•</span>
                  <span className="truncate">{airport.name}</span>
                </div>
                <div className="text-sm text-[#64748B] truncate">
                  {airport.city}, {airport.country}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {isOpen && query.length >= 2 && results.length === 0 && !loading && (
        <div className="absolute z-50 w-full mt-2 bg-white border border-[#E2E8F0] rounded-lg shadow-xl p-4 text-center text-[#64748B]">
          Nenhum aeroporto encontrado
        </div>
      )}

      {query.length > 0 && query.length < 2 && (
        <p className="text-xs text-[#64748B] mt-1">
          Digite pelo menos 2 caracteres para buscar
        </p>
      )}
    </div>
  );
};

export default AirportSearch;
