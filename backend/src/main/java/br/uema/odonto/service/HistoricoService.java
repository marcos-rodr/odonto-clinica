package br.uema.odonto.service;

import br.uema.odonto.domain.entity.Historico;
import br.uema.odonto.domain.entity.Usuario;
import br.uema.odonto.repository.HistoricoRepository;
import br.uema.odonto.repository.UsuarioRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class HistoricoService {

    private final HistoricoRepository historicoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ObjectMapper objectMapper;

    public HistoricoService(HistoricoRepository historicoRepository, UsuarioRepository usuarioRepository) {
        this.historicoRepository = historicoRepository;
        this.usuarioRepository = usuarioRepository;
        this.objectMapper = new ObjectMapper();
        this.objectMapper.registerModule(new JavaTimeModule());
        this.objectMapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    }

    public void registrar(String tabela, Integer registroId, Historico.TipoAcao acao,
                          String descricao, Object dadosAnteriores, Object dadosNovos) {
        Historico h = new Historico();
        h.setUsuario(getUsuarioAutenticado());
        h.setTabelaAfetada(tabela);
        h.setRegistroId(registroId);
        h.setTipoAcao(acao);
        h.setDescricao(descricao);
        h.setDadosAnteriores(toJson(dadosAnteriores));
        h.setDadosNovos(toJson(dadosNovos));
        historicoRepository.save(h);
    }

    private Usuario getUsuarioAutenticado() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getPrincipal())) {
            return null;
        }
        return usuarioRepository.findByEmail(auth.getName()).orElse(null);
    }

    private String toJson(Object obj) {
        if (obj == null) return null;
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "{\"error\":\"serialization_failed\"}";
        }
    }
}
