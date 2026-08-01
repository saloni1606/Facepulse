import React from 'react';

const EmptyState = ({ 
  icon = '📭', 
  title = 'No data found', 
  description = 'Try adjusting your filters or add new items.',
  action = null 
}) => {
  return (
    <div className="text-center py-12">
      <div className="text-6xl mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="text-gray-400 mt-1">{description}</p>
      {action && (
        <div className="mt-4">
          {action}
        </div>
      )}
    </div>
  );
};

export default EmptyState;