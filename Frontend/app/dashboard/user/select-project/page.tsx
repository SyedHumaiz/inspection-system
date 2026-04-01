'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { userApi } from '@/lib/api';
import { useProject } from '@/lib/ProjectContext';
import toast from 'react-hot-toast';
import { ProtectedRoute } from '@/lib/ProtectedRoute';

interface Assignment {
  projectId: string;
  projectName: string;
  projectLocation?: string;
  managerId: string;
  managerName: string;
}

function SelectProjectContent() {
  const router = useRouter();
  const { setActiveProject } = useProject();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      const data = await userApi.getMyAssignments();
      if (data.assignments && data.assignments.length > 0) {
        setAssignments(data.assignments);
        
        // If only one assignment, auto-select and redirect
        if (data.assignments.length === 1) {
          handleSelectProject(data.assignments[0]);
        }
      } else {
        toast.error('No projects assigned to you');
      }
    } catch (error) {
      console.error('Failed to fetch assignments:', error);
      toast.error('Failed to load your projects');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProject = async (assignment: Assignment) => {
    try {
      setActiveProject({
        _id: assignment.projectId,
        name: assignment.projectName,
        location: assignment.projectLocation || ''
      });
      
      // Redirect to user dashboard
      router.push('/dashboard/user');
    } catch (error) {
      console.error('Failed to select project:', error);
      toast.error('Failed to select project');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your projects...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Select Your Project</h1>
            <p className="text-gray-600 mt-2">
              You have <span className="font-semibold">{assignments.length}</span> project{assignments.length !== 1 ? 's' : ''} assigned
            </p>
          </div>

          {assignments.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">No projects assigned to you yet</p>
              <button
                onClick={() => router.push('/dashboard/user')}
                className="text-sky-600 hover:text-sky-700 font-medium"
              >
                Go back
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {assignments.map((assignment) => (
                <button
                  key={assignment.projectId}
                  onClick={() => handleSelectProject(assignment)}
                  className={`w-full p-6 text-left rounded-xl border-2 transition-all duration-200 ${
                    selectedId === assignment.projectId
                      ? 'border-sky-600 bg-sky-50 shadow-md'
                      : 'border-gray-200 bg-white hover:border-sky-400 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900">
                        {assignment.projectName}
                      </h3>
                      <div className="mt-2 space-y-1">
                        {assignment.projectLocation && (
                          <p className="text-sm text-gray-600">
                            📍 {assignment.projectLocation}
                          </p>
                        )}
                        <p className="text-sm text-gray-500">
                          👤 Manager: {assignment.managerName}
                        </p>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-1 ${
                      selectedId === assignment.projectId
                        ? 'border-sky-600 bg-sky-600'
                        : 'border-gray-300'
                    }`}>
                      {selectedId === assignment.projectId && (
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {assignments.length > 0 && selectedId && (
            <button
              onClick={() => {
                const selected = assignments.find(a => a.projectId === selectedId);
                if (selected) {
                  handleSelectProject(selected);
                }
              }}
              className="w-full mt-8 bg-sky-600 hover:bg-sky-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200"
            >
              Continue to Dashboard
            </button>
          )}
        </div>

        <div className="mt-6 text-center text-gray-600 text-sm">
          <p>Need help? Contact your administrator</p>
        </div>
      </div>
    </div>
  );
}

export default function SelectProject() {
  return (
    <ProtectedRoute allowedRoles={['user']}>
      <SelectProjectContent />
    </ProtectedRoute>
  );
}
