package br.uema.odonto.controller;

import br.uema.odonto.domain.entity.Historico;
import br.uema.odonto.domain.entity.Perfil;
import br.uema.odonto.domain.entity.Usuario;
import br.uema.odonto.dto.UsuarioRequest;
import br.uema.odonto.exception.BusinessException;
import br.uema.odonto.exception.ResourceNotFoundException;
import br.uema.odonto.repository.PerfilRepository;
import br.uema.odonto.repository.UsuarioRepository;
import br.uema.odonto.service.HistoricoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class UsuarioController {

    private final UsuarioRepository usuarioRepository;
    private final PerfilRepository perfilRepository;
    private final PasswordEncoder passwordEncoder;
    private final HistoricoService historicoService;

    public UsuarioController(UsuarioRepository usuarioRepository,
                             PerfilRepository perfilRepository,
                             PasswordEncoder passwordEncoder,
                             HistoricoService historicoService) {
        this.usuarioRepository = usuarioRepository;
        this.perfilRepository = perfilRepository;
        this.passwordEncoder = passwordEncoder;
        this.historicoService = historicoService;
    }

    @GetMapping("/perfis")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Perfil> listarPerfis() {
        return perfilRepository.findAll();
    }

    @GetMapping("/usuarios")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> listarUsuarios() {
        return usuarioRepository.findAll().stream().map(this::toSafeMap).toList();
    }

    @PostMapping("/usuarios")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> criar(@Valid @RequestBody UsuarioRequest req) {
        if (usuarioRepository.existsByEmail(req.email())) {
            throw new BusinessException("Já existe um usuário com o e-mail: " + req.email());
        }
        if (req.senha() == null || req.senha().isBlank()) {
            throw new BusinessException("Senha é obrigatória na criação de usuário");
        }
        Perfil perfil = perfilRepository.findById(req.perfilId())
                .orElseThrow(() -> new ResourceNotFoundException("Perfil não encontrado: " + req.perfilId()));

        Usuario u = new Usuario();
        u.setNome(req.nome());
        u.setEmail(req.email());
        u.setSenha(passwordEncoder.encode(req.senha()));
        u.setPerfil(perfil);
        u.setAtivo(req.ativo() != null ? req.ativo() : true);

        Usuario salvo = usuarioRepository.save(u);
        historicoService.registrar("usuarios", salvo.getId(), Historico.TipoAcao.INSERT,
                "Criação de usuário: " + salvo.getEmail(), null, toSafeMap(salvo));
        return toSafeMap(salvo);
    }

    @PutMapping("/usuarios/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> atualizar(@PathVariable Integer id, @Valid @RequestBody UsuarioRequest req) {
        Usuario existente = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado: " + id));
        Map<String, Object> anterior = toSafeMap(existente);

        Perfil perfil = perfilRepository.findById(req.perfilId())
                .orElseThrow(() -> new ResourceNotFoundException("Perfil não encontrado: " + req.perfilId()));

        existente.setNome(req.nome());
        existente.setEmail(req.email());
        existente.setPerfil(perfil);
        if (req.ativo() != null) existente.setAtivo(req.ativo());
        if (req.senha() != null && !req.senha().isBlank()) {
            existente.setSenha(passwordEncoder.encode(req.senha()));
        }

        Usuario atualizado = usuarioRepository.save(existente);
        Map<String, Object> novo = toSafeMap(atualizado);
        historicoService.registrar("usuarios", id, Historico.TipoAcao.UPDATE,
                "Atualização de usuário: " + atualizado.getEmail(), anterior, novo);
        return novo;
    }

    @PatchMapping("/usuarios/{id}/desativar")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> desativar(@PathVariable Integer id) {
        Usuario existente = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado: " + id));
        existente.setAtivo(!Boolean.TRUE.equals(existente.getAtivo()));
        Usuario salvo = usuarioRepository.save(existente);
        historicoService.registrar("usuarios", id, Historico.TipoAcao.UPDATE,
                "Alteração de status ativo do usuário #" + id + " para " + salvo.getAtivo(), null, salvo.getAtivo());
        return toSafeMap(salvo);
    }

    private Map<String, Object> toSafeMap(Usuario u) {
        return Map.of(
                "id", u.getId(),
                "nome", u.getNome(),
                "email", u.getEmail(),
                "perfil", u.getPerfil(),
                "ativo", u.getAtivo(),
                "criadoEm", u.getCriadoEm() != null ? u.getCriadoEm().toString() : ""
        );
    }
}
