'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface ProjectContextType {
  activeProject: {
    _id: string;
    name: string;
    location?: string;
  } | null;
  setActiveProject: (project: { _id: string; name: string; location?: string } | null) => void;
  isLoading: boolean;
  clearActiveProject: () => void;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [activeProject, setActiveProjectState] = useState<{
    _id: string;
    name: string;
    location?: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('activeProject');
      if (stored) {
        try {
          setActiveProjectState(JSON.parse(stored));
        } catch (error) {
          console.error('Failed to parse stored activeProject:', error);
        }
      }
      setIsLoading(false);
    }
  }, []);

  const setActiveProject = (project: { _id: string; name: string; location?: string } | null) => {
    setActiveProjectState(project);
    if (typeof window !== 'undefined') {
      if (project) {
        localStorage.setItem('activeProject', JSON.stringify(project));
      } else {
        localStorage.removeItem('activeProject');
      }
    }
  };

  const clearActiveProject = () => {
    setActiveProjectState(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('activeProject');
    }
  };

  return (
    <ProjectContext.Provider value={{ activeProject, setActiveProject, isLoading, clearActiveProject }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (context === undefined) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
};
