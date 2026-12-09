package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.Prontuario;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProntuarioRepository extends JpaRepository<Prontuario, Integer> {
    Optional<Prontuario> findByPacienteId(Integer pacienteId);
    boolean existsByPacienteId(Integer pacienteId);
}
