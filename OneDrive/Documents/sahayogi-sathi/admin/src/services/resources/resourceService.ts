import api from "../base/api";

export type LegalPage = {
  _id: string;
  slug: string;
  title: string;
  content: string;
  published: boolean;
  updatedAt: string;
};

export const legalPageService = {
  list: async () => (await api.get<LegalPage[]>("/api/legal-pages/admin/all")).data,
  create: async (payload: Partial<LegalPage>) => (await api.post<LegalPage>("/api/legal-pages", payload)).data,
  update: async (id: string, payload: Partial<LegalPage>) => (await api.put<LegalPage>(`/api/legal-pages/${id}`, payload)).data,
  remove: async (id: string) => { await api.delete(`/api/legal-pages/${id}`); },
};
