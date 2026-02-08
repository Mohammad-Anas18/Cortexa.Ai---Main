
import { apiClient } from "@/shared/lib/api";

export const setupApi = {
    // Roles
    getRoles: () => apiClient.get<{ _id: string, name: string, isCustom: boolean, icon: string }[]>('/api/setup/roles'),
    createRole: (data: { name: string; icon: string }) => apiClient.post<{ _id: string, name: string, isCustom: boolean, icon: string }>('/api/setup/roles', data),
    updateRole: (id: string, data: { name: string; icon?: string }) => apiClient.put<{ _id: string, name: string, isCustom: boolean, icon: string }>(`/api/setup/roles/${id}`, data),
    deleteRole: (id: string) => apiClient.delete<{ message: string }>(`/api/setup/roles/${id}`),

    // Positions
    getPositions: () => apiClient.get<{ _id: string, name: string, level: number }[]>('/api/setup/positions'),
    createPosition: (data: { name: string; level?: number }) => apiClient.post<{ _id: string, name: string, level: number }>('/api/setup/positions', data),
    deletePosition: (id: string) => apiClient.delete<{ message: string }>(`/api/setup/positions/${id}`),

    // Specialities
    getSpecialities: () => apiClient.get<{ _id: string, name: string }[]>('/api/setup/specialities'),
    createSpeciality: (data: { name: string }) => apiClient.post<{ _id: string, name: string }>('/api/setup/specialities', data),
    updateSpeciality: (id: string, data: { name: string }) => apiClient.put<{ _id: string, name: string }>(`/api/setup/specialities/${id}`, data),
    deleteSpeciality: (id: string) => apiClient.delete<{ message: string }>(`/api/setup/specialities/${id}`),

    // SubSpecialities
    getSubSpecialities: (specialityId?: string) => {
        const query = specialityId ? `?specialityId=${specialityId}` : '';
        return apiClient.get<{ _id: string, name: string, specialityId: string }[]>(`/api/setup/sub-specialities${query}`);
    },
    createSubSpeciality: (data: { name: string; specialityId: string }) => apiClient.post<{ _id: string, name: string, specialityId: string }>('/api/setup/sub-specialities', data),
    updateSubSpeciality: (id: string, data: { name: string }) => apiClient.put<{ _id: string, name: string, specialityId: string }>(`/api/setup/sub-specialities/${id}`, data),
    deleteSubSpeciality: (id: string) => apiClient.delete<{ message: string }>(`/api/setup/sub-specialities/${id}`),


};
