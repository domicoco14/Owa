import React, { useState, useEffect, useRef } from 'react';
import './LocationAutocomplete.css';

const LocationAutocomplete = ({ placeholder, value, onChange, icon }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);
  
  // Debounce search to avoid hitting the free API too hard
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (value && value.length > 2 && isOpen) {
        searchNominatim(value);
      } else {
        setSuggestions([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [value, isOpen]);

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  const searchNominatim = async (query) => {
    setLoading(true);
    try {
      // Free OpenStreetMap Geocoding API
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`);
      const data = await res.json();
      setSuggestions(data);
    } catch (error) {
      console.error("Error fetching location data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (suggestion) => {
    onChange(suggestion.display_name);
    setIsOpen(false);
  };

  return (
    <div className="location-autocomplete-wrapper" ref={wrapperRef}>
      {icon && <span className="input-icon">{icon}</span>}
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        className={`location-autocomplete-input ${icon ? 'with-icon' : ''}`}
        required
      />
      
      {isOpen && (value.length > 2) && (
        <ul className="suggestions-list">
          {loading && <li className="suggestion-item loading">Searching locations...</li>}
          {!loading && suggestions.length === 0 && <li className="suggestion-item no-results">No locations found</li>}
          {!loading && suggestions.map((s) => (
            <li key={s.place_id} onClick={() => handleSelect(s)} className="suggestion-item">
              <i className="fas fa-map-marker-alt"></i>
              <div className="suggestion-text">
                <span className="main-text">{s.name || s.display_name.split(',')[0]}</span>
                <span className="sub-text">{s.description || s.display_name}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LocationAutocomplete;
