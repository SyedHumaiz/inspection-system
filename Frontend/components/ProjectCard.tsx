'use client';

import { Project } from '@/lib/types';

interface ProjectCardProps {
  project: Project;
  onEdit: (project: Project) => void;
  onAssign: (project: Project) => void;
}

export function ProjectCard({ project, onEdit, onAssign }: ProjectCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
      <div className="mb-4">
        <h3 className="text-xl font-bold text-gray-900">{project.name}</h3>
        <p className="text-gray-600 text-sm mt-1">{project.location}</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-4 py-3 border-y border-gray-200">
        <div className="text-center">
          <p className="text-2xl font-bold text-blue-600">{project.adminIds.length}</p>
          <p className="text-xs text-gray-600">Admin{project.adminIds.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-green-600">{project.managerIds.length}</p>
          <p className="text-xs text-gray-600">Manager{project.managerIds.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-purple-600">{project.userIds.length}</p>
          <p className="text-xs text-gray-600">User{project.userIds.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => onEdit(project)}
          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium text-sm"
        >
          Edit
        </button>
        <button
          onClick={() => onAssign(project)}
          className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium text-sm"
        >
          Assign
        </button>
      </div>
    </div>
  );
}
