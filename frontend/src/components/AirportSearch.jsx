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

  // Search airports
  useEffect(() => {
    const searchAirports = async () => {
      if (query.length < 2) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        const response = await api.get(`/airports/search?query=${encodeURIComponent(query)}`);
        setResults(response.data.airports || []);
        setIsOpen(true);
      } catch (error) {
        console.error('Erro ao buscar aeroportos:', error);
        setResults([]);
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
