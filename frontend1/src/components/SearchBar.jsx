import React from 'react';
import { FaSearch } from 'react-icons/fa';

const SearchBar = ({ 
  value, 
  onChange, 
  placeholder = 'Search...', 
  className = '',
  onClear 
}) => {
  return (
    <div className={`relative ${className}`}>
      <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-11 pr-10 py-2.5 rounded-xl bg-dark-bg border border-dark-border text-gray-200 placeholder-gray-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition-all duration-200"
      />
      {value && onClear && (
        <button
          onClick={onClear}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
        >
          ✕
        </button>
      )}
    </div>
  );
};

export default SearchBar;