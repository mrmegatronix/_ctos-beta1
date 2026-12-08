import React from 'react';
import { AppModule } from '../types';

export interface CategoryHubLink {
  id: AppModule;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

interface CategoryHubViewProps {
  title: string;
  description: string;
  links: CategoryHubLink[];
  onSelectModule: (module: AppModule) => void;
}

const CategoryHubView: React.FC<CategoryHubViewProps> = ({ title, description, links, onSelectModule }) => {
  return (
    <div className="flex-1 p-8 overflow-auto custom-scrollbar bg-background text-foreground">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-foreground">{title}</h2>
        <p className="text-muted-foreground mt-2">{description}</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {links.map((link) => (
          <button
            key={link.id}
            onClick={() => onSelectModule(link.id)}
            className="group flex flex-col items-start p-6 bg-card text-card-foreground backdrop-blur-xl border border-border rounded-2xl shadow-sm hover:shadow-md hover:border-primary/40 transition-all text-left"
          >
            <div className="p-4 bg-primary/10 text-primary rounded-xl mb-4 group-hover:scale-110 transition-transform">
              <link.icon className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-card-foreground mb-2">{link.label}</h3>
            <p className="text-sm text-muted-foreground">{link.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default CategoryHubView;
