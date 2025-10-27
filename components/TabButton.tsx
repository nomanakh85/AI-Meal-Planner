
import React from 'react';

interface TabButtonProps {
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
  isMobile?: boolean;
}

const TabButton: React.FC<TabButtonProps> = ({ isActive, onClick, children, isMobile = false }) => {
  if (isMobile) {
    return (
      <button
        onClick={onClick}
        className={`p-3 rounded-full transition-colors duration-200 ${
          isActive ? 'bg-brand-primary text-white' : 'text-gray-400 hover:bg-base-300'
        }`}
      >
        {children}
      </button>
    )
  }
  
  return (
    <button
      onClick={onClick}
      className={`flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-200 ${
        isActive ? 'bg-brand-primary text-white' : 'text-gray-300 hover:bg-base-200'
      }`}
    >
      {children}
    </button>
  );
};

export default TabButton;
