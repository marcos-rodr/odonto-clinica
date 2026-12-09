import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  // Pacientes
  getPacientes(busca?: string) {
    let params = new HttpParams();
    if (busca) params = params.set('busca', busca);
    return this.http.get<any[]>('/api/pacientes', { params });
  }
  getPaciente(id: number) { return this.http.get<any>(`/api/pacientes/${id}`); }
  createPaciente(data: any) { return this.http.post<any>('/api/pacientes', data); }
  updatePaciente(id: number, data: any) { return this.http.put<any>(`/api/pacientes/${id}`, data); }
  deletePaciente(id: number) { return this.http.delete(`/api/pacientes/${id}`); }

  // Prontuário
  getProntuarioPorPaciente(pacienteId: number) { return this.http.get<any>(`/api/prontuarios/paciente/${pacienteId}`); }
  getRegistrosClinicos(prontuarioId: number) { return this.http.get<any[]>(`/api/prontuarios/${prontuarioId}/registros`); }
  addRegistroClinico(prontuarioId: number, data: any) { return this.http.post<any>(`/api/prontuarios/${prontuarioId}/registros`, data); }
  getAnexos(prontuarioId: number) { return this.http.get<any[]>(`/api/prontuarios/${prontuarioId}/anexos`); }
  uploadAnexo(prontuarioId: number, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<any>(`/api/prontuarios/${prontuarioId}/anexos`, fd);
  }
  downloadAnexo(anexoId: number) {
    return this.http.get(`/api/prontuarios/anexos/${anexoId}/download`, { responseType: 'blob' });
  }
  deleteAnexo(anexoId: number) { return this.http.delete(`/api/prontuarios/anexos/${anexoId}`); }

  // Agendamentos
  getAgendamentos(clinicaId?: number | null, data?: string) {
    let params = new HttpParams();
    if (clinicaId) params = params.set('clinicaId', clinicaId);
    if (data) params = params.set('data', data);
    return this.http.get<any[]>('/api/agendamentos', { params });
  }
  createAgendamento(data: any) { return this.http.post<any>('/api/agendamentos', data); }
  cancelarAgendamento(id: number) { return this.http.patch<any>(`/api/agendamentos/${id}/cancelar`, {}); }
  realizarAgendamento(id: number) { return this.http.patch<any>(`/api/agendamentos/${id}/realizar`, {}); }

  // Tratamentos, Procedimentos, Medicamentos
  getTratamentos(pacienteId?: number) {
    let params = new HttpParams();
    if (pacienteId) params = params.set('pacienteId', pacienteId);
    return this.http.get<any[]>('/api/tratamentos', { params });
  }
  createTratamento(data: any) { return this.http.post<any>('/api/tratamentos', data); }
  updateTratamento(id: number, data: any) { return this.http.put<any>(`/api/tratamentos/${id}`, data); }
  deleteTratamento(id: number) { return this.http.delete(`/api/tratamentos/${id}`); }

  getProcedimentos() { return this.http.get<any[]>('/api/procedimentos'); }
  createProcedimento(data: any) { return this.http.post<any>('/api/procedimentos', data); }
  deleteProcedimento(id: number) { return this.http.delete(`/api/procedimentos/${id}`); }

  getMedicamentos() { return this.http.get<any[]>('/api/medicamentos'); }
  createMedicamento(data: any) { return this.http.post<any>('/api/medicamentos', data); }
  deleteMedicamento(id: number) { return this.http.delete(`/api/medicamentos/${id}`); }

  // Dentistas, Especialidades, Clínicas
  getEspecialidades() { return this.http.get<any[]>('/api/especialidades'); }
  createEspecialidade(data: any) { return this.http.post<any>('/api/especialidades', data); }
  getDentistas() { return this.http.get<any[]>('/api/dentistas'); }
  createDentista(data: any) { return this.http.post<any>('/api/dentistas', data); }
  deleteDentista(id: number) { return this.http.delete(`/api/dentistas/${id}`); }
  getClinicas() { return this.http.get<any[]>('/api/clinicas'); }
  createClinica(data: any) { return this.http.post<any>('/api/clinicas', data); }

  // Estoque & Alertas
  getEstoqueAgrupado() { return this.http.get<any[]>('/api/estoque'); }
  getLotesVencendo() { return this.http.get<any[]>('/api/estoque/vencendo'); }
  createInsumo(data: any) { return this.http.post<any>('/api/insumos', data); }
  updateInsumo(id: number, data: any) { return this.http.put<any>(`/api/insumos/${id}`, data); }
  deleteInsumo(id: number) { return this.http.delete(`/api/insumos/${id}`); }
  addLote(insumoId: number, data: any) { return this.http.post<any>(`/api/estoque/insumos/${insumoId}/lotes`, data); }
  updateLote(loteId: number, data: any) { return this.http.put<any>(`/api/estoque/lotes/${loteId}`, data); }
  deleteLote(loteId: number) { return this.http.delete(`/api/estoque/lotes/${loteId}`); }
  getAlertas() { return this.http.get<any[]>('/api/alertas-estoque'); }
  verificarAlertas() { return this.http.post<any>('/api/alertas-estoque/verificar', {}); }
  reenviarAlerta(id: number) { return this.http.post<any>(`/api/alertas-estoque/${id}/reenviar`, {}); }
  getDestinatarios() { return this.http.get<any[]>('/api/destinatarios-alertas'); }
  addDestinatario(data: any) { return this.http.post<any>('/api/destinatarios-alertas', data); }
  deleteDestinatario(id: number) { return this.http.delete(`/api/destinatarios-alertas/${id}`); }

  // Histórico, Usuários & Backup
  getHistorico(tabela?: string) {
    let params = new HttpParams();
    if (tabela) params = params.set('tabela', tabela);
    return this.http.get<any[]>('/api/historico', { params });
  }
  getUsuarios() { return this.http.get<any[]>('/api/usuarios'); }
  getPerfis() { return this.http.get<any[]>('/api/perfis'); }
  createUsuario(data: any) { return this.http.post<any>('/api/usuarios', data); }
  toggleUsuario(id: number) { return this.http.patch<any>(`/api/usuarios/${id}/desativar`, {}); }
  gerarBackup() { return this.http.post<any>('/api/backup', {}); }
}
